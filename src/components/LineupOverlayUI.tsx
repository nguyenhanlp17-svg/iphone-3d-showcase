'use client';

import React, { useEffect, useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { IPhoneModelSpec } from '@/types/iphone';

interface LineupWatermarkProps {
  model: IPhoneModelSpec;
  isNarrowFrame?: boolean;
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

export function LineupWatermark({ model, isNarrowFrame = false }: LineupWatermarkProps) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-[42%] z-0 flex -translate-y-1/2 items-center justify-center overflow-hidden px-4 select-none"
    >
      <span
        key={model.id}
        className="block max-w-full truncate text-center font-semibold tracking-[-0.045em] whitespace-nowrap uppercase transition-all duration-[450ms] ease-out"
        style={{
          fontSize: resolveWatermarkFontSize(model.watermarkText, isNarrowFrame),
          lineHeight: 0.88,
          color: 'var(--stage-fg)',
          opacity: 0.085,
        }}
      >
        {model.watermarkText}
      </span>
    </div>
  );
}

interface LineupOverlayUIProps {
  models: IPhoneModelSpec[];
  activeIndex: number;
  isNarrowFrame?: boolean;
  enableBackdropBlur: boolean;
  onSelectIndex: (index: number) => void;
  onInspectActive: () => void;
}

export default function LineupOverlayUI({
  models,
  activeIndex,
  isNarrowFrame = false,
  enableBackdropBlur,
  onSelectIndex,
  onInspectActive,
}: LineupOverlayUIProps) {
  const stripRef = useRef<HTMLDivElement | null>(null);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);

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

  return (
    <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between overflow-hidden">
      {/* Empty top spacer keeping the upper frame completely open and breathable */}
      <div className="flex-1" />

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
            <button
              type="button"
              disabled={!prevModel}
              onClick={() => prevModel && onSelectIndex(activeIndex - 1)}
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
                }}
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </span>
            </button>
          </div>

          {/* Center active readout — clickable shortcut into Detail View */}
          <button
            type="button"
            onClick={onInspectActive}
            className={`group flex flex-col items-center rounded-full border transition-all duration-300 hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 ${
              isNarrowFrame ? 'px-3.5 py-1.5' : 'px-4 py-1.5 sm:px-6 sm:py-2'
            } ${enableBackdropBlur ? 'backdrop-blur-md' : ''}`}
            style={{
              borderColor: 'var(--stage-border)',
              backgroundColor: enableBackdropBlur
                ? 'var(--stage-surface)'
                : 'color-mix(in srgb, var(--stage-bg) 86%, transparent)',
              color: 'var(--stage-fg)',
            }}
          >
            <div className={`flex items-baseline whitespace-nowrap ${isNarrowFrame ? 'gap-1.5' : 'gap-2 sm:gap-2.5'}`}>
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
            </div>
          </button>

          {/* Next device button + faded neighboring model name */}
          <div className="flex min-w-0 justify-start">
            <button
              type="button"
              disabled={!nextModel}
              onClick={() => nextModel && onSelectIndex(activeIndex + 1)}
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
                }}
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </span>
              {!isNarrowFrame && (
                <span className="hidden max-w-[160px] truncate text-[12px] font-medium tracking-tight opacity-70 transition-opacity group-hover:opacity-100 sm:inline md:text-[13px]">
                  {nextModel ? nextModel.name : ''}
                </span>
              )}
            </button>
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
                  onClick={() => onSelectIndex(idx)}
                  className="relative shrink-0 snap-center rounded-full px-2.5 py-1 text-[11px] tracking-tight whitespace-nowrap transition-all duration-200 hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 sm:px-3 sm:text-[12px]"
                  style={{
                    color: isActive ? 'var(--stage-fg)' : 'var(--stage-muted)',
                    fontWeight: isActive ? 600 : 400,
                    opacity: isActive ? 1 : 0.68,
                    backgroundColor: isActive
                      ? 'color-mix(in srgb, var(--stage-fg) 9%, transparent)'
                      : 'transparent',
                  }}
                >
                  {model.shortStripLabel}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
