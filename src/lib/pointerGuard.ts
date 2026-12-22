export const DRAG_THRESHOLD_PX = 6;
export const TAP_MAX_DURATION_MS = 260;

export interface TapVsDragDetector {
  onPointerDown(x: number, y: number, timeMs: number): void;
  onPointerMove(x: number, y: number): boolean;
  onPointerUp(x: number, y: number, timeMs: number): 'tap' | 'drag';
  reset(): void;
}

export function createTapVsDragDetector(
  dragThresholdPx = DRAG_THRESHOLD_PX,
  tapMaxDurationMs = TAP_MAX_DURATION_MS
): TapVsDragDetector {
  let startX = 0;
  let startY = 0;
  let startTimeMs = 0;
  let isActive = false;
  let exceededThreshold = false;

  const checkDistanceExceeded = (x: number, y: number): boolean => {
    const dx = x - startX;
    const dy = y - startY;
    return Math.hypot(dx, dy) > dragThresholdPx;
  };

  return {
    onPointerDown(x: number, y: number, timeMs: number): void {
      startX = x;
      startY = y;
      startTimeMs = timeMs;
      isActive = true;
      exceededThreshold = false;
    },

    onPointerMove(x: number, y: number): boolean {
      if (!isActive) return false;
      if (checkDistanceExceeded(x, y)) {
        exceededThreshold = true;
      }
      return exceededThreshold;
    },

    onPointerUp(x: number, y: number, timeMs: number): 'tap' | 'drag' {
      if (!isActive) return 'drag';
      const movedTooFar = exceededThreshold || checkDistanceExceeded(x, y);
      const elapsedMs = Math.max(0, timeMs - startTimeMs);
      const isTooSlow = elapsedMs > tapMaxDurationMs;
      isActive = false;
      exceededThreshold = false;
      return movedTooFar || isTooSlow ? 'drag' : 'tap';
    },

    reset(): void {
      isActive = false;
      exceededThreshold = false;
      startX = 0;
      startY = 0;
      startTimeMs = 0;
    },
  };
}
