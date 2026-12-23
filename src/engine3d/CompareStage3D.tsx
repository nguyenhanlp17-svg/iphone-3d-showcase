'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { IPhoneColorVariant, IPhoneModelSpec } from '@/types/iphone';
import { COMPARE_NEUTRAL_PALETTE } from '@/lib/contrastPalette';
import { transient3DState, useShowcaseStore } from '@/store/useShowcaseStore';
import { buildIphoneExteriorGroup, updateExteriorColorFinish } from './chassisBuilder';
import {
  COMPARE_BASE_SLOT_X,
  COMPARE_COMPACT_SLOT_Y,
  IDLE_SLEEP_MS,
  MM_TO_UNIT,
  STAGE_CAMERA_FOV,
  resolveCompareCameraDistance,
} from './constants';
import { disposeObject3DTree } from './dispose';
import { applyDuoFoldAngle } from './duoFoldBuilder';
import { sharedGeometryCache } from './geometryCache';
import { mountOptionalGlbIntoContainer } from './glbLoader';
import {
  AdaptiveQualityController,
  detectAdaptiveGpuTier,
  type QualityTierBudget,
} from './performanceTier';
import { prewarmStageShaders, syncCanvasToUnscaledParent } from './shaderPrewarm';
import StudioLighting from './StudioLighting';

export interface CompareStage3DProps {
  leftModel: IPhoneModelSpec;
  leftColor: IPhoneColorVariant;
  rightModel: IPhoneModelSpec;
  rightColor: IPhoneColorVariant;
  isCompactViewport?: boolean;
}

const SCRATCH_CAM_POS = new THREE.Vector3();

interface CompareSceneProps extends CompareStage3DProps {
  budget: QualityTierBudget;
  qualityCtrl: AdaptiveQualityController;
  onTierDowngrade: (next: QualityTierBudget) => void;
  onWake: () => void;
  leftRotRef: React.MutableRefObject<{ x: number; y: number }>;
  rightRotRef: React.MutableRefObject<{ x: number; y: number }>;
}

