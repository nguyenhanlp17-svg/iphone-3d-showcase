'use client';

import React, { useEffect, useId, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { APPLE_TECH_GLOSSES } from '@/i18n/dictionary';
import { useTranslation } from '@/i18n/useTranslation';

const APPLE_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

// Sort longest-first so multi-word terms always match completely
const SORTED_GLOSS_TERMS = Object.keys(APPLE_TECH_GLOSSES).sort(
  (a, b) => b.length - a.length
);

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const TECH_GLOSS_REGEX = new RegExp(
  `(${SORTED_GLOSS_TERMS.map(escapeRegExp).join('|')})`,
  'g'
);

interface TechGlossBadgeProps {
  term: string;
}

export function TechGlossBadge({ term }: TechGlossBadgeProps) {
  const { getAppleTermGloss } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [pinned, setPinned] = useState(false);
  const containerRef = useRef<HTMLSpanElement | null>(null);
  const tooltipId = useId();
  const gloss = getAppleTermGloss(term);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        setIsOpen(false);
        setPinned(false);
      }
    };

    const handlePointerDown = (event: PointerEvent) => {
      if (!containerRef.current) return;
      if (!containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setPinned(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown, true);
    document.addEventListener('pointerdown', handlePointerDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown, true);
      document.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [isOpen]);

  if (!gloss) {
    return <>{term}</>;
  }

  return (
    <span
      ref={containerRef}
      className="relative inline-block"
      onMouseEnter={() => {
        setIsOpen(true);
      }}
      onMouseLeave={() => {
        if (!pinned) {
          setIsOpen(false);
        }
      }}
    >
      <button
        type="button"
        aria-expanded={isOpen}
        aria-describedby={isOpen ? tooltipId : undefined}
        onClick={(e) => {
          e.stopPropagation();
          setPinned((prev) => {
            const next = !prev;
            setIsOpen(next);
            return next;
          });
        }}
        className="tech-gloss-trigger inline cursor-help rounded-sm bg-transparent p-0 text-inherit font-inherit focus-visible:outline-none focus-visible:ring-1"
        style={{
          color: 'var(--stage-fg)',
        }}
      >
        {term}
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.span
            id={tooltipId}
            role="tooltip"
            initial={{ opacity: 0, y: 4, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 2, scale: 0.98 }}
            transition={{ duration: 0.16, ease: APPLE_EASE }}
            className="pointer-events-auto absolute right-0 bottom-full z-50 mb-2 block w-[240px] max-w-[75vw] rounded-xl border px-3 py-2 text-left text-[11.5px] leading-snug font-normal shadow-xl backdrop-blur-md"
            style={{
              backgroundColor: 'color-mix(in srgb, var(--stage-bg) 98%, var(--stage-fg) 2%)',
              borderColor: 'var(--stage-border)',
              color: 'var(--stage-secondary)',
              boxShadow: '0 12px 32px rgba(0, 0, 0, 0.45), var(--hig-inset-highlight)',
            }}
          >
            <span
              className="mb-0.5 block text-[11px] font-semibold tracking-tight"
              style={{ color: 'var(--stage-fg)' }}
            >
              {term}
            </span>
            <span className="block">{gloss}</span>
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
}

/**
 * Splits a specification string and wraps recognized Apple technology terms
 * with accessible interactive `TechGlossBadge` tooltips.
 */
export function renderTextWithTechGlosses(text: string): React.ReactNode {
  if (!text) return text;
  const parts = text.split(TECH_GLOSS_REGEX);
  if (parts.length <= 1) return text;

  const matchedOnce = new Set<string>();
  return parts.map((part, idx) => {
    if (Object.prototype.hasOwnProperty.call(APPLE_TECH_GLOSSES, part)) {
      if (matchedOnce.has(part)) {
        return <React.Fragment key={`${part}-${idx}`}>{part}</React.Fragment>;
      }
      matchedOnce.add(part);
      return <TechGlossBadge key={`${part}-${idx}`} term={part} />;
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export default TechGlossBadge;
