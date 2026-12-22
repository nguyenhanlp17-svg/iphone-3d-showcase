import type * as THREE from 'three';

const prewarmedRenderers = new WeakSet<THREE.WebGLRenderer>();

/**
 * Compiles stage shaders once on mount so the very first hover, scroll,
 * color switch, or teardown transition incurs zero GLSL compile stutter.
 */
export function prewarmStageShaders(
  gl: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.Camera,
  force = false
): void {
  if (!force && prewarmedRenderers.has(gl)) {
    return;
  }
  try {
    gl.compile(scene, camera);
    prewarmedRenderers.add(gl);
  } catch {
    // Graceful no-op on restricted/mock WebGL contexts
  }
}

/**
 * Synchronizes WebGL drawing buffer and perspective camera aspect to the parent
 * container's **unscaled CSS layout dimensions** (`clientWidth`/`clientHeight`),
 * preventing clipping when rendered inside CSS `transform: scale(...)` simulators
 * (e.g., Desktop Tablet 768x1024 and Phone 390x844 frames).
 */
export function syncCanvasToUnscaledParent(
  gl: THREE.WebGLRenderer,
  camera: THREE.Camera
): boolean {
  const parent = gl.domElement?.parentElement;
  if (!parent) return false;
  const w = parent.clientWidth;
  const h = parent.clientHeight;
  if (w <= 0 || h <= 0) return false;

  const persp = camera as THREE.PerspectiveCamera;
  if (persp.isPerspectiveCamera) {
    const nextAspect = w / h;
    if (Math.abs(persp.aspect - nextAspect) > 0.001) {
      persp.aspect = nextAspect;
      persp.updateProjectionMatrix();
    }
  }

  const size = gl.domElement;
  const targetRatio = gl.getPixelRatio();
  const desiredBufW = Math.round(w * targetRatio);
  const desiredBufH = Math.round(h * targetRatio);
  if (size.width !== desiredBufW || size.height !== desiredBufH) {
    gl.setSize(w, h, false);
    return true;
  }
  return false;
}