function CompareScene({
  leftModel,
  leftColor,
  rightModel,
  rightColor,
  isCompactViewport = false,
  budget,
  qualityCtrl,
  onTierDowngrade,
  onWake,
  leftRotRef,
  rightRotRef,
}: CompareSceneProps) {
  const { gl, scene, camera, size, invalidate } = useThree();
  const leftSlotRef = useRef<THREE.Group>(null);
  const rightSlotRef = useRef<THREE.Group>(null);

  const palette = COMPARE_NEUTRAL_PALETTE;

  useEffect(() => {
    prewarmStageShaders(gl, scene, camera);
    syncCanvasToUnscaledParent(gl, camera);
    invalidate();
    const parent = gl.domElement?.parentElement;
    if (!parent || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => {
      if (syncCanvasToUnscaledParent(gl, camera)) {
        invalidate();
      }
      onWake();
    });
    ro.observe(parent);
    return () => ro.disconnect();
  }, [gl, scene, camera, invalidate, onWake]);

  // Build left device at EXACT MM_TO_UNIT real-world scale
  const leftGroup = useMemo(() => {
    return buildIphoneExteriorGroup(leftModel, leftColor, budget, sharedGeometryCache);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leftModel.id, budget.tier]);

  useEffect(() => {
    updateExteriorColorFinish(leftGroup, leftColor, leftModel, budget, sharedGeometryCache);
    onWake();
  }, [leftGroup, leftColor, leftModel, budget, onWake]);

  useEffect(() => {
    const abortGlb = mountOptionalGlbIntoContainer(leftModel, leftGroup, () => {
      invalidate();
      onWake();
    });
    return () => {
      abortGlb();
      disposeObject3DTree(leftGroup, { respectCacheFlags: true });
    };
  }, [leftModel, leftGroup, invalidate, onWake]);

  // Build right device at EXACT MM_TO_UNIT real-world scale
  const rightGroup = useMemo(() => {
    return buildIphoneExteriorGroup(rightModel, rightColor, budget, sharedGeometryCache);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rightModel.id, budget.tier]);

  useEffect(() => {
    updateExteriorColorFinish(rightGroup, rightColor, rightModel, budget, sharedGeometryCache);
    onWake();
  }, [rightGroup, rightColor, rightModel, budget, onWake]);

  useEffect(() => {
    const abortGlb = mountOptionalGlbIntoContainer(rightModel, rightGroup, () => {
      invalidate();
      onWake();
    });
    return () => {
      abortGlb();
      disposeObject3DTree(rightGroup, { respectCacheFlags: true });
    };
  }, [rightModel, rightGroup, invalidate, onWake]);

  // Position both devices side-by-side (or stacked on compact mobile) aligned cleanly
  const slotOffsets = useMemo(() => {
    if (isCompactViewport) {
      return {
        left: [0, COMPARE_COMPACT_SLOT_Y, 0] as [number, number, number],
        right: [0, -COMPARE_COMPACT_SLOT_Y, 0] as [number, number, number],
      };
    }
    const leftHalf = leftModel.dimensions.widthMm * MM_TO_UNIT * 0.5;
    const rightHalf = rightModel.dimensions.widthMm * MM_TO_UNIT * 0.5;
    const gap = Math.max(COMPARE_BASE_SLOT_X * 1.15, leftHalf + rightHalf + 0.42);

    // Bottom-align phones vertically so real-world height difference reads unmistakably!
    const baselineY = -Math.max(leftModel.dimensions.heightMm, rightModel.dimensions.heightMm) * MM_TO_UNIT * 0.5;
    const leftY = baselineY + leftModel.dimensions.heightMm * MM_TO_UNIT * 0.5;
    const rightY = baselineY + rightModel.dimensions.heightMm * MM_TO_UNIT * 0.5;

    return {
      left: [-gap * 0.52, leftY, 0] as [number, number, number],
      right: [gap * 0.52, rightY, 0] as [number, number, number],
    };
  }, [leftModel, rightModel, isCompactViewport]);

  const shadowPositions = useMemo<[number, number, number][]>(() => {
    if (isCompactViewport) return [];
    return [
      [slotOffsets.left[0], 0, 0],
      [slotOffsets.right[0], 0, 0],
    ];
  }, [slotOffsets, isCompactViewport]);

  // Zero-allocation frame loop: independent slot rotations + per-slot Duo fold angles
  useFrame((_state, delta) => {
    const downgraded = qualityCtrl.recordFrameDelta(delta * 1000);
    if (downgraded) {
      onTierDowngrade(downgraded);
    }

    const aspect = size.width / Math.max(1, size.height);
    const targetZ = resolveCompareCameraDistance(leftModel, rightModel, aspect, isCompactViewport);
    SCRATCH_CAM_POS.set(0, 0.04, targetZ);
    camera.position.lerp(SCRATCH_CAM_POS, 0.12);

    if (leftSlotRef.current) {
      leftSlotRef.current.rotation.y += (leftRotRef.current.y - leftSlotRef.current.rotation.y) * 0.22;
      leftSlotRef.current.rotation.x += (leftRotRef.current.x - leftSlotRef.current.rotation.x) * 0.22;
    }
    if (rightSlotRef.current) {
      rightSlotRef.current.rotation.y += (rightRotRef.current.y - rightSlotRef.current.rotation.y) * 0.22;
      rightSlotRef.current.rotation.x += (rightRotRef.current.x - rightSlotRef.current.rotation.x) * 0.22;
    }

    if (leftModel.isFoldable) {
      applyDuoFoldAngle(leftGroup, transient3DState.compareDuoFoldAngles[0]);
    }
    if (rightModel.isFoldable) {
      applyDuoFoldAngle(rightGroup, transient3DState.compareDuoFoldAngles[1]);
    }
  });

  return (
    <>
      <StudioLighting
        floorTintHex={palette.floorTintHex}
        isLightBackground={palette.isLightBackground}
        budget={budget}
        showFloor={!isCompactViewport}
        shadowPositions={shadowPositions}
      />

      <group ref={leftSlotRef} position={slotOffsets.left} name="compare-left-slot">
        <primitive object={leftGroup} />
      </group>

      <group ref={rightSlotRef} position={slotOffsets.right} name="compare-right-slot">
        <primitive object={rightGroup} />
      </group>
    </>
  );
}

/**
 * STRICTLY 1 `<Canvas>` + 1 fixed camera showing both devices side-by-side at
 * exact real-world scale (`MM_TO_UNIT = 0.01`).
 * NO OrbitControls — left/right (or top/bottom on compact) halves rotate independently.
 */
