'use client';

import React from 'react';
import { ArrowLeft, Cpu } from 'lucide-react';
import type { TeardownComponentSpec } from '@/types/iphone';
import type { Locale } from '@/types/showcase';

interface TeardownComponentPanelProps {
  component: TeardownComponentSpec;
  locale: Locale;
  backLabel: string;
  layerLabel: string;
  specsHeading: string;
  onBack: () => void;
}

export default function TeardownComponentPanel({
  component,
  locale,
  backLabel,
  layerLabel,
  specsHeading,
  onBack,
}: TeardownComponentPanelProps) {
  const localize = (text: { en: string; vi: string }) => (locale === 'vi' ? text.vi : text.en);

  return (
    <div className="flex h-full flex-col">
      <div className="mb-5">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium tracking-tight transition-opacity hover:opacity-85 focus-visible:outline-none focus-visible:ring-2"
          style={{
            borderColor: 'var(--stage-border)',
            color: 'var(--stage-fg)',
            backgroundColor: 'color-mix(in srgb, var(--stage-fg) 4%, transparent)',
          }}
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{backLabel}</span>
        </button>
      </div>

      <div className="mb-2 inline-flex items-center gap-2 text-[11px] font-semibold tracking-[0.14em] uppercase" style={{ color: 'var(--stage-muted)' }}>
        <Cpu className="h-3.5 w-3.5" aria-hidden="true" />
        <span>
          {layerLabel} {String(component.layerIndex + 1).padStart(2, '0')}
        </span>
      </div>

      <h2 className="text-2xl font-semibold tracking-[-0.03em]" style={{ color: 'var(--stage-fg)' }}>
        {localize(component.name)}
      </h2>

      <p className="mt-3 text-sm leading-relaxed" style={{ color: 'var(--stage-secondary)' }}>
        {localize(component.summary)}
      </p>

      <div className="mt-7">
        <h3
          className="mb-3 border-b pb-2 text-[11px] font-semibold tracking-[0.12em] uppercase"
          style={{ borderColor: 'var(--stage-border)', color: 'var(--stage-muted)' }}
        >
          {specsHeading}
        </h3>

        <dl>
          {component.keySpecs.map((spec, idx) => (
            <div
              key={`${component.id}-${idx}`}
              className="grid grid-cols-[minmax(110px,0.9fr)_1.2fr] items-baseline gap-4 border-b py-3 text-[13px] last:border-b-0"
              style={{ borderColor: 'var(--stage-border)' }}
            >
              <dt className="font-medium" style={{ color: 'var(--stage-muted)' }}>
                {localize(spec.label)}
              </dt>
              <dd className="text-right font-medium tabular-nums" style={{ color: 'var(--stage-fg)' }}>
                {localize(spec.value)}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}
