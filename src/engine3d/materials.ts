import * as THREE from 'three';
import type {
  ChassisProfile,
  IPhoneColorVariant,
  IPhoneModelSpec,
} from '@/types/iphone';
import type { QualityTierBudget } from './performanceTier';

let cachedLensTexture: THREE.CanvasTexture | null = null;
let cachedContactShadowTexture: THREE.CanvasTexture | null = null;
let cachedFloorSweepTexture: THREE.CanvasTexture | null = null;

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

  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(color.railHex),
    metalness,
    roughness,
    clearcoat: steel ? 0.55 : titanium ? 0.18 : 0.25,
    clearcoatRoughness: steel ? 0.08 : 0.24,
    envMapIntensity: steel ? 1.25 : 0.95,
  });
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

  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(color.bodyHex),
    metalness,
    roughness,
    clearcoat: matte ? 0.26 : 0.95,
    clearcoatRoughness: matte ? 0.36 : 0.05,
    envMapIntensity: matte ? 0.72 : 1.15,
  });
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
    const [g0, g1, g2] = color.wallpaperGradient;
    const isLightBase = hexLuminance(g0) > 0.58 && hexLuminance(g1) > 0.52;

    // 1. Base vertical silk gradient
    const bgGrad = ctx.createLinearGradient(0, 0, width * 0.35, height);
    bgGrad.addColorStop(0, g0);
    bgGrad.addColorStop(0.54, g1);
    bgGrad.addColorStop(1, g2);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // 2. Flowing layered keynote silk ribbons (deterministic seed per model+color)
    let seed = 0;
    const seedStr = `${model.id}:${color.id}:${variant}`;
    for (let i = 0; i < seedStr.length; i++) {
      seed = (seed * 31 + seedStr.charCodeAt(i)) >>> 0;
    }
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const orbColors = [g1, g2, g0, '#ffffff'];
    for (let i = 0; i < 4; i++) {
      const ox = (0.18 + rand() * 0.64) * width;
      const oy = (0.22 + rand() * 0.62) * height;
      const r = Math.max(width, height) * (0.34 + rand() * 0.24);
      const rg = ctx.createRadialGradient(ox, oy, 0, ox, oy, r);
      rg.addColorStop(0, i === 3 ? 'rgba(255,255,255,0.20)' : `${orbColors[i]}cc`);
      rg.addColorStop(0.55, `${orbColors[i]}44`);
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, width, height);
    }
    ctx.restore();

    // 3. Sculpted glowing glass arc sweeping across lower half
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-width * 0.1, height * 0.62);
    ctx.bezierCurveTo(
      width * 0.25,
      height * (0.38 + rand() * 0.08),
      width * 0.72,
      height * (0.76 - rand() * 0.08),
      width * 1.1,
      height * 0.44
    );
    ctx.lineTo(width * 1.1, height * 1.1);
    ctx.lineTo(-width * 0.1, height * 1.1);
    ctx.closePath();

    const waveGrad = ctx.createLinearGradient(0, height * 0.35, width, height);
    waveGrad.addColorStop(0, 'rgba(255,255,255,0.16)');
    waveGrad.addColorStop(0.45, `${g2}66`);
    waveGrad.addColorStop(1, 'rgba(0,0,0,0.24)');
    ctx.fillStyle = waveGrad;
    ctx.fill();

    // Crisp specular edge along the curve
    ctx.strokeStyle = isLightBase ? 'rgba(255,255,255,0.45)' : 'rgba(255,255,255,0.24)';
    ctx.lineWidth = Math.max(1.2, width * 0.004);
    ctx.stroke();
    ctx.restore();

    // 4. Subtle second upper ribbon arc
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-width * 0.1, height * 0.34);
    ctx.bezierCurveTo(
      width * 0.32,
      height * (0.18 + rand() * 0.08),
      width * 0.66,
      height * (0.50 + rand() * 0.05),
      width * 1.1,
      height * 0.26
    );
    ctx.strokeStyle = isLightBase ? 'rgba(255,255,255,0.34)' : 'rgba(255,255,255,0.18)';
    ctx.lineWidth = Math.max(1, width * 0.003);
    ctx.stroke();
    ctx.restore();

    // 5. Soft edge vignette to blend seamlessly into dark OLED bezel
    const vig = ctx.createRadialGradient(
      width * 0.5,
      height * 0.48,
      Math.min(width, height) * 0.26,
      width * 0.5,
      height * 0.5,
      Math.max(width, height) * 0.72
    );
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, isLightBase ? 'rgba(18,22,30,0.18)' : 'rgba(0,0,0,0.34)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, width, height);

    // 6. Clean Apple Lock Screen clock "9:41" (no cluttered badges/text)
    const inkColor = isLightBase ? 'rgba(16, 18, 24, 0.84)' : 'rgba(255, 255, 255, 0.90)';
    // On foldable inner panoramic canvas, anchor clock inside right pane (0.75) so the spine hinge never splits digits
    const clockX = variant === 'inner' ? width * 0.75 : width * 0.5;
    const clockY = variant === 'inner' ? height * 0.30 : height * 0.24;
    const clockSize = variant === 'inner' ? Math.round(height * 0.165) : Math.round(width * 0.255);

    ctx.fillStyle = inkColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `600 ${clockSize}px -apple-system, BlinkMacSystemFont, "SF Pro Display", "Inter", sans-serif`;
    ctx.fillText('9:41', clockX, clockY);

    // Minimalist subtle date line above clock
    const dateSize = Math.max(9, Math.round(clockSize * 0.19));
    ctx.font = `500 ${dateSize}px -apple-system, BlinkMacSystemFont, "SF Pro Text", "Inter", sans-serif`;
    ctx.globalAlpha = 0.78;
    ctx.fillText(model.releaseYear.toString(), clockX, clockY - clockSize * 0.62);
    ctx.globalAlpha = 1;

    // Minimal bottom home indicator bar (modern gesture era only)
    if (model.display.cutoutType !== 'bezel-home') {
      const barW = variant === 'inner' ? width * 0.18 : width * 0.34;
      const barH = Math.max(2.5, height * 0.0065);
      const barX = clockX - barW * 0.5;
      const barY = height - barH * 3.1;
      ctx.fillStyle = isLightBase ? 'rgba(16,18,24,0.42)' : 'rgba(255,255,255,0.68)';
      ctx.beginPath();
      const br = barH * 0.5;
      ctx.roundRect(barX, barY, barW, barH, br);
      ctx.fill();
    }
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
