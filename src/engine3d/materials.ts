import * as THREE from 'three';
import type {
  ChassisProfile,
  IPhoneColorVariant,
  IPhoneModelSpec,
} from '@/types/iphone';
import type { QualityTierBudget } from './performanceTier';
import { renderEraIosLockScreen } from './iosLockScreenRenderer';

let cachedLensTexture: THREE.CanvasTexture | null = null;
let cachedContactShadowTexture: THREE.CanvasTexture | null = null;
let cachedFloorSweepTexture: THREE.CanvasTexture | null = null;
let cachedBrushedTitaniumBump: THREE.CanvasTexture | null = null;
let cachedBrushedTitaniumRough: THREE.CanvasTexture | null = null;
let cachedAnodizedGrainBump: THREE.CanvasTexture | null = null;
let cachedMatteGlassGrainBump: THREE.CanvasTexture | null = null;

function createMicroGrainCanvasTexture(
  mode: 'brushed-bump' | 'brushed-rough' | 'anodized' | 'matte-glass'
): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  let seed =
    mode === 'brushed-bump' ? 1337 : mode === 'brushed-rough' ? 2718 : mode === 'anodized' ? 4242 : 9001;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  if (mode === 'brushed-bump' || mode === 'brushed-rough') {
    const base = mode === 'brushed-rough' ? 190 : 128;
    ctx.fillStyle = `rgb(${base},${base},${base})`;
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y++) {
      const delta = Math.round((rand() - 0.5) * (mode === 'brushed-rough' ? 38 : 26));
      const v = Math.max(0, Math.min(255, base + delta));
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(0, y, 256, 1);
      // Subtle interrupted fine machining streaks
      if (rand() > 0.55) {
        const sx = Math.floor(rand() * 220);
        const sw = 18 + Math.floor(rand() * 64);
        const sv = Math.max(0, Math.min(255, v + Math.round((rand() - 0.5) * 28)));
        ctx.fillStyle = `rgb(${sv},${sv},${sv})`;
        ctx.fillRect(sx, y, sw, 1);
      }
    }
  } else {
    const img = ctx.createImageData(256, 256);
    const data = img.data;
    const amp = mode === 'anodized' ? 18 : 10;
    for (let i = 0; i < data.length; i += 4) {
      const v = Math.max(0, Math.min(255, 128 + Math.round((rand() - 0.5) * amp)));
      data[i] = v;
      data[i + 1] = v;
      data[i + 2] = v;
      data[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(mode === 'matte-glass' ? 2 : 1, mode === 'matte-glass' ? 4 : 3);
  tex.needsUpdate = true;
  tex.userData.sharedTexture = true;
  return tex;
}

/**
 * Shared procedural micro-grain bump texture for brushed titanium frames.
 * Returns null safely in headless environments without 2D canvas.
 */
export function getBrushedTitaniumBumpMap(): THREE.CanvasTexture | null {
  if (cachedBrushedTitaniumBump) return cachedBrushedTitaniumBump;
  cachedBrushedTitaniumBump = createMicroGrainCanvasTexture('brushed-bump');
  return cachedBrushedTitaniumBump;
}

/**
 * Shared procedural micro-grain roughness texture for brushed titanium frames.
 */
export function getBrushedTitaniumRoughnessMap(): THREE.CanvasTexture | null {
  if (cachedBrushedTitaniumRough) return cachedBrushedTitaniumRough;
  cachedBrushedTitaniumRough = createMicroGrainCanvasTexture('brushed-rough');
  return cachedBrushedTitaniumRough;
}

/**
 * Shared procedural anodized aluminum micro-grain bump map.
 */
export function getAnodizedGrainBumpMap(): THREE.CanvasTexture | null {
  if (cachedAnodizedGrainBump) return cachedAnodizedGrainBump;
  cachedAnodizedGrainBump = createMicroGrainCanvasTexture('anodized');
  return cachedAnodizedGrainBump;
}

/**
 * Shared procedural frosted matte glass micro-etch bump map.
 */
export function getMatteGlassGrainBumpMap(): THREE.CanvasTexture | null {
  if (cachedMatteGlassGrainBump) return cachedMatteGlassGrainBump;
  cachedMatteGlassGrainBump = createMicroGrainCanvasTexture('matte-glass');
  return cachedMatteGlassGrainBump;
}

function isTitaniumProfile(profile: ChassisProfile): boolean {
  return (
    profile === 'contoured-titanium-island' ||
    profile === 'foldable-book-titanium'
  );
}

function isSteelProfile(profile: ChassisProfile): boolean {
  return (
    profile === 'rounded-glass-steel-notch' ||
    profile === 'flat-steel-notch' ||
    profile === 'flat-steel-island'
  );
}

function isUnibodyAluminumBack(model: IPhoneModelSpec): boolean {
  return (
    model.id === 'iphone-6' ||
    model.id === 'iphone-6-plus' ||
    model.id === 'iphone-6s' ||
    model.id === 'iphone-6s-plus' ||
    model.id === 'iphone-se-1' ||
    model.id === 'iphone-7' ||
    model.id === 'iphone-7-plus'
  );
}

function isMatteBackGlass(model: IPhoneModelSpec): boolean {
  if (isUnibodyAluminumBack(model)) return false;
  if (
    model.chassisProfile === 'contoured-titanium-island' ||
    model.chassisProfile === 'foldable-book-titanium' ||
    model.chassisProfile === 'flat-steel-island' ||
    model.chassisProfile === 'flat-steel-notch'
  ) {
    return true;
  }
  return (
    model.id === 'iphone-11-pro' ||
    model.id === 'iphone-11-pro-max' ||
    model.id === 'iphone-15' ||
    model.id === 'iphone-15-plus' ||
    model.id === 'iphone-16' ||
    model.id === 'iphone-16-plus' ||
    model.id === 'iphone-16e' ||
    model.id === 'iphone-17' ||
    model.id === 'iphone-17e'
  );
}

function hexLuminance(hex: string): number {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return 0.5;
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * Side rail / structural chassis frame material matching aluminum, steel, or titanium.
 */
export function createChassisMaterial(
  color: IPhoneColorVariant,
  profile: ChassisProfile,
  budget: QualityTierBudget
): THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial {
  const steel = isSteelProfile(profile);
  const titanium = isTitaniumProfile(profile);

  const metalness = steel
    ? Math.max(0.88, color.metalness)
    : titanium
      ? Math.max(0.76, color.metalness)
      : Math.max(0.62, color.metalness);

  const roughness = steel
    ? Math.min(0.18, Math.max(0.08, color.roughness * 0.55))
    : titanium
      ? Math.min(0.36, Math.max(0.24, color.roughness))
      : Math.min(0.34, Math.max(0.18, color.roughness * 0.85));

  if (budget.tier === 'low') {
    return new THREE.MeshStandardMaterial({
      color: new THREE.Color(color.railHex),
      metalness,
      roughness,
      envMapIntensity: 0.75,
    });
  }

  const titaniumBump = titanium ? getBrushedTitaniumBumpMap() : null;
  const titaniumRough = titanium ? getBrushedTitaniumRoughnessMap() : null;
  const anodizedBump = !steel && !titanium ? getAnodizedGrainBumpMap() : null;

  const params: THREE.MeshPhysicalMaterialParameters = {
    color: new THREE.Color(color.railHex),
    metalness,
    roughness,
    clearcoat: steel ? 0.55 : titanium ? 0.18 : 0.25,
    clearcoatRoughness: steel ? 0.08 : 0.24,
    envMapIntensity: steel ? 1.25 : titanium ? 1.05 : 0.95,
  };
  if (titaniumBump) {
    params.bumpMap = titaniumBump;
    params.bumpScale = 0.0018;
  } else if (anodizedBump) {
    params.bumpMap = anodizedBump;
    params.bumpScale = 0.0009;
  }
  if (titaniumRough) {
    params.roughnessMap = titaniumRough;
  }

  return new THREE.MeshPhysicalMaterial(params);
}

/**
 * Rear body surface material (anodized aluminum unibody, glossy glass, or frosted matte glass).
 */
export function createBackBodyMaterial(
  color: IPhoneColorVariant,
  model: IPhoneModelSpec,
  budget: QualityTierBudget
): THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial {
  const aluminum = isUnibodyAluminumBack(model);
  const matte = isMatteBackGlass(model);
  const isJetBlack = color.id === 'jet-black';

  if (aluminum) {
    const rough = isJetBlack ? 0.09 : Math.max(0.26, color.roughness);
    const metal = isJetBlack ? 0.92 : Math.max(0.74, color.metalness);
    if (budget.tier === 'low') {
      return new THREE.MeshStandardMaterial({
        color: new THREE.Color(color.bodyHex),
        metalness: metal,
        roughness: rough,
      });
    }
    return new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(color.bodyHex),
      metalness: metal,
      roughness: rough,
      clearcoat: isJetBlack ? 0.92 : 0.15,
      clearcoatRoughness: isJetBlack ? 0.06 : 0.35,
      envMapIntensity: isJetBlack ? 1.35 : 0.85,
    });
  }

  const metalness = matte ? 0.14 : 0.18;
  const roughness = matte ? 0.42 : 0.12;

  if (budget.tier === 'low') {
    return new THREE.MeshStandardMaterial({
      color: new THREE.Color(color.bodyHex),
      metalness,
      roughness,
    });
  }

  const backParams: THREE.MeshPhysicalMaterialParameters = {
    color: new THREE.Color(color.bodyHex),
    metalness,
    roughness,
    clearcoat: matte ? 0.26 : 0.95,
    clearcoatRoughness: matte ? 0.36 : 0.05,
    envMapIntensity: matte ? 0.78 : 1.18,
  };
  if (matte) {
    const grain = getMatteGlassGrainBumpMap();
    if (grain) {
      backParams.bumpMap = grain;
      backParams.bumpScale = 0.0007;
    }
  }
  return new THREE.MeshPhysicalMaterial(backParams);
}

/**
 * Lightweight dark optical glass material (no expensive multi-pass transmission).
 */
export function createGlassMaterial(
  budget: QualityTierBudget,
  tintHex = '#0a0e14',
  roughness = 0.08
): THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial {
  if (budget.tier === 'low') {
    return new THREE.MeshStandardMaterial({
      color: new THREE.Color(tintHex),
      metalness: 0.35,
      roughness: Math.max(0.1, roughness),
    });
  }
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(tintHex),
    metalness: 0.2,
    roughness,
    clearcoat: 0.9,
    clearcoatRoughness: 0.06,
    envMapIntensity: 1.2,
  });
}

