import * as THREE from 'three';
import type { IPhoneColorVariant, IPhoneModelSpec } from '@/types/iphone';
import {
  DUO_LINEUP_FOLD_DEG,
  DUO_MAX_FOLD_DEG,
  DUO_MIN_FOLD_DEG,
  DUO_SCREEN_SWITCH_DEG,
  MM_TO_UNIT,
} from './constants';
import { createRoundedRectShape, type GeometryMaterialCache } from './geometryCache';
import {
  applyColorToStandardMaterial,
  createBackBodyMaterial,
  createChassisMaterial,
  getCameraLensTexture,
} from './materials';
import type { QualityTierBudget } from './performanceTier';

export interface DuoRigRefs {
  bodyPivot: THREE.Group;
  leftPivot: THREE.Group;
  rightPivot: THREE.Group;
  outerScreenMat: THREE.MeshStandardMaterial;
  innerLeftScreenMat: THREE.MeshStandardMaterial;
  innerRightScreenMat: THREE.MeshStandardMaterial;
  innerSeamMat: THREE.MeshStandardMaterial;
  frameMat: THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial;
  backMat: THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial;
  ringMat: THREE.MeshStandardMaterial;
  hingeMat: THREE.MeshStandardMaterial;
  halfWidth: number;
  halfDepth: number;
  currentAngleDeg: number;
}

function makeUvPlaneForShape(
  width: number,
  height: number,
  radius: number,
  uMin: number,
  uMax: number,
  segments = 10
): THREE.ShapeGeometry {
  const shape = createRoundedRectShape(width, height, radius);
  const geo = new THREE.ShapeGeometry(shape, segments);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  const hw = width * 0.5;
  const hh = height * 0.5;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const uNorm = (x + hw) / width;
    const vNorm = (y + hh) / height;
    uv.setXY(i, uMin + (uMax - uMin) * uNorm, vNorm);
  }
  uv.needsUpdate = true;
  return geo;
}

/**
 * Builds the parametric foldable iPhone Duo book rig with dual halves hinged along
 * a machined titanium center spine, outer 5.4" display, inner 7.6" seamless display,
 * and horizontal dual-foldable rear camera bar.
 */
