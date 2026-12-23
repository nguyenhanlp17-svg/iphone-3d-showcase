'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { Html, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import type {
  IPhoneColorVariant,
  IPhoneModelSpec,
  TeardownComponentCategory,
} from '@/types/iphone';
import { resolveStageThemeForColor } from '@/lib/contrastPalette';
import { useTranslation } from '@/i18n/useTranslation';
import { tactileAudio } from '@/audio/tactileAudio';
import { transient3DState, useShowcaseStore } from '@/store/useShowcaseStore';
import { buildIphoneExteriorGroup, updateExteriorColorFinish } from './chassisBuilder';
import {
  DETAIL_DEFAULT_CAM_POS,
  DETAIL_TEARDOWN_CAM_POS,
  DETAIL_TEARDOWN_DUO_CAM_POS,
  IDLE_SLEEP_MS,
  STAGE_CAMERA_FOV,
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
import { applyExplodeProgress, buildTeardownAssemblies } from './teardownBuilder';

export interface DetailStage3DProps {
  model: IPhoneModelSpec;
  color: IPhoneColorVariant;
}

const SCRATCH_CAM_GOAL = new THREE.Vector3();
const SCRATCH_TARGET_GOAL = new THREE.Vector3(0, 0, 0);
const SCRATCH_SPHERICAL_CUR = new THREE.Spherical();
const SCRATCH_SPHERICAL_GOAL = new THREE.Spherical();
const SCRATCH_CAM_OFFSET = new THREE.Vector3();

interface DetailSceneProps {
  model: IPhoneModelSpec;
  color: IPhoneColorVariant;
  budget: QualityTierBudget;
  qualityCtrl: AdaptiveQualityController;
  onTierDowngrade: (next: QualityTierBudget) => void;
  onWake: () => void;
  animGoalActiveRef: React.MutableRefObject<boolean>;
}

function DetailScene({
  model,
  color,
  budget,
  qualityCtrl,
  onTierDowngrade,
  onWake,
  animGoalActiveRef,
}: DetailSceneProps) {
  const { gl, scene, camera, invalidate } = useThree();
  const { localize } = useTranslation();

  const detailTab = useShowcaseStore((s) => s.detailTab);
  const detailResetNonce = useShowcaseStore((s) => s.detailResetNonce);
  const selectedComponentId = useShowcaseStore((s) => s.selectedComponentId);
  const hoveredComponentId = useShowcaseStore((s) => s.hoveredComponentId);
  const selectTeardownComponent = useShowcaseStore((s) => s.selectTeardownComponent);
  const setHoveredComponentId = useShowcaseStore((s) => s.setHoveredComponentId);

  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const desiredCamPosRef = useRef(
    new THREE.Vector3(
      DETAIL_DEFAULT_CAM_POS[0],
      DETAIL_DEFAULT_CAM_POS[1],
      DETAIL_DEFAULT_CAM_POS[2]
    )
  );
  const [hoverBadgePos, setHoverBadgePos] = useState<[number, number, number] | null>(null);

  const palette = useMemo(() => resolveStageThemeForColor(color), [color]);

  // Compile shaders once on mount and keep buffer synced to unscaled parent layout size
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

  // Exterior group built once per model (color finish updates in-place!)
  const exteriorGroup = useMemo(() => {
    return buildIphoneExteriorGroup(model, color, budget, sharedGeometryCache);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [model.id, budget.tier]);

  useEffect(() => {
    updateExteriorColorFinish(exteriorGroup, color, model, budget, sharedGeometryCache);
    onWake();
  }, [exteriorGroup, color, model, budget, onWake]);

  useEffect(() => {
    const abortGlb = mountOptionalGlbIntoContainer(model, exteriorGroup, () => {
      invalidate();
      onWake();
    });
    return () => {
      abortGlb();
      disposeObject3DTree(exteriorGroup, { respectCacheFlags: true });
    };
  }, [model, exteriorGroup, invalidate, onWake]);

  // Teardown group lazy-built ONLY when detailTab === 'teardown'
  const teardownGroup = useMemo(() => {
    if (detailTab !== 'teardown') return null;
    return buildTeardownAssemblies(model, budget, color);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [detailTab, model.id, budget.tier]);

  useEffect(() => {
    return () => {
      if (teardownGroup) {
        disposeObject3DTree(teardownGroup, { respectCacheFlags: true });
      }
    };
  }, [teardownGroup]);

  // Trigger clean camera transitions on tab switch or explicit Reset View button
  useEffect(() => {
    const camGoal =
      detailTab === 'teardown'
        ? model.isFoldable
          ? DETAIL_TEARDOWN_DUO_CAM_POS
          : DETAIL_TEARDOWN_CAM_POS
        : DETAIL_DEFAULT_CAM_POS;
    desiredCamPosRef.current.set(camGoal[0], camGoal[1], camGoal[2]);
    animGoalActiveRef.current = true;
    onWake();
  }, [detailTab, detailResetNonce, model.id, model.isFoldable, onWake, animGoalActiveRef]);

  // Clear hovered component when leaving teardown mode
  useEffect(() => {
    if (detailTab !== 'teardown' && hoveredComponentId !== null) {
      setHoveredComponentId(null);
    }
  }, [detailTab, hoveredComponentId, setHoveredComponentId]);

  const handleTeardownPointerMove = useCallback(
    (e: ThreeEvent<PointerEvent>) => {
      if (detailTab !== 'teardown') return;
      e.stopPropagation();
      const compId = e.object.userData?.componentId as TeardownComponentCategory | undefined;
      if (compId) {
        if (hoveredComponentId !== compId) {
          setHoveredComponentId(compId);
          tactileAudio.playHoverRise();
        }
        setHoverBadgePos([e.point.x, e.point.y + 0.14, e.point.z]);
        onWake();
      }
    },
    [detailTab, hoveredComponentId, setHoveredComponentId, onWake]
  );

  const handleTeardownPointerOut = useCallback(() => {
    if (detailTab !== 'teardown') return;
    setHoveredComponentId(null);
    setHoverBadgePos(null);
    onWake();
  }, [detailTab, setHoveredComponentId, onWake]);

  const handleTeardownClick = useCallback(
    (e: ThreeEvent<MouseEvent>) => {
      if (detailTab !== 'teardown') return;
      e.stopPropagation();
      const compId = e.object.userData?.componentId as TeardownComponentCategory | undefined;
      if (compId) {
        tactileAudio.playSelectClick();
        selectTeardownComponent(compId);
        onWake();
      }
    },
    [detailTab, selectTeardownComponent, onWake]
  );

  const hoveredSpec = useMemo(() => {
    if (!hoveredComponentId) return null;
    return model.teardownComponents.find((c) => c.id === hoveredComponentId) ?? null;
  }, [model, hoveredComponentId]);

  const shadowPositions = useMemo<[number, number, number][]>(() => [[0, 0, 0]], []);

  // Zero-allocation frame loop
  useFrame((_state, delta) => {
    const downgraded = qualityCtrl.recordFrameDelta(delta * 1000);
    if (downgraded) {
      onTierDowngrade(downgraded);
    }

    // One-shot smooth spherical orbit glide for Reset View / Exterior <-> Teardown switch
    // Orbits around the device (shortest azimuth arc) so rear (-Z) -> 3/4 (+X,+Z) never
    // slices through the side profile or origin. Stops on arrival or user drag.
    if (animGoalActiveRef.current) {
      SCRATCH_CAM_GOAL.copy(desiredCamPosRef.current);
      const pivot = controlsRef.current ? controlsRef.current.target : SCRATCH_TARGET_GOAL;
      const glideAlpha = 1 - Math.exp(-Math.min(delta, 0.05) * 9.0);
      if (controlsRef.current) {
        controlsRef.current.target.lerp(SCRATCH_TARGET_GOAL, glideAlpha);
      }

      SCRATCH_CAM_OFFSET.copy(camera.position).sub(pivot);
      SCRATCH_SPHERICAL_CUR.setFromVector3(SCRATCH_CAM_OFFSET);
      SCRATCH_CAM_OFFSET.copy(SCRATCH_CAM_GOAL).sub(SCRATCH_TARGET_GOAL);
      SCRATCH_SPHERICAL_GOAL.setFromVector3(SCRATCH_CAM_OFFSET);

      let deltaTheta = SCRATCH_SPHERICAL_GOAL.theta - SCRATCH_SPHERICAL_CUR.theta;
      if (deltaTheta > Math.PI) deltaTheta -= Math.PI * 2;
      else if (deltaTheta < -Math.PI) deltaTheta += Math.PI * 2;

      SCRATCH_SPHERICAL_CUR.theta += deltaTheta * glideAlpha;
      SCRATCH_SPHERICAL_CUR.phi += (SCRATCH_SPHERICAL_GOAL.phi - SCRATCH_SPHERICAL_CUR.phi) * glideAlpha;
      SCRATCH_SPHERICAL_CUR.radius +=
        (SCRATCH_SPHERICAL_GOAL.radius - SCRATCH_SPHERICAL_CUR.radius) * glideAlpha;

      SCRATCH_CAM_OFFSET.setFromSpherical(SCRATCH_SPHERICAL_CUR);
      camera.position.copy(pivot).add(SCRATCH_CAM_OFFSET);
      if (controlsRef.current) {
        controlsRef.current.update();
      }
      if (camera.position.distanceTo(SCRATCH_CAM_GOAL) < 0.015) {
        camera.position.copy(SCRATCH_CAM_GOAL);
        if (controlsRef.current) {
          controlsRef.current.target.copy(SCRATCH_TARGET_GOAL);
          controlsRef.current.update();
        }
        animGoalActiveRef.current = false;
      }
    }

    if (detailTab === 'exterior' && model.isFoldable) {
      applyDuoFoldAngle(exteriorGroup, transient3DState.duoFoldAngle);
    }

    if (detailTab === 'teardown' && teardownGroup) {
      applyExplodeProgress(
        teardownGroup,
        transient3DState.explodeProgress,
        selectedComponentId,
        hoveredComponentId
      );
    }
  });

  return (
    <>
      <StudioLighting
        floorTintHex={palette.floorTintHex}
        isLightBackground={palette.isLightBackground}
        budget={budget}
        showFloor={detailTab === 'exterior'}
        shadowPositions={detailTab === 'exterior' ? shadowPositions : undefined}
      />

      {/* Subtle neutral fill boost while inspecting exploded internal teardown layers */}
      {detailTab === 'teardown' && (
        <>
          <directionalLight position={[4.5, 2.2, 5.2]} intensity={1.35} color="#f6f9ff" />
          <directionalLight position={[-3.2, -1.6, 4.0]} intensity={0.75} color="#dce6f7" />
          <ambientLight intensity={0.28} color="#eef3fa" />
        </>
      )}

      {/* Single OrbitControls — persists release angle with NO auto-reset */}
      <OrbitControls
        ref={controlsRef}
        makeDefault
        enableDamping
        dampingFactor={0.075}
        enablePan={false}
        minDistance={1.85}
        maxDistance={6.6}
        onStart={() => {
          animGoalActiveRef.current = false;
          onWake();
        }}
        onChange={onWake}
      />

      {detailTab === 'exterior' && <primitive object={exteriorGroup} />}

      {detailTab === 'teardown' && teardownGroup && (
        <group
          onPointerMove={handleTeardownPointerMove}
          onPointerOut={handleTeardownPointerOut}
          onClick={handleTeardownClick}
        >
          <primitive object={teardownGroup} />

          {/* Subtle hover micro-label badge (NO permanent side list!) */}
          {hoveredSpec && hoverBadgePos && (
            <Html position={hoverBadgePos} center style={{ pointerEvents: 'none' }}>
              <div
                style={{
                  padding: '3px 9px',
                  borderRadius: '999px',
                  fontSize: '11px',
                  fontWeight: 500,
                  whiteSpace: 'nowrap',
                  color: palette.isLightBackground ? '#14171c' : '#f5f5f7',
                  background: palette.isLightBackground
                    ? 'rgba(255, 255, 255, 0.9)'
                    : 'rgba(18, 20, 26, 0.9)',
                  border: palette.isLightBackground
                    ? '1px solid rgba(20, 23, 28, 0.16)'
                    : '1px solid rgba(255, 255, 255, 0.18)',
                  boxShadow: '0 4px 14px rgba(0,0,0,0.22)',
                }}
              >
                {localize(hoveredSpec.shortLabel)}
              </div>
            </Html>
          )}
        </group>
      )}
    </>
  );
}

export default function DetailStage3D({ model, color }: DetailStage3DProps) {
  const [budget, setBudget] = useState<QualityTierBudget>(() => detectAdaptiveGpuTier());
  const [qualityCtrl] = useState(
    () =>
      new AdaptiveQualityController(budget.tier, {
        idleSleepMs: IDLE_SLEEP_MS,
      })
  );
  const [frameloopMode, setFrameloopMode] = useState<'always' | 'demand'>('always');
  const sleepTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const animGoalActiveRef = useRef(false);

  const scheduleSleepCheck = useCallback(() => {
    if (sleepTimerRef.current) clearTimeout(sleepTimerRef.current);
    const check = () => {
      if (animGoalActiveRef.current) {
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
    qualityCtrl.markInteractionActive();
    scheduleSleepCheck();
    return () => {
      if (sleepTimerRef.current) clearTimeout(sleepTimerRef.current);
    };
  }, [qualityCtrl, scheduleSleepCheck]);

  // Wake canvas immediately whenever sliders mutate store or color changes
  useEffect(() => {
    const unsub = useShowcaseStore.subscribe(() => {
      wakeFrameloop();
    });
    return unsub;
  }, [wakeFrameloop]);

  return (
    <div
      className="relative h-full w-full select-none"
      onPointerDown={wakeFrameloop}
      onPointerMove={wakeFrameloop}
      onWheel={wakeFrameloop}
      data-gpu-tier={budget.tier}
    >
      <Canvas
        resize={{ scroll: false, debounce: 0, offsetSize: true }}
        frameloop={frameloopMode}
        dpr={budget.dprRange}
        camera={{
          fov: STAGE_CAMERA_FOV,
          near: 0.1,
          far: 40,
          position: [
            DETAIL_DEFAULT_CAM_POS[0],
            DETAIL_DEFAULT_CAM_POS[1],
            DETAIL_DEFAULT_CAM_POS[2],
          ],
        }}
        gl={{
          antialias: budget.tier !== 'low',
          alpha: true,
          powerPreference: budget.tier === 'low' ? 'low-power' : 'high-performance',
        }}
      >
        <DetailScene
          model={model}
          color={color}
          budget={budget}
          qualityCtrl={qualityCtrl}
          onTierDowngrade={setBudget}
          onWake={wakeFrameloop}
          animGoalActiveRef={animGoalActiveRef}
        />
      </Canvas>
    </div>
  );
}
