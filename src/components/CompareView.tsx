'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { motion } from 'motion/react';
import { ArrowLeft, ArrowLeftRight, Check, RotateCcw } from 'lucide-react';
import type { IPhoneColorVariant, IPhoneModelSpec } from '@/types/iphone';
import type { CompareSlotState, Locale } from '@/types/showcase';
import { transient3DState } from '@/store/useShowcaseStore';
import { localizeVideoPlayback } from '@/i18n/dictionary';
import { useTranslation } from '@/i18n/useTranslation';
import StudioShimmer from './StudioShimmer';
import { renderTextWithTechGlosses } from './TechGlossBadge';

const CompareStage3D = dynamic(() => import('@/engine3d/CompareStage3D'), {
  ssr: false,
  loading: () => <StudioShimmer />,
});

interface CompareViewProps {
  models: IPhoneModelSpec[];
  compareSlots: [CompareSlotState, CompareSlotState];
  leftModel: IPhoneModelSpec;
  leftColor: IPhoneColorVariant;
  rightModel: IPhoneModelSpec;
  rightColor: IPhoneColorVariant;
  showDiffOnly: boolean;
  locale: Locale;
  isCompactViewport: boolean;
  enableBackdropBlur: boolean;
  onBack: () => void;
  onUpdateSlot: (slotIndex: 0 | 1, patch: Partial<CompareSlotState>) => void;
  onSwapSlots?: () => void;
  onResetAngles?: () => void;
  onToggleDiffOnly: () => void;
}

interface CompareRow {
  key: string;
  label: string;
  leftVal: string;
  rightVal: string;
  isDifferent: boolean;
}

interface CompareGroup {
  id: string;
  title: string;
  rows: CompareRow[];
}

function formatDim(m: IPhoneModelSpec, isVi: boolean): string {
  if (m.dimensions.folded) {
    return isVi
      ? `Mở: ${m.dimensions.heightMm}×${m.dimensions.widthMm}×${m.dimensions.depthMm} mm\nGập: ${m.dimensions.folded.heightMm}×${m.dimensions.folded.widthMm}×${m.dimensions.folded.depthMm} mm`
      : `Unfolded: ${m.dimensions.heightMm}×${m.dimensions.widthMm}×${m.dimensions.depthMm} mm\nFolded: ${m.dimensions.folded.heightMm}×${m.dimensions.folded.widthMm}×${m.dimensions.folded.depthMm} mm`;
  }
  return `${m.dimensions.heightMm} × ${m.dimensions.widthMm} × ${m.dimensions.depthMm} mm`;
}

function formatDisplaySize(m: IPhoneModelSpec, isVi: boolean): string {
  if (m.display.outerDisplay) {
    return isVi
      ? `Trong ${m.display.sizeInches}" / Ngoài ${m.display.outerDisplay.sizeInches}"`
      : `Inner ${m.display.sizeInches}" / Outer ${m.display.outerDisplay.sizeInches}"`;
  }
  return `${m.display.sizeInches}"`;
}

