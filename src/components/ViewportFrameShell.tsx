'use client';

import React, { useEffect, useState } from 'react';
import { Minimize2 } from 'lucide-react';
import type { ViewportPreset } from '@/types/showcase';

export interface RealViewportInfo {
  width: number;
  height: number;
  isRealCompact: boolean;
  isTouchDevice: boolean;
}

interface ViewportFrameShellProps {
  viewportPreset: ViewportPreset;
  isFullscreen: boolean;
  enableBackdropBlur: boolean;
  exitFullscreenLabel: string;
  onExitFullscreen: () => void;
  onViewportInfoChange?: (info: RealViewportInfo) => void;
  themeStyle: React.CSSProperties;
  header: React.ReactNode;
  children: React.ReactNode;
}

const SIM_DIMENSIONS: Record<Exclude<ViewportPreset, 'desktop'>, { width: number; height: number; bezelRadius: number; bezelPad: number }> = {
  tablet: { width: 768, height: 1024, bezelRadius: 34, bezelPad: 14 },
  phone: { width: 390, height: 844, bezelRadius: 48, bezelPad: 12 },
};

export default function ViewportFrameShell({
  viewportPreset,
  isFullscreen,
  enableBackdropBlur,
  exitFullscreenLabel,
  onExitFullscreen,
  onViewportInfoChange,
  themeStyle,
  header,
  children,
}: ViewportFrameShellProps) {
  const [viewport, setViewport] = useState<RealViewportInfo>({
    width: 1440,
    height: 900,
    isRealCompact: false,
    isTouchDevice: false,
  });

  useEffect(() => {
    const update = () => {
      const width = window.innerWidth;
      const height = window.innerHeight;
      const isTouch = window.matchMedia('(pointer: coarse)').matches;
      const isRealCompact = width < 1024 || isTouch;
      const next: RealViewportInfo = { width, height, isRealCompact, isTouchDevice: isTouch };
      setViewport(next);
      onViewportInfoChange?.(next);
    };

    update();
    const coarseMq = window.matchMedia('(pointer: coarse)');
    window.addEventListener('resize', update);
    coarseMq.addEventListener?.('change', update);
    return () => {
      window.removeEventListener('resize', update);
      coarseMq.removeEventListener?.('change', update);
    };
  }, [onViewportInfoChange]);

  const isSimulated = !viewport.isRealCompact && !isFullscreen && viewportPreset !== 'desktop';

  // Trigger a clean resize notification whenever simulator preset or fullscreen toggles
  // so WebGL Canvas instances re-measure exact inner viewport dimensions immediately.
  useEffect(() => {
    const rafId = window.requestAnimationFrame(() => {
      window.dispatchEvent(new Event('resize'));
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [viewportPreset, isFullscreen]);

  // Fullscreen or standard full-viewport responsive mode
  if (!isSimulated) {
    return (
      <div
        className="relative flex h-dvh w-screen flex-col overflow-hidden transition-colors duration-[450ms] ease-out"
        style={{
          ...themeStyle,
          backgroundColor: 'var(--stage-bg)',
          color: 'var(--stage-fg)',
        }}
        data-viewport-mode={viewport.isRealCompact ? 'real-compact' : isFullscreen ? 'fullscreen' : 'desktop'}
      >
        {!isFullscreen && header}

        {isFullscreen && (
          <button
            type="button"
            onClick={onExitFullscreen}
            aria-label={exitFullscreenLabel}
            className={`fixed top-3 right-3 z-50 inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium tracking-tight opacity-65 transition-all duration-200 hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 ${
              enableBackdropBlur ? 'backdrop-blur-md' : ''
            }`}
            style={{
              backgroundColor: 'var(--stage-surface)',
              borderColor: 'var(--stage-border)',
              color: 'var(--stage-fg)',
            }}
          >
            <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{exitFullscreenLabel}</span>
            <kbd className="ml-1 rounded px-1 py-0.5 font-mono text-[10px] opacity-70" style={{ borderColor: 'var(--stage-border)' }}>
              ESC
            </kbd>
          </button>
        )}

        <main className="relative min-h-0 flex-1 overflow-hidden">{children}</main>
      </div>
    );
  }

  // Desktop simulator mode (Tablet 768×1024 or Phone 390×844)
  // Uses true un-transformed CSS width/height sized proportionally to fit the viewport
  // so R3F <Canvas> getBoundingClientRect() matches 100% of the inner screen with zero clipping.
  const sim = SIM_DIMENSIONS[viewportPreset];
  const outerW = sim.width + sim.bezelPad * 2;
  const outerH = sim.height + sim.bezelPad * 2;
  const headerReservePx = 56;
  const verticalMarginPx = 36;
  const horizontalMarginPx = 48;
  const availW = Math.max(320, viewport.width - horizontalMarginPx);
  const availH = Math.max(320, viewport.height - headerReservePx - verticalMarginPx);
  const scale = Math.min(1, availW / outerW, availH / outerH);
  const innerW = Math.round(sim.width * scale);
  const innerH = Math.round(sim.height * scale);
  const bezelPad = Math.max(8, Math.round(sim.bezelPad * scale));
  const bezelRadius = Math.max(20, Math.round(sim.bezelRadius * scale));
  const innerRadius = Math.max(14, bezelRadius - bezelPad);

  const isPhoneSim = viewportPreset === 'phone';
  const islandTop = Math.round(8 * scale);
  const islandHeight = isPhoneSim ? Math.round(20 * scale) : Math.max(8, Math.round(12 * scale));
  const islandWidth = isPhoneSim ? Math.round(92 * scale) : Math.max(8, Math.round(12 * scale));
  const phoneTopPad = isPhoneSim
    ? Math.max(Math.round(32 * scale), islandTop + islandHeight + Math.max(4, Math.round(4 * scale)))
    : 0;

  return (
    <div
      className="relative flex h-dvh w-screen flex-col overflow-hidden"
      style={{
        ...themeStyle,
        backgroundColor: '#0c0d10',
        backgroundImage: 'radial-gradient(circle at 50% 35%, rgba(255,255,255,0.045) 0%, rgba(12,13,16,0) 68%)',
        color: 'var(--stage-fg)',
      }}
      data-viewport-mode={`sim-${viewportPreset}`}
    >
      {/* Crisp unscaled header above the simulated hardware frame */}
      <div
        className="relative z-40 shrink-0 transition-colors duration-[450ms] ease-out"
        style={{
          backgroundColor: 'var(--stage-bg)',
          borderBottom: '1px solid var(--stage-border)',
        }}
      >
        {header}
      </div>

      {/* Centered, proportionally sized device frame — zero CSS transform scaling, zero double scrollbars */}
      <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden p-3">
        <div
          className="relative shrink-0"
          style={{
            width: `${innerW + bezelPad * 2}px`,
            height: `${innerH + bezelPad * 2}px`,
            padding: `${bezelPad}px`,
            borderRadius: `${bezelRadius}px`,
            backgroundColor: '#17191d',
            boxShadow:
              '0 32px 90px rgba(0, 0, 0, 0.72), 0 0 0 1px rgba(255, 255, 255, 0.12), inset 0 0 0 1px rgba(255, 255, 255, 0.06)',
          }}
        >
          {/* Inner device viewport screen */}
          <div
            className="relative flex flex-col overflow-hidden transition-colors duration-[450ms] ease-out"
            style={{
              width: `${innerW}px`,
              height: `${innerH}px`,
              paddingTop: isPhoneSim ? `${phoneTopPad}px` : undefined,
              borderRadius: `${innerRadius}px`,
              backgroundColor: 'var(--stage-bg)',
              color: 'var(--stage-fg)',
            }}
          >
            {/* Subtle hardware Dynamic Island / camera pill indicator */}
            <div
              data-testid="sim-dynamic-island"
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 z-50 -translate-x-1/2 rounded-full bg-black/90"
              style={{
                top: `${islandTop}px`,
                width: `${islandWidth}px`,
                height: `${islandHeight}px`,
                boxShadow: isPhoneSim ? '0 0 0 1px rgba(255,255,255,0.08)' : undefined,
              }}
            />

            <main className="relative min-h-0 w-full flex-1 overflow-hidden">{children}</main>
          </div>
        </div>

        {/* Subtle frame dimension badge in bottom-right of studio desk */}
        <div className="pointer-events-none fixed right-5 bottom-4 z-30 font-mono text-[11px] tracking-wider text-white/40 tabular-nums">
          {sim.width} × {sim.height} · {Math.round(scale * 100)}%
        </div>
      </div>
    </div>
  );
}