export function buildFoldableDuoGroup(
  model: IPhoneModelSpec,
  color: IPhoneColorVariant,
  budget: QualityTierBudget,
  cache?: GeometryMaterialCache
): THREE.Group {
  const root = new THREE.Group();
  root.name = `iphone-duo-${model.id}`;

  // Inner bodyPivot rotates the whole folded slab cleanly toward the viewer's camera
  // ONLY as it closes toward 0° so the lit 5.4" outer display faces dead-on.
  const bodyPivot = new THREE.Group();
  bodyPivot.name = 'duo-body-pivot';
  root.add(bodyPivot);

  const unfoldedH = model.dimensions.heightMm * MM_TO_UNIT; // ~1.178
  const unfoldedW = model.dimensions.widthMm * MM_TO_UNIT; // ~1.646
  const halfDepth = model.dimensions.depthMm * MM_TO_UNIT; // ~0.052 per leaf
  const spineGap = 0.014;
  const halfW = (unfoldedW - spineGap) * 0.5; // ~0.816
  const outerRadius = 0.095;
  const bevelSegs = Math.max(3, Math.min(8, budget.bevelSegments));

  const frameMat = createChassisMaterial(color, model.chassisProfile, budget);
  const backMat = createBackBodyMaterial(color, model, budget);
  const hingeMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(color.railHex).multiplyScalar(0.84),
    metalness: 0.9,
    roughness: 0.24,
  });
  const ringMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(color.railHex),
    metalness: 0.88,
    roughness: 0.2,
  });
  const bezelMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#090a0d'),
    metalness: 0.15,
    roughness: 0.22,
  });

  // Outer 5.4" screen texture & inner 7.6" panoramic screen texture
  const orderIdx = Math.max(0, model.order - 1);
  const outerTex = cache
    ? cache.getOrCreateWallpaperTexture(model, color, budget, orderIdx, 'outer')
    : null;
  const innerTex = cache
    ? cache.getOrCreateWallpaperTexture(model, color, budget, orderIdx, 'inner')
    : null;

  const outerScreenMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#ffffff'),
    map: outerTex ?? undefined,
    emissive: new THREE.Color('#ffffff'),
    emissiveMap: outerTex ?? undefined,
    emissiveIntensity: 0.25,
    roughness: 0.12,
    metalness: 0.06,
  });

  const innerLeftScreenMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#ffffff'),
    map: innerTex ?? undefined,
    emissive: new THREE.Color('#ffffff'),
    emissiveMap: innerTex ?? undefined,
    emissiveIntensity: 0.65,
    roughness: 0.14,
    metalness: 0.05,
  });

  const innerRightScreenMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#ffffff'),
    map: innerTex ?? undefined,
    emissive: new THREE.Color('#ffffff'),
    emissiveMap: innerTex ?? undefined,
    emissiveIntensity: 0.65,
    roughness: 0.14,
    metalness: 0.05,
  });

  const innerSeamMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#0b0c10'),
    roughness: 0.35,
    metalness: 0.25,
  });

  // Build rounded rectangular leaf shape (straight on spine edge, rounded on outer edge)
  const makeLeafShape = (side: 'left' | 'right'): THREE.Shape => {
    const s = new THREE.Shape();
    const r = outerRadius;
    const h = unfoldedH * 0.5;
    if (side === 'right') {
      // Hinge at x=0, outer edge at x=+halfW
      s.moveTo(0, -h);
      s.lineTo(halfW - r, -h);
      s.quadraticCurveTo(halfW, -h, halfW, -h + r);
      s.lineTo(halfW, h - r);
      s.quadraticCurveTo(halfW, h, halfW - r, h);
      s.lineTo(0, h);
      s.closePath();
    } else {
      // Hinge at x=0, outer edge at x=-halfW
      s.moveTo(0, h);
      s.lineTo(-halfW + r, h);
      s.quadraticCurveTo(-halfW, h, -halfW, h - r);
      s.lineTo(-halfW, -h + r);
      s.quadraticCurveTo(-halfW, -h, -halfW + r, -h);
      s.lineTo(0, -h);
      s.closePath();
    }
    return s;
  };

  // Spine hinge cylinder + precision end caps
  const spineGroup = new THREE.Group();
  spineGroup.name = 'duo-spine';
  const spineGeo = new THREE.CylinderGeometry(
    halfDepth * 0.66,
    halfDepth * 0.66,
    unfoldedH * 0.96,
    Math.max(12, bevelSegs * 2)
  );
  const spineMesh = new THREE.Mesh(spineGeo, hingeMat);
  spineMesh.position.z = -halfDepth * 0.14;
  spineGroup.add(spineMesh);

  // Subtle decorative titanium hinge band caps
  const capGeo = new THREE.CylinderGeometry(halfDepth * 0.72, halfDepth * 0.72, 0.04, 16);
  for (const sy of [-unfoldedH * 0.34, 0, unfoldedH * 0.34]) {
    const cap = new THREE.Mesh(capGeo, ringMat);
    cap.position.set(0, sy, -halfDepth * 0.14);
    spineGroup.add(cap);
  }
  bodyPivot.add(spineGroup);

  // LEFT HALF (carries inner left display on +Z, rear dual-foldable camera bar on -Z)
  const leftPivot = new THREE.Group();
  leftPivot.name = 'duo-left-pivot';
  leftPivot.position.x = -spineGap * 0.35;

  const leftLeafGeo = new THREE.ExtrudeGeometry(makeLeafShape('left'), {
    depth: halfDepth * 0.76,
    bevelEnabled: true,
    bevelThickness: halfDepth * 0.12,
    bevelSize: 0.008,
    bevelSegments: Math.max(2, Math.floor(bevelSegs * 0.5)),
    curveSegments: 12,
  });
  leftLeafGeo.translate(0, 0, -halfDepth * 0.38);
  leftLeafGeo.computeVertexNormals();
  const leftLeafMesh = new THREE.Mesh(leftLeafGeo, frameMat);
  leftLeafMesh.castShadow = budget.enableRealtimeShadows;
  leftLeafMesh.receiveShadow = budget.enableRealtimeShadows;
  leftPivot.add(leftLeafMesh);

  // Back plate on left leaf (-Z): shape 'right' [0..+halfW] rotated PI around Y -> [-halfW..0] facing -Z
  const leftBackGeo = new THREE.ShapeGeometry(makeLeafShape('right'), 10);
  const leftBackMesh = new THREE.Mesh(leftBackGeo, backMat);
  leftBackMesh.rotation.y = Math.PI;
  leftBackMesh.position.set(0, 0, -halfDepth * 0.505);
  leftPivot.add(leftBackMesh);

  // Rear dual-foldable camera bar on upper back of left leaf (-Z)
  const barW = halfW * 0.76;
  const barH = 0.21;
  const barD = 0.03;
  const barShape = createRoundedRectShape(barW, barH, 0.085);
  const barGeo = new THREE.ExtrudeGeometry(barShape, {
    depth: barD,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.006,
    bevelSegments: 4,
    curveSegments: 12,
  });
  barGeo.center();
  const camBar = new THREE.Mesh(barGeo, frameMat);
  camBar.position.set(-halfW * 0.5, unfoldedH * 0.32, -halfDepth * 0.505 - barD * 0.5);
  leftPivot.add(camBar);

  const lensTex = getCameraLensTexture();
  const lensMat = new THREE.MeshStandardMaterial({
    map: lensTex,
    roughness: 0.08,
    metalness: 0.3,
  });
  const lensRingGeo = new THREE.CylinderGeometry(0.068, 0.072, 0.022, 24);
  const lensGlassGeo = new THREE.CircleGeometry(0.056, 24);

  for (const offsetX of [-0.155, 0.025]) {
    const ring = new THREE.Mesh(lensRingGeo, ringMat);
    ring.rotation.x = Math.PI * 0.5;
    ring.position.set(
      -halfW * 0.5 + offsetX,
      unfoldedH * 0.32,
      -halfDepth * 0.505 - barD - 0.008
    );
    leftPivot.add(ring);

    const glass = new THREE.Mesh(lensGlassGeo, lensMat);
    glass.rotation.y = Math.PI;
    glass.position.set(
      -halfW * 0.5 + offsetX,
      unfoldedH * 0.32,
      -halfDepth * 0.505 - barD - 0.02
    );
    leftPivot.add(glass);
  }

  // Flash + mic dot inside camera bar
  const flashMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#f7eed6'),
    roughness: 0.25,
    metalness: 0.1,
    emissive: new THREE.Color('#fff1cc'),
    emissiveIntensity: 0.15,
  });
  const flash = new THREE.Mesh(new THREE.CircleGeometry(0.024, 16), flashMat);
  flash.rotation.y = Math.PI;
  flash.position.set(
    -halfW * 0.5 + 0.195,
    unfoldedH * 0.32,
    -halfDepth * 0.505 - barD - 0.007
  );
  leftPivot.add(flash);

  // Inner left OLED bezel + screen (+Z face)
  const innerScreenW = halfW - 0.036;
  const innerScreenH = unfoldedH - 0.072;
  const innerLeftBezel = new THREE.Mesh(
    new THREE.ShapeGeometry(makeLeafShape('left'), 10),
    bezelMat
  );
  innerLeftBezel.position.set(0, 0, halfDepth * 0.505);
  leftPivot.add(innerLeftBezel);

  const innerLeftGeo = makeUvPlaneForShape(innerScreenW, innerScreenH, 0.055, 0, 0.5, 10);
  const innerLeftMesh = new THREE.Mesh(innerLeftGeo, innerLeftScreenMat);
  innerLeftMesh.position.set(-halfW * 0.5 - 0.006, 0, halfDepth * 0.509);
  leftPivot.add(innerLeftMesh);

  bodyPivot.add(leftPivot);

  // RIGHT HALF (carries inner right display on +Z, outer 5.4" cover display on -Z)
  const rightPivot = new THREE.Group();
  rightPivot.name = 'duo-right-pivot';
  rightPivot.position.x = spineGap * 0.35;

  const rightLeafGeo = new THREE.ExtrudeGeometry(makeLeafShape('right'), {
    depth: halfDepth * 0.76,
    bevelEnabled: true,
    bevelThickness: halfDepth * 0.12,
    bevelSize: 0.008,
    bevelSegments: Math.max(2, Math.floor(bevelSegs * 0.5)),
    curveSegments: 12,
  });
  rightLeafGeo.translate(0, 0, -halfDepth * 0.38);
  rightLeafGeo.computeVertexNormals();
  const rightLeafMesh = new THREE.Mesh(rightLeafGeo, frameMat);
  rightLeafMesh.castShadow = budget.enableRealtimeShadows;
  rightLeafMesh.receiveShadow = budget.enableRealtimeShadows;
  rightPivot.add(rightLeafMesh);

  // Inner right OLED bezel + screen (+Z face)
  const innerRightBezel = new THREE.Mesh(
    new THREE.ShapeGeometry(makeLeafShape('right'), 10),
    bezelMat
  );
  innerRightBezel.position.set(0, 0, halfDepth * 0.505);
  rightPivot.add(innerRightBezel);

  const innerRightGeo = makeUvPlaneForShape(innerScreenW, innerScreenH, 0.055, 0.5, 1.0, 10);
  const innerRightMesh = new THREE.Mesh(innerRightGeo, innerRightScreenMat);
  innerRightMesh.position.set(halfW * 0.5 + 0.006, 0, halfDepth * 0.509);
  rightPivot.add(innerRightMesh);

  // Outer 5.4" cover display on back of right leaf (-Z): shape 'left' [-halfW..0] rotated PI -> [0..+halfW] facing -Z
  const outerBezel = new THREE.Mesh(
    new THREE.ShapeGeometry(makeLeafShape('left'), 10),
    bezelMat
  );
  outerBezel.rotation.y = Math.PI;
  outerBezel.position.set(0, 0, -halfDepth * 0.505);
  rightPivot.add(outerBezel);

  const outerScreenGeo = makeUvPlaneForShape(
    halfW - 0.068,
    unfoldedH - 0.088,
    0.064,
    0,
    1.0,
    10
  );
  const outerScreenMesh = new THREE.Mesh(outerScreenGeo, outerScreenMat);
  outerScreenMesh.rotation.y = Math.PI;
  outerScreenMesh.position.set(halfW * 0.5, 0, -halfDepth * 0.511);
  rightPivot.add(outerScreenMesh);

  // Subtle Dynamic Island pill on outer cover screen
  const islandShape = createRoundedRectShape(0.145, 0.038, 0.019);
  const islandMesh = new THREE.Mesh(new THREE.ShapeGeometry(islandShape, 8), bezelMat);
  islandMesh.rotation.y = Math.PI;
  islandMesh.position.set(halfW * 0.5, unfoldedH * 0.395, -halfDepth * 0.514);
  rightPivot.add(islandMesh);

  // Subtle side buttons on right outer rail (power + volume)
  const btnGeo = new THREE.BoxGeometry(0.012, 0.14, 0.024);
  const powerBtn = new THREE.Mesh(btnGeo, ringMat);
  powerBtn.position.set(halfW + 0.005, 0.16, 0);
  rightPivot.add(powerBtn);

  const volUp = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.105, 0.022), ringMat);
  volUp.position.set(halfW + 0.005, -0.02, 0);
  rightPivot.add(volUp);

  const volDown = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.105, 0.022), ringMat);
  volDown.position.set(halfW + 0.005, -0.15, 0);
  rightPivot.add(volDown);

  bodyPivot.add(rightPivot);

  const rig: DuoRigRefs = {
    bodyPivot,
    leftPivot,
    rightPivot,
    outerScreenMat,
    innerLeftScreenMat,
    innerRightScreenMat,
    innerSeamMat,
    frameMat,
    backMat,
    ringMat,
    hingeMat,
    halfWidth: halfW,
    halfDepth,
    currentAngleDeg: DUO_LINEUP_FOLD_DEG,
  };
  root.userData.isFoldableDuo = true;
  root.userData.duoRig = rig;
  root.userData.modelId = model.id;

  applyDuoFoldAngle(root, DUO_LINEUP_FOLD_DEG);
  return root;
}

