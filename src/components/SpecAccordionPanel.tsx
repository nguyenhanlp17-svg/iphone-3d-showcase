'use client';

import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import type { IPhoneColorVariant, IPhoneModelSpec } from '@/types/iphone';
import type { Locale } from '@/types/showcase';

interface SpecAccordionPanelProps {
  model: IPhoneModelSpec;
  activeColor: IPhoneColorVariant;
  isDuoFolded: boolean;
  locale: Locale;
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
      value: model.connectivity.videoPlaybackHours,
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

function SpecAccordionPanelBase({
  model,
  activeColor,
  isDuoFolded,
  locale,
}: SpecAccordionPanelProps) {
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    design: true,
    display: true,
    chip: true,
    camera: true,
    battery: true,
  });

  const groups = buildSpecGroups(model, activeColor, isDuoFolded, locale);

  const toggleGroup = (id: string) => {
    setOpenGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="flex flex-col">
      {/* Header identity inside right pane */}
      <div className="mb-6 border-b pb-5" style={{ borderColor: 'var(--stage-border)' }}>
        <div
          className="font-mono text-[11px] font-medium tracking-[0.14em] uppercase tabular-nums"
          style={{ color: 'var(--stage-muted)' }}
        >
          {model.releaseYear} · {model.seriesGroup} {locale === 'vi' ? 'Series' : 'Series'}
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

      {/* 5 balanced collapsible hardware spec groups */}
      <div>
        {groups.map((group) => {
          const isOpen = openGroups[group.id] ?? true;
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

              {isOpen && (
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
                        {row.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}

const SpecAccordionPanel = React.memo(SpecAccordionPanelBase);
export default SpecAccordionPanel;
