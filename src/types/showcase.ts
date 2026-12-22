export type ShowcaseView = 'lineup' | 'detail' | 'compare';
export type DetailTab = 'exterior' | 'teardown';
export type ViewportPreset = 'desktop' | 'tablet' | 'phone';
export type Locale = 'en' | 'vi';

export interface ThemeContrastPalette {
  backgroundHex: string;
  floorTintHex: string;
  isLightBackground: boolean;
  textPrimary: string;         // Guaranteed >= 4.5:1 against backgroundHex
  textSecondary: string;
  textMuted: string;
  surfaceGlass: string;
  surfaceBorder: string;
  accentBg: string;
  accentText: string;
}

export interface CompareSlotState {
  modelId: string;
  colorId: string;
  duoFoldAngle: number;        // 0 (closed) .. 180 (flat open)
}
