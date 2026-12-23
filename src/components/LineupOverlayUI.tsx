'use client';

import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { IPhoneModelSpec } from '@/types/iphone';
import type { GpuQualityTier } from '@/engine3d/performanceTier';
import { useTranslation } from '@/i18n/useTranslation';

const APPLE_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
const STRIP_SPRING = { type: 'spring' as const, stiffness: 460, damping: 34 };

interface LineupWatermarkProps {
  model: IPhoneModelSpec;
  isNarrowFrame?: boolean;
  gpuTier?: GpuQualityTier;
  isTouchDevice?: boolean;
}

function resolveWatermarkFontSize(text: string, isNarrowFrame: boolean): string {
  const len = text.trim().length;
  if (isNarrowFrame) {
    if (len <= 2) return '15rem';
    if (len <= 5) return '7.25rem';
    if (len <= 9) return '4.25rem';
    return '3.1rem';
  }
  if (len <= 2) return 'clamp(10rem, 32vw, 29rem)';
  if (len <= 5) return 'clamp(7.5rem, 24vw, 22rem)';
  if (len <= 9) return 'clamp(5.2rem, 16vw, 15.5rem)';
  return 'clamp(4.2rem, 12.5vw, 12.5rem)';
}

export function LineupWatermark({
  model,
  isNarrowFrame = false,
  gpuTier = 'medium',
  isTouchDevice = false,
}: LineupWatermarkProps) {
  const parallaxRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (isNarrowFrame || isTouchDevice || gpuTier === 'low') return;
    const reducedMq = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (reducedMq.matches) return;

    let rafId: number | null = null;
    let targetX = 0;
    let targetY = 0;

    const applyTransform = () => {
      rafId = null;
      if (parallaxRef.current) {
        parallaxRef.current.style.transform = `translate3d(${targetX.toFixed(2)}px, ${targetY.toFixed(2)}px, 0)`;
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const nx = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      const ny = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
      // Subtle ±12px desktop parallax
      targetX = nx * -12;
      targetY = ny * -12;
      if (rafId === null) {
        rafId = window.requestAnimationFrame(applyTransform);
      }
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [isNarrowFrame, isTouchDevice, gpuTier]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-[42%] z-0 flex -translate-y-1/2 items-center justify-center overflow-hidden px-4 select-none"
    >
      <div
        ref={parallaxRef}
        className="flex max-w-full items-center justify-center will-change-transform"
        style={{ transition: 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)' }}
      >
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={model.id}
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 0.085, scale: 1 }}
            exit={{ opacity: 0, scale: 1.03 }}
            transition={{ duration: 0.28, ease: APPLE_EASE }}
            className="block max-w-full truncate text-center font-semibold tracking-[-0.045em] whitespace-nowrap uppercase"
            style={{
              fontSize: resolveWatermarkFontSize(model.watermarkText, isNarrowFrame),
              lineHeight: 0.88,
              color: 'var(--stage-fg)',
            }}
          >
            {model.watermarkText}
          </motion.span>
        </AnimatePresence>
      </div>
    </div>
  );
}

interface LineupOverlayUIProps {
  models: IPhoneModelSpec[];
  activeIndex: number;
  isNarrowFrame?: boolean;
  isTouchDevice?: boolean;
  enableBackdropBlur: boolean;
  hasInteracted?: boolean;
  onInteract?: () => void;
  onSelectIndex: (index: number) => void;
  onInspectActive: () => void;
}