/**
 * Multi-layer optical iridescent sapphire lens coat (#1a2b4c / #281e45)
 * used inside 3-stage camera barrels.
 */
export function createOpticalLensCoatMaterial(
  budget: QualityTierBudget
): THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial {
  const lensTex = getCameraLensTexture();
  if (budget.tier === 'low') {
    return new THREE.MeshStandardMaterial({
      color: new THREE.Color('#1a2b4c'),
      map: lensTex,
      roughness: 0.09,
      metalness: 0.38,
    });
  }
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#1a2b4c'),
    map: lensTex,
    roughness: 0.05,
    metalness: 0.32,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    iridescence: 0.85,
    iridescenceIOR: 1.48,
    sheen: 0.25,
    sheenColor: new THREE.Color('#281e45'),
    envMapIntensity: 1.45,
  });
}

/**
 * Updates body, rail, and metallic ring material colors in-place when switching finishes.
 */
export function applyColorToStandardMaterial(
  mat: THREE.Material | undefined,
  hex: string,
  metalness?: number,
  roughness?: number
): void {
  if (!mat) return;
  const std = mat as THREE.MeshStandardMaterial;
  if (std.color) {
    std.color.set(hex);
  }
  if (metalness !== undefined && 'metalness' in std) {
    std.metalness = metalness;
  }
  if (roughness !== undefined && 'roughness' in std) {
    std.roughness = roughness;
  }
  std.needsUpdate = false;
}

