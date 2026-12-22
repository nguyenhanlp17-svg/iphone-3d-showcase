import { describe, expect, it } from 'vitest';
import {
  getColorById,
  getHeroColor,
  getModelById,
  getModelIndexById,
  IPHONE_BY_ID,
  IPHONE_CATALOG,
} from '@/data/iphones';

const HEX_COLOR_RE = /^#[0-9A-Fa-f]{6}$/;

describe('iPhone 47-model catalog', () => {
  it('contains exactly 47 unique models in strict sequential order 1..47', () => {
    expect(IPHONE_CATALOG).toHaveLength(47);
    expect(IPHONE_BY_ID.size).toBe(47);

    const ids = new Set<string>();
    IPHONE_CATALOG.forEach((model, idx) => {
      expect(model.order).toBe(idx + 1);
      expect(ids.has(model.id)).toBe(false);
      ids.add(model.id);
      expect(getModelById(model.id)?.name).toBe(model.name);
      expect(getModelIndexById(model.id)).toBe(idx);
    });

    expect(getModelById('non-existent-model')).toBeUndefined();
    expect(getModelIndexById('non-existent-model')).toBe(-1);
  });

  it('starts with iPhone 6 (2014) and ends with foldable iPhone Duo (2026)', () => {
    const first = IPHONE_CATALOG[0];
    expect(first.id).toBe('iphone-6');
    expect(first.order).toBe(1);
    expect(first.releaseYear).toBe(2014);
    expect(first.heroColorId).toBe('space-gray');

    const last = IPHONE_CATALOG[IPHONE_CATALOG.length - 1];
    expect(last.id).toBe('iphone-duo');
    expect(last.order).toBe(47);
    expect(last.releaseYear).toBe(2026);
    expect(last.isFoldable).toBe(true);
    expect(last.heroColorId).toBe('night-sky');
    expect(last.chassisProfile).toBe('foldable-book-titanium');
    expect(last.camera.layout).toBe('dual-foldable-bar');

    expect(last.dimensions).toMatchObject({
      heightMm: 117.8,
      widthMm: 164.6,
      depthMm: 5.2,
      weightG: 254,
      folded: {
        heightMm: 117.8,
        widthMm: 84.1,
        depthMm: 11.3,
      },
    });
    expect(last.display.outerDisplay).toBeDefined();
    expect(last.display.outerDisplay?.sizeInches).toBe(5.4);
    expect(last.display.sizeInches).toBe(7.6);
    expect(last.performance.storageOptions).toEqual([
      '256GB',
      '512GB',
      '1TB',
      '2TB',
    ]);
  });

  it('matches key chassis profiles and dimensions called out in the spec', () => {
    const se1 = getModelById('iphone-se-1');
    expect(se1?.chassisProfile).toBe('flat-aluminum-home');
    expect(se1?.dimensions.heightMm).toBe(123.8);
    expect(se1?.dimensions.widthMm).toBe(58.6);
    expect(se1?.dimensions.depthMm).toBe(7.6);

    const i16e = getModelById('iphone-16e');
    expect(i16e?.chassisProfile).toBe('contoured-aluminum-notch');
    expect(i16e?.dimensions.heightMm).toBe(146.7);
    expect(i16e?.dimensions.widthMm).toBe(71.5);
    expect(i16e?.dimensions.depthMm).toBe(7.8);

    const i17e = getModelById('iphone-17e');
    expect(i17e?.chassisProfile).toBe('contoured-aluminum-notch');
    expect(i17e?.dimensions.heightMm).toBe(146.7);
    expect(i17e?.dimensions.widthMm).toBe(71.5);
    expect(i17e?.dimensions.depthMm).toBe(7.8);
  });

  it('has valid heroColorId, curated color tokens, and fallback helpers for every model', () => {
    for (const model of IPHONE_CATALOG) {
      expect(model.colors.length).toBeGreaterThanOrEqual(2);
      const hero = getHeroColor(model);
      expect(hero.id).toBe(model.heroColorId);
      expect(getColorById(model, 'missing-color').id).toBe(model.heroColorId);

      const colorIds = new Set<string>();
      for (const color of model.colors) {
        expect(colorIds.has(color.id)).toBe(false);
        colorIds.add(color.id);
        expect(color.name.en.trim().length).toBeGreaterThan(0);
        expect(color.name.vi.trim().length).toBeGreaterThan(0);
        expect(color.bodyHex).toMatch(HEX_COLOR_RE);
        expect(color.railHex).toMatch(HEX_COLOR_RE);
        expect(color.stageBackgroundHex).toMatch(HEX_COLOR_RE);
        expect(color.stageFloorTintHex).toMatch(HEX_COLOR_RE);
        expect(color.wallpaperGradient).toHaveLength(3);
        for (const stop of color.wallpaperGradient) {
          expect(stop).toMatch(HEX_COLOR_RE);
        }
        expect(color.metalness).toBeGreaterThanOrEqual(0);
        expect(color.metalness).toBeLessThanOrEqual(1);
        expect(color.roughness).toBeGreaterThanOrEqual(0);
        expect(color.roughness).toBeLessThanOrEqual(1);
      }
    }
  });

  it('has positive dimensions/weight, complete bilingual EN/VI specs, and 7-9 teardown layers per model', () => {
    for (const model of IPHONE_CATALOG) {
      expect(model.dimensions.heightMm).toBeGreaterThan(0);
      expect(model.dimensions.widthMm).toBeGreaterThan(0);
      expect(model.dimensions.depthMm).toBeGreaterThan(0);
      expect(model.dimensions.weightG).toBeGreaterThan(0);
      if (model.dimensions.folded) {
        expect(model.dimensions.folded.heightMm).toBeGreaterThan(0);
        expect(model.dimensions.folded.widthMm).toBeGreaterThan(0);
        expect(model.dimensions.folded.depthMm).toBeGreaterThan(0);
      }

      expect(model.shortStripLabel.trim().length).toBeGreaterThan(0);
      expect(model.watermarkText.trim().length).toBeGreaterThan(0);
      expect(model.seriesGroup.trim().length).toBeGreaterThan(0);

      expect(model.display.sizeInches).toBeGreaterThan(0);
      expect(model.display.ppi).toBeGreaterThan(0);
      expect(model.display.panelType.en.trim().length).toBeGreaterThan(0);
      expect(model.display.panelType.vi.trim().length).toBeGreaterThan(0);

      expect(model.camera.rearModules.length).toBeGreaterThanOrEqual(1);
      for (const lens of model.camera.rearModules) {
        expect(lens.en.trim().length).toBeGreaterThan(0);
        expect(lens.vi.trim().length).toBeGreaterThan(0);
      }
      expect(model.camera.frontCamera.en.trim().length).toBeGreaterThan(0);
      expect(model.camera.frontCamera.vi.trim().length).toBeGreaterThan(0);
      expect(model.camera.videoRecording.en.trim().length).toBeGreaterThan(0);
      expect(model.camera.videoRecording.vi.trim().length).toBeGreaterThan(0);

      expect(model.performance.chipName.trim().length).toBeGreaterThan(0);
      expect(model.performance.cpuSpec.en.trim().length).toBeGreaterThan(0);
      expect(model.performance.cpuSpec.vi.trim().length).toBeGreaterThan(0);
      expect(model.performance.gpuSpec.en.trim().length).toBeGreaterThan(0);
      expect(model.performance.gpuSpec.vi.trim().length).toBeGreaterThan(0);
      expect(model.performance.neuralEngine.en.trim().length).toBeGreaterThan(0);
      expect(model.performance.neuralEngine.vi.trim().length).toBeGreaterThan(0);
      expect(model.performance.storageOptions.length).toBeGreaterThanOrEqual(1);

      expect(model.connectivity.wiredCharging.en.trim().length).toBeGreaterThan(0);
      expect(model.connectivity.wiredCharging.vi.trim().length).toBeGreaterThan(0);
      expect(model.connectivity.wirelessCharging.en.trim().length).toBeGreaterThan(0);
      expect(model.connectivity.wirelessCharging.vi.trim().length).toBeGreaterThan(0);
      expect(model.connectivity.simSupport.en.trim().length).toBeGreaterThan(0);
      expect(model.connectivity.simSupport.vi.trim().length).toBeGreaterThan(0);
      expect(model.connectivity.frameMaterial.en.trim().length).toBeGreaterThan(0);
      expect(model.connectivity.frameMaterial.vi.trim().length).toBeGreaterThan(0);

      expect(model.teardownComponents.length).toBeGreaterThanOrEqual(7);
      expect(model.teardownComponents.length).toBeLessThanOrEqual(9);
      const partIds = new Set<string>();
      for (const part of model.teardownComponents) {
        expect(partIds.has(part.id)).toBe(false);
        partIds.add(part.id);
        expect(part.name.en.trim().length).toBeGreaterThan(0);
        expect(part.name.vi.trim().length).toBeGreaterThan(0);
        expect(part.shortLabel.en.trim().length).toBeGreaterThan(0);
        expect(part.shortLabel.vi.trim().length).toBeGreaterThan(0);
        expect(part.summary.en.trim().length).toBeGreaterThan(0);
        expect(part.summary.vi.trim().length).toBeGreaterThan(0);
        expect(part.keySpecs.length).toBeGreaterThanOrEqual(2);
        for (const spec of part.keySpecs) {
          expect(spec.label.en.trim().length).toBeGreaterThan(0);
          expect(spec.label.vi.trim().length).toBeGreaterThan(0);
          expect(spec.value.en.trim().length).toBeGreaterThan(0);
          expect(spec.value.vi.trim().length).toBeGreaterThan(0);
        }
      }
    }
  });
});
