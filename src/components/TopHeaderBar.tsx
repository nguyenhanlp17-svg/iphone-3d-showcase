'use client';

import React from 'react';
import { Columns2, Maximize2, Monitor, Smartphone, Tablet, Volume2, VolumeX } from 'lucide-react';
import type { Locale, ShowcaseView, ViewportPreset } from '@/types/showcase';

interface TopHeaderBarProps {
  view: ShowcaseView;
  viewportPreset: ViewportPreset;
  isRealCompact: boolean;
  isFullscreen: boolean;
  locale: Locale;
  isAudioEnabled: boolean;
  enableBackdropBlur: boolean;
  labels: {
    brand: string;
    compare: string;
    desktop: string;
    tablet: string;
    phone: string;
    fullscreen: string;
    muteAudio: string;
    unmuteAudio: string;
    switchLanguage: string;
  };
  onGoHome: () => void;
  onOpenCompare: () => void;
  onSetViewportPreset: (preset: ViewportPreset) => void;
  onToggleFullscreen: () => void;
  onToggleAudio: () => void;
  onSetLocale: (locale: Locale) => void;
}

export default function TopHeaderBar({
  view,
  viewportPreset,
  isRealCompact,
  isFullscreen,
  locale,
  isAudioEnabled,
  enableBackdropBlur,
  labels,
  onGoHome,
  onOpenCompare,
  onSetViewportPreset,
  onToggleFullscreen,
  onToggleAudio,
  onSetLocale,
}: TopHeaderBarProps) {
  const showSimulatorControls = !isRealCompact && !isFullscreen;

  const surfaceStyle: React.CSSProperties = {
    backgroundColor: enableBackdropBlur
      ? 'var(--stage-surface)'
      : 'color-mix(in srgb, var(--stage-bg) 90%, transparent)',
    borderColor: 'var(--stage-border)',
  };

  return (
    <header
      className={`relative z-40 flex h-[52px] shrink-0 items-center justify-between gap-2 border-b px-4 transition-colors duration-[450ms] ease-out sm:px-6 ${
        enableBackdropBlur ? 'backdrop-blur-md' : ''
      }`}
      style={surfaceStyle}
    >
      {/* Left: Brand mark (clean slot reserved for Phase 2 Home nav) */}
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onGoHome}
          className="group inline-flex items-center gap-2 rounded-lg px-1.5 py-1 text-left transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2"
          style={{ color: 'var(--stage-fg)' }}
        >
          <span
            aria-hidden="true"
            className="inline-flex h-5 w-3.5 items-center justify-center rounded-[4px] border-[1.5px]"
            style={{ borderColor: 'var(--stage-fg)' }}
          >
            <span
              className="h-[2px] w-1.5 rounded-full"
              style={{ backgroundColor: 'var(--stage-fg)', marginTop: '-9px' }}
            />
          </span>
          <span className="truncate text-[13px] font-semibold tracking-[-0.02em] sm:text-sm">
            {labels.brand}
          </span>
        </button>
      </div>

      {/* Center: Desktop-only A+B Viewport Simulator Controls */}
      {showSimulatorControls && (
        <div
          role="group"
          aria-label="Viewport simulator"
          className="hidden items-center gap-0.5 rounded-full border p-0.5 lg:flex"
          style={{
            borderColor: 'var(--stage-border)',
            backgroundColor: 'color-mix(in srgb, var(--stage-fg) 4%, transparent)',
          }}
        >
          {(
            [
              { id: 'desktop', label: labels.desktop, Icon: Monitor },
              { id: 'tablet', label: labels.tablet, Icon: Tablet },
              { id: 'phone', label: labels.phone, Icon: Smartphone },
            ] as const
          ).map(({ id, label, Icon }) => {
            const active = viewportPreset === id;
            return (
              <button
                key={id}
                type="button"
                aria-pressed={active}
                onClick={() => onSetViewportPreset(id)}
                className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium tracking-tight transition-all duration-200 focus-visible:outline-none focus-visible:ring-2"
                style={{
                  backgroundColor: active ? 'var(--stage-fg)' : 'transparent',
                  color: active ? 'var(--stage-bg)' : 'var(--stage-secondary)',
                }}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{label}</span>
              </button>
            );
          })}

          <span
            aria-hidden="true"
            className="mx-1 h-3.5 w-px"
            style={{ backgroundColor: 'var(--stage-border)' }}
          />

          <button
            type="button"
            onClick={onToggleFullscreen}
            title={labels.fullscreen}
            aria-label={labels.fullscreen}
            className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium tracking-tight transition-opacity hover:opacity-100 focus-visible:outline-none focus-visible:ring-2"
            style={{ color: 'var(--stage-secondary)', opacity: 0.85 }}
          >
            <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden xl:inline">{labels.fullscreen}</span>
          </button>
        </div>
      )}

      {/* Right: Compare, Audio Mute, EN | VI */}
      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
        <button
          type="button"
          onClick={onOpenCompare}
          aria-label={labels.compare}
          aria-pressed={view === 'compare'}
          className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[12px] font-medium tracking-tight transition-all duration-200 hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 sm:px-3"
          style={{
            backgroundColor:
              view === 'compare' ? 'var(--stage-accent)' : 'color-mix(in srgb, var(--stage-fg) 5%, transparent)',
            borderColor: view === 'compare' ? 'var(--stage-accent)' : 'var(--stage-border)',
            color: view === 'compare' ? 'var(--stage-accent-fg, var(--stage-bg))' : 'var(--stage-fg)',
          }}
        >
          <Columns2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">{labels.compare}</span>
        </button>

        <button
          type="button"
          onClick={onToggleAudio}
          aria-label={isAudioEnabled ? labels.muteAudio : labels.unmuteAudio}
          title={isAudioEnabled ? labels.muteAudio : labels.unmuteAudio}
          className="inline-flex h-8 w-8 items-center justify-center rounded-full border transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2"
          style={{
            borderColor: 'var(--stage-border)',
            backgroundColor: 'color-mix(in srgb, var(--stage-fg) 4%, transparent)',
            color: isAudioEnabled ? 'var(--stage-fg)' : 'var(--stage-muted)',
          }}
        >
          {isAudioEnabled ? (
            <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
          )}
        </button>

        <div
          role="group"
          aria-label={labels.switchLanguage}
          className="inline-flex items-center rounded-full border p-0.5 text-[11px] font-semibold tracking-wide"
          style={{
            borderColor: 'var(--stage-border)',
            backgroundColor: 'color-mix(in srgb, var(--stage-fg) 4%, transparent)',
          }}
        >
          {(['en', 'vi'] as const).map((lang) => {
            const active = locale === lang;
            return (
              <button
                key={lang}
                type="button"
                aria-pressed={active}
                onClick={() => onSetLocale(lang)}
                className="rounded-full px-2 py-0.5 uppercase transition-all duration-200 focus-visible:outline-none focus-visible:ring-2"
                style={{
                  backgroundColor: active ? 'var(--stage-fg)' : 'transparent',
                  color: active ? 'var(--stage-bg)' : 'var(--stage-muted)',
                }}
              >
                {lang}
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
}
