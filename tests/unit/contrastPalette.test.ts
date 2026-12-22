import { describe, expect, it } from 'vitest';
import { IPHONE_CATALOG } from '@/data/iphones';
import {
  computeContrastRatio,
  computeRelativeLuminance,
  resolveStageThemeForColor,
} from '@/lib/contrastPalette';

describe('contrastPalette', () => {
  it('computes accurate relative luminance and contrast ratio for black and white', () => {
    expect(computeRelativeLuminance('#000000')).toBeCloseTo(0, 5);
    expect(computeRelativeLuminance('#FFFFFF')).toBeCloseTo(1, 5);
    expect(computeContrastRatio('#FFFFFF', '#000000')).toBeCloseTo(21, 2);
    expect(computeContrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 2);
    expect(computeContrastRatio('#777777', '#777777')).toBeCloseTo(1, 5);
  });

  it('handles 3-digit shorthand hex and mid-tone backgrounds cleanly', () => {
    expect(computeContrastRatio('#fff', '#000')).toBeCloseTo(21, 2);
    const midTheme = resolveStageThemeForColor({
      id: 'mid-tone',
      name: { en: 'Mid Tone', vi: 'Trung tính' },
      bodyHex: '#7A7D82',
      railHex: '#6A6D72',
      metalness: 0.7,
      roughness: 0.35,
      wallpaperGradient: ['#4F5358', '#7A7D82', '#9FA4AA'],
      stageBackgroundHex: '#7A7D82',
      stageFloorTintHex: '#606368',
    });
    expect(
      computeContrastRatio(midTheme.textPrimary, midTheme.backgroundHex)
    ).toBeGreaterThanOrEqual(4.5);
    expect(
      computeContrastRatio(midTheme.textSecondary, midTheme.backgroundHex)
    ).toBeGreaterThanOrEqual(3.0);
  });

  it('guarantees WCAG AA contrast across every color variant of all 47 iPhone models', () => {
    expect(IPHONE_CATALOG.length).toBe(47);

    let variantCount = 0;
    for (const model of IPHONE_CATALOG) {
      for (const color of model.colors) {
        variantCount += 1;
        const theme = resolveStageThemeForColor(color);
        const primaryRatio = computeContrastRatio(
          theme.textPrimary,
          theme.backgroundHex
        );
        const secondaryRatio = computeContrastRatio(
          theme.textSecondary,
          theme.backgroundHex
        );
        const accentRatio = computeContrastRatio(
          theme.accentText,
          theme.accentBg
        );

        expect(
          primaryRatio,
          `${model.id}/${color.id} textPrimary (${theme.textPrimary}) vs bg (${theme.backgroundHex})`
        ).toBeGreaterThanOrEqual(4.5);
        expect(
          secondaryRatio,
          `${model.id}/${color.id} textSecondary (${theme.textSecondary}) vs bg (${theme.backgroundHex})`
        ).toBeGreaterThanOrEqual(3.0);
        expect(
          accentRatio,
          `${model.id}/${color.id} accentText (${theme.accentText}) vs accentBg (${theme.accentBg})`
        ).toBeGreaterThanOrEqual(4.5);
      }
    }

    expect(variantCount).toBeGreaterThan(100);
  });
});