/**
 * Updates foldable iPhone Duo hinge opening angle (0° closed .. 180° flat open).
 * Zero allocations — safe to call every frame inside useFrame.
 * Outer 5.4" screen illuminates when angle < 35°; inner 7.6" display illuminates >= 35°.
 */
export function applyDuoFoldAngle(group: THREE.Group, angleDeg: number): void {
  const rig = group.userData?.duoRig as DuoRigRefs | undefined;
  if (!rig) return;

  const clamped = Math.max(DUO_MIN_FOLD_DEG, Math.min(DUO_MAX_FOLD_DEG, angleDeg));
  rig.currentAngleDeg = clamped;

  // At 180°, both halves lie flat in XY plane (rotation.y = 0)
  // At 0°, both halves fold forward toward each other facing +Z inward (almost touching)
  const foldHalfRad = THREE.MathUtils.degToRad((180 - clamped) * 0.5);
  rig.leftPivot.rotation.y = foldHalfRad;
  rig.rightPivot.rotation.y = -foldHalfRad;

  // Slight Z nudge so folded closed leaves stack cleanly without z-fighting
  const closedFactor = Math.max(0, 1 - clamped / 45);
  rig.leftPivot.position.z = closedFactor * (rig.halfDepth * 0.52);
  rig.rightPivot.position.z = closedFactor * (rig.halfDepth * 0.52);

  // Smoothly turn the folded book below 55° so the active 5.4" outer cover display
  // faces dead-on toward the viewer instead of presenting the spine edge.
  const faceOuterBlend = clamped >= 55 ? 0 : Math.pow(1 - clamped / 55, 1.4);
  rig.bodyPivot.rotation.y = -Math.PI * 0.5 * faceOuterBlend;
  rig.bodyPivot.position.x = rig.halfWidth * 0.5 * faceOuterBlend;

  // Active display handoff between outer 5.4" (< 35°) and inner 7.6" (>= 35°)
  const outerActive = clamped < DUO_SCREEN_SWITCH_DEG;
  const innerIntensity = outerActive ? 0.04 : THREE.MathUtils.lerp(0.32, 0.72, (clamped - 35) / 145);
  const outerIntensity = outerActive ? 0.78 : 0.08;

  rig.outerScreenMat.emissiveIntensity = outerIntensity;
  rig.innerLeftScreenMat.emissiveIntensity = innerIntensity;
  rig.innerRightScreenMat.emissiveIntensity = innerIntensity;
}