function buildCompareGroups(
  left: IPhoneModelSpec,
  right: IPhoneModelSpec,
  locale: Locale
): CompareGroup[] {
  const isVi = locale === 'vi';
  const loc = (b: { en: string; vi: string }) => (isVi ? b.vi : b.en);
  const row = (
    key: string,
    label: string,
    leftPair: { en: string; vi: string } | string,
    rightPair: { en: string; vi: string } | string
  ): CompareRow => {
    const leftEn = typeof leftPair === 'string' ? leftPair : leftPair.en;
    const rightEn = typeof rightPair === 'string' ? rightPair : rightPair.en;
    const leftVal = typeof leftPair === 'string' ? leftPair : loc(leftPair);
    const rightVal = typeof rightPair === 'string' ? rightPair : loc(rightPair);
    return {
      key,
      label,
      leftVal,
      rightVal,
      isDifferent: leftEn.trim().toLowerCase() !== rightEn.trim().toLowerCase(),
    };
  };

  return [
    {
      id: 'design',
      title: isVi ? 'Thiết kế & Kích thước' : 'Design & Dimensions',
      rows: [
        row('year', isVi ? 'Năm ra mắt' : 'Release Year', String(left.releaseYear), String(right.releaseYear)),
        row('dim', isVi ? 'Kích thước' : 'Dimensions', { en: formatDim(left, false), vi: formatDim(left, true) }, { en: formatDim(right, false), vi: formatDim(right, true) }),
        row('weight', isVi ? 'Trọng lượng' : 'Weight', `${left.dimensions.weightG} g`, `${right.dimensions.weightG} g`),
        row('frame', isVi ? 'Chất liệu khung' : 'Frame Material', left.connectivity.frameMaterial, right.connectivity.frameMaterial),
        row('water', isVi ? 'Kháng nước / bụi' : 'Water Resistance', left.connectivity.waterResistance, right.connectivity.waterResistance),
      ],
    },
    {
      id: 'display',
      title: isVi ? 'Màn hình' : 'Display',
      rows: [
        row('size', isVi ? 'Kích thước' : 'Size', { en: formatDisplaySize(left, false), vi: formatDisplaySize(left, true) }, { en: formatDisplaySize(right, false), vi: formatDisplaySize(right, true) }),
        row('panel', isVi ? 'Tấm nền' : 'Panel Type', left.display.panelType, right.display.panelType),
        row('res', isVi ? 'Độ phân giải' : 'Resolution', `${left.display.resolutionPx} (${left.display.ppi} ppi)`, `${right.display.resolutionPx} (${right.display.ppi} ppi)`),
        row('hz', isVi ? 'Tần số quét' : 'Refresh Rate', left.display.refreshRateHz, right.display.refreshRateHz),
        row('nits', isVi ? 'Độ sáng tối đa' : 'Peak Brightness', left.display.peakBrightnessNits, right.display.peakBrightnessNits),
      ],
    },
    {
      id: 'chip',
      title: isVi ? 'Chip & Bộ nhớ' : 'Chip & Memory',
      rows: [
        row('chip', isVi ? 'Vi xử lý' : 'Chip', `${left.performance.chipName} (${left.performance.processNm})`, `${right.performance.chipName} (${right.performance.processNm})`),
        row('cpu', 'CPU', left.performance.cpuSpec, right.performance.cpuSpec),
        row('gpu', 'GPU', left.performance.gpuSpec, right.performance.gpuSpec),
        row('ram', 'RAM', left.performance.ramGb, right.performance.ramGb),
        row('storage', isVi ? 'Bộ nhớ trong' : 'Storage Options', left.performance.storageOptions.join(' / '), right.performance.storageOptions.join(' / ')),
      ],
    },
    {
      id: 'camera',
      title: 'Camera',
      rows: [
        row(
          'rear',
          isVi ? 'Camera sau' : 'Rear Camera',
          {
            en: left.camera.rearModules.map((m) => m.en).join(' · '),
            vi: left.camera.rearModules.map((m) => m.vi).join(' · '),
          },
          {
            en: right.camera.rearModules.map((m) => m.en).join(' · '),
            vi: right.camera.rearModules.map((m) => m.vi).join(' · '),
          }
        ),
        row('front', isVi ? 'Camera trước' : 'Front Camera', left.camera.frontCamera, right.camera.frontCamera),
        row('video', isVi ? 'Quay video' : 'Video Recording', left.camera.videoRecording, right.camera.videoRecording),
      ],
    },
    {
      id: 'battery',
      title: isVi ? 'Pin & Kết nối' : 'Battery & Connectivity',
      rows: [
        row('battery', isVi ? 'Dung lượng pin' : 'Battery Capacity', left.connectivity.batteryMah, right.connectivity.batteryMah),
        row(
          'playback',
          isVi ? 'Xem video' : 'Video Playback',
          {
            en: localizeVideoPlayback(left.connectivity.videoPlaybackHours, 'en'),
            vi: localizeVideoPlayback(left.connectivity.videoPlaybackHours, 'vi'),
          },
          {
            en: localizeVideoPlayback(right.connectivity.videoPlaybackHours, 'en'),
            vi: localizeVideoPlayback(right.connectivity.videoPlaybackHours, 'vi'),
          }
        ),
        row('wired', isVi ? 'Sạc có dây' : 'Wired Charging', left.connectivity.wiredCharging, right.connectivity.wiredCharging),
        row('wireless', isVi ? 'Sạc không dây' : 'Wireless Charging', left.connectivity.wirelessCharging, right.connectivity.wirelessCharging),
        row('port', isVi ? 'Cổng kết nối' : 'Connector', left.connectivity.portType, right.connectivity.portType),
        row('bio', isVi ? 'Sinh trắc học' : 'Biometrics', left.connectivity.biometrics, right.connectivity.biometrics),
        row('sim', 'SIM', left.connectivity.simSupport, right.connectivity.simSupport),
        row('net', isVi ? 'Mạng di động' : 'Cellular', left.connectivity.cellular, right.connectivity.cellular),
      ],
    },
  ];
}