/**
 * Procedural Apple-inspired organic mesh gradient wallpaper on CanvasTexture.
 * Synced to `color.wallpaperGradient` with a crisp minimalist clock (`9:41`).
 */
export function createScreenWallpaperTexture(
  color: IPhoneColorVariant,
  model: IPhoneModelSpec,
  budget: QualityTierBudget,
  variant: 'main' | 'outer' | 'inner' = 'main'
): THREE.CanvasTexture {
  const [baseW, baseH] = budget.wallpaperSizePx;
  const width = variant === 'inner' ? Math.min(1024, Math.round(baseW * 1.45)) : baseW;
  const height = variant === 'inner' ? Math.round(width * 0.72) : baseH;

  if (typeof document === 'undefined') {
    const data = new Uint8Array([20, 24, 34, 255]);
    const fallback = new THREE.DataTexture(data, 1, 1, THREE.RGBAFormat);
    fallback.colorSpace = THREE.SRGBColorSpace;
    fallback.needsUpdate = true;
    return fallback as unknown as THREE.CanvasTexture;
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    renderEraIosLockScreen(ctx, width, height, model, color, variant);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = budget.tier === 'low' ? 1 : 4;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Shared procedural multi-coated sapphire camera lens texture.
 */
export function getCameraLensTexture(): THREE.CanvasTexture {
  if (cachedLensTexture) return cachedLensTexture;

  if (typeof document === 'undefined') {
    const data = new Uint8Array([12, 16, 28, 255]);
    const fallback = new THREE.DataTexture(data, 1, 1, THREE.RGBAFormat);
    fallback.colorSpace = THREE.SRGBColorSpace;
    cachedLensTexture = fallback as unknown as THREE.CanvasTexture;
    return cachedLensTexture;
  }

  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const c = size * 0.5;
    // Outer bezel barrel
    ctx.fillStyle = '#07080b';
    ctx.fillRect(0, 0, size, size);

    // Subtle concentric machined barrel ridges
    for (let r = size * 0.48; r > size * 0.24; r -= 5) {
      ctx.beginPath();
      ctx.arc(c, c, r, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255,255,255,0.06)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    // Optical glass AR coating glint
    const arGrad = ctx.createRadialGradient(c - 8, c - 10, 2, c, c, size * 0.30);
    arGrad.addColorStop(0, '#1e3a5f');
    arGrad.addColorStop(0.35, '#0b192c');
    arGrad.addColorStop(0.7, '#0f1722');
    arGrad.addColorStop(1, '#040507');
    ctx.beginPath();
    ctx.arc(c, c, size * 0.30, 0, Math.PI * 2);
    ctx.fillStyle = arGrad;
    ctx.fill();

    // Inner aperture dark pupil
    ctx.beginPath();
    ctx.arc(c, c, size * 0.145, 0, Math.PI * 2);
    ctx.fillStyle = '#030406';
    ctx.fill();

    // Specular lens coating reflections (subtle teal + violet dots)
    ctx.beginPath();
    ctx.arc(c - 9, c - 10, 6.5, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(130, 200, 255, 0.34)';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(c + 10, c + 9, 4.2, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(165, 130, 255, 0.24)';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(c - 11, c - 12, 2.2, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  cachedLensTexture = tex;
  return tex;
}

/**
 * Shared single-pass baked radial studio contact shadow texture (zero extra render pass).
 */
export function getBakedContactShadowTexture(): THREE.CanvasTexture {
  if (cachedContactShadowTexture) return cachedContactShadowTexture;

  if (typeof document === 'undefined') {
    const data = new Uint8Array([0, 0, 0, 0]);
    const fallback = new THREE.DataTexture(data, 1, 1, THREE.RGBAFormat);
    cachedContactShadowTexture = fallback as unknown as THREE.CanvasTexture;
    return cachedContactShadowTexture;
  }

  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const c = size * 0.5;
    const grad = ctx.createRadialGradient(c, c, size * 0.04, c, c, size * 0.49);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0.44)');
    grad.addColorStop(0.32, 'rgba(0, 0, 0, 0.24)');
    grad.addColorStop(0.68, 'rgba(0, 0, 0, 0.07)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  cachedContactShadowTexture = tex;
  return tex;
}

/**
 * Soft radial alpha-feathered floor sweep texture so the studio floor blends
 * seamlessly into any dynamic stage background color with zero harsh horizon seam.
 */
export function getStudioFloorSweepTexture(): THREE.CanvasTexture {
  if (cachedFloorSweepTexture) return cachedFloorSweepTexture;

  if (typeof document === 'undefined') {
    const data = new Uint8Array([255, 255, 255, 0]);
    const fallback = new THREE.DataTexture(data, 1, 1, THREE.RGBAFormat);
    cachedFloorSweepTexture = fallback as unknown as THREE.CanvasTexture;
    return cachedFloorSweepTexture;
  }

  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const c = size * 0.5;
    const grad = ctx.createRadialGradient(c, c, size * 0.04, c, c, size * 0.49);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
    grad.addColorStop(0.28, 'rgba(255, 255, 255, 0.55)');
    grad.addColorStop(0.58, 'rgba(255, 255, 255, 0.16)');
    grad.addColorStop(0.84, 'rgba(255, 255, 255, 0.03)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  cachedFloorSweepTexture = tex;
  return tex;
}

/**
 * Subtle geometric studio emblem on rear face. Clean circular glass glint mark.
 */
export function isLightBodyColor(bodyHex: string): boolean {
  return hexLuminance(bodyHex) > 0.56;
}
