'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { getColorById, getHeroColor, getModelById, IPHONE_CATALOG } from '@/data/iphones';
import { COMPARE_NEUTRAL_PALETTE, resolveStageThemeForColor } from '@/lib/contrastPalette';
import { parseStateFromUrl } from '@/lib/urlSync';
import { tactileAudio } from '@/audio/tactileAudio';
import { detectAdaptiveGpuTier, type GpuQualityTier } from '@/engine3d/performanceTier';
import { useShowcaseStore } from '@/store/useShowcaseStore';
import { useTranslation } from '@/i18n/useTranslation';
import ViewportFrameShell, { type RealViewportInfo } from './ViewportFrameShell';
import TopHeaderBar from './TopHeaderBar';
import LineupOverlayUI, { LineupWatermark } from './LineupOverlayUI';
import DetailSplitView from './DetailSplitView';
import CompareView from './CompareView';
import StudioShimmer from './StudioShimmer';

const APPLE_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

const LineupStage3D = dynamic(() => import('@/engine3d/LineupStage3D'), {
  ssr: false,
  loading: () => <StudioShimmer />,
});

export default function ShowcaseClientEntry() {
  const {
    view,
    activeIndex,
    detailTab,
    detailColorId,
    detailDuoFoldAngle,
    explodeProgress,
    selectedComponentId,
    compareSlots,
    hasInteractedLineup,
    showDiffOnly,
    viewportPreset,
    isFullscreen,
    locale,
    isAudioEnabled,
    setActiveIndex,
    openDetailForModel,
    returnToLineup,
    setDetailTab,
    setDetailColorId,
    triggerResetDetailAngle,
    setDetailDuoFoldAngle,
    setExplodeProgress,
    selectTeardownComponent,
    openCompareWithSeed,
    updateCompareSlot,
    swapCompareSlots,
    triggerResetCompareAngles,
    markLineupInteracted,
    toggleShowDiffOnly,
    setViewportPreset,
    toggleFullscreen,
    setLocale,
    toggleAudio,
    hydrateFromUrl,
  } = useShowcaseStore();

  const { t } = useTranslation();
  const hydratedRef = useRef(false);

  const [gpuTier, setGpuTier] = useState<GpuQualityTier>('medium');
  const [enableBackdropBlur, setEnableBackdropBlur] = useState(true);
  const [viewportInfo, setViewportInfo] = useState<RealViewportInfo>({
    width: 1440,
    height: 900,
    isRealCompact: false,
    isTouchDevice: false,
  });

  // Hydrate initial state once from URL query string
  useEffect(() => {
    if (hydratedRef.current) return;
    hydratedRef.current = true;
    const patch = parseStateFromUrl(window.location.search);
    if (Object.keys(patch).length > 0) {
      hydrateFromUrl(patch);
    }
  }, [hydrateFromUrl]);

  // Detect adaptive GPU tier after first animation frame (disables backdrop blur on low-end GPUs)
  useEffect(() => {
    const rafId = window.requestAnimationFrame(() => {
      try {
        const budget = detectAdaptiveGpuTier();
        setGpuTier(budget.tier);
        setEnableBackdropBlur(budget.enableBackdropBlur);
      } catch {
        // Safe fallback to medium tier
      }
    });
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  // Keep <html lang> synced with active locale
  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  // Sync browser native fullscreen exit with store state
  useEffect(() => {
    const onFullscreenChange = () => {
      if (!document.fullscreenElement && useShowcaseStore.getState().isFullscreen) {
        useShowcaseStore.setState({ isFullscreen: false });
      }
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  // Global keyboard shortcuts: ArrowLeft/ArrowRight in lineup, Escape exits fullscreen / returns to lineup
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      const isEditingControl = tag === 'input' || tag === 'select' || tag === 'textarea';

      if (e.key === 'Escape') {
        const state = useShowcaseStore.getState();
        if (state.isFullscreen) {
          e.preventDefault();
          state.toggleFullscreen();
          return;
        }
        if (state.view === 'detail' || state.view === 'compare') {
          e.preventDefault();
          tactileAudio.playSelectClick();
          state.returnToLineup();
        }
        return;
      }

      if (isEditingControl) return;

      const state = useShowcaseStore.getState();
      if (state.view === 'lineup') {
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          if (state.activeIndex > 0) {
            tactileAudio.playTick(0.95);
            state.setActiveIndex(state.activeIndex - 1);
          }
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          if (state.activeIndex < IPHONE_CATALOG.length - 1) {
            tactileAudio.playTick(1.05);
            state.setActiveIndex(state.activeIndex + 1);
          }
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Resolve active models & colors
  const activeModel = IPHONE_CATALOG[activeIndex] ?? IPHONE_CATALOG[0];
  const activeHeroColor = useMemo(() => getHeroColor(activeModel), [activeModel]);
  const activeDetailColor = useMemo(
    () => getColorById(activeModel, detailColorId),
    [activeModel, detailColorId]
  );

  const leftModel = useMemo(
    () => getModelById(compareSlots[0].modelId) ?? IPHONE_CATALOG[0],
    [compareSlots]
  );
  const leftColor = useMemo(
    () => getColorById(leftModel, compareSlots[0].colorId),
    [leftModel, compareSlots]
  );
  const rightModel = useMemo(
    () => getModelById(compareSlots[1].modelId) ?? IPHONE_CATALOG[IPHONE_CATALOG.length - 1],
    [compareSlots]
  );
  const rightColor = useMemo(
    () => getColorById(rightModel, compareSlots[1].colorId),
    [rightModel, compareSlots]
  );

  // Dynamic WCAG AA theme palette computed from active stage finish
  // Compare uses neutral Apple Studio palette so neither left nor right device biases contrast
  const activeTheme = useMemo(() => {
    if (view === 'compare') {
      return COMPARE_NEUTRAL_PALETTE;
    }
    const color = view === 'detail' ? activeDetailColor : activeHeroColor;
    return resolveStageThemeForColor(color);
  }, [view, activeDetailColor, activeHeroColor]);

  const themeStyle = useMemo(
    () =>
      ({
        '--stage-bg': activeTheme.backgroundHex,
        '--stage-floor': activeTheme.floorTintHex,
        '--stage-fg': activeTheme.textPrimary,
        '--stage-secondary': activeTheme.textSecondary,
        '--stage-muted': activeTheme.textMuted,
        '--stage-surface': activeTheme.surfaceGlass,
        '--stage-border': activeTheme.surfaceBorder,
        '--stage-accent': activeTheme.accentBg,
        '--stage-accent-fg': activeTheme.accentText,
      }) as React.CSSProperties,
    [activeTheme]
  );

  // Determine effective compact mode & lineup aspect ratio (respects both real viewport and Desktop simulator)
  const isSimulated = !viewportInfo.isRealCompact && !isFullscreen && viewportPreset !== 'desktop';
  const isCompactViewport =
    viewportInfo.isRealCompact || (isSimulated && (viewportPreset === 'tablet' || viewportPreset === 'phone'));

  const lineupContainerAspect = useMemo(() => {
    if (isSimulated) {
      return viewportPreset === 'phone' ? 390 / 844 : 768 / 1024;
    }
    const safeH = Math.max(320, viewportInfo.height - (isFullscreen ? 0 : 52));
    return viewportInfo.width / safeH;
  }, [isSimulated, viewportPreset, viewportInfo.width, viewportInfo.height, isFullscreen]);

  // Tactile audio-wrapped handlers
  const handleSelectLineupIndex = useCallback(
    (index: number) => {
      if (index === activeIndex) return;
      tactileAudio.playTick(index > activeIndex ? 1.04 : 0.96);
      setActiveIndex(index);
    },
    [activeIndex, setActiveIndex]
  );

  const handleInspectActive = useCallback(() => {
    tactileAudio.playSelectClick();
    openDetailForModel(activeModel.id);
  }, [activeModel.id, openDetailForModel]);

  const handleDetailTab = useCallback(
    (tab: 'exterior' | 'teardown') => {
      if (tab === detailTab) return;
      tactileAudio.playTeardownTransition(tab === 'teardown');
      setDetailTab(tab);
    },
    [detailTab, setDetailTab]
  );

  const handleSelectColor = useCallback(
    (colorId: string) => {
      tactileAudio.playSelectClick();
      setDetailColorId(colorId);
    },
    [setDetailColorId]
  );

  const handleDetailStep = useCallback(
    (delta: number) => {
      const nextIdx = activeIndex + delta;
      if (nextIdx < 0 || nextIdx >= IPHONE_CATALOG.length) return;
      const nextModel = IPHONE_CATALOG[nextIdx];
      tactileAudio.playTick(delta > 0 ? 1.04 : 0.96);
      openDetailForModel(nextModel.id);
    },
    [activeIndex, openDetailForModel]
  );

  const handleOpenCompare = useCallback(() => {
    tactileAudio.playSelectClick();
    if (view === 'detail') {
      openCompareWithSeed(activeModel.id);
    } else if (view === 'lineup') {
      openCompareWithSeed(activeModel.id);
    } else {
      returnToLineup();
    }
  }, [view, activeModel.id, openCompareWithSeed, returnToLineup]);

  const handleGoHome = useCallback(() => {
    if (view !== 'lineup') {
      tactileAudio.playSelectClick();
      returnToLineup();
    }
  }, [view, returnToLineup]);

  const headerNode = (
    <TopHeaderBar
      view={view}
      viewportPreset={viewportPreset}
      isRealCompact={viewportInfo.isRealCompact}
      isFullscreen={isFullscreen}
      locale={locale}
      isAudioEnabled={isAudioEnabled}
      enableBackdropBlur={enableBackdropBlur}
      labels={{
        brand: t('brandTitle'),
        compare: t('navCompare'),
        desktop: t('viewportDesktop'),
        tablet: t('viewportTablet'),
        phone: t('viewportPhone'),
        fullscreen: t('viewportFullscreen'),
        muteAudio: locale === 'vi' ? 'Tắt âm thanh' : 'Mute audio',
        unmuteAudio: locale === 'vi' ? 'Bật âm thanh' : 'Unmute audio',
        switchLanguage: t('langSwitchLabel'),
      }}
      onGoHome={handleGoHome}
      onOpenCompare={handleOpenCompare}
      onSetViewportPreset={(preset) => {
        tactileAudio.playSelectClick();
        setViewportPreset(preset);
      }}
      onToggleFullscreen={() => {
        tactileAudio.playSelectClick();
        toggleFullscreen();
      }}
      onToggleAudio={() => toggleAudio()}
      onSetLocale={(lang) => {
        if (lang !== locale) {
          tactileAudio.playSelectClick();
          setLocale(lang);
        }
      }}
    />
  );

  return (
    <MotionConfig reducedMotion="user">
      <div data-gpu-tier={gpuTier} className="h-dvh w-screen overflow-hidden">
        <ViewportFrameShell
          viewportPreset={viewportPreset}
          isFullscreen={isFullscreen}
          enableBackdropBlur={enableBackdropBlur}
          exitFullscreenLabel={t('viewportExitFullscreen')}
          onExitFullscreen={() => {
            tactileAudio.playSelectClick();
            toggleFullscreen();
          }}
          onViewportInfoChange={setViewportInfo}
          themeStyle={themeStyle}
          header={headerNode}
        >
          <AnimatePresence mode="popLayout" initial={false}>
            {view === 'lineup' && (
              <motion.div
                key="lineup"
                initial={{ opacity: 0, scale: 0.988 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.992 }}
                transition={{ duration: 0.16, ease: APPLE_EASE }}
                className="absolute inset-0 h-full w-full overflow-hidden"
              >
                {/* Background watermark layer (z-0) strictly BEHIND the transparent 3D Canvas */}
                <LineupWatermark
                  model={activeModel}
                  isNarrowFrame={isCompactViewport}
                  gpuTier={gpuTier}
                  isTouchDevice={viewportInfo.isTouchDevice}
                />
                {/* 3D WebGL stage (z-10) */}
                <div className="relative z-10 h-full w-full">
                  <LineupStage3D
                    isTouchDevice={viewportInfo.isTouchDevice}
                    containerAspect={lineupContainerAspect}
                  />
                </div>
                {/* Foreground navigation controls (z-20) */}
                <LineupOverlayUI
                  models={IPHONE_CATALOG}
                  activeIndex={activeIndex}
                  isNarrowFrame={(isSimulated && viewportPreset === 'phone') || viewportInfo.width < 640}
                  isTouchDevice={viewportInfo.isTouchDevice}
                  enableBackdropBlur={enableBackdropBlur}
                  hasInteracted={hasInteractedLineup}
                  onInteract={markLineupInteracted}
                  onSelectIndex={handleSelectLineupIndex}
                  onInspectActive={handleInspectActive}
                />
              </motion.div>
            )}

            {view === 'detail' && (
              <motion.div
                key="detail"
                initial={{ opacity: 0, scale: 0.988 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.992 }}
                transition={{ duration: 0.16, ease: APPLE_EASE }}
                className="absolute inset-0 h-full w-full overflow-hidden"
              >
                <DetailSplitView
                  model={activeModel}
                  activeColor={activeDetailColor}
                  modelIndex={activeIndex}
                  totalModels={IPHONE_CATALOG.length}
                  detailTab={detailTab}
                  detailDuoFoldAngle={detailDuoFoldAngle}
                  explodeProgress={explodeProgress}
                  selectedComponentId={selectedComponentId}
                  locale={locale}
                  isCompactViewport={isCompactViewport}
                  enableBackdropBlur={enableBackdropBlur}
                  gpuTier={gpuTier}
                  onBack={() => {
                    tactileAudio.playSelectClick();
                    returnToLineup();
                  }}
                  onPrevModel={() => handleDetailStep(-1)}
                  onNextModel={() => handleDetailStep(1)}
                  onOpenCompare={() => {
                    tactileAudio.playSelectClick();
                    openCompareWithSeed(activeModel.id);
                  }}
                  onSetDetailTab={handleDetailTab}
                  onSelectColor={handleSelectColor}
                  onResetView={() => {
                    tactileAudio.playSelectClick();
                    triggerResetDetailAngle();
                  }}
                  onCommitDuoFoldAngle={setDetailDuoFoldAngle}
                  onCommitExplodeProgress={setExplodeProgress}
                  onClearSelectedComponent={() => {
                    tactileAudio.playSelectClick();
                    selectTeardownComponent(null);
                  }}
                />
              </motion.div>
            )}

            {view === 'compare' && (
              <motion.div
                key="compare"
                initial={{ opacity: 0, scale: 0.988 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.992 }}
                transition={{ duration: 0.16, ease: APPLE_EASE }}
                className="absolute inset-0 h-full w-full overflow-hidden"
              >
                <CompareView
                  models={IPHONE_CATALOG}
                  compareSlots={compareSlots}
                  leftModel={leftModel}
                  leftColor={leftColor}
                  rightModel={rightModel}
                  rightColor={rightColor}
                  showDiffOnly={showDiffOnly}
                  locale={locale}
                  isCompactViewport={isCompactViewport}
                  enableBackdropBlur={enableBackdropBlur}
                  onBack={() => {
                    tactileAudio.playSelectClick();
                    returnToLineup();
                  }}
                  onUpdateSlot={updateCompareSlot}
                  onSwapSlots={() => {
                    tactileAudio.playSelectClick();
                    swapCompareSlots();
                  }}
                  onResetAngles={() => {
                    tactileAudio.playSelectClick();
                    triggerResetCompareAngles();
                  }}
                  onToggleDiffOnly={() => {
                    tactileAudio.playSelectClick();
                    toggleShowDiffOnly();
                  }}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </ViewportFrameShell>
      </div>
    </MotionConfig>
  );
}
