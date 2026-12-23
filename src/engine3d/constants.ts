import type { IPhoneModelSpec } from '@/types/iphone';

/** Real-world physical scale conversion: 100 mm = 1.0 Three.js world unit. */
export const MM_TO_UNIT = 0.01;

/** Standard horizontal center-to-center spacing between lineup devices. */
export const LINEUP_SLOT_GAP = 1.65;

/** Extra horizontal clearance added beside foldable iPhone Duo in V-fold lineup pose. */
export const DUO_EXTRA_GAP = 0.55;

/** Vertical lift when hovering over a device in the Lineup Stage. */
export const HOVER_RISE_Y = 0.18;

/** Signature V-fold hinge opening angle for iPhone Duo on the Lineup Stage. */
export const DUO_LINEUP_FOLD_DEG = 118;

/** Minimum/maximum fold angles for iPhone Duo (0 = closed, 180 = flat open). */
export const DUO_MIN_FOLD_DEG = 0;
export const DUO_MAX_FOLD_DEG = 180;

/** Angle threshold switching active screen between outer (5.4") and inner (7.6"). */
export const DUO_SCREEN_SWITCH_DEG = 35;

/** Maximum number of models kept warm in GeometryMaterialCache LRU window. */
export const MAX_CACHED_MODELS = 11;

/** Default idle sleep delay (ms) before dropping frameloop to 'demand'. */
export const IDLE_SLEEP_MS = 3000;

/** Default camera FOV shared across 3D stages. */
export const STAGE_CAMERA_FOV = 34;

/** Default Detail Stage front hero camera position (units). */
export const DETAIL_DEFAULT_CAM_POS: readonly [number, number, number] = [0, 0.05, 3.65];

/** Default Detail Stage 3/4 camera position for Teardown Mode (~31.7 deg azimuth). */
export const DETAIL_TEARDOWN_CAM_POS: readonly [number, number, number] = [2.75, 0.72, 4.45];

/** Wider Detail Stage 3/4 camera position for unfolded foldable iPhone Duo Teardown. */
export const DETAIL_TEARDOWN_DUO_CAM_POS: readonly [number, number, number] = [3.85, 0.96, 5.25];

/** Default Compare Stage slot distance from center when side-by-side. */
export const COMPARE_BASE_SLOT_X = 1.18;

/** Default vertical stack offset when Compare Stage runs on narrow compact viewports. */
export const COMPARE_COMPACT_SLOT_Y = 1.05;

/**
 * Computes Lineup camera Z distance so the center device and flanking hints stay
 * cleanly framed on ultra-wide desktop, tablet, and tall mobile viewports.
 */
export function resolveLineupCameraDistance(aspectRatio: number): number {
  const safeAspect = Number.isFinite(aspectRatio) && aspectRatio > 0.1 ? aspectRatio : 1.6;
  if (safeAspect < 0.55) {
    // Phone portrait (~390x844 -> 0.46)
    return 6.85;
  }
  if (safeAspect < 0.8) {
    // Tablet portrait (~768x1024 -> 0.75)
    return 5.45;
  }
  if (safeAspect < 1.15) {
    return 4.65;
  }
  if (safeAspect < 1.55) {
    return 4.35;
  }
  return 4.15;
}

/**
 * Computes horizontal X position for `slotIndex` relative to continuous `focusIndex`.
 * Adds `+DUO_EXTRA_GAP` clearance between a foldable Duo and each adjacent neighbor
 * so the 118° V-fold pose never clips neighboring chassis.
 */
export function computeSlotGapBetween(
  leftModel: IPhoneModelSpec | undefined,
  rightModel: IPhoneModelSpec | undefined
): number {
  const needsDuoClearance = Boolean(leftModel?.isFoldable || rightModel?.isFoldable);
  return LINEUP_SLOT_GAP + (needsDuoClearance ? DUO_EXTRA_GAP : 0);
}

/**
 * Computes cumulative X positions for all models relative to index 0.
 * Precomputing once per catalog keeps useFrame lookups zero-allocation.
 */
export function buildLineupCumulativePositions(catalog: readonly IPhoneModelSpec[]): Float32Array {
  const positions = new Float32Array(catalog.length);
  for (let i = 1; i < catalog.length; i++) {
    positions[i] = positions[i - 1] + computeSlotGapBetween(catalog[i - 1], catalog[i]);
  }
  return positions;
}

/**
 * Samples the interpolated X world coordinate at a continuous scroll index `focusIndex`.
 */
export function sampleCumulativePosition(positions: Float32Array, focusIndex: number): number {
  const len = positions.length;
  if (len === 0) return 0;
  if (focusIndex <= 0) return positions[0] + focusIndex * LINEUP_SLOT_GAP;
  if (focusIndex >= len - 1) return positions[len - 1] + (focusIndex - (len - 1)) * LINEUP_SLOT_GAP;
  const lo = Math.floor(focusIndex);
  const frac = focusIndex - lo;
  return positions[lo] + (positions[lo + 1] - positions[lo]) * frac;
}

/**
 * Computes a comfortable camera Z distance for Compare Stage given two models
 * and the container aspect ratio so true-scale widths always stay visible.
 */
export function resolveCompareCameraDistance(
  leftModel: IPhoneModelSpec,
  rightModel: IPhoneModelSpec,
  aspectRatio: number,
  isCompactViewport: boolean
): number {
  const maxHeight =
    Math.max(leftModel.dimensions.heightMm, rightModel.dimensions.heightMm) * MM_TO_UNIT;
  const hasDuo = Boolean(leftModel.isFoldable || rightModel.isFoldable);

  if (isCompactViewport) {
    return Math.max(5.5, maxHeight * 3.1 + (hasDuo ? 1.0 : 0.4));
  }

  const safeAspect = Number.isFinite(aspectRatio) && aspectRatio > 0.2 ? aspectRatio : 1.7;
  const widthFactor = hasDuo ? 1.25 : 0.9;
  const baseZ = Math.max(4.45, maxHeight * 2.55) + widthFactor * (safeAspect < 1.3 ? 0.95 : 0.4);
  return baseZ;
}
