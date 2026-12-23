import { IDLE_SLEEP_MS } from './constants';

export type GpuQualityTier = 'low' | 'medium' | 'high';

export interface QualityTierBudget {
  tier: GpuQualityTier;
  dprRange: [number, number];
  windowRadius: 2 | 3;
  bevelSegments: 4 | 8 | 12;
  wallpaperSizePx: [number, number];
  enableRealtimeShadows: boolean;
  enableBackdropBlur: boolean;
  enableEnvironmentMap: boolean;
}

const TIER_ORDER: readonly GpuQualityTier[] = ['low', 'medium', 'high'];

export const TIER_BUDGETS: Record<GpuQualityTier, QualityTierBudget> = {
  low: {
    tier: 'low',
    dprRange: [0.85, 1],
    windowRadius: 2,
    bevelSegments: 4,
    wallpaperSizePx: [256, 512],
    enableRealtimeShadows: false,
    enableBackdropBlur: false,
    enableEnvironmentMap: false,
  },
  medium: {
    tier: 'medium',
    dprRange: [1, 1.5],
    windowRadius: 3,
    bevelSegments: 8,
    wallpaperSizePx: [384, 768],
    enableRealtimeShadows: true,
    enableBackdropBlur: true,
    enableEnvironmentMap: true,
  },
  high: {
    tier: 'high',
    dprRange: [1, 2],
    windowRadius: 3,
    bevelSegments: 12,
    wallpaperSizePx: [512, 1024],
    enableRealtimeShadows: true,
    enableBackdropBlur: true,
    enableEnvironmentMap: true,
  },
};

export function getBudgetForTier(tier: GpuQualityTier): QualityTierBudget {
  const b = TIER_BUDGETS[tier];
  return {
    ...b,
    dprRange: [b.dprRange[0], b.dprRange[1]],
    wallpaperSizePx: [b.wallpaperSizePx[0], b.wallpaperSizePx[1]],
  };
}

export interface GpuDetectionHints {
  hardwareConcurrency?: number;
  deviceMemory?: number;
  viewportWidth?: number;
  maxTextureSize?: number;
  rendererName?: string;
}

function probeWebGLCapabilities(): { maxTextureSize?: number; rendererName?: string } {
  if (typeof document === 'undefined') return {};
  let canvas: HTMLCanvasElement | null = null;
  try {
    canvas = document.createElement('canvas');
    const gl = (canvas.getContext('webgl2') ||
      canvas.getContext('webgl') ||
      canvas.getContext('experimental-webgl')) as WebGLRenderingContext | null;
    if (!gl) return {};

    const maxTextureSize = gl.getParameter(gl.MAX_TEXTURE_SIZE) as number | undefined;
    let rendererName: string | undefined;
    const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
    if (debugInfo) {
      const raw = gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL);
      if (typeof raw === 'string') {
        rendererName = raw;
      }
    }
    const loseExt = gl.getExtension('WEBGL_lose_context');
    loseExt?.loseContext();
    return { maxTextureSize, rendererName };
  } catch {
    return {};
  } finally {
    if (canvas) {
      canvas.width = 0;
      canvas.height = 0;
    }
  }
}

const LOW_GPU_PATTERNS =
  /(swiftshader|llvmpipe|software|intel\(r\) hd graphics [2345]|intel hd graphics|adreno \(tm\) [345]|mali-[4gt]|powervr|vmware|virtualbox)/i;

const HIGH_GPU_PATTERNS =
  /(nvidia|geforce rtx|geforce gtx 1[6]|geforce gtx [234]|radeon rx|apple m[1-9]|apple gpu|arc a[57])/i;

/**
 * Classifies an explicit hint set into a QualityTierBudget. Pure and easy to unit test.
 */
export function resolveGpuTierFromHints(hints: GpuDetectionHints): QualityTierBudget {
  const cores = hints.hardwareConcurrency ?? 4;
  const memory = hints.deviceMemory ?? 8;
  const width = hints.viewportWidth ?? 1280;
  const maxTex = hints.maxTextureSize ?? 8192;
  const renderer = hints.rendererName ?? '';

  if (renderer && LOW_GPU_PATTERNS.test(renderer)) {
    return getBudgetForTier('low');
  }
  if (cores <= 2 || memory <= 2 || maxTex <= 4096) {
    return getBudgetForTier('low');
  }
  if (width < 640 && (memory <= 4 || cores <= 4)) {
    return getBudgetForTier('low');
  }

  let score = 0;
  if (cores >= 8) score += 2;
  else if (cores >= 6) score += 1;

  if (memory >= 8) score += 2;
  else if (memory >= 6) score += 1;

  if (maxTex >= 16384) score += 1;
  if (width >= 1024) score += 1;
  if (renderer && HIGH_GPU_PATTERNS.test(renderer)) score += 2;

  if (score >= 6) return getBudgetForTier('high');
  if (score >= 3) return getBudgetForTier('medium');
  return getBudgetForTier('low');
}

