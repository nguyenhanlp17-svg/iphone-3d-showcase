'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { IPHONE_CATALOG, getHeroColor } from '@/data/iphones';
import type { IPhoneModelSpec } from '@/types/iphone';
import { resolveStageThemeForColor } from '@/lib/contrastPalette';
import { createTapVsDragDetector } from '@/lib/pointerGuard';
import { tactileAudio } from '@/audio/tactileAudio';
import { transient3DState, useShowcaseStore } from '@/store/useShowcaseStore';
import { buildIphoneExteriorGroup } from './chassisBuilder';
import {
  DUO_LINEUP_FOLD_DEG,
  HOVER_RISE_Y,
  IDLE_SLEEP_MS,
  MAX_CACHED_MODELS,
  STAGE_CAMERA_FOV,
  buildLineupCumulativePositions,
  resolveLineupCameraDistance,
  sampleCumulativePosition,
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

export interface LineupStage3DProps {
  isTouchDevice?: boolean;
  containerAspect?: number;
}

const CUMULATIVE_POSITIONS = buildLineupCumulativePositions(IPHONE_CATALOG);
const SCRATCH_CAM_TARGET_POS = new THREE.Vector3();

interface PhoneSlotItemProps {
  model: IPhoneModelSpec;
  slotIndex: number;
  isCenter: boolean;
  budget: QualityTierBudget;
  onRegisterSlot: (slotIndex: number, group: THREE.Group | null) => void;
  onHoverStart: (slotIndex: number) => void;
  onHoverEnd: (slotIndex: number) => void;
  isHovered: boolean;
  isLightBackground: boolean;
  onPointerDownCenter: (slotIndex: number, clientX: number, clientY: number) => void;
  onGlbLoaded: () => void;
}

const PhoneSlotItem = React.memo(function PhoneSlotItem({
  model,
  slotIndex,
  isCenter,
  budget,
  onRegisterSlot,
  onHoverStart,
  onHoverEnd,
  isHovered,
  isLightBackground,
  onPointerDownCenter,
  onGlbLoaded,
}: PhoneSlotItemProps) {
  const outerRef = useRef<THREE.Group>(null);
  const heroColor = useMemo(() => getHeroColor(model), [model]);

  const phoneGroup = useMemo(() => {
    const g = buildIphoneExteriorGroup(model, heroColor, budget, sharedGeometryCache);
    if (model.isFoldable) {
      applyDuoFoldAngle(g, DUO_LINEUP_FOLD_DEG);
    }
    return g;
  }, [model, heroColor, budget]);

  useEffect(() => {
    const outer = outerRef.current;
    onRegisterSlot(slotIndex, outer);
    const abortGlb = mountOptionalGlbIntoContainer(model, phoneGroup, onGlbLoaded);
    return () => {
      abortGlb();
      onRegisterSlot(slotIndex, null);
      disposeObject3DTree(phoneGroup, { respectCacheFlags: true });
    };
  }, [slotIndex, model, phoneGroup, onRegisterSlot, onGlbLoaded]);

  return (
    <group
      ref={outerRef}
      name={`lineup-slot-${model.id}`}
      onPointerOver={(e) => {
        e.stopPropagation();
        onHoverStart(slotIndex);
      }}
      onPointerOut={(e) => {
        e.stopPropagation();
        onHoverEnd(slotIndex);
      }}
      onPointerDown={(e) => {
        e.stopPropagation();
        onPointerDownCenter(slotIndex, e.clientX, e.clientY);
      }}
    >
      <primitive object={phoneGroup} />

      {/* Micro floating label ONLY on non-center phones while hovered */}
      {!isCenter && isHovered && (
        <Html
          center
          position={[0, (model.dimensions.heightMm * 0.01) * 0.5 + 0.24, 0]}
          style={{ pointerEvents: 'none', userSelect: 'none' }}
        >
          <div
            style={{
              padding: '3px 10px',
              borderRadius: '999px',
              fontSize: '11px',
              fontWeight: 500,
              letterSpacing: '0.01em',
              whiteSpace: 'nowrap',
              color: isLightBackground ? '#14171c' : '#f5f5f7',
              background: isLightBackground
                ? 'rgba(255, 255, 255, 0.88)'
                : 'rgba(22, 24, 30, 0.86)',
              border: isLightBackground
                ? '1px solid rgba(20, 23, 28, 0.14)'
                : '1px solid rgba(255, 255, 255, 0.16)',
              boxShadow: '0 4px 16px rgba(0,0,0,0.18)',
            }}
          >
            {model.name}
          </div>
        </Html>
      )}
    </group>
  );
});

interface LineupSceneProps {
  budget: QualityTierBudget;
  containerAspect: number;
  qualityCtrl: AdaptiveQualityController;
  onTierDowngrade: (next: QualityTierBudget) => void;
  onWake: () => void;
  scrollStateRef: React.MutableRefObject<{
    currentIndex: number;
    targetIndex: number;
    velocity: number;
    isDraggingCenter: boolean;
    dragStartX: number;
    dragStartY: number;
    dragRotY: number;
    dragRotX: number;
    dragBaseRotY: number;
    dragBaseRotX: number;
    hoveredIndex: number | null;
    lastTickIndex: number;
    pointerNormX: number;
    pointerNormY: number;
  }>;
  onOpenDetail: (modelId: string) => void;
  onCommitActiveIndex: (index: number) => void;
}

function LineupScene({
  budget,
  containerAspect,
  qualityCtrl,
  onTierDowngrade,
  onWake,
  scrollStateRef,
  onOpenDetail,
  onCommitActiveIndex,
}: LineupSceneProps) {
  const { gl, scene, camera, size, invalidate } = useThree();
  const activeIndex = useShowcaseStore((s) => s.activeIndex);
  const hoveredLineupIndex = useShowcaseStore((s) => s.hoveredLineupIndex);
  const setHoveredLineupIndex = useShowcaseStore((s) => s.setHoveredLineupIndex);

  const slotRefs = useRef<Map<number, THREE.Group>>(new Map());
  const lineupGroupRef = useRef<THREE.Group>(null);
  const tapGuardRef = useRef(createTapVsDragDetector());
  const pressedSlotRef = useRef<number | null>(null);

  const activeModel = IPHONE_CATALOG[activeIndex] ?? IPHONE_CATALOG[0];
  const heroColor = useMemo(() => getHeroColor(activeModel), [activeModel]);
  const palette = useMemo(() => resolveStageThemeForColor(heroColor), [heroColor]);

  // Compile shaders once on boot and keep buffer synced to unscaled parent layout size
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

  // Sync external store jumps (e.g. bottom strip click / arrow keys / URL hydration)
  useEffect(() => {
    const st = scrollStateRef.current;
    st.targetIndex = activeIndex;
    st.lastTickIndex = activeIndex;
    sharedGeometryCache.scheduleNeighborWallpaperPrebake(IPHONE_CATALOG, activeIndex, budget);
    sharedGeometryCache.evictOutsideLruWindow(activeIndex, MAX_CACHED_MODELS);
    onWake();
  }, [activeIndex, budget, scrollStateRef, onWake]);

  const registerSlot = useCallback((idx: number, group: THREE.Group | null) => {
    if (group) {
      slotRefs.current.set(idx, group);
    } else {
      slotRefs.current.delete(idx);
    }
  }, []);

  const handleHoverStart = useCallback(
    (idx: number) => {
      if (scrollStateRef.current.hoveredIndex !== idx) {
        scrollStateRef.current.hoveredIndex = idx;
        setHoveredLineupIndex(idx);
        tactileAudio.playHoverRise();
        onWake();
      }
    },
    [scrollStateRef, setHoveredLineupIndex, onWake]
  );

  const handleHoverEnd = useCallback(
    (idx: number) => {
      if (scrollStateRef.current.hoveredIndex === idx) {
        scrollStateRef.current.hoveredIndex = null;
        setHoveredLineupIndex(null);
        onWake();
      }
    },
    [scrollStateRef, setHoveredLineupIndex, onWake]
  );

  const handlePointerDownSlot = useCallback(
    (slotIndex: number, clientX: number, clientY: number) => {
      useShowcaseStore.getState().markLineupInteracted();
      const st = scrollStateRef.current;
      pressedSlotRef.current = slotIndex;
      tapGuardRef.current.onPointerDown(clientX, clientY, performance.now());
      onWake();
      if (slotIndex === activeIndex) {
        st.isDraggingCenter = true;
        st.dragStartX = clientX;
        st.dragStartY = clientY;
        st.dragBaseRotY = st.dragRotY;
        st.dragBaseRotX = st.dragRotX;
      }
    },
    [activeIndex, scrollStateRef, onWake]
  );

  // Global pointer move / up listeners for silky center drag-rotate and tap detection
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const st = scrollStateRef.current;
      if (pressedSlotRef.current === null) return;
      tapGuardRef.current.onPointerMove(e.clientX, e.clientY);
      if (st.isDraggingCenter) {
        const dx = e.clientX - st.dragStartX;
        const dy = e.clientY - st.dragStartY;
        st.dragRotY = st.dragBaseRotY + dx * 0.0085;
        st.dragRotX = THREE.MathUtils.clamp(st.dragBaseRotX + dy * 0.0045, -0.55, 0.55);
        onWake();
      }
    };

    const onUp = (e: PointerEvent) => {
      const st = scrollStateRef.current;
      const slotIdx = pressedSlotRef.current;
      if (slotIdx === null) return;
      const outcome = tapGuardRef.current.onPointerUp(e.clientX, e.clientY, performance.now());
      pressedSlotRef.current = null;
      st.isDraggingCenter = false;

      if (outcome === 'tap') {
        const targetModel = IPHONE_CATALOG[slotIdx];
        if (targetModel) {
          if (slotIdx === activeIndex) {
            tactileAudio.playSelectClick();
            onOpenDetail(targetModel.id);
          } else {
            tactileAudio.playTick();
            st.targetIndex = slotIdx;
            onCommitActiveIndex(slotIdx);
          }
        }
      }
      onWake();
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [activeIndex, scrollStateRef, onOpenDetail, onCommitActiveIndex, onWake]);

  // Compute virtualized visible window around activeIndex (max 5 low / 7 med-high)
  const visibleIndices = useMemo(() => {
    const r = budget.windowRadius;
    const min = Math.max(0, activeIndex - r);
    const max = Math.min(IPHONE_CATALOG.length - 1, activeIndex + r);
    const indices: number[] = [];
    for (let i = min; i <= max; i++) {
      indices.push(i);
    }
    return indices;
  }, [activeIndex, budget.windowRadius]);

  // Shadow contact anchors for center and immediate neighbors
  const shadowPositions = useMemo(() => {
    const arr: [number, number, number][] = [];
    const focusX = sampleCumulativePosition(CUMULATIVE_POSITIONS, activeIndex);
    for (let i = Math.max(0, activeIndex - 2); i <= Math.min(IPHONE_CATALOG.length - 1, activeIndex + 2); i++) {
      arr.push([CUMULATIVE_POSITIONS[i] - focusX, 0, -Math.abs(i - activeIndex) * 0.45]);
    }
    return arr;
  }, [activeIndex]);

  // Zero-allocation frame loop
  useFrame((_state, delta) => {
    const dt = Math.min(delta, 0.05);
    const downgraded = qualityCtrl.recordFrameDelta(delta * 1000);
    if (downgraded) {
      onTierDowngrade(downgraded);
    }

    const st = scrollStateRef.current;

    // Smooth responsive camera Z adjustment based on live container aspect ratio
    const liveAspect = containerAspect > 0 ? containerAspect : size.width / Math.max(1, size.height);
    const targetCamZ = resolveLineupCameraDistance(liveAspect);
    SCRATCH_CAM_TARGET_POS.set(0, 0.08, targetCamZ);
    camera.position.lerp(SCRATCH_CAM_TARGET_POS, 0.14);

    // Smooth inertial lineup scroll
    const lerpFactor = 1 - Math.exp(-dt * 9.5);
    st.currentIndex += (st.targetIndex - st.currentIndex) * lerpFactor;
    if (Math.abs(st.targetIndex - st.currentIndex) < 0.0008) {
      st.currentIndex = st.targetIndex;
    }
    transient3DState.wheelProgress = st.currentIndex;

    // Subtle mouse parallax group tilt (disabled on low tier)
    if (lineupGroupRef.current) {
      const targetParallaxY = budget.tier === 'low' ? 0 : st.pointerNormX * 0.032;
      const targetParallaxX = budget.tier === 'low' ? 0 : -st.pointerNormY * 0.018;
      lineupGroupRef.current.rotation.y +=
        (targetParallaxY - lineupGroupRef.current.rotation.y) * Math.min(1, dt * 6);
      lineupGroupRef.current.rotation.x +=
        (targetParallaxX - lineupGroupRef.current.rotation.x) * Math.min(1, dt * 6);
    }

    const focusX = sampleCumulativePosition(CUMULATIVE_POSITIONS, st.currentIndex);

    // Update each mounted slot transform directly (zero React re-renders)
    slotRefs.current.forEach((group, idx) => {
      const dist = idx - st.currentIndex;
      const absDist = Math.abs(dist);
      const x = CUMULATIVE_POSITIONS[idx] - focusX;
      const z = -Math.min(1.85, absDist * 0.46);
      const isHovered = st.hoveredIndex === idx;
      const targetY = (isHovered ? HOVER_RISE_Y : 0) - Math.min(0.06, absDist * 0.015);
      const targetScale = idx === activeIndex ? 1.0 : Math.max(0.84, 0.96 - absDist * 0.045);

      group.position.x = x;
      group.position.y += (targetY - group.position.y) * Math.min(1, dt * 13);
      group.position.z = z;

      const s = group.scale.x + (targetScale - group.scale.x) * Math.min(1, dt * 12);
      group.scale.set(s, s, s);

      if (idx === activeIndex) {
        if (st.isDraggingCenter) {
          group.rotation.y += (st.dragRotY - group.rotation.y) * 0.35;
          group.rotation.x += (st.dragRotX - group.rotation.x) * 0.35;
        } else {
          // Persist user rotation while staying on the same center phone
          group.rotation.y += (st.dragRotY - group.rotation.y) * 0.2;
          group.rotation.x += (st.dragRotX - group.rotation.x) * 0.2;
        }
      } else {
        // Deeper flanking yaw to reveal side rails & camera modules clearly
        const sideYaw = dist < 0 ? 0.28 : -0.28;
        group.rotation.y += (sideYaw - group.rotation.y) * Math.min(1, dt * 8);
        group.rotation.x += (0 - group.rotation.x) * Math.min(1, dt * 8);
      }
    });
  });

  return (
    <>
      <StudioLighting
        floorTintHex={palette.floorTintHex}
        isLightBackground={palette.isLightBackground}
        budget={budget}
        showFloor
        shadowPositions={shadowPositions}
      />

      <group ref={lineupGroupRef} name="lineup-parallax-group">
        {visibleIndices.map((idx) => {
          const model = IPHONE_CATALOG[idx];
          return (
            <PhoneSlotItem
              key={model.id}
              model={model}
              slotIndex={idx}
              isCenter={idx === activeIndex}
              isHovered={hoveredLineupIndex === idx}
              isLightBackground={palette.isLightBackground}
              budget={budget}
              onRegisterSlot={registerSlot}
              onHoverStart={handleHoverStart}
              onHoverEnd={handleHoverEnd}
              onPointerDownCenter={handlePointerDownSlot}
              onGlbLoaded={onWake}
            />
          );
        })}
      </group>
    </>
  );
}

