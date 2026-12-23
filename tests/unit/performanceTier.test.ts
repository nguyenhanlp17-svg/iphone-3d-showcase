import { describe, expect, it } from 'vitest';
import {
  AdaptiveQualityController,
  detectAdaptiveGpuTier,
  resolveGpuTierFromHints,
} from '@/engine3d/performanceTier';
import { GeometryMaterialCache } from '@/engine3d/geometryCache';
import {
  DUO_EXTRA_GAP,
  LINEUP_SLOT_GAP,
  MM_TO_UNIT,
  computeSlotGapBetween,
  resolveLineupCameraDistance,
} from '@/engine3d/constants';
import type { IPhoneModelSpec } from '@/types/iphone';

describe('performanceTier & adaptive GPU governor', () => {
  it('returns a valid budget from detectAdaptiveGpuTier in Node/jsdom', () => {
    const budget = detectAdaptiveGpuTier();
    expect(['low', 'medium', 'high']).toContain(budget.tier);
    expect(budget.dprRange.length).toBe(2);
    expect([2, 3]).toContain(budget.windowRadius);
    expect([4, 8, 12]).toContain(budget.bevelSegments);
  });

  it('classifies low, medium, and high hardware hints accurately', () => {
    const low = resolveGpuTierFromHints({
      hardwareConcurrency: 2,
      deviceMemory: 2,
      viewportWidth: 390,
      maxTextureSize: 4096,
      rendererName: 'Intel(R) HD Graphics 4000',
    });
    expect(low.tier).toBe('low');
    expect(low.windowRadius).toBe(2);
    expect(low.enableBackdropBlur).toBe(false);
    expect(low.enableRealtimeShadows).toBe(false);

    const med = resolveGpuTierFromHints({
      hardwareConcurrency: 6,
      deviceMemory: 6,
      viewportWidth: 1024,
      maxTextureSize: 8192,
      rendererName: 'ANGLE (Intel Iris Xe)',
    });
    expect(med.tier).toBe('medium');
    expect(med.windowRadius).toBe(3);

    const high = resolveGpuTierFromHints({
      hardwareConcurrency: 12,
      deviceMemory: 16,
      viewportWidth: 1440,
      maxTextureSize: 16384,
      rendererName: 'Apple M3 Pro',
    });
    expect(high.tier).toBe('high');
    expect(high.bevelSegments).toBe(12);
    expect(high.dprRange).toEqual([1, 2]);
  });

  it('auto-downgrades high -> medium -> low after sustained >22ms 45-frame avg for 1.5s', () => {
    const ctrl = new AdaptiveQualityController('high', { idleSleepMs: 3000, initialNowMs: 0 });
    expect(ctrl.getTier()).toBe('high');

    // Fill 45-frame sliding window with smooth 16ms frames -> no downgrade
    for (let i = 0; i < 60; i++) {
      expect(ctrl.recordFrameDelta(16)).toBeNull();
    }
    expect(ctrl.getTier()).toBe('high');

    // Now simulate heavy 30ms frames (~33fps) sustained past 1.5s
    let downgradedToMedium = null;
    for (let i = 0; i < 120; i++) {
      const next = ctrl.recordFrameDelta(30);
      if (next) {
        downgradedToMedium = next;
        break;
      }
    }
    expect(downgradedToMedium).not.toBeNull();
    expect(downgradedToMedium?.tier).toBe('medium');

    // Sustained slow frames again step down medium -> low
    let downgradedToLow = null;
    for (let i = 0; i < 120; i++) {
      const next = ctrl.recordFrameDelta(32);
      if (next) {
        downgradedToLow = next;
        break;
      }
    }
    expect(downgradedToLow).not.toBeNull();
    expect(downgradedToLow?.tier).toBe('low');

    // Remains clamped at low
    for (let i = 0; i < 120; i++) {
      expect(ctrl.recordFrameDelta(40)).toBeNull();
    }
    expect(ctrl.getTier()).toBe('low');
  });

  it('enters idle sleep after 3000ms and wakes immediately on interaction', () => {
    const ctrl = new AdaptiveQualityController('medium', { idleSleepMs: 3000, initialNowMs: 1000 });
    expect(ctrl.shouldSleepFrameloop(3500)).toBe(false);
    expect(ctrl.shouldSleepFrameloop(4000)).toBe(true);

    ctrl.markInteractionActive(4200);
    expect(ctrl.shouldSleepFrameloop(4200)).toBe(false);
    expect(ctrl.shouldSleepFrameloop(7199)).toBe(false);
    expect(ctrl.shouldSleepFrameloop(7200)).toBe(true);
    // Active animation guard prevents sleep even well past idle timeout
    expect(ctrl.shouldSleepFrameloop(12000, true)).toBe(false);
  });
});

describe('GeometryMaterialCache LRU eviction', () => {
  it('evicts farthest models beyond MAX_CACHED_MODELS = 11', () => {
    const cache = new GeometryMaterialCache();
    for (let i = 0; i < 16; i++) {
      cache.getOrCreateChassisGeometry(
        'flat-aluminum-notch',
        { heightMm: 146 + i * 0.5, widthMm: 71.5, depthMm: 7.8, weightG: 170 },
        4,
        { modelId: `model-${i}`, orderIndex: i }
      );
    }
    expect(cache.getCachedModelCount()).toBe(16);

    const evicted = cache.evictOutsideLruWindow(15, 11);
    expect(evicted.length).toBe(5);
    expect(cache.getCachedModelCount()).toBe(11);
    expect(cache.hasModelCached('model-0')).toBe(false);
    expect(cache.hasModelCached('model-4')).toBe(false);
    expect(cache.hasModelCached('model-15')).toBe(true);

    cache.disposeAll();
    expect(cache.getCachedModelCount()).toBe(0);
  });
});

describe('3D engine spacing & camera distance constants', () => {
  it('uses exact physical scale and adds Duo V-fold clearance', () => {
    expect(MM_TO_UNIT).toBe(0.01);
    const std = { isFoldable: false } as IPhoneModelSpec;
    const duo = { isFoldable: true } as IPhoneModelSpec;

    expect(computeSlotGapBetween(std, std)).toBeCloseTo(LINEUP_SLOT_GAP, 4);
    expect(computeSlotGapBetween(std, duo)).toBeCloseTo(LINEUP_SLOT_GAP + DUO_EXTRA_GAP, 4);
    expect(computeSlotGapBetween(duo, std)).toBeCloseTo(LINEUP_SLOT_GAP + DUO_EXTRA_GAP, 4);
  });

  it('pulls camera Z back cleanly on narrow mobile/tablet aspect ratios', () => {
    const desktopZ = resolveLineupCameraDistance(16 / 9);
    const tabletZ = resolveLineupCameraDistance(768 / 1024);
    const phoneZ = resolveLineupCameraDistance(390 / 844);

    expect(phoneZ).toBeGreaterThan(tabletZ);
    expect(tabletZ).toBeGreaterThan(desktopZ);
  });
});