/**
 * Updates foldable Duo finish colors and screen wallpapers in-place.
 */
export function updateDuoColorFinish(
  group: THREE.Group,
  color: IPhoneColorVariant,
  model: IPhoneModelSpec,
  budget: QualityTierBudget,
  cache?: GeometryMaterialCache
): void {
  const rig = group.userData?.duoRig as DuoRigRefs | undefined;
  if (!rig) return;

  applyColorToStandardMaterial(rig.frameMat, color.railHex, Math.max(0.76, color.metalness), Math.max(0.22, color.roughness));
  applyColorToStandardMaterial(rig.backMat, color.bodyHex, 0.16, 0.36);
  applyColorToStandardMaterial(rig.ringMat, color.railHex);
  rig.hingeMat.color.set(color.railHex).multiplyScalar(0.84);

  if (cache) {
    const orderIdx = Math.max(0, model.order - 1);
    const outerTex = cache.getOrCreateWallpaperTexture(model, color, budget, orderIdx, 'outer');
    const innerTex = cache.getOrCreateWallpaperTexture(model, color, budget, orderIdx, 'inner');
    rig.outerScreenMat.map = outerTex;
    rig.outerScreenMat.emissiveMap = outerTex;
    rig.outerScreenMat.needsUpdate = true;

    rig.innerLeftScreenMat.map = innerTex;
    rig.innerLeftScreenMat.emissiveMap = innerTex;
    rig.innerLeftScreenMat.needsUpdate = true;

    rig.innerRightScreenMat.map = innerTex;
    rig.innerRightScreenMat.emissiveMap = innerTex;
    rig.innerRightScreenMat.needsUpdate = true;
  }
}
