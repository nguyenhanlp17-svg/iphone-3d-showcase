'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Lenis from 'lenis';
import { motion } from 'motion/react';
import { ArrowLeft, ChevronLeft, ChevronRight, Columns2, RotateCcw } from 'lucide-react';
import type { IPhoneColorVariant, IPhoneModelSpec, TeardownComponentCategory } from '@/types/iphone';
import type { DetailTab, Locale } from '@/types/showcase';
import type { GpuQualityTier } from '@/engine3d/performanceTier';
import { transient3DState } from '@/store/useShowcaseStore';
import { useTranslation } from '@/i18n/useTranslation';
import SpecAccordionPanel from './SpecAccordionPanel';
import TeardownComponentPanel from './TeardownComponentPanel';
import StudioShimmer from './StudioShimmer';

const TAB_SPRING = { type: 'spring' as const, stiffness: 460, damping: 34 };

const DetailStage3D = dynamic(() => import('@/engine3d/DetailStage3D'), {
  ssr: false,
  loading: () => <StudioShimmer />,
});

interface DetailSplitViewProps {
  model: IPhoneModelSpec;
  activeColor: IPhoneColorVariant;
  modelIndex: number;
  totalModels: number;
  detailTab: DetailTab;
  detailDuoFoldAngle: number;
  explodeProgress: number;
  selectedComponentId: TeardownComponentCategory | null;
  locale: Locale;
  isCompactViewport: boolean;
  enableBackdropBlur: boolean;
  gpuTier?: GpuQualityTier;
  onBack: () => void;
  onPrevModel: () => void;
  onNextModel: () => void;
  onOpenCompare: () => void;
  onSetDetailTab: (tab: DetailTab) => void;
  onSelectColor: (colorId: string) => void;
  onResetView: () => void;
  onCommitDuoFoldAngle: (angleDeg: number) => void;
  onCommitExplodeProgress: (progress: number) => void;
  onClearSelectedComponent: () => void;
}

