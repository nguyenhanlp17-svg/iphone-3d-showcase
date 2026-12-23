'use client';

import React from 'react';

interface StudioShimmerProps {
  label?: string;
  compact?: boolean;
  className?: string;
}

export default function StudioShimmer({
  label,
  compact = false,
  className = '',
}: StudioShimmerProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={label ?? 'Loading 3D studio'}
      className={`flex h-full w-full flex-col items-center justify-center gap-3 px-6 select-none ${className}`}
    >
      <div
        className={`studio-shimmer rounded-2xl border ${
          compact ? 'h-24 w-16' : 'h-40 w-24 sm:h-48 sm:w-28'
        }`}
        style={{
          borderColor: 'var(--stage-border)',
          boxShadow: 'var(--hig-inset-highlight)',
        }}
      />
      <div className="flex flex-col items-center gap-1.5">
        <div className="studio-shimmer h-2 w-24 rounded-full" />
        {label && (
          <span
            className="text-[11px] font-medium tracking-tight opacity-70"
            style={{ color: 'var(--stage-muted)' }}
          >
            {label}
          </span>
        )}
      </div>
    </div>
  );
}
