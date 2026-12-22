import { describe, expect, it } from 'vitest';
import {
  createTapVsDragDetector,
  DRAG_THRESHOLD_PX,
  TAP_MAX_DURATION_MS,
} from '@/lib/pointerGuard';

describe('pointerGuard', () => {
  it('classifies short, minimal movement as a tap', () => {
    const detector = createTapVsDragDetector();
    detector.onPointerDown(100, 200, 1000);
    expect(detector.onPointerMove(103, 204)).toBe(false); // hypot = 5 <= 6
    expect(detector.onPointerUp(103, 204, 1000 + TAP_MAX_DURATION_MS)).toBe('tap');
  });

  it('classifies movement exceeding DRAG_THRESHOLD_PX as a drag even if returning to start', () => {
    const detector = createTapVsDragDetector();
    detector.onPointerDown(100, 100, 0);
    expect(detector.onPointerMove(100 + DRAG_THRESHOLD_PX + 1, 100)).toBe(true);
    expect(detector.onPointerUp(100, 100, 80)).toBe('drag');
  });

  it('classifies press exceeding TAP_MAX_DURATION_MS as a drag', () => {
    const detector = createTapVsDragDetector();
    detector.onPointerDown(50, 50, 500);
    expect(detector.onPointerUp(50, 50, 500 + TAP_MAX_DURATION_MS + 1)).toBe('drag');
  });

  it('handles pointerUp directly after movement without intermediate pointerMove', () => {
    const detector = createTapVsDragDetector();
    detector.onPointerDown(0, 0, 100);
    expect(detector.onPointerUp(5, 5, 150)).toBe('drag'); // hypot ~7.07 > 6
  });

  it('returns drag if pointerUp is called without pointerDown and resets cleanly', () => {
    const detector = createTapVsDragDetector();
    expect(detector.onPointerUp(0, 0, 0)).toBe('drag');
    detector.onPointerDown(10, 10, 200);
    detector.onPointerMove(50, 50);
    detector.reset();
    expect(detector.onPointerUp(50, 50, 210)).toBe('drag');
    detector.onPointerDown(10, 10, 300);
    expect(detector.onPointerUp(11, 11, 350)).toBe('tap');
  });
});