export default function DetailSplitView({
  model,
  activeColor,
  modelIndex,
  totalModels,
  detailTab,
  detailDuoFoldAngle,
  explodeProgress,
  selectedComponentId,
  locale,
  isCompactViewport,
  enableBackdropBlur,
  gpuTier = 'medium',
  onBack,
  onPrevModel,
  onNextModel,
  onOpenCompare,
  onSetDetailTab,
  onSelectColor,
  onResetView,
  onCommitDuoFoldAngle,
  onCommitExplodeProgress,
  onClearSelectedComponent,
}: DetailSplitViewProps) {
  const { t } = useTranslation();
  const isVi = locale === 'vi';
  const asideRef = useRef<HTMLElement | null>(null);
  const asideContentRef = useRef<HTMLDivElement | null>(null);
  const lenisRef = useRef<Lenis | null>(null);

  // Scoped Lenis smooth scroll on the desktop spec pane (disabled on low tier, compact, or reduced-motion)
  useEffect(() => {
    if (isCompactViewport || gpuTier === 'low') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const wrapper = asideRef.current;
    const content = asideContentRef.current;
    if (!wrapper || !content) return;

    const lenis = new Lenis({
      wrapper,
      content,
      smoothWheel: true,
      lerp: 0.1,
    });
    lenisRef.current = lenis;

    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = window.requestAnimationFrame(raf);
    };
    rafId = window.requestAnimationFrame(raf);

    return () => {
      window.cancelAnimationFrame(rafId);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [isCompactViewport, gpuTier]);

  useEffect(() => {
    if (lenisRef.current) {
      lenisRef.current.scrollTo(0, { immediate: true });
    } else if (asideRef.current) {
      asideRef.current.scrollTop = 0;
    }
  }, [model.id, selectedComponentId]);

  // Local UI drag overrides for zero-stutter 60fps slider scrubbing; falls back to store props when idle
  const [foldDragValue, setFoldDragValue] = useState<number | null>(null);
  const [explodeDragValue, setExplodeDragValue] = useState<number | null>(null);
  const foldThrottleRef = useRef<number | null>(null);
  const explodeThrottleRef = useRef<number | null>(null);

  const foldUiValue = foldDragValue ?? detailDuoFoldAngle;
  const explodeUiValue = explodeDragValue ?? explodeProgress;

  useEffect(() => {
    return () => {
      if (foldThrottleRef.current !== null) window.clearTimeout(foldThrottleRef.current);
      if (explodeThrottleRef.current !== null) window.clearTimeout(explodeThrottleRef.current);
    };
  }, []);

  const handleFoldSliderChange = useCallback(
    (rawValue: number) => {
      const clamped = Math.max(0, Math.min(180, rawValue));
      // Direct zero-rerender write for R3F useFrame at 60fps
      transient3DState.duoFoldAngle = clamped;
      setFoldDragValue(clamped);

      if (foldThrottleRef.current === null) {
        foldThrottleRef.current = window.setTimeout(() => {
          foldThrottleRef.current = null;
          onCommitDuoFoldAngle(transient3DState.duoFoldAngle);
        }, 80);
      }
    },
    [onCommitDuoFoldAngle]
  );

  const handleFoldSliderCommit = useCallback(() => {
    if (foldThrottleRef.current !== null) {
      window.clearTimeout(foldThrottleRef.current);
      foldThrottleRef.current = null;
    }
    onCommitDuoFoldAngle(transient3DState.duoFoldAngle);
    setFoldDragValue(null);
  }, [onCommitDuoFoldAngle]);

  const handleExplodeSliderChange = useCallback(
    (rawPercent: number) => {
      const next = Math.max(0, Math.min(1, rawPercent / 100));
      transient3DState.explodeProgress = next;
      setExplodeDragValue(next);

      if (explodeThrottleRef.current === null) {
        explodeThrottleRef.current = window.setTimeout(() => {
          explodeThrottleRef.current = null;
          onCommitExplodeProgress(transient3DState.explodeProgress);
        }, 80);
      }
    },
    [onCommitExplodeProgress]
  );

  const handleExplodeSliderCommit = useCallback(() => {
    if (explodeThrottleRef.current !== null) {
      window.clearTimeout(explodeThrottleRef.current);
      explodeThrottleRef.current = null;
    }
    onCommitExplodeProgress(transient3DState.explodeProgress);
    setExplodeDragValue(null);
  }, [onCommitExplodeProgress]);

  const handleSetExplodePreset = useCallback(
    (value: number) => {
      transient3DState.explodeProgress = value;
      setExplodeDragValue(null);
      onCommitExplodeProgress(value);
    },
    [onCommitExplodeProgress]
  );

  const selectedComponent = useMemo(() => {
    if (!selectedComponentId) return null;
    return model.teardownComponents.find((c) => c.id === selectedComponentId) ?? null;
  }, [model.teardownComponents, selectedComponentId]);

  const isDuoFolded = foldUiValue < 35;
  const explodePercent = Math.round(explodeUiValue * 100);
  const canPrev = modelIndex > 0;
  const canNext = modelIndex < totalModels - 1;

  const pillSurface: React.CSSProperties = {
    borderColor: 'var(--stage-border)',
    backgroundColor: enableBackdropBlur
      ? 'var(--stage-surface)'
      : 'color-mix(in srgb, var(--stage-bg) 88%, transparent)',
    color: 'var(--stage-fg)',
  };

  return (
    <div
      className={`flex h-full w-full flex-col overflow-hidden ${isCompactViewport ? 'overflow-y-auto' : ''}`}
    >
      {/* Top Detail Action Bar */}
      <div
        className="flex shrink-0 items-center justify-between gap-2 border-b px-4 py-2.5 sm:px-6"
        style={{ borderColor: 'var(--stage-border)' }}
      >
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium tracking-tight transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2"
          style={pillSurface}
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{t('backToLineup').replace(/^←\s*/, '')}</span>
        </button>

        {/* Mini prev/next device stepper inside Detail */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            disabled={!canPrev}
            onClick={onPrevModel}
            aria-label={isVi ? 'Máy trước' : 'Previous device'}
            className="inline-flex h-7 w-7 items-center justify-center rounded-full border transition-opacity hover:opacity-80 disabled:opacity-25"
            style={pillSurface}
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>

          <div className="flex items-baseline gap-1.5 px-1 text-center whitespace-nowrap">
            <span
              className="hidden font-mono text-[11px] tabular-nums sm:inline"
              style={{ color: 'var(--stage-muted)' }}
            >
              {String(modelIndex + 1).padStart(2, '0')} / {String(totalModels).padStart(2, '0')}
            </span>
            <span
              className="hidden text-[11px] opacity-35 sm:inline"
              style={{ color: 'var(--stage-muted)' }}
            >
              ·
            </span>
            <span className="max-w-[140px] truncate text-[13px] font-semibold tracking-tight sm:max-w-none">
              {model.name}
            </span>
            <span
              className="hidden font-mono text-[11px] tabular-nums md:inline"
              style={{ color: 'var(--stage-muted)' }}
            >
              · {model.releaseYear}
            </span>
          </div>

          <button
            type="button"
            disabled={!canNext}
            onClick={onNextModel}
            aria-label={isVi ? 'Máy kế tiếp' : 'Next device'}
            className="inline-flex h-7 w-7 items-center justify-center rounded-full border transition-opacity hover:opacity-80 disabled:opacity-25"
            style={pillSurface}
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <button
          type="button"
          onClick={onOpenCompare}
          aria-label={isVi ? 'Thêm vào so sánh' : 'Add to compare'}
          className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium tracking-tight transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2"
          style={pillSurface}
        >
          <Columns2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">{isVi ? '+ So sánh' : '+ Compare'}</span>
        </button>
      </div>

      {/* Kiểu A: 50/50 Split on Desktop, Stacked on Tablet/Phone */}
      <div
        className={`flex min-h-0 flex-1 ${
          isCompactViewport ? 'flex-col' : 'flex-row'
        }`}
      >
        {/* Left Pane: 3D Stage + Minimal Mode/Color/Fold/Teardown Controls */}
        <section
          aria-label="3D inspection stage"
          className={`relative flex flex-col justify-between ${
            isCompactViewport
              ? 'h-[54vh] min-h-[360px] shrink-0 border-b'
              : 'h-full w-1/2 border-r'
          }`}
          style={{ borderColor: 'var(--stage-border)' }}
        >
          {/* Mode segmented toggle at top center of 3D pane */}
          <div className="pointer-events-none relative z-20 flex justify-center pt-4">
            <div
              role="tablist"
              aria-label="Inspection mode"
              className={`pointer-events-auto inline-flex items-center rounded-full border p-0.5 ${
                enableBackdropBlur ? 'backdrop-blur-md' : ''
              }`}
              style={pillSurface}
            >
              {(
                [
                  { id: 'exterior', label: t('tabExterior') },
                  { id: 'teardown', label: t('tabTeardown') },
                ] as const
              ).map(({ id, label }) => {
                const active = detailTab === id;
                return (
                  <motion.button
                    key={id}
                    type="button"
                    whileTap={{ scale: 0.97 }}
                    role="tab"
                    aria-selected={active}
                    onClick={() => onSetDetailTab(id)}
                    className="relative rounded-full px-4 py-1.5 text-[12px] font-medium tracking-tight transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2"
                    style={{
                      color: active ? 'var(--stage-bg)' : 'var(--stage-secondary)',
                    }}
                  >
                    {active && (
                      <motion.span
                        layoutId="detail-tab-active"
                        transition={TAB_SPRING}
                        aria-hidden="true"
                        className="absolute inset-0 rounded-full"
                        style={{ backgroundColor: 'var(--stage-fg)' }}
                      />
                    )}
                    <span className="relative z-10">{label}</span>
                  </motion.button>
                );
              })}
            </div>
          </div>

          {/* 3D Canvas filling center pane */}
          <div className="absolute inset-0 z-10">
            <DetailStage3D model={model} color={activeColor} />
          </div>

          {/* Bottom Controls inside 3D pane */}
          <div className="pointer-events-none relative z-20 flex flex-col items-center gap-2.5 px-4 pb-4 sm:px-6 sm:pb-5">
            {detailTab === 'exterior' ? (
              <>
                {/* Foldable Duo 0°–180° slider (ONLY rendered when model.isFoldable is true) */}
                {model.isFoldable && (
                  <div
                    className={`pointer-events-auto flex w-full max-w-[360px] flex-col gap-1.5 rounded-2xl border px-4 py-2.5 ${
                      enableBackdropBlur ? 'backdrop-blur-md' : ''
                    }`}
                    style={pillSurface}
                  >
                    <div className="flex items-center justify-between text-[11px] font-medium">
                      <span style={{ color: 'var(--stage-muted)' }}>
                        {isDuoFolded
                          ? isVi
                            ? 'Gập · Màn hình ngoài 5.4"'
                            : 'Folded · 5.4" Outer Display'
                          : isVi
                            ? 'Mở · Màn hình trong 7.6"'
                            : 'Unfolded · 7.6" Inner Display'}
                      </span>
                      <span className="font-mono tabular-nums" style={{ color: 'var(--stage-fg)' }}>
                        {Math.round(foldUiValue)}°
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={180}
                      step={1}
                      value={foldUiValue}
                      aria-label={isVi ? 'Góc gập mở iPhone Duo' : 'iPhone Duo fold angle'}
                      onChange={(e) => handleFoldSliderChange(Number(e.target.value))}
                      onPointerUp={handleFoldSliderCommit}
                      onBlur={handleFoldSliderCommit}
                      className="studio-slider w-full"
                    />
                  </div>
                )}

                {/* Color swatches + active finish readout + Reset View button */}
                <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2.5">
                  <div
                    className={`flex items-center gap-2 rounded-full border px-3 py-1.5 ${
                      enableBackdropBlur ? 'backdrop-blur-md' : ''
                    }`}
                    style={pillSurface}
                  >
                    <div className="flex items-center gap-1.5" role="radiogroup" aria-label={isVi ? 'Chọn màu sắc' : 'Color finish'}>
                      {model.colors.map((c) => {
                        const selected = c.id === activeColor.id;
                        return (
                          <button
                            key={c.id}
                            type="button"
                            role="radio"
                            aria-checked={selected}
                            aria-label={isVi ? c.name.vi : c.name.en}
                            title={isVi ? c.name.vi : c.name.en}
                            onClick={() => onSelectColor(c.id)}
                            className="relative h-5 w-5 rounded-full transition-transform duration-150 hover:scale-110 focus-visible:outline-none focus-visible:ring-2"
                            style={{
                              backgroundColor: c.bodyHex,
                              boxShadow: selected
                                ? '0 0 0 2px var(--stage-bg), 0 0 0 3.5px var(--stage-fg)'
                                : 'inset 0 0 0 1px rgba(128,128,128,0.45)',
                            }}
                          />
                        );
                      })}
                    </div>
                    <span
                      aria-hidden="true"
                      className="h-3.5 w-px"
                      style={{ backgroundColor: 'var(--stage-border)' }}
                    />
                    <span
                      className="max-w-[130px] truncate text-[12px] font-medium"
                      style={{ color: 'var(--stage-secondary)' }}
                    >
                      {isVi ? activeColor.name.vi : activeColor.name.en}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={onResetView}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12px] font-medium tracking-tight transition-opacity hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 ${
                      enableBackdropBlur ? 'backdrop-blur-md' : ''
                    }`}
                    style={pillSurface}
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{isVi ? 'Đặt lại góc nhìn' : 'Reset View'}</span>
                  </button>
                </div>
              </>
            ) : (
              /* Teardown Mode Controls — color swatches are COMPLETELY hidden */
              <div
                className={`pointer-events-auto flex w-full max-w-[400px] flex-col gap-2 rounded-2xl border px-4 py-3 ${
                  enableBackdropBlur ? 'backdrop-blur-md' : ''
                }`}
                style={pillSurface}
              >
                <div className="flex items-center justify-between gap-2 text-[11px] font-medium">
                  <span style={{ color: 'var(--stage-muted)' }}>
                    {isVi ? 'Mức độ bóc tách' : 'Explode Level'}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-semibold tabular-nums" style={{ color: 'var(--stage-fg)' }}>
                      {explodePercent}%
                    </span>
                    <button
                      type="button"
                      onClick={() => handleSetExplodePreset(1)}
                      className="rounded-full border px-2 py-0.5 text-[11px] font-medium transition-opacity hover:opacity-80"
                      style={{ borderColor: 'var(--stage-border)', color: 'var(--stage-fg)' }}
                    >
                      {isVi ? 'Bung hết' : 'Expand All'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSetExplodePreset(0)}
                      className="rounded-full border px-2 py-0.5 text-[11px] font-medium transition-opacity hover:opacity-80"
                      style={{ borderColor: 'var(--stage-border)', color: 'var(--stage-fg)' }}
                    >
                      {isVi ? 'Thu gọn' : 'Collapse'}
                    </button>
                  </div>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={explodePercent}
                  aria-label={isVi ? 'Thanh kéo bóc tách linh kiện' : 'Teardown explode progress'}
                  onChange={(e) => handleExplodeSliderChange(Number(e.target.value))}
                  onPointerUp={handleExplodeSliderCommit}
                  onBlur={handleExplodeSliderCommit}
                  className="studio-slider w-full"
                />
                <p className="text-center text-[11px]" style={{ color: 'var(--stage-muted)' }}>
                  {isVi
                    ? 'Di chuột để xem tên · Bấm vào cụm linh kiện để xem thông số'
                    : 'Hover a layer for its label · Click any layer to inspect specs'}
                </p>
              </div>
            )}
          </div>
        </section>

        {/* Right Pane: Hardware Specs or Selected Teardown Component Panel */}
        <aside
          ref={asideRef}
          aria-label="Specifications"
          className={`scrollbar-hide min-h-0 flex-1 overflow-y-auto px-5 py-6 sm:px-8 sm:py-8 ${
            isCompactViewport ? 'w-full' : 'w-1/2'
          }`}
        >
          <div ref={asideContentRef} className="min-h-full">
            {detailTab === 'teardown' && selectedComponent ? (
              <TeardownComponentPanel
                component={selectedComponent}
                locale={locale}
                backLabel={isVi ? 'Quay lại thông số máy' : 'Back to Device Specs'}
                layerLabel={isVi ? 'Lớp' : 'Layer'}
                specsHeading={isVi ? 'Thông số linh kiện' : 'Component Specifications'}
                onBack={onClearSelectedComponent}
              />
            ) : (
              <SpecAccordionPanel
                model={model}
                activeColor={activeColor}
                isDuoFolded={model.isFoldable ? isDuoFolded : false}
                locale={locale}
                gpuTier={gpuTier}
              />
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
