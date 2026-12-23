import type { IPhoneColorVariant } from '@/types/iphone';
import type { ThemeContrastPalette } from '@/types/showcase';

interface RGB {
  r: number;
  g: number;
  b: number;
}

const DEFAULT_DARK_BG = '#0D0E12';

function normalizeHex(hex: string): string {
  const trimmed = hex.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(trimmed)) {
    return (
      '#' +
      trimmed
        .split('')
        .map((c) => c + c)
        .join('')
        .toUpperCase()
    );
  }
  if (/^[0-9a-fA-F]{6}$/.test(trimmed)) {
    return '#' + trimmed.toUpperCase();
  }
  return DEFAULT_DARK_BG;
}

function hexToRgb(hex: string): RGB {
  const clean = normalizeHex(hex).slice(1);
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
}

function srgbChannelToLinear(channel: number): number {
  const v = channel / 255;
  return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
}

function rgbToHex({ r, g, b }: RGB): string {
  const toHex = (n: number) =>
    Math.max(0, Math.min(255, Math.round(n)))
      .toString(16)
      .padStart(2, '0')
      .toUpperCase();
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function mixHex(a: string, b: string, ratioB: number): string {
  const ca = hexToRgb(a);
  const cb = hexToRgb(b);
  const t = Math.max(0, Math.min(1, ratioB));
  return rgbToHex({
    r: ca.r + (cb.r - ca.r) * t,
    g: ca.g + (cb.g - ca.g) * t,
    b: ca.b + (cb.b - ca.b) * t,
  });
}

function ensureContrast(
  preferredHex: string,
  fallbackTargetHex: string,
  bgHex: string,
  minRatio: number
): string {
  if (computeContrastRatio(preferredHex, bgHex) >= minRatio) {
    return normalizeHex(preferredHex);
  }
  for (let step = 1; step <= 20; step += 1) {
    const candidate = mixHex(preferredHex, fallbackTargetHex, step / 20);
    if (computeContrastRatio(candidate, bgHex) >= minRatio) {
      return candidate;
    }
  }
  return normalizeHex(fallbackTargetHex);
}

function getHueSaturation(hex: string): { h: number; s: number; l: number } {
  const { r, g, b } = hexToRgb(hex);
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  const d = max - min;
  if (d === 0) return { h: 0, s: 0, l };
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === rn) h = ((gn - bn) / d + (gn < bn ? 6 : 0)) * 60;
  else if (max === gn) h = ((bn - rn) / d + 2) * 60;
  else h = ((rn - gn) / d + 4) * 60;
  return { h, s, l };
}

export function computeRelativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  const rl = srgbChannelToLinear(r);
  const gl = srgbChannelToLinear(g);
  const bl = srgbChannelToLinear(b);
  return 0.2126 * rl + 0.7152 * gl + 0.0722 * bl;
}

export function computeContrastRatio(fgHex: string, bgHex: string): number {
  const l1 = computeRelativeLuminance(fgHex);
  const l2 = computeRelativeLuminance(bgHex);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

export const COMPARE_NEUTRAL_PALETTE: ThemeContrastPalette = {
  backgroundHex: '#121318',
  floorTintHex: '#181A22',
  isLightBackground: false,
  textPrimary: '#F5F5F7',
  textSecondary: '#C2C2C9',
  textMuted: '#93939D',
  surfaceGlass: 'rgba(255, 255, 255, 0.08)',
  surfaceBorder: 'rgba(255, 255, 255, 0.15)',
  accentBg: '#F5F5F7',
  accentText: '#121318',
};

export function resolveStageThemeForColor(
  color: IPhoneColorVariant
): ThemeContrastPalette {
  const backgroundHex = normalizeHex(color.stageBackgroundHex || DEFAULT_DARK_BG);
  const floorTintHex = normalizeHex(color.stageFloorTintHex || backgroundHex);
  const bgLum = computeRelativeLuminance(backgroundHex);
  const whiteRatio = (1.0 + 0.05) / (bgLum + 0.05);
  const blackRatio = (bgLum + 0.05) / (0.0 + 0.05);
  const isLightBackground = blackRatio >= whiteRatio;

  const { h, s } = getHueSaturation(backgroundHex);
  const isWarm = s > 0.12 && (h <= 65 || h >= 315);
  const isCool = s > 0.12 && h >= 165 && h <= 275;

  if (isLightBackground) {
    const basePrimary = isWarm
      ? '#1E1815'
      : isCool
        ? '#14171C'
        : '#18181B';
    const baseSecondary = isWarm
      ? '#4A3F38'
      : isCool
        ? '#394250'
        : '#404046';
    const baseMuted = isWarm
      ? '#665A52'
      : isCool
        ? '#556070'
        : '#5A5A62';

    const textPrimary = ensureContrast(basePrimary, '#000000', backgroundHex, 4.5);
    const textSecondary = ensureContrast(baseSecondary, '#0B0B0D', backgroundHex, 3.0);
    const textMuted = ensureContrast(baseMuted, '#1C1C1E', backgroundHex, 3.0);
    const accentBg = textPrimary;
    const accentText = ensureContrast('#F7F7F5', '#FFFFFF', accentBg, 4.5);

    return {
      backgroundHex,
      floorTintHex,
      isLightBackground: true,
      textPrimary,
      textSecondary,
      textMuted,
      surfaceGlass: 'rgba(255, 255, 255, 0.56)',
      surfaceBorder: 'rgba(20, 23, 28, 0.14)',
      accentBg,
      accentText,
    };
  }

  const basePrimary = isWarm
    ? '#F5F2EB'
    : isCool
      ? '#F2F5FA'
      : '#F5F5F7';
  const baseSecondary = isWarm
    ? '#C9BFB3'
    : isCool
      ? '#B4C0D0'
      : '#C2C2C9';
  const baseMuted = isWarm
    ? '#9F9488'
    : isCool
      ? '#8B98AB'
      : '#93939D';

  const textPrimary = ensureContrast(basePrimary, '#FFFFFF', backgroundHex, 4.5);
  const textSecondary = ensureContrast(baseSecondary, '#F5F5F7', backgroundHex, 3.0);
  const textMuted = ensureContrast(baseMuted, '#E5E5EA', backgroundHex, 3.0);
  const accentBg = textPrimary;
  const accentText = ensureContrast('#14171C', '#000000', accentBg, 4.5);

  return {
    backgroundHex,
    floorTintHex,
    isLightBackground: false,
    textPrimary,
    textSecondary,
    textMuted,
    surfaceGlass: 'rgba(255, 255, 255, 0.09)',
    surfaceBorder: 'rgba(255, 255, 255, 0.16)',
    accentBg,
    accentText,
  };
}
