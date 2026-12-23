import * as THREE from 'three';

/**
 * Constructs an accurate bitten-apple silhouette + detached leaf using bezier curves.
 * Normalized to local width = 1.0 (spanning roughly X: [-0.5, 0.5], Y: [-0.56, 0.58])
 * with the bite on +X so that when rotated `rotation.y = Math.PI` to face rear -Z,
 * the bite sits on the viewer's right and the leaf points upper-right.
 */
function createAppleLogoShapes(scale: number): [THREE.Shape, THREE.Shape] {
  const s = scale;

  const body = new THREE.Shape();
  // Start at top-center cleft
  body.moveTo(0.0 * s, 0.255 * s);
  // Upper-left lobe to outer-left shoulder
  body.bezierCurveTo(
    -0.095 * s, 0.305 * s,
    -0.235 * s, 0.325 * s,
    -0.345 * s, 0.255 * s
  );
  // Outer-left cheek sweeping down to belly
  body.bezierCurveTo(
    -0.485 * s, 0.165 * s,
    -0.515 * s, -0.055 * s,
    -0.445 * s, -0.255 * s
  );
  // Lower-left curve to bottom-left base lobe
  body.bezierCurveTo(
    -0.385 * s, -0.435 * s,
    -0.275 * s, -0.575 * s,
    -0.165 * s, -0.57 * s
  );
  // Bottom-left lobe across subtle bottom dimple
  body.bezierCurveTo(
    -0.095 * s, -0.568 * s,
    -0.055 * s, -0.515 * s,
    0.0 * s, -0.515 * s
  );
  // Bottom dimple to bottom-right base lobe
  body.bezierCurveTo(
    0.055 * s, -0.515 * s,
    0.098 * s, -0.568 * s,
    0.172 * s, -0.57 * s
  );
  // Lower-right curve up to bite lower lip
  body.bezierCurveTo(
    0.295 * s, -0.574 * s,
    0.405 * s, -0.405 * s,
    0.468 * s, -0.205 * s
  );
  // Concave bite scoop inward to apex and back to upper lip
  body.bezierCurveTo(
    0.345 * s, -0.145 * s,
    0.295 * s, -0.015 * s,
    0.335 * s, 0.105 * s
  );
  body.bezierCurveTo(
    0.355 * s, 0.165 * s,
    0.398 * s, 0.205 * s,
    0.438 * s, 0.222 * s
  );
  // Upper-right lobe back to top-center cleft
  body.bezierCurveTo(
    0.382 * s, 0.285 * s,
    0.285 * s, 0.322 * s,
    0.19 * s, 0.315 * s
  );
  body.bezierCurveTo(
    0.105 * s, 0.308 * s,
    0.052 * s, 0.268 * s,
    0.0 * s, 0.255 * s
  );
  body.closePath();

  // Detached top-right angled leaf
  const leaf = new THREE.Shape();
  leaf.moveTo(0.008 * s, 0.322 * s);
  leaf.bezierCurveTo(
    0.105 * s, 0.325 * s,
    0.202 * s, 0.398 * s,
    0.228 * s, 0.565 * s
  );
  leaf.bezierCurveTo(
    0.125 * s, 0.562 * s,
    0.018 * s, 0.488 * s,
    0.008 * s, 0.322 * s
  );
  leaf.closePath();

  return [body, leaf];
}

function ensurePolygonOffsetMaterial(mat: THREE.Material): THREE.Material {
  if (
    mat.polygonOffset &&
    mat.polygonOffsetFactor <= -1 &&
    mat.polygonOffsetUnits <= -1
  ) {
    return mat;
  }
  const cloned = mat.clone();
  cloned.polygonOffset = true;
  cloned.polygonOffsetFactor = -1;
  cloned.polygonOffsetUnits = -1;
  cloned.needsUpdate = true;
  return cloned;
}

/**
 * Builds a crisp vector Apple logo mesh (single draw call combining body + leaf).
 * Uses thin `ExtrudeGeometry` (depth 0.0012, no bevel) on medium/high tiers and
 * flat `ShapeGeometry` on low tier. Applies `polygonOffset` to prevent z-fighting.
 */
export function buildAppleLogoMesh(
  widthUnits: number,
  mat: THREE.Material,
  useExtrude = false
): THREE.Mesh {
  const safeWidth = Number.isFinite(widthUnits) && widthUnits > 0 ? widthUnits : 0.14;
  const shapes = createAppleLogoShapes(safeWidth);

  let geometry: THREE.BufferGeometry;
  if (useExtrude) {
    geometry = new THREE.ExtrudeGeometry(shapes, {
      depth: 0.0012,
      bevelEnabled: false,
      curveSegments: 16,
    });
  } else {
    geometry = new THREE.ShapeGeometry(shapes, 10);
  }
  geometry.computeVertexNormals();

  const logoMat = ensurePolygonOffsetMaterial(mat);
  const mesh = new THREE.Mesh(geometry, logoMat);
  mesh.name = 'apple-logo';
  return mesh;
}