export default function CompareView({
  models,
  compareSlots,
  leftModel,
  leftColor,
  rightModel,
  rightColor,
  showDiffOnly,
  locale,
  isCompactViewport,
  enableBackdropBlur,
  onBack,
  onUpdateSlot,
  onSwapSlots,
  onResetAngles,
  onToggleDiffOnly,
}: CompareViewProps) {
  const { t } = useTranslation();
  const isVi = locale === 'vi';
  const [foldDrag, setFoldDrag] = useState<[number | null, number | null]>([null, null]);
  const throttleRefs = useRef<[number | null, number | null]>([null, null]);

  const foldUi: [number, number] = [
    foldDrag[0] ?? compareSlots[0].duoFoldAngle,
    foldDrag[1] ?? compareSlots[1].duoFoldAngle,
  ];

  useEffect(() => {
    const timers = throttleRefs.current;
    return () => {
      if (timers[0] !== null) window.clearTimeout(timers[0]);
      if (timers[1] !== null) window.clearTimeout(timers[1]);
    };
  }, []);

  const handleModelChange = useCallback(
    (slotIndex: 0 | 1, newModelId: string) => {
      const nextModel = models.find((m) => m.id === newModelId);
      if (!nextModel) return;
      const defaultAngle = nextModel.isFoldable ? 118 : 180;
      transient3DState.compareDuoFoldAngles[slotIndex] = defaultAngle;
      setFoldDrag((prev) => (slotIndex === 0 ? [null, prev[1]] : [prev[0], null]));
      onUpdateSlot(slotIndex, {
        modelId: nextModel.id,
        colorId: nextModel.heroColorId,
        duoFoldAngle: defaultAngle,
      });
    },
    [models, onUpdateSlot]
  );

  const handleFoldChange = useCallback(
    (slotIndex: 0 | 1, rawDeg: number) => {
      const clamped = Math.max(0, Math.min(180, rawDeg));
      transient3DState.compareDuoFoldAngles[slotIndex] = clamped;
      setFoldDrag((prev) =>
        slotIndex === 0 ? [clamped, prev[1]] : [prev[0], clamped]
      );

      if (throttleRefs.current[slotIndex] === null) {
        throttleRefs.current[slotIndex] = window.setTimeout(() => {
          throttleRefs.current[slotIndex] = null;
          onUpdateSlot(slotIndex, {
            duoFoldAngle: transient3DState.compareDuoFoldAngles[slotIndex],
          });
        }, 80);
      }
    },
    [onUpdateSlot]
  );

  const handleFoldCommit = useCallback(
    (slotIndex: 0 | 1) => {
      const ref = throttleRefs.current[slotIndex];
      if (ref !== null) {
        window.clearTimeout(ref);
        throttleRefs.current[slotIndex] = null;
      }
      onUpdateSlot(slotIndex, {
        duoFoldAngle: transient3DState.compareDuoFoldAngles[slotIndex],
      });
      setFoldDrag((prev) => (slotIndex === 0 ? [null, prev[1]] : [prev[0], null]));
    },
    [onUpdateSlot]
  );

  const groups = useMemo(
    () => buildCompareGroups(leftModel, rightModel, locale),
    [leftModel, rightModel, locale]
  );

  const visibleGroups = useMemo(() => {
    if (!showDiffOnly) return groups;
    return groups
      .map((g) => ({ ...g, rows: g.rows.filter((r) => r.isDifferent) }))
      .filter((g) => g.rows.length > 0);
  }, [groups, showDiffOnly]);

  const pillSurface: React.CSSProperties = {
    borderColor: 'var(--stage-border)',
    backgroundColor: enableBackdropBlur
      ? 'var(--stage-surface)'
      : 'color-mix(in srgb, var(--stage-bg) 88%, transparent)',
    color: 'var(--stage-fg)',
  };

  return (
    <div className="scrollbar-hide flex h-full w-full flex-col overflow-y-auto">
      {/* Top Bar */}
      <div
        className={`sticky top-0 z-30 flex shrink-0 items-center justify-between gap-2 border-b px-4 py-2.5 sm:px-6 ${
          enableBackdropBlur ? 'backdrop-blur-md' : ''
        }`}
        style={{
          borderColor: 'var(--stage-border)',
          backgroundColor: enableBackdropBlur
            ? 'var(--stage-surface)'
            : 'color-mix(in srgb, var(--stage-bg) 92%, transparent)',
        }}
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

        <h1 className="text-sm font-semibold tracking-[-0.02em] sm:text-[15px]">
          {isVi ? 'So sánh iPhone' : 'Compare iPhone'}
        </h1>

        <button
          type="button"
          aria-pressed={showDiffOnly}
          onClick={onToggleDiffOnly}
          className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium tracking-tight transition-all duration-200 focus-visible:outline-none focus-visible:ring-2"
          style={{
            borderColor: showDiffOnly ? 'var(--stage-fg)' : 'var(--stage-border)',
            backgroundColor: showDiffOnly
              ? 'var(--stage-fg)'
              : 'color-mix(in srgb, var(--stage-fg) 4%, transparent)',
            color: showDiffOnly ? 'var(--stage-bg)' : 'var(--stage-fg)',
          }}
        >
          {showDiffOnly && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
          <span>{isVi ? 'Chỉ điểm khác' : 'Differences Only'}</span>
        </button>
      </div>

      {/* 2-slot Model Selectors + Swap / Reset actions */}
      <div className="mx-auto grid w-full max-w-[1180px] grid-cols-2 gap-3 px-4 pt-4 sm:gap-6 sm:px-6">
        {(
          [
            { slotIndex: 0 as const, model: leftModel, color: leftColor },
            { slotIndex: 1 as const, model: rightModel, color: rightColor },
          ] as const
        ).map(({ slotIndex, model }) => (
          <div key={slotIndex} className="flex flex-col gap-1.5">
            <label
              htmlFor={`compare-select-${slotIndex}`}
              className="text-[10px] font-semibold tracking-[0.12em] uppercase"
              style={{ color: 'var(--stage-muted)' }}
            >
              {isVi ? `Máy ${slotIndex + 1}` : `Device ${slotIndex + 1}`}
            </label>
            <select
              id={`compare-select-${slotIndex}`}
              value={model.id}
              onChange={(e) => handleModelChange(slotIndex, e.target.value)}
              className="w-full cursor-pointer rounded-xl border px-3 py-2 text-[13px] font-medium tracking-tight focus-visible:outline-none focus-visible:ring-2 sm:text-sm"
              style={{
                borderColor: 'var(--stage-border)',
                backgroundColor: 'color-mix(in srgb, var(--stage-bg) 88%, var(--stage-fg) 6%)',
                color: 'var(--stage-fg)',
                boxShadow: 'var(--hig-inset-highlight)',
              }}
            >
              {models.map((m) => (
                <option
                  key={m.id}
                  value={m.id}
                  style={{ backgroundColor: 'var(--stage-bg)', color: 'var(--stage-fg)' }}
                >
                  {m.name} ({m.releaseYear})
                </option>
              ))}
            </select>
          </div>
        ))}
      </div>

      {/* Compact centered studio action strip: Swap Slots & Reset Angles */}
      <div className="mx-auto mt-2.5 flex w-full max-w-[1180px] items-center justify-center gap-2 px-4 sm:px-6">
        {onSwapSlots && (
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={() => {
              setFoldDrag([null, null]);
              onSwapSlots();
            }}
            aria-label={t('compareSwap')}
            className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11.5px] font-medium tracking-tight transition-opacity hover:opacity-85 focus-visible:outline-none focus-visible:ring-2"
            style={{
              ...pillSurface,
              boxShadow: 'var(--hig-inset-highlight)',
            }}
          >
            <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t('compareSwap')}</span>
          </motion.button>
        )}

        {onResetAngles && (
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={onResetAngles}
            aria-label={t('compareResetAngles')}
            className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11.5px] font-medium tracking-tight transition-opacity hover:opacity-85 focus-visible:outline-none focus-visible:ring-2"
            style={{
              ...pillSurface,
              boxShadow: 'var(--hig-inset-highlight)',
            }}
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t('compareResetAngles')}</span>
          </motion.button>
        )}
      </div>

      {/* Single-Canvas True-Scale 3D Compare Stage */}
      <div className="mx-auto mt-3 w-full max-w-[1180px] px-4 sm:px-6">
        <div
          className="relative w-full overflow-hidden rounded-3xl border"
          style={{
            borderColor: 'var(--stage-border)',
            height: isCompactViewport ? '320px' : '44vh',
            minHeight: isCompactViewport ? '280px' : '320px',
            maxHeight: '500px',
            backgroundColor: 'color-mix(in srgb, var(--stage-fg) 2.5%, transparent)',
            boxShadow: 'var(--hig-inset-highlight)',
          }}
        >
          <CompareStage3D
            leftModel={leftModel}
            leftColor={leftColor}
            rightModel={rightModel}
            rightColor={rightColor}
            isCompactViewport={isCompactViewport}
          />
          <p
            className="pointer-events-none absolute inset-x-0 bottom-2.5 text-center text-[11px] font-medium"
            style={{ color: 'var(--stage-muted)' }}
          >
            {isVi
              ? 'Tỷ lệ kích thước thực tế · Kéo trái/phải để xoay riêng từng máy'
              : 'True-scale ratio · Drag each device independently to rotate'}
          </p>
        </div>

        {/* Independent per-slot color swatches & Duo fold sliders */}
        <div className="mt-3 grid grid-cols-2 gap-3 sm:gap-6">
          {(
            [
              { slotIndex: 0 as const, model: leftModel, color: leftColor },
              { slotIndex: 1 as const, model: rightModel, color: rightColor },
            ] as const
          ).map(({ slotIndex, model, color }) => (
            <div
              key={slotIndex}
              className="flex flex-col items-center gap-2 rounded-2xl border px-3 py-2.5 sm:px-4"
              style={{
                borderColor: 'var(--stage-border)',
                backgroundColor: 'color-mix(in srgb, var(--stage-fg) 3%, transparent)',
              }}
            >
              <div className="flex flex-wrap items-center justify-center gap-1.5">
                {model.colors.map((c) => {
                  const selected = c.id === color.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      aria-label={`${model.name} ${isVi ? c.name.vi : c.name.en}`}
                      title={isVi ? c.name.vi : c.name.en}
                      onClick={() => onUpdateSlot(slotIndex, { colorId: c.id })}
                      className="h-4 w-4 rounded-full transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2"
                      style={{
                        backgroundColor: c.bodyHex,
                        boxShadow: selected
                          ? '0 0 0 2px var(--stage-bg), 0 0 0 3.2px var(--stage-fg)'
                          : 'inset 0 0 0 1px rgba(128,128,128,0.45)',
                      }}
                    />
                  );
                })}
              </div>
              <span className="truncate text-[11px] font-medium" style={{ color: 'var(--stage-secondary)' }}>
                {isVi ? color.name.vi : color.name.en}
              </span>

              {model.isFoldable && (
                <div className="mt-1 flex w-full max-w-[240px] flex-col gap-1">
                  <div className="flex items-center justify-between text-[10px] font-medium">
                    <span style={{ color: 'var(--stage-muted)' }}>
                      {isVi ? 'Góc gập / mở' : 'Fold angle'}
                    </span>
                    <span className="font-mono tabular-nums" style={{ color: 'var(--stage-fg)' }}>
                      {Math.round(foldUi[slotIndex])}°
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={180}
                    step={1}
                    value={foldUi[slotIndex]}
                    aria-label={`${model.name} fold angle`}
                    onChange={(e) => handleFoldChange(slotIndex, Number(e.target.value))}
                    onPointerUp={() => handleFoldCommit(slotIndex)}
                    onBlur={() => handleFoldCommit(slotIndex)}
                    className="studio-slider w-full"
                  />
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Bottom Comparison Table across 5 groups */}
      <div className="mx-auto mt-6 mb-10 w-full max-w-[1180px] px-4 sm:px-6">
        {visibleGroups.length === 0 ? (
          <div
            className="rounded-2xl border px-6 py-10 text-center text-sm"
            style={{ borderColor: 'var(--stage-border)', color: 'var(--stage-secondary)' }}
          >
            {isVi
              ? 'Hai thiết bị đang chọn có thông số hoàn toàn giống nhau.'
              : 'Both selected devices have identical hardware specifications.'}
          </div>
        ) : (
          <div className="space-y-6">
            {visibleGroups.map((group) => (
              <section key={group.id}>
                <h2
                  className="mb-2 border-b pb-2 text-[11px] font-semibold tracking-[0.12em] uppercase"
                  style={{ borderColor: 'var(--stage-border)', color: 'var(--stage-muted)' }}
                >
                  {group.title}
                </h2>
                <div>
                  {group.rows.map((r) => (
                    <div
                      key={r.key}
                      className={`grid items-baseline gap-3 border-b px-2 py-3 text-[12px] last:border-b-0 sm:text-[13px] ${
                        isCompactViewport
                          ? 'grid-cols-2'
                          : 'grid-cols-[minmax(130px,0.75fr)_1fr_1fr]'
                      }`}
                      style={{
                        borderColor: 'var(--stage-border)',
                        backgroundColor: r.isDifferent
                          ? 'color-mix(in srgb, var(--stage-fg) 3.5%, transparent)'
                          : 'transparent',
                      }}
                    >
                      <div
                        className={`flex items-center gap-1.5 font-medium ${
                          isCompactViewport ? 'col-span-2 text-[11px] uppercase tracking-wider' : ''
                        }`}
                        style={{ color: 'var(--stage-muted)' }}
                      >
                        {r.isDifferent && !showDiffOnly && (
                          <span
                            aria-hidden="true"
                            className="h-1.5 w-1.5 shrink-0 rounded-full"
                            style={{ backgroundColor: 'var(--stage-accent)' }}
                          />
                        )}
                        <span>{r.label}</span>
                      </div>
                      <div className="whitespace-pre-line font-medium tabular-nums" style={{ color: 'var(--stage-fg)' }}>
                        {renderTextWithTechGlosses(r.leftVal)}
                      </div>
                      <div className="whitespace-pre-line font-medium tabular-nums" style={{ color: 'var(--stage-fg)' }}>
                        {renderTextWithTechGlosses(r.rightVal)}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
