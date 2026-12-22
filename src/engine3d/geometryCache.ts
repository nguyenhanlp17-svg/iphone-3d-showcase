import * as THREE from 'three';
import type {
  ChassisProfile,
  IPhoneColorVariant,
  IPhoneDimensions,
  IPhoneModelSpec,
} from '@/types/iphone';
import { MAX_CACHED_MODELS } from './constants';
import type { QualityTierBudget } from './performanceTier';
import { createScreenWallpaperTexture } from './materials';

/**
 * Builds a centered rounded-rectangle THREE.Shape for extruded phone bodies and glass.
 */
export function createRoundedRectShape(width: number, height: number, radius: number): THREE.Shape {
  const hw = width * 0.5;
  const hh = height * 0.5;
  const r = Math.min(radius, hw * 0.92, hh * 0.92);
  const shape = new THREE.Shape();

  shape.moveTo(-hw + r, -hh);
  shape.lineTo(hw - r, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
  shape.lineTo(hw, hh - r);
  shape.quadraticCurveTo(hw, hh, hw - r, hh);
  shape.lineTo(-hw + r, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
  shape.lineTo(-hw, -hh + r);
  shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);

  return shape;
}

/**
 * Resolves realistic corner radius in mm for each chassis profile era.
 */
export function getCornerRadiusMm(profile: ChassisProfile, widthMm: number): number {
  switch (profile) {
    case 'flat-aluminum-home':
      return Math.min(8.5, widthMm * 0.145);
    case 'rounded-aluminum-home':
      return Math.min(10.8, widthMm * 0.16);
    case 'rounded-glass-steel-notch':
    case 'rounded-aluminum-notch':
      return Math.min(11.4, widthMm * 0.16);
    case 'flat-aluminum-notch':
    case 'flat-steel-notch':
    case 'flat-steel-island':
      return Math.min(11.6, widthMm * 0.162);
    case 'contoured-aluminum-notch':
    case 'contoured-aluminum-island':
    case 'contoured-titanium-island':
      return Math.min(12.2, widthMm * 0.168);
    case 'foldable-book-titanium':
      return 11.2;
  }
}

interface ModelCacheEntry {
  modelId: string;
  orderIndex: number;
  lastUsedTick: number;
  textures: THREE.Texture[];
  textureKeys: string[];
  geometryKeys: string[];
}

export class GeometryMaterialCache {
  private readonly geometries = new Map<string, THREE.BufferGeometry>();
  private readonly geometryRefCounts = new Map<string, number>();
  private readonly materials = new Map<string, THREE.Material>();
  private readonly textures = new Map<string, THREE.Texture>();
  private readonly modelEntries = new Map<string, ModelCacheEntry>();
  private readonly pendingIdleHandles: number[] = [];
  private tick = 0;

  private markModelEntry(modelId: string, orderIndex: number): ModelCacheEntry {
    this.tick += 1;
    let entry = this.modelEntries.get(modelId);
    if (!entry) {
      entry = {
        modelId,
        orderIndex,
        lastUsedTick: this.tick,
        textures: [],
        textureKeys: [],
        geometryKeys: [],
      };
      this.modelEntries.set(modelId, entry);
    } else {
      entry.orderIndex = orderIndex;
      entry.lastUsedTick = this.tick;
    }
    return entry;
  }

  getCachedModelCount(): number {
    return this.modelEntries.size;
  }

  getStats(): {
    models: number;
    geometries: number;
    materials: number;
    textures: number;
  } {
    return {
      models: this.modelEntries.size,
      geometries: this.geometries.size,
      materials: this.materials.size,
      textures: this.textures.size,
    };
  }

  hasModelCached(modelId: string): boolean {
    return this.modelEntries.has(modelId);
  }

  /**
   * Returns a cached extruded chassis BufferGeometry keyed by profile, dimensions, and bevel detail.
   */
  getOrCreateChassisGeometry(
    profile: ChassisProfile,
    dims: IPhoneDimensions,
    bevelSegments: number,
    options?: { modelId?: string; orderIndex?: number }
  ): THREE.BufferGeometry {
    const key = `chassis:${profile}:${dims.widthMm.toFixed(1)}:${dims.heightMm.toFixed(1)}:${dims.depthMm.toFixed(2)}:${bevelSegments}`;
    const existing = this.geometries.get(key);
    if (existing) {
      if (options?.modelId) {
        const entry = this.markModelEntry(options.modelId, options.orderIndex ?? 0);
        if (!entry.geometryKeys.includes(key)) {
          entry.geometryKeys.push(key);
          this.geometryRefCounts.set(key, (this.geometryRefCounts.get(key) ?? 0) + 1);
        }
      }
      return existing;
    }

    const scale = 0.01;
    const width = dims.widthMm * scale;
    const height = dims.heightMm * scale;
    const depth = dims.depthMm * scale;
    const radius = getCornerRadiusMm(profile, dims.widthMm) * scale;

    const isRounded =
      profile === 'rounded-aluminum-home' ||
      profile === 'rounded-glass-steel-notch' ||
      profile === 'rounded-aluminum-notch';
    const isContoured =
      profile === 'contoured-aluminum-notch' ||
      profile === 'contoured-aluminum-island' ||
      profile === 'contoured-titanium-island' ||
      profile === 'foldable-book-titanium';

    const bevelThickness = isRounded
      ? depth * 0.34
      : isContoured
        ? depth * 0.19
        : depth * 0.075;
    const bevelSize = isRounded
      ? depth * 0.24
      : isContoured
        ? depth * 0.125
        : depth * 0.05;

    const innerWidth = Math.max(0.05, width - bevelSize * 2);
    const innerHeight = Math.max(0.05, height - bevelSize * 2);
    const innerRadius = Math.max(0.01, radius - bevelSize);
    const extrudeDepth = Math.max(0.01, depth - bevelThickness * 2);

    const shape = createRoundedRectShape(innerWidth, innerHeight, innerRadius);
    const curveSegments = Math.max(6, Math.min(20, bevelSegments * 2));

    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth: extrudeDepth,
      bevelEnabled: true,
      bevelThickness,
      bevelSize,
      bevelOffset: 0,
      bevelSegments,
      curveSegments,
    });
    geometry.center();
    geometry.computeVertexNormals();
    geometry.userData.sharedGeometry = true;

    this.geometries.set(key, geometry);

    if (options?.modelId) {
      const entry = this.markModelEntry(options.modelId, options.orderIndex ?? 0);
      entry.geometryKeys.push(key);
      this.geometryRefCounts.set(key, (this.geometryRefCounts.get(key) ?? 0) + 1);
    }

    return geometry;
  }

  getOrCreateSharedGeometry(
    key: string,
    factory: () => THREE.BufferGeometry
  ): THREE.BufferGeometry {
    const existing = this.geometries.get(key);
    if (existing) return existing;
    const created = factory();
    created.userData.sharedGeometry = true;
    this.geometries.set(key, created);
    return created;
  }

  getOrCreateSharedMaterial(
    key: string,
    factory: () => THREE.Material
  ): THREE.Material {
    const existing = this.materials.get(key);
    if (existing) return existing;
    const created = factory();
    created.userData.sharedMaterial = true;
    this.materials.set(key, created);
    return created;
  }

  getOrCreateWallpaperTexture(
    model: IPhoneModelSpec,
    color: IPhoneColorVariant,
    budget: QualityTierBudget,
    orderIndex: number,
    variant: 'main' | 'outer' | 'inner' = 'main'
  ): THREE.Texture {
    const [w, h] = budget.wallpaperSizePx;
    const key = `wp:${model.id}:${color.id}:${variant}:${w}x${h}`;
    const entry = this.markModelEntry(model.id, orderIndex);
    const existing = this.textures.get(key);
    if (existing) {
      return existing;
    }

    const texture = createScreenWallpaperTexture(color, model, budget, variant);
    texture.userData.sharedTexture = true;
    this.textures.set(key, texture);
    entry.textures.push(texture);
    entry.textureKeys.push(key);
    return texture;
  }

  /**
   * Registers a model index touch for LRU tracking even if no new texture was baked.
   */
  touchModel(modelId: string, orderIndex: number): void {
    this.markModelEntry(modelId, orderIndex);
  }

  /**
   * Schedules idle-time pre-generation of neighbor screen textures (`activeIndex ± 1`)
   * so scrolling feels instantaneous without main-thread frame spikes.
   */
  scheduleNeighborWallpaperPrebake(
    catalog: readonly IPhoneModelSpec[],
    activeIndex: number,
    budget: QualityTierBudget
  ): void {
    if (typeof window === 'undefined' || catalog.length === 0) return;

    const neighborIndices = [activeIndex - 1, activeIndex + 1].filter(
      (i) => i >= 0 && i < catalog.length
    );

    const runPrebake = () => {
      for (const idx of neighborIndices) {
        const model = catalog[idx];
        const hero =
          model.colors.find((c) => c.id === model.heroColorId) ?? model.colors[0];
        if (!hero) continue;
        if (model.isFoldable) {
          this.getOrCreateWallpaperTexture(model, hero, budget, idx, 'outer');
          this.getOrCreateWallpaperTexture(model, hero, budget, idx, 'inner');
        } else {
          this.getOrCreateWallpaperTexture(model, hero, budget, idx, 'main');
        }
      }
      this.evictOutsideLruWindow(activeIndex, MAX_CACHED_MODELS);
    };

    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
    };

    if (typeof win.requestIdleCallback === 'function') {
      const id = win.requestIdleCallback(runPrebake, { timeout: 350 });
      this.pendingIdleHandles.push(id);
    } else {
      const id = window.setTimeout(runPrebake, 80);
      this.pendingIdleHandles.push(id);
    }
  }

  /**
   * Evicts cached models farthest from `activeIndex` (and least recently used)
   * whenever cached model count exceeds `maxCachedModels`.
   */
  evictOutsideLruWindow(
    activeIndex: number,
    maxCachedModels: number = MAX_CACHED_MODELS
  ): string[] {
    const evicted: string[] = [];
    if (this.modelEntries.size <= maxCachedModels) {
      return evicted;
    }

    const candidates = Array.from(this.modelEntries.values()).sort((a, b) => {
      const distA = Math.abs(a.orderIndex - activeIndex);
      const distB = Math.abs(b.orderIndex - activeIndex);
      if (distB !== distA) return distB - distA;
      return a.lastUsedTick - b.lastUsedTick;
    });

    const excess = this.modelEntries.size - maxCachedModels;
    for (let i = 0; i < excess; i++) {
      const victim = candidates[i];
      if (!victim) continue;
      this.disposeModelEntry(victim);
      this.modelEntries.delete(victim.modelId);
      evicted.push(victim.modelId);
    }

    return evicted;
  }

  private disposeModelEntry(entry: ModelCacheEntry): void {
    for (let i = 0; i < entry.textureKeys.length; i++) {
      const texKey = entry.textureKeys[i];
      const tex = this.textures.get(texKey);
      if (tex) {
        tex.dispose();
        this.textures.delete(texKey);
      }
    }
    entry.textureKeys.length = 0;
    entry.textures.length = 0;

    for (let i = 0; i < entry.geometryKeys.length; i++) {
      const geoKey = entry.geometryKeys[i];
      const nextCount = (this.geometryRefCounts.get(geoKey) ?? 1) - 1;
      if (nextCount <= 0) {
        const geo = this.geometries.get(geoKey);
        if (geo) {
          geo.dispose();
          this.geometries.delete(geoKey);
        }
        this.geometryRefCounts.delete(geoKey);
      } else {
        this.geometryRefCounts.set(geoKey, nextCount);
      }
    }
    entry.geometryKeys.length = 0;
  }

  disposeAll(): void {
    if (typeof window !== 'undefined') {
      const win = window as Window & { cancelIdleCallback?: (id: number) => void };
      for (const handle of this.pendingIdleHandles) {
        if (typeof win.cancelIdleCallback === 'function') {
          win.cancelIdleCallback(handle);
        } else {
          window.clearTimeout(handle);
        }
      }
      this.pendingIdleHandles.length = 0;
    }

    for (const tex of this.textures.values()) {
      tex.dispose();
    }
    this.textures.clear();

    for (const geo of this.geometries.values()) {
      geo.dispose();
    }
    this.geometries.clear();
    this.geometryRefCounts.clear();

    for (const mat of this.materials.values()) {
      mat.dispose();
    }
    this.materials.clear();

    this.modelEntries.clear();
  }
}

export const sharedGeometryCache = new GeometryMaterialCache();