export default function LineupStage3D({
  isTouchDevice = false,
  containerAspect = 1.6,
}: LineupStage3DProps) {
  const activeIndex = useShowcaseStore((s) => s.activeIndex);
  const setActiveIndex = useShowcaseStore((s) => s.setActiveIndex);
  const openDetailForModel = useShowcaseStore((s) => s.openDetailForModel);

  const [budget, setBudget] = useState<QualityTierBudget>(() => detectAdaptiveGpuTier());
  const [qualityCtrl] = useState(
    () =>
      new AdaptiveQualityController(budget.tier, {
        idleSleepMs: IDLE_SLEEP_MS,
      })
  );
  const [frameloopMode, setFrameloopMode] = useState<'always' | 'demand'>('always');
  const sleepTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const wheelSnapTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const scrollStateRef = useRef({
    currentIndex: activeIndex,
    targetIndex: activeIndex,
    velocity: 0,
    isDraggingCenter: false,
    dragStartX: 0,
    dragStartY: 0,
    dragRotY: 0,
    dragRotX: 0,
    dragBaseRotY: 0,
    dragBaseRotX: 0,
    hoveredIndex: null as number | null,
    lastTickIndex: activeIndex,
    pointerNormX: 0,
    pointerNormY: 0,
  });

  // Reset center drag rotation cleanly whenever activeIndex changes
  const prevActiveRef = useRef(activeIndex);
  useEffect(() => {
    if (prevActiveRef.current !== activeIndex) {
      prevActiveRef.current = activeIndex;
      const st = scrollStateRef.current;
      st.dragRotY = 0;
      st.dragRotX = 0;
      st.dragBaseRotY = 0;
      st.dragBaseRotX = 0;
      st.isDraggingCenter = false;
    }
  }, [activeIndex]);

  const scheduleSleepCheck = useCallback(() => {
    if (sleepTimerRef.current) {
      clearTimeout(sleepTimerRef.current);
    }
    const check = () => {
      const st = scrollStateRef.current;
      const isAnimating =
        Math.abs(st.targetIndex - st.currentIndex) >= 0.002 || st.isDraggingCenter;
      if (isAnimating) {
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
      if (sleepTimerRef.current) {
        clearTimeout(sleepTimerRef.current);
      }
      if (wheelSnapTimerRef.current) {
        clearTimeout(wheelSnapTimerRef.current);
      }
    };
  }, [qualityCtrl, scheduleSleepCheck]);

  // Wheel inertia + snap (Desktop)
  const handleWheel = useCallback(
    (e: React.WheelEvent<HTMLDivElement>) => {
      useShowcaseStore.getState().markLineupInteracted();
      wakeFrameloop();
      const rawDelta = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      if (Math.abs(rawDelta) < 1) return;

      const st = scrollStateRef.current;
      const step = THREE.MathUtils.clamp(rawDelta * 0.0042, -1.65, 1.65);
      st.targetIndex = THREE.MathUtils.clamp(
        st.targetIndex + step,
        0,
        IPHONE_CATALOG.length - 1
      );

      const nearest = Math.round(st.targetIndex);
      if (nearest !== st.lastTickIndex) {
        st.lastTickIndex = nearest;
        tactileAudio.playTick();
        setActiveIndex(nearest);
      }

      if (wheelSnapTimerRef.current) clearTimeout(wheelSnapTimerRef.current);
      wheelSnapTimerRef.current = setTimeout(() => {
        const snapped = Math.round(THREE.MathUtils.clamp(st.targetIndex, 0, IPHONE_CATALOG.length - 1));
        st.targetIndex = snapped;
        if (snapped !== useShowcaseStore.getState().activeIndex) {
          setActiveIndex(snapped);
        }
      }, 110);
    },
    [setActiveIndex, wakeFrameloop]
  );

  // Touch horizontal swipe navigation (Mobile / Tablet)
  const touchRef = useRef<{ active: boolean; startX: number; startIndex: number }>({
    active: false,
    startX: 0,
    startIndex: 0,
  });

  const handleTouchStart = useCallback(
    (e: React.TouchEvent<HTMLDivElement>) => {
      useShowcaseStore.getState().markLineupInteracted();
      wakeFrameloop();
      if (e.touches.length !== 1) return;
      touchRef.current = {
        active: true,
        startX: e.touches[0].clientX,
        startIndex: scrollStateRef.current.targetIndex,
      };
    },
    [wakeFrameloop]
  );

  const handlePointerMoveParallax = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      wakeFrameloop();
      if (budget.tier === 'low') return;
      const rect = e.currentTarget.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        scrollStateRef.current.pointerNormX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        scrollStateRef.current.pointerNormY = ((e.clientY - rect.top) / rect.height) * 2 - 1;
      }
    },
    [wakeFrameloop, budget.tier]
  );

  const handleTouchMove = useCallback(
    (e: React.TouchEvent<HTMLDivElement>) => {
      if (!touchRef.current.active || e.touches.length !== 1) return;
      wakeFrameloop();
      const dx = touchRef.current.startX - e.touches[0].clientX;
      const st = scrollStateRef.current;
      st.targetIndex = THREE.MathUtils.clamp(
        touchRef.current.startIndex + dx / 115,
        0,
        IPHONE_CATALOG.length - 1
      );
      const nearest = Math.round(st.targetIndex);
      if (nearest !== st.lastTickIndex) {
        st.lastTickIndex = nearest;
        tactileAudio.playTick();
        setActiveIndex(nearest);
      }
    },
    [setActiveIndex, wakeFrameloop]
  );

  const handleTouchEnd = useCallback(() => {
    if (!touchRef.current.active) return;
    touchRef.current.active = false;
    const st = scrollStateRef.current;
    const snapped = Math.round(THREE.MathUtils.clamp(st.targetIndex, 0, IPHONE_CATALOG.length - 1));
    st.targetIndex = snapped;
    if (snapped !== useShowcaseStore.getState().activeIndex) {
      setActiveIndex(snapped);
    }
  }, [setActiveIndex]);

  const initialCamZ = resolveLineupCameraDistance(containerAspect);

  return (
    <div
      className="relative h-full w-full touch-pan-y select-none"
      onWheel={handleWheel}
      onPointerMove={handlePointerMoveParallax}
      onPointerDown={wakeFrameloop}
      onTouchStart={isTouchDevice ? handleTouchStart : undefined}
      onTouchMove={isTouchDevice ? handleTouchMove : undefined}
      onTouchEnd={isTouchDevice ? handleTouchEnd : undefined}
      data-gpu-tier={budget.tier}
    >
      <Canvas
        resize={{ scroll: false, debounce: 0, offsetSize: true }}
        frameloop={frameloopMode}
        dpr={budget.dprRange}
        camera={{ fov: STAGE_CAMERA_FOV, near: 0.1, far: 45, position: [0, 0.08, initialCamZ] }}
        gl={{
          antialias: budget.tier !== 'low',
          alpha: true,
          powerPreference: budget.tier === 'low' ? 'low-power' : 'high-performance',
        }}
      >
        <LineupScene
          budget={budget}
          containerAspect={containerAspect}
          qualityCtrl={qualityCtrl}
          onTierDowngrade={setBudget}
          onWake={wakeFrameloop}
          scrollStateRef={scrollStateRef}
          onOpenDetail={openDetailForModel}
          onCommitActiveIndex={setActiveIndex}
        />
      </Canvas>
    </div>
  );
}