/**
 * Inspects browser hardware hints and WebGL caps to assign initial GPU quality tier.
 */
export function detectAdaptiveGpuTier(): QualityTierBudget {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return getBudgetForTier('medium');
  }

  const nav = navigator as Navigator & { deviceMemory?: number };
  const probe = probeWebGLCapabilities();

  return resolveGpuTierFromHints({
    hardwareConcurrency: nav.hardwareConcurrency,
    deviceMemory: nav.deviceMemory,
    viewportWidth: window.innerWidth,
    maxTextureSize: probe.maxTextureSize,
    rendererName: probe.rendererName,
  });
}

const SLIDING_WINDOW_SIZE = 45;
const SLOW_AVG_THRESHOLD_MS = 22;
const SUSTAINED_SLOW_MS = 1500;

/**
 * Zero-allocation runtime FPS governor and idle sleep tracker.
 * Steps down high -> medium -> low if 45-frame sliding avg > 22ms for 1.5s.
 */
export class AdaptiveQualityController {
  private currentTierIndex: number;
  private readonly samples = new Float64Array(SLIDING_WINDOW_SIZE);
  private sampleCursor = 0;
  private sampleCount = 0;
  private sampleSum = 0;
  private slowAccumMs = 0;
  private lastInteractionMs: number;
  private readonly idleSleepMs: number;

  constructor(
    initialTier: GpuQualityTier = 'high',
    options?: { idleSleepMs?: number; initialNowMs?: number }
  ) {
    const idx = TIER_ORDER.indexOf(initialTier);
    this.currentTierIndex = idx >= 0 ? idx : 1;
    this.idleSleepMs = options?.idleSleepMs ?? IDLE_SLEEP_MS;
    this.lastInteractionMs = options?.initialNowMs ?? Date.now();
  }

  getTier(): GpuQualityTier {
    return TIER_ORDER[this.currentTierIndex];
  }

  getCurrentBudget(): QualityTierBudget {
    return getBudgetForTier(this.getTier());
  }

  getAverageFrameMs(): number {
    return this.sampleCount === 0 ? 0 : this.sampleSum / this.sampleCount;
  }

  resetWindow(): void {
    this.samples.fill(0);
    this.sampleCursor = 0;
    this.sampleCount = 0;
    this.sampleSum = 0;
    this.slowAccumMs = 0;
  }

  /**
   * Records a frame delta in milliseconds. Returns a new QualityTierBudget if the
   * controller automatically stepped down a tier, otherwise returns null.
   */
  recordFrameDelta(deltaMs: number): QualityTierBudget | null {
    if (!Number.isFinite(deltaMs) || deltaMs <= 0) return null;
    // Clamp extreme tab-switch spikes so returning to a background tab doesn't falsely downgrade
    const clamped = deltaMs > 250 ? 250 : deltaMs;

    if (this.sampleCount < SLIDING_WINDOW_SIZE) {
      this.samples[this.sampleCursor] = clamped;
      this.sampleSum += clamped;
      this.sampleCount += 1;
      this.sampleCursor = (this.sampleCursor + 1) % SLIDING_WINDOW_SIZE;
    } else {
      this.sampleSum -= this.samples[this.sampleCursor];
      this.samples[this.sampleCursor] = clamped;
      this.sampleSum += clamped;
      this.sampleCursor = (this.sampleCursor + 1) % SLIDING_WINDOW_SIZE;
    }

    if (this.sampleCount < SLIDING_WINDOW_SIZE || this.currentTierIndex === 0) {
      return null;
    }

    const avg = this.sampleSum / SLIDING_WINDOW_SIZE;
    if (avg > SLOW_AVG_THRESHOLD_MS) {
      this.slowAccumMs += clamped;
      if (this.slowAccumMs >= SUSTAINED_SLOW_MS) {
        this.currentTierIndex -= 1;
        this.resetWindow();
        return this.getCurrentBudget();
      }
    } else {
      this.slowAccumMs = Math.max(0, this.slowAccumMs - clamped * 0.5);
    }

    return null;
  }

  markInteractionActive(nowMs: number = Date.now()): void {
    this.lastInteractionMs = nowMs;
  }

  shouldSleepFrameloop(nowMs: number = Date.now(), isAnimating = false): boolean {
    if (isAnimating) return false;
    return nowMs - this.lastInteractionMs >= this.idleSleepMs;
  }
}
