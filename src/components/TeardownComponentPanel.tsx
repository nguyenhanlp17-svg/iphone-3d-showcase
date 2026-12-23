'use client';

import React from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, Cpu } from 'lucide-react';
import type { TeardownComponentSpec } from '@/types/iphone';
import type { Locale } from '@/types/showcase';
import { renderTextWithTechGlosses } from './TechGlossBadge';

const APPLE_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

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
    <motion.div
      key={component.id}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, ease: APPLE_EASE }}
      className="flex h-full flex-col"
    >
      <div className="mb-5">
        <motion.button
          type="button"
          whileTap={{ scale: 0.97 }}
          onClick={onBack}
          className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium tracking-tight transition-opacity hover:opacity-85 focus-visible:outline-none focus-visible:ring-2"
          style={{
            borderColor: 'var(--stage-border)',
            color: 'var(--stage-fg)',
            backgroundColor: 'color-mix(in srgb, var(--stage-fg) 4%, transparent)',
            boxShadow: 'var(--hig-inset-highlight)',
          }}
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{backLabel}</span>
        </motion.button>
      </div>

      <div
        className="hig-card rounded-2xl p-4 sm:p-5"
        style={{
          borderRadius: 'var(--hig-radius-card)',
        }}
      >
        <div
          className="mb-2 inline-flex items-center gap-2 font-mono text-[11px] font-semibold tracking-[0.14em] uppercase tabular-nums"
          style={{ color: 'var(--stage-muted)' }}
        >
          <span
            className="inline-flex h-6 w-6 items-center justify-center rounded-lg border"
            style={{
              borderColor: 'var(--stage-border)',
              backgroundColor: 'color-mix(in srgb, var(--stage-fg) 5%, transparent)',
            }}
          >
            <Cpu className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
          <span>
            {layerLabel} {String(component.layerIndex + 1).padStart(2, '0')}
          </span>
        </div>

        <h2 className="mt-1 text-2xl font-semibold tracking-[-0.03em]" style={{ color: 'var(--stage-fg)' }}>
          {localize(component.name)}
        </h2>

        <p className="mt-2.5 text-sm leading-relaxed" style={{ color: 'var(--stage-secondary)' }}>
          {renderTextWithTechGlosses(localize(component.summary))}
        </p>
      </div>

      <div className="mt-6">
        <h3
          className="mb-2 border-b pb-2 text-[11px] font-semibold tracking-[0.12em] uppercase"
          style={{ borderColor: 'var(--stage-border)', color: 'var(--stage-muted)' }}
        >
          {specsHeading}
        </h3>

        <dl>
          {component.keySpecs.map((spec, idx) => (
            <motion.div
              key={`${component.id}-${idx}`}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2, delay: Math.min(idx * 0.035, 0.2), ease: APPLE_EASE }}
              className="grid grid-cols-[minmax(110px,0.9fr)_1.2fr] items-baseline gap-4 border-b px-1 py-3 text-[13px] last:border-b-0"
              style={{ borderColor: 'var(--stage-border)' }}
            >
              <dt className="font-medium" style={{ color: 'var(--stage-muted)' }}>
                {localize(spec.label)}
              </dt>
              <dd className="text-right font-medium tabular-nums" style={{ color: 'var(--stage-fg)' }}>
                {renderTextWithTechGlosses(localize(spec.value))}
              </dd>
            </motion.div>
          ))}
        </dl>
      </div>
    </motion.div>
  );
}