export default function CompareStage3D({
  leftModel,
  leftColor,
  rightModel,
  rightColor,
  isCompactViewport = false,
}: CompareStage3DProps) {
  const [budget, setBudget] = useState<QualityTierBudget>(() => detectAdaptiveGpuTier());
  const [qualityCtrl] = useState(
    () =>
      new AdaptiveQualityController(budget.tier, {
        idleSleepMs: IDLE_SLEEP_MS,
      })
  );
  const [frameloopMode, setFrameloopMode] = useState<'always' | 'demand'>('always');
  const sleepTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const compareResetNonce = useShowcaseStore((s) => s.compareResetNonce);
  const prevResetNonceRef = useRef(compareResetNonce);

  const leftRotRef = useRef({ x: 0, y: 0.14 });
  const rightRotRef = useRef({ x: 0, y: -0.14 });
  const dragRef = useRef<{
    slot: 0 | 1 | null;
    startX: number;
    startY: number;
    baseRotX: number;
    baseRotY: number;
  }>({
    slot: null,
    startX: 0,
    startY: 0,
    baseRotX: 0,
    baseRotY: 0,
  });

  const scheduleSleepCheck = useCallback(() => {
    if (sleepTimerRef.current) clearTimeout(sleepTimerRef.current);
    const check = () => {
      if (dragRef.current.slot !== null) {
        sleepTimerRef.current = setTimeout(check, IDLE_SLEEP_MS + 100);
        return;
      }
      if (qualityCtrl.shouldSleepFrameloop(Date.now(), false)) {
        setFrameloopMode('demand');
      }
    };
    sleepTimerRef.current = setTimeout(check, IDLE_SLEEP_MS + 100);
  }, [qualityCtrl]);

  const wakeFrameloop = useCallback(() => {
    qualityCtrl.markInteractionActive();
    setFrameloopMode((prev) => (prev === 'always' ? prev : 'always'));
    scheduleSleepCheck();
  }, [qualityCtrl, scheduleSleepCheck]);

  useEffect(() => {
    if (compareResetNonce !== prevResetNonceRef.current) {
      prevResetNonceRef.current = compareResetNonce;
      leftRotRef.current = { x: 0, y: 0.14 };
      rightRotRef.current = { x: 0, y: -0.14 };
      wakeFrameloop();
    }
  }, [compareResetNonce, wakeFrameloop]);

  useEffect(() => {
    qualityCtrl.markInteractionActive();
    scheduleSleepCheck();
    return () => {
      if (sleepTimerRef.current) clearTimeout(sleepTimerRef.current);
    };
  }, [qualityCtrl, scheduleSleepCheck]);

  useEffect(() => {
    const unsub = useShowcaseStore.subscribe(() => {
      wakeFrameloop();
    });
    return unsub;
  }, [wakeFrameloop]);

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      wakeFrameloop();
      const rect = e.currentTarget.getBoundingClientRect();
      const slot: 0 | 1 = isCompactViewport
        ? e.clientY - rect.top < rect.height * 0.5
          ? 0
          : 1
        : e.clientX - rect.left < rect.width * 0.5
          ? 0
          : 1;

      const rot = slot === 0 ? leftRotRef.current : rightRotRef.current;
      dragRef.current = {
        slot,
        startX: e.clientX,
        startY: e.clientY,
        baseRotX: rot.x,
        baseRotY: rot.y,
      };
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore capture errors on synthetic events
      }
    },
    [isCompactViewport, wakeFrameloop]
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const drag = dragRef.current;
      if (drag.slot === null) return;
      wakeFrameloop();
      const dx = e.clientX - drag.startX;
      const dy = e.clientY - drag.startY;
      const target = drag.slot === 0 ? leftRotRef.current : rightRotRef.current;
      target.y = drag.baseRotY + dx * 0.01;
      target.x = THREE.MathUtils.clamp(drag.baseRotX + dy * 0.006, -0.75, 0.75);
    },
    [wakeFrameloop]
  );

  const handlePointerUp = useCallback(() => {
    dragRef.current.slot = null;
  }, []);

  const initialZ = resolveCompareCameraDistance(
    leftModel,
    rightModel,
    isCompactViewport ? 0.6 : 1.7,
    isCompactViewport
  );

  return (
    <div
      className="relative h-full w-full cursor-grab select-none active:cursor-grabbing"
      style={{ touchAction: 'none' }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      data-compare-canvas="single"
      data-gpu-tier={budget.tier}
    >
      <Canvas
        resize={{ scroll: false, debounce: 0, offsetSize: true }}
        frameloop={frameloopMode}
        dpr={budget.dprRange}
        camera={{ fov: STAGE_CAMERA_FOV, near: 0.1, far: 45, position: [0, 0.04, initialZ] }}
        gl={{
          antialias: budget.tier !== 'low',
          alpha: true,
          powerPreference: budget.tier === 'low' ? 'low-power' : 'high-performance',
        }}
      >
        <CompareScene
          leftModel={leftModel}
          leftColor={leftColor}
          rightModel={rightModel}
          rightColor={rightColor}
          isCompactViewport={isCompactViewport}
          budget={budget}
          qualityCtrl={qualityCtrl}
          onTierDowngrade={setBudget}
          onWake={wakeFrameloop}
          leftRotRef={leftRotRef}
          rightRotRef={rightRotRef}
        />
      </Canvas>
    </div>
  );
}
