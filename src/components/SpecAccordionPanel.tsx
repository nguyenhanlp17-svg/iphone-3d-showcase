'use client';

import React, { useCallback, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { BatteryCharging, Camera, ChevronDown, Cpu, Maximize2, Ruler } from 'lucide-react';
import type { IPhoneColorVariant, IPhoneModelSpec } from '@/types/iphone';
import type { Locale } from '@/types/showcase';
import type { GpuQualityTier } from '@/engine3d/performanceTier';
import { localizeVideoPlayback } from '@/i18n/dictionary';
import { useTranslation } from '@/i18n/useTranslation';
import { renderTextWithTechGlosses } from './TechGlossBadge';

const APPLE_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

interface SpecAccordionPanelProps {
  model: IPhoneModelSpec;
  activeColor: IPhoneColorVariant;
  isDuoFolded: boolean;
  locale: Locale;
  gpuTier?: GpuQualityTier;
}

interface SpecRowItem {
  key: string;
  label: string;
  value: string;
  highlight?: boolean;
}

interface SpecGroupItem {
  id: string;
  title: string;
  rows: SpecRowItem[];
}

function buildSpecGroups(
  model: IPhoneModelSpec,
  activeColor: IPhoneColorVariant,
  isDuoFolded: boolean,
  locale: Locale
): SpecGroupItem[] {
  const loc = (b: { en: string; vi: string }) => (locale === 'vi' ? b.vi : b.en);
  const isVi = locale === 'vi';

  const designRows: SpecRowItem[] = [];

  if (model.dimensions.folded) {
    designRows.push(
      {
        key: 'dim-folded',
        label: isVi ? 'Kích thước (Gập)' : 'Dimensions (Folded)',
        value: `${model.dimensions.folded.heightMm} × ${model.dimensions.folded.widthMm} × ${model.dimensions.folded.depthMm} mm`,
        highlight: isDuoFolded,
      },
      {
        key: 'dim-unfolded',
        label: isVi ? 'Kích thước (Mở phẳng)' : 'Dimensions (Unfolded)',
        value: `${model.dimensions.heightMm} × ${model.dimensions.widthMm} × ${model.dimensions.depthMm} mm`,
        highlight: !isDuoFolded,
      }
    );
  } else {
    designRows.push({
      key: 'dim',
      label: isVi ? 'Kích thước' : 'Dimensions',
      value: `${model.dimensions.heightMm} × ${model.dimensions.widthMm} × ${model.dimensions.depthMm} mm`,
    });
  }

  designRows.push(
    {
      key: 'weight',
      label: isVi ? 'Trọng lượng' : 'Weight',
      value: `${model.dimensions.weightG} g`,
    },
    {
      key: 'frame',
      label: isVi ? 'Chất liệu khung' : 'Frame Material',
      value: loc(model.connectivity.frameMaterial),
    },
    {
      key: 'water',
      label: isVi ? 'Kháng nước / bụi' : 'Water & Dust Resistance',
      value: model.connectivity.waterResistance,
    },
    {
      key: 'color',
      label: isVi ? 'Phiên bản màu' : 'Selected Finish',
      value: loc(activeColor.name),
    },
    {
      key: 'all-colors',
      label: isVi ? 'Tất cả màu sắc' : 'Available Finishes',
      value: model.colors.map((c) => loc(c.name)).join(' · '),
    }
  );

  const displayRows: SpecRowItem[] = [];
  if (model.display.outerDisplay) {
    displayRows.push(
      {
        key: 'disp-outer',
        label: isVi ? 'Màn hình ngoài (Gập)' : 'Outer Display (Folded)',
        value: `${model.display.outerDisplay.sizeInches}" · ${model.display.outerDisplay.resolutionPx} · ${model.display.outerDisplay.ppi} ppi · ${model.display.outerDisplay.refreshRateHz}`,
        highlight: isDuoFolded,
      },
      {
        key: 'disp-inner',
        label: isVi ? 'Màn hình trong (Mở)' : 'Inner Display (Unfolded)',
        value: `${model.display.sizeInches}" · ${model.display.resolutionPx} · ${model.display.ppi} ppi · ${model.display.refreshRateHz}`,
        highlight: !isDuoFolded,
      }
    );
  } else {
    displayRows.push(
      {
        key: 'disp-size',
        label: isVi ? 'Kích thước' : 'Size',
        value: `${model.display.sizeInches}"`,
      },
      {
        key: 'disp-res',
        label: isVi ? 'Độ phân giải' : 'Resolution',
        value: `${model.display.resolutionPx} (${model.display.ppi} ppi)`,
      },
      {
        key: 'disp-refresh',
        label: isVi ? 'Tần số quét' : 'Refresh Rate',
        value: model.display.refreshRateHz,
      }
    );
  }

  displayRows.push(
    {
      key: 'disp-panel',
      label: isVi ? 'Công nghệ tấm nền' : 'Panel Type',
      value: loc(model.display.panelType),
    },
    {
      key: 'disp-bright',
      label: isVi ? 'Độ sáng tối đa' : 'Peak Brightness',
      value: model.display.peakBrightnessNits,
    }
  );

  const chipRows: SpecRowItem[] = [
    {
      key: 'chip',
      label: isVi ? 'Vi xử lý' : 'Chip',
      value: `${model.performance.chipName} (${model.performance.processNm})`,
    },
    {
      key: 'cpu',
      label: 'CPU',
      value: loc(model.performance.cpuSpec),
    },
    {
      key: 'gpu',
      label: 'GPU',
      value: loc(model.performance.gpuSpec),
    },
    {
      key: 'neural',
      label: 'Neural Engine',
      value: loc(model.performance.neuralEngine),
    },
    {
      key: 'ram',
      label: 'RAM',
      value: model.performance.ramGb,
    },
    {
      key: 'storage',
      label: isVi ? 'Bộ nhớ trong' : 'Storage Options',
      value: model.performance.storageOptions.join(' / '),
    },
  ];

  const cameraRows: SpecRowItem[] = [
    ...model.camera.rearModules.map((mod, idx) => ({
      key: `rear-${idx}`,
      label: isVi ? `Camera sau ${idx + 1}` : `Rear Lens ${idx + 1}`,
      value: loc(mod),
    })),
    {
      key: 'front',
      label: isVi ? 'Camera trước' : 'Front Camera',
      value: loc(model.camera.frontCamera),
    },
    {
      key: 'video',
      label: isVi ? 'Quay video' : 'Video Recording',
      value: loc(model.camera.videoRecording),
    },
  ];

  const batteryRows: SpecRowItem[] = [
    {
      key: 'bat-cap',
      label: isVi ? 'Dung lượng pin' : 'Battery Capacity',
      value: model.connectivity.batteryMah,
    },
    {
      key: 'bat-video',
      label: isVi ? 'Xem video liên tục' : 'Video Playback',
      value: localizeVideoPlayback(model.connectivity.videoPlaybackHours, locale),
    },
    {
      key: 'bat-wired',
      label: isVi ? 'Sạc có dây' : 'Wired Charging',
      value: loc(model.connectivity.wiredCharging),
    },
    {
      key: 'bat-wireless',
      label: isVi ? 'Sạc không dây' : 'Wireless Charging',
      value: loc(model.connectivity.wirelessCharging),
    },
    {
      key: 'port',
      label: isVi ? 'Cổng kết nối' : 'Connector',
      value: model.connectivity.portType,
    },
    {
      key: 'sim',
      label: 'SIM',
      value: loc(model.connectivity.simSupport),
    },
    {
      key: 'cellular',
      label: isVi ? 'Mạng di động' : 'Cellular',
      value: model.connectivity.cellular,
    },
    {
      key: 'wireless',
      label: 'Wi-Fi / Bluetooth',
      value: model.connectivity.wifiBluetooth,
    },
    {
      key: 'bio',
      label: isVi ? 'Xác thực sinh trắc' : 'Biometrics',
      value: model.connectivity.biometrics,
    },
  ];

  return [
    {
      id: 'design',
      title: isVi ? 'Thiết kế & Kích thước' : 'Design & Dimensions',
      rows: designRows,
    },
    {
      id: 'display',
      title: isVi ? 'Màn hình' : 'Display',
      rows: displayRows,
    },
    {
      id: 'chip',
      title: isVi ? 'Chip & Bộ nhớ' : 'Chip & Memory',
      rows: chipRows,
    },
    {
      id: 'camera',
      title: 'Camera',
      rows: cameraRows,
    },
    {
      id: 'battery',
      title: isVi ? 'Pin & Kết nối' : 'Battery & Connectivity',
      rows: batteryRows,
    },
  ];
}

function extractCameraHeadline(model: IPhoneModelSpec, locale: Locale): { primary: string; sub: string } {
  const firstMod = locale === 'vi' ? model.camera.rearModules[0]?.vi : model.camera.rearModules[0]?.en;
  const mpMatch = firstMod?.match(/(\d+(?:\.\d+)?\s?MP)/i);
  const count = model.camera.rearModules.length;
  const primary = mpMatch ? mpMatch[1].replace(/\s+/g, '') : `${count}×`;
  const sub =
    locale === 'vi'
      ? count === 1
        ? '1 ống kính sau'
        : `${count} ống kính sau`
      : count === 1
        ? 'Single rear camera'
        : `${count} rear cameras`;
  return { primary, sub };
}

function SpecAccordionPanelBase({
  model,
  activeColor,
  isDuoFolded,
  locale,
  gpuTier = 'medium',
}: SpecAccordionPanelProps) {
  const { t } = useTranslation();

  // Apple HIG Progressive Disclosure: ONLY the first group is expanded initially
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    design: true,
    display: false,
    chip: false,
    camera: false,
    battery: false,
  });

  const handleCardPointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (gpuTier === 'low' || e.pointerType !== 'mouse') return;
      const el = e.currentTarget;
      const rect = el.getBoundingClientRect();
      el.style.setProperty('--bento-mx', `${(e.clientX - rect.left).toFixed(1)}px`);
      el.style.setProperty('--bento-my', `${(e.clientY - rect.top).toFixed(1)}px`);
      el.style.setProperty('--bento-opacity', '1');
    },
    [gpuTier]
  );

  const handleCardPointerLeave = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.style.setProperty('--bento-opacity', '0');
  }, []);

  const groups = buildSpecGroups(model, activeColor, isDuoFolded, locale);
  const cameraHighlight = extractCameraHeadline(model, locale);

  const bentoCards = [
    {
      id: 'chip',
      label: t('bentoChip'),
      primary: model.performance.chipName,
      sub: `${model.performance.processNm} · ${model.performance.ramGb}`,
      Icon: Cpu,
      spanClass: 'sm:col-span-2',
    },
    {
      id: 'display',
      label: t('bentoDisplay'),
      primary: model.display.outerDisplay
        ? `${model.display.outerDisplay.sizeInches}" / ${model.display.sizeInches}"`
        : `${model.display.sizeInches}"`,
      sub: model.display.refreshRateHz,
      Icon: Maximize2,
      spanClass: 'sm:col-span-2',
    },
    {
      id: 'camera',
      label: t('bentoCamera'),
      primary: cameraHighlight.primary,
      sub: cameraHighlight.sub,
      Icon: Camera,
      spanClass: 'col-span-2 sm:col-span-2',
    },
    {
      id: 'battery',
      label: t('bentoBattery'),
      primary: model.connectivity.batteryMah,
      sub: localizeVideoPlayback(model.connectivity.videoPlaybackHours, locale),
      Icon: BatteryCharging,
      spanClass: 'sm:col-span-3',
    },
    {
      id: 'size',
      label: t('bentoSize'),
      primary: `${model.dimensions.weightG} g`,
      sub: `${model.dimensions.heightMm} × ${model.dimensions.widthMm} × ${model.dimensions.depthMm} mm`,
      Icon: Ruler,
      spanClass: 'sm:col-span-3',
    },
  ] as const;

  const toggleGroup = (id: string) => {
    setOpenGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="flex flex-col">
      {/* Header identity inside right pane */}
      <div className="mb-5 border-b pb-5" style={{ borderColor: 'var(--stage-border)' }}>
        <div
          className="font-mono text-[11px] font-medium tracking-[0.14em] uppercase tabular-nums"
          style={{ color: 'var(--stage-muted)' }}
        >
          {model.releaseYear} ·{' '}
          {locale === 'vi' ? `Dòng ${model.seriesGroup}` : `${model.seriesGroup} Series`}
          {model.isFoldable
            ? isDuoFolded
              ? locale === 'vi'
                ? ' · Đang gập'
                : ' · Folded'
              : locale === 'vi'
                ? ' · Đang mở'
                : ' · Unfolded'
            : ''}
        </div>
        <h1
          className="mt-1 text-3xl font-semibold tracking-[-0.035em] sm:text-[34px]"
          style={{ color: 'var(--stage-fg)' }}
        >
          {model.name}
        </h1>
        <p className="mt-1.5 text-[13px] font-medium" style={{ color: 'var(--stage-secondary)' }}>
          {locale === 'vi' ? activeColor.name.vi : activeColor.name.en} · {model.performance.chipName} ·{' '}
          {model.display.outerDisplay
            ? `${model.display.outerDisplay.sizeInches}" / ${model.display.sizeInches}"`
            : `${model.display.sizeInches}"`}
        </p>
      </div>

      {/* 5-Card Apple HIG Bento Highlights Grid (Concentric Radius: outer 16px, p-3, inner icon rounded-lg) */}
      <div
        aria-label="Key highlights"
        className="mb-6 grid grid-cols-2 gap-2.5 sm:grid-cols-6"
      >
        {bentoCards.map(({ id, label, primary, sub, Icon, spanClass }) => (
          <div
            key={id}
            onPointerMove={handleCardPointerMove}
            onPointerLeave={handleCardPointerLeave}
            className={`hig-card bento-card flex flex-col justify-between rounded-2xl p-3 ${spanClass}`}
          >
            <div className="relative z-10 flex items-center justify-between gap-2">
              <span
                className="truncate text-[10.5px] font-semibold tracking-[0.06em] uppercase"
                style={{ color: 'var(--stage-muted)' }}
              >
                {label}
              </span>
              <span
                className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border"
                style={{
                  borderColor: 'var(--stage-border)',
                  backgroundColor: 'color-mix(in srgb, var(--stage-fg) 5%, transparent)',
                  color: 'var(--stage-secondary)',
                }}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </div>
            <div className="relative z-10 mt-2.5">
              <div
                className="truncate text-[15px] font-semibold tracking-[-0.025em] tabular-nums"
                style={{ color: 'var(--stage-fg)' }}
              >
                {primary}
              </div>
              <div
                className="mt-0.5 truncate text-[11px] font-medium tabular-nums"
                style={{ color: 'var(--stage-muted)' }}
              >
                {sub}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* 5 balanced collapsible hardware spec groups (Progressive Disclosure) */}
      <div>
        {groups.map((group) => {
          const isOpen = openGroups[group.id] ?? false;
          return (
            <section
              key={group.id}
              className="border-b py-1 last:border-b-0"
              style={{ borderColor: 'var(--stage-border)' }}
            >
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => toggleGroup(group.id)}
                className="flex w-full items-center justify-between py-3.5 text-left transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2"
                style={{ color: 'var(--stage-fg)' }}
              >
                <span className="text-[12px] font-semibold tracking-[0.1em] uppercase">
                  {group.title}
                </span>
                <ChevronDown
                  className={`h-4 w-4 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
                  style={{ color: 'var(--stage-muted)' }}
                  aria-hidden="true"
                />
              </button>

              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    key={`${group.id}-content`}
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.24, ease: APPLE_EASE }}
                    className="overflow-hidden"
                  >
                    <dl className="mb-3 space-y-0.5">
                      {group.rows.map((row) => (
                        <div
                          key={row.key}
                          className="grid grid-cols-[minmax(115px,0.85fr)_1.25fr] items-baseline gap-4 rounded-lg px-2 py-2 text-[13px] transition-colors duration-200"
                          style={{
                            backgroundColor: row.highlight
                              ? 'color-mix(in srgb, var(--stage-fg) 6%, transparent)'
                              : 'transparent',
                          }}
                        >
                          <dt
                            className="leading-snug font-medium"
                            style={{
                              color: row.highlight ? 'var(--stage-fg)' : 'var(--stage-muted)',
                            }}
                          >
                            {row.label}
                          </dt>
                          <dd
                            className="text-right leading-snug font-medium tabular-nums"
                            style={{ color: 'var(--stage-fg)' }}
                          >
                            {renderTextWithTechGlosses(row.value)}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </motion.div>
                )}
              </AnimatePresence>
            </section>
          );
        })}
      </div>
    </div>
  );
}

const SpecAccordionPanel = React.memo(SpecAccordionPanelBase);
export default SpecAccordionPanel;