export default function LineupOverlayUI({
  models,
  activeIndex,
  isNarrowFrame = false,
  isTouchDevice = false,
  enableBackdropBlur,
  hasInteracted = false,
  onInteract,
  onSelectIndex,
  onInspectActive,
}: LineupOverlayUIProps) {
  const { t } = useTranslation();
  const stripRef = useRef<HTMLDivElement | null>(null);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [navState, setNavState] = useState<{ prevIndex: number; direction: 1 | -1 }>({
    prevIndex: activeIndex,
    direction: 1,
  });
  if (navState.prevIndex !== activeIndex) {
    setNavState({
      prevIndex: activeIndex,
      direction: activeIndex >= navState.prevIndex ? 1 : -1,
    });
  }
  const direction = navState.direction;

  const activeModel = models[activeIndex] ?? models[0];
  const prevModel = activeIndex > 0 ? models[activeIndex - 1] : null;
  const nextModel = activeIndex < models.length - 1 ? models[activeIndex + 1] : null;

  // Smoothly auto-center active model inside the bottom single-row strip
  useEffect(() => {
    const container = stripRef.current;
    const activeBtn = itemRefs.current[activeIndex];
    if (!container || !activeBtn) return;

    const targetScrollLeft =
      activeBtn.offsetLeft - container.clientWidth / 2 + activeBtn.offsetWidth / 2;

    container.scrollTo({
      left: Math.max(0, targetScrollLeft),
      behavior: 'smooth',
    });
  }, [activeIndex]);

  if (!activeModel) return null;

  const formattedIndex = String(activeIndex + 1).padStart(2, '0');
  const formattedTotal = String(models.length).padStart(2, '0');
  const hintText = isTouchDevice || isNarrowFrame ? t('lineupTouchHint') : t('lineupScrollHint');

  return (
    <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between overflow-hidden">
      {/* Subtle interaction hint at upper safe area — smoothly fades after first interaction */}
      <div className="flex flex-1 flex-col items-center pt-3 sm:pt-4">
        <AnimatePresence>
          {!hasInteracted && (
            <motion.p
              key="lineup-hint"
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 0.72, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.35, ease: APPLE_EASE }}
              className="max-w-[90%] truncate rounded-full px-3 py-1 text-center text-[10.5px] font-medium tracking-[0.01em] sm:text-[11px]"
              style={{ color: 'var(--stage-muted)' }}
            >
              {hintText}
            </motion.p>
          )}
        </AnimatePresence>
      </div>

      {/* Bottom editorial stack: < prev | 01 / 47 · iPhone 6 · 2014 | next > + single-row model strip */}
      <div className={`relative flex w-full flex-col items-center ${isNarrowFrame ? 'gap-2 pb-3' : 'gap-2 pb-3 sm:gap-3 sm:pb-4'}`}>
        {/* Main centered navigation bar directly below the 3D phone */}
        <div
          className={`pointer-events-auto grid w-full max-w-[920px] grid-cols-[1fr_auto_1fr] items-center ${
            isNarrowFrame ? 'gap-1.5 px-2.5' : 'gap-2 px-3 sm:gap-4 sm:px-6'
          }`}
        >
          {/* Previous device button + faded neighboring model name */}
          <div className="flex min-w-0 justify-end">
            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              disabled={!prevModel}
              onClick={() => {
                if (!prevModel) return;
                onInteract?.();
                onSelectIndex(activeIndex - 1);
              }}
              aria-label={prevModel ? `Previous: ${prevModel.name}` : 'Previous device unavailable'}
              className={`group inline-flex min-w-0 items-center gap-1.5 rounded-full py-1.5 text-right transition-all duration-200 hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 disabled:pointer-events-none disabled:opacity-20 ${
                isNarrowFrame ? 'px-0.5' : 'px-2 sm:px-3'
              }`}
              style={{ color: 'var(--stage-muted)' }}
            >
              {!isNarrowFrame && (
                <span className="hidden max-w-[160px] truncate text-[12px] font-medium tracking-tight opacity-70 transition-opacity group-hover:opacity-100 sm:inline md:text-[13px]">
                  {prevModel ? prevModel.name : ''}
                </span>
              )}
              <span
                className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-transform duration-200 group-hover:-translate-x-0.5 ${
                  enableBackdropBlur ? 'backdrop-blur-md' : ''
                }`}
                style={{
                  borderColor: 'var(--stage-border)',
                  backgroundColor: 'var(--stage-surface)',
                  color: 'var(--stage-fg)',
                  boxShadow: 'var(--hig-inset-highlight)',
                }}
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </span>
            </motion.button>
          </div>

          {/* Center active readout — directional AnimatePresence + clickable shortcut into Detail View */}
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={() => {
              onInteract?.();
              onInspectActive();
            }}
            className={`group relative flex flex-col items-center overflow-hidden rounded-full border transition-colors duration-300 hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 ${
              isNarrowFrame ? 'px-3.5 py-1.5' : 'px-4 py-1.5 sm:px-6 sm:py-2'
            } ${enableBackdropBlur ? 'backdrop-blur-md' : ''}`}
            style={{
              borderColor: 'var(--stage-border)',
              backgroundColor: enableBackdropBlur
                ? 'var(--stage-surface)'
                : 'color-mix(in srgb, var(--stage-bg) 86%, transparent)',
              color: 'var(--stage-fg)',
              boxShadow: 'var(--hig-inset-highlight)',
            }}
          >
            <AnimatePresence mode="popLayout" initial={false} custom={direction}>
              <motion.div
                key={activeModel.id}
                custom={direction}
                initial={{ opacity: 0, x: direction * 14 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: direction * -14 }}
                transition={{ duration: 0.2, ease: APPLE_EASE }}
                className={`flex items-baseline whitespace-nowrap ${isNarrowFrame ? 'gap-1.5' : 'gap-2 sm:gap-2.5'}`}
              >
                <span
                  className={`font-mono font-medium tracking-wider tabular-nums ${isNarrowFrame ? 'text-[10px]' : 'text-[11px] sm:text-[12px]'}`}
                  style={{ color: 'var(--stage-muted)' }}
                >
                  {formattedIndex} / {formattedTotal}
                </span>
                <span
                  aria-hidden="true"
                  className="text-[11px] opacity-40"
                  style={{ color: 'var(--stage-muted)' }}
                >
                  ·
                </span>
                <span className={`font-semibold tracking-[-0.025em] ${isNarrowFrame ? 'text-[13px]' : 'text-[14px] sm:text-[16px]'}`}>
                  {activeModel.name}
                </span>
                <span
                  aria-hidden="true"
                  className="text-[11px] opacity-40"
                  style={{ color: 'var(--stage-muted)' }}
                >
                  ·
                </span>
                <span
                  className={`font-mono font-medium tabular-nums ${isNarrowFrame ? 'text-[11px]' : 'text-[12px] sm:text-[13px]'}`}
                  style={{ color: 'var(--stage-secondary)' }}
                >
                  {activeModel.releaseYear}
                </span>
              </motion.div>
            </AnimatePresence>
          </motion.button>

          {/* Next device button + faded neighboring model name */}
          <div className="flex min-w-0 justify-start">
            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              disabled={!nextModel}
              onClick={() => {
                if (!nextModel) return;
                onInteract?.();
                onSelectIndex(activeIndex + 1);
              }}
              aria-label={nextModel ? `Next: ${nextModel.name}` : 'Next device unavailable'}
              className={`group inline-flex min-w-0 items-center gap-1.5 rounded-full py-1.5 text-left transition-all duration-200 hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 disabled:pointer-events-none disabled:opacity-20 ${
                isNarrowFrame ? 'px-0.5' : 'px-2 sm:px-3'
              }`}
              style={{ color: 'var(--stage-muted)' }}
            >
              <span
                className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-transform duration-200 group-hover:translate-x-0.5 ${
                  enableBackdropBlur ? 'backdrop-blur-md' : ''
                }`}
                style={{
                  borderColor: 'var(--stage-border)',
                  backgroundColor: 'var(--stage-surface)',
                  color: 'var(--stage-fg)',
                  boxShadow: 'var(--hig-inset-highlight)',
                }}
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </span>
              {!isNarrowFrame && (
                <span className="hidden max-w-[160px] truncate text-[12px] font-medium tracking-tight opacity-70 transition-opacity group-hover:opacity-100 sm:inline md:text-[13px]">
                  {nextModel ? nextModel.name : ''}
                </span>
              )}
            </motion.button>
          </div>
        </div>

        {/* Single smooth horizontal scrollable row of ALL 47 model short names — NO ruler ticks */}
        <div
          className="pointer-events-auto relative w-full"
          style={{
            WebkitMaskImage:
              'linear-gradient(to right, transparent 0%, black 7%, black 93%, transparent 100%)',
            maskImage:
              'linear-gradient(to right, transparent 0%, black 7%, black 93%, transparent 100%)',
          }}
        >
          <div
            ref={stripRef}
            role="tablist"
            aria-label="iPhone models"
            className="scrollbar-hide flex w-full snap-x items-center gap-1 overflow-x-auto px-[12vw] py-1.5 sm:gap-1.5 sm:px-[18vw]"
          >
            {models.map((model, idx) => {
              const isActive = idx === activeIndex;
              return (
                <button
                  key={model.id}
                  ref={(el) => {
                    itemRefs.current[idx] = el;
                  }}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => {
                    onInteract?.();
                    onSelectIndex(idx);
                  }}
                  className="relative shrink-0 snap-center rounded-full px-2.5 py-1 text-[11px] tracking-tight whitespace-nowrap transition-opacity duration-200 hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 sm:px-3 sm:text-[12px]"
                  style={{
                    color: isActive ? 'var(--stage-fg)' : 'var(--stage-muted)',
                    fontWeight: isActive ? 600 : 400,
                    opacity: isActive ? 1 : 0.68,
                  }}
                >
                  {isActive && (
                    <motion.span
                      layoutId="lineup-strip-active"
                      transition={STRIP_SPRING}
                      aria-hidden="true"
                      className="absolute inset-0 rounded-full"
                      style={{
                        backgroundColor: 'color-mix(in srgb, var(--stage-fg) 10%, transparent)',
                        boxShadow: 'inset 0 0 0 1px var(--stage-border)',
                      }}
                    />
                  )}
                  <span className="relative z-10">{model.shortStripLabel}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
