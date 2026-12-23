import * as THREE from 'three';
import type {
  CameraLayoutType,
  IPhoneColorVariant,
  IPhoneModelSpec,
} from '@/types/iphone';
import { buildAppleLogoMesh } from './appleLogoGeometry';
import { MM_TO_UNIT } from './constants';
import { buildFoldableDuoGroup, updateDuoColorFinish } from './duoFoldBuilder';
import {
  createRoundedRectShape,
  getCornerRadiusMm,
  type GeometryMaterialCache,
} from './geometryCache';
import {
  applyColorToStandardMaterial,
  createBackBodyMaterial,
  createChassisMaterial,
  createOpticalLensCoatMaterial,
  createScreenWallpaperTexture,
  isLightBodyColor,
} from './materials';
import type { QualityTierBudget } from './performanceTier';

export interface ExteriorColorRefs {
  frameMat: THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial;
  backMat: THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial;
  bezelMat: THREE.MeshStandardMaterial;
  ringMat: THREE.MeshStandardMaterial;
  plateauMat: THREE.MeshStandardMaterial;
  screenMat: THREE.MeshStandardMaterial;
  homeRingMat?: THREE.MeshStandardMaterial;
  homeFillMat?: THREE.MeshStandardMaterial;
  antennaMat?: THREE.MeshStandardMaterial;
  logoMat: THREE.MeshStandardMaterial;
}

function makeRoundedScreenGeometry(
  width: number,
  height: number,
  radius: number,
  segments = 10
): THREE.ShapeGeometry {
  const shape = createRoundedRectShape(width, height, radius);
  const geo = new THREE.ShapeGeometry(shape, segments);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  const hw = width * 0.5;
  const hh = height * 0.5;
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, (pos.getX(i) + hw) / width, (pos.getY(i) + hh) / height);
  }
  uv.needsUpdate = true;
  return geo;
}

function addLensUnit(
  parent: THREE.Group,
  x: number,
  y: number,
  z: number,
  outerRadius: number,
  height: number,
  ringMat: THREE.Material,
  barrelMat: THREE.Material,
  lensMat: THREE.Material,
  radialSegments = 24
): void {
  // Layer 1: Chamfered metal bezel ring
  const ringGeo = new THREE.CylinderGeometry(outerRadius, outerRadius * 1.05, height, radialSegments);
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.rotation.x = Math.PI * 0.5;
  ring.position.set(x, y, z - height * 0.5);
  parent.add(ring);

  // Layer 2: Matte dark optical barrel
  const barrelH = height * 0.72;
  const barrelGeo = new THREE.CylinderGeometry(
    outerRadius * 0.84,
    outerRadius * 0.86,
    barrelH,
    radialSegments
  );
  const barrel = new THREE.Mesh(barrelGeo, barrelMat);
  barrel.rotation.x = Math.PI * 0.5;
  barrel.position.set(x, y, z - height + barrelH * 0.3);
  parent.add(barrel);

  // Layer 3: Recessed iridescent sapphire lens element
  const glassGeo = new THREE.CircleGeometry(outerRadius * 0.74, radialSegments);
  const glass = new THREE.Mesh(glassGeo, lensMat);
  glass.rotation.y = Math.PI;
  glass.position.set(x, y, z - height - 0.0018);
  parent.add(glass);
}

function addDot(
  parent: THREE.Group,
  x: number,
  y: number,
  z: number,
  radius: number,
  colorHex: string,
  emissiveHex?: string
): void {
  const matParams: THREE.MeshStandardMaterialParameters = {
    color: new THREE.Color(colorHex),
    roughness: emissiveHex ? 0.25 : 0.4,
    metalness: emissiveHex ? 0.05 : 0.3,
  };
  if (emissiveHex) {
    matParams.emissive = new THREE.Color(emissiveHex);
    matParams.emissiveIntensity = 0.14;
  }
  const mat = new THREE.MeshStandardMaterial(matParams);
  const mesh = new THREE.Mesh(new THREE.CircleGeometry(radius, 14), mat);
  mesh.rotation.y = Math.PI;
  mesh.position.set(x, y, z - 0.0015);
  parent.add(mesh);
}

function buildRearCameraAssembly(
  layout: CameraLayoutType,
  model: IPhoneModelSpec,
  width: number,
  height: number,
  backZ: number,
  plateauMat: THREE.Material,
  ringMat: THREE.Material,
  barrelMat: THREE.Material,
  lensMat: THREE.Material,
  radialSegments = 24,
  bevelSegments = 4
): THREE.Group {
  const camGroup = new THREE.Group();
  camGroup.name = 'camera-island';

  const topAnchorY = height * 0.5;
  // Viewing rear face (-Z), upper-left of back glass is +X in model coordinates!
  const rearLeftX = width * 0.5;

  const isAir = model.id === 'iphone-17-air';

  if (layout === 'single-flat') {
    if (isAir) {
      // Sleek ultra-thin horizontal plateau bar on iPhone 17 Air
      const barW = width * 0.82;
      const barH = 0.19;
      const barD = 0.022;
      const geo = new THREE.ExtrudeGeometry(createRoundedRectShape(barW, barH, 0.095), {
        depth: barD,
        bevelEnabled: true,
        bevelSize: 0.006,
        bevelThickness: 0.006,
        bevelSegments,
      });
      geo.center();
      const plateau = new THREE.Mesh(geo, plateauMat);
      plateau.position.set(0, topAnchorY - 0.18, backZ - barD * 0.5);
      camGroup.add(plateau);
      addLensUnit(camGroup, barW * 0.30, topAnchorY - 0.18, backZ - barD, 0.068, 0.018, ringMat, barrelMat, lensMat, radialSegments);
      addDot(camGroup, -barW * 0.28, topAnchorY - 0.18, backZ - barD, 0.022, '#f5ecd4', '#ffefcc');
      addDot(camGroup, -barW * 0.18, topAnchorY - 0.18, backZ - barD, 0.011, '#121317');
      return camGroup;
    }

    const r = model.id === 'iphone-16e' || model.id === 'iphone-17e' ? 0.062 : 0.048;
    const x = rearLeftX - Math.max(0.115, width * 0.175);
    const y = topAnchorY - Math.max(0.12, width * 0.18);
    addLensUnit(camGroup, x, y, backZ, r, 0.018, ringMat, barrelMat, lensMat, radialSegments);
    addDot(camGroup, x - r * 1.95, y, backZ, 0.018, '#f4ebd4', '#ffefc4');
    addDot(camGroup, x - r * 1.25, y, backZ, 0.009, '#121417');
    return camGroup;
  }

  if (layout === 'dual-horizontal-pill') {
    const pw = 0.245;
    const ph = 0.125;
    const pd = 0.018;
    const x = rearLeftX - pw * 0.5 - 0.075;
    const y = topAnchorY - ph * 0.5 - 0.08;
    const geo = new THREE.ExtrudeGeometry(createRoundedRectShape(pw, ph, ph * 0.48), {
      depth: pd,
      bevelEnabled: true,
      bevelSize: 0.005,
      bevelThickness: 0.005,
      bevelSegments,
    });
    geo.center();
    const pill = new THREE.Mesh(geo, plateauMat);
    pill.position.set(x, y, backZ - pd * 0.5);
    camGroup.add(pill);
    addLensUnit(camGroup, x + 0.056, y, backZ - pd, 0.044, 0.012, ringMat, barrelMat, lensMat, radialSegments);
    addLensUnit(camGroup, x - 0.056, y, backZ - pd, 0.044, 0.012, ringMat, barrelMat, lensMat, radialSegments);
    addDot(camGroup, x - pw * 0.5 - 0.048, y, backZ, 0.018, '#f4ebd4', '#ffefc4');
    return camGroup;
  }

  if (layout === 'dual-vertical-pill') {
    const isModern16 =
      model.id === 'iphone-16' ||
      model.id === 'iphone-16-plus' ||
      model.id === 'iphone-17';
    const pw = isModern16 ? 0.155 : 0.132;
    const ph = isModern16 ? 0.315 : 0.275;
    const pd = 0.022;
    const x = rearLeftX - pw * 0.5 - 0.072;
    const y = topAnchorY - ph * 0.5 - 0.078;
    const geo = new THREE.ExtrudeGeometry(createRoundedRectShape(pw, ph, pw * 0.48), {
      depth: pd,
      bevelEnabled: true,
      bevelSize: 0.006,
      bevelThickness: 0.006,
      bevelSegments,
    });
    geo.center();
    const pill = new THREE.Mesh(geo, plateauMat);
    pill.position.set(x, y, backZ - pd * 0.5);
    camGroup.add(pill);

    const lr = isModern16 ? 0.056 : 0.046;
    const offset = isModern16 ? 0.078 : 0.068;
    addLensUnit(camGroup, x, y + offset, backZ - pd, lr, 0.016, ringMat, barrelMat, lensMat, radialSegments);
    addLensUnit(camGroup, x, y - offset, backZ - pd, lr, 0.016, ringMat, barrelMat, lensMat, radialSegments);
    if (isModern16) {
      addDot(camGroup, x - pw * 0.5 - 0.058, y, backZ, 0.021, '#f7eed6', '#ffefc4');
    } else {
      addDot(camGroup, x, y, backZ - pd, 0.019, '#f7eed6', '#ffefc4');
    }
    return camGroup;
  }

  if (layout === 'dual-vertical-square' || layout === 'dual-diagonal-square') {
    const sq = Math.min(0.31, width * 0.425);
    const pd = 0.02;
    const x = rearLeftX - sq * 0.5 - 0.062;
    const y = topAnchorY - sq * 0.5 - 0.062;
    const geo = new THREE.ExtrudeGeometry(createRoundedRectShape(sq, sq, 0.068), {
      depth: pd,
      bevelEnabled: true,
      bevelSize: 0.007,
      bevelThickness: 0.007,
      bevelSegments,
    });
    geo.center();
    const bump = new THREE.Mesh(geo, plateauMat);
    bump.position.set(x, y, backZ - pd * 0.5);
    camGroup.add(bump);

    const lr = sq * 0.21;
    const d = sq * 0.245;
    if (layout === 'dual-diagonal-square') {
      addLensUnit(camGroup, x + d, y + d, backZ - pd, lr, 0.018, ringMat, barrelMat, lensMat, radialSegments);
      addLensUnit(camGroup, x - d, y - d, backZ - pd, lr, 0.018, ringMat, barrelMat, lensMat, radialSegments);
      addDot(camGroup, x - d, y + d, backZ - pd, 0.02, '#f7eed6', '#ffefc4');
      addDot(camGroup, x + d, y - d, backZ - pd, 0.011, '#121318');
    } else {
      addLensUnit(camGroup, x + d * 0.85, y + d, backZ - pd, lr, 0.017, ringMat, barrelMat, lensMat, radialSegments);
      addLensUnit(camGroup, x + d * 0.85, y - d, backZ - pd, lr, 0.017, ringMat, barrelMat, lensMat, radialSegments);
      addDot(camGroup, x - d * 0.9, y + d * 0.65, backZ - pd, 0.02, '#f7eed6', '#ffefc4');
      addDot(camGroup, x - d * 0.9, y - d * 0.65, backZ - pd, 0.011, '#121318');
    }
    return camGroup;
  }

  if (layout === 'triple-pro-bar' || layout === 'dual-foldable-bar') {
    // Full-width precision-machined Pro camera plateau (iPhone 17 Pro / 18 Pro series)
    const barW = width * 0.86;
    const barH = Math.min(0.41, width * 0.52);
    const barD = 0.026;
    const y = topAnchorY - barH * 0.5 - 0.055;
    const geo = new THREE.ExtrudeGeometry(createRoundedRectShape(barW, barH, 0.088), {
      depth: barD,
      bevelEnabled: true,
      bevelSize: 0.008,
      bevelThickness: 0.008,
      bevelSegments: Math.max(2, bevelSegments),
    });
    geo.center();
    const plateau = new THREE.Mesh(geo, plateauMat);
    plateau.position.set(0, y, backZ - barD * 0.5);
    camGroup.add(plateau);

    // Classic triangular Pro triple lenses clustered cleanly on the left side of the bar
    const clusterX = barW * 0.24;
    const lr = 0.069;
    addLensUnit(camGroup, clusterX + 0.095, y + 0.092, backZ - barD, lr, 0.022, ringMat, barrelMat, lensMat, radialSegments);
    addLensUnit(camGroup, clusterX + 0.095, y - 0.092, backZ - barD, lr, 0.022, ringMat, barrelMat, lensMat, radialSegments);
    addLensUnit(camGroup, clusterX - 0.072, y, backZ - barD, lr, 0.022, ringMat, barrelMat, lensMat, radialSegments);

    // Flash + LiDAR neatly positioned on opposite end of the Pro bar
    addDot(camGroup, -barW * 0.31, y + 0.088, backZ - barD, 0.025, '#f7eed6', '#ffefc4');
    addDot(camGroup, -barW * 0.31, y - 0.088, backZ - barD, 0.029, '#191b22');
    addDot(camGroup, -barW * 0.31, y, backZ - barD, 0.011, '#0c0d10');
    return camGroup;
  }

  // triple-pro-square (iPhone 11 Pro -> 16 Pro Max)
  const sq = Math.min(0.39, width * 0.52);
  const pd = 0.024;
  const x = rearLeftX - sq * 0.5 - 0.056;
  const y = topAnchorY - sq * 0.5 - 0.056;
  const geo = new THREE.ExtrudeGeometry(createRoundedRectShape(sq, sq, 0.082), {
    depth: pd,
    bevelEnabled: true,
    bevelSize: 0.008,
    bevelThickness: 0.008,
    bevelSegments: Math.max(2, bevelSegments),
  });
  geo.center();
  const bump = new THREE.Mesh(geo, plateauMat);
  bump.position.set(x, y, backZ - pd * 0.5);
  camGroup.add(bump);

  const lr = sq * 0.195;
  const d = sq * 0.255;
  addLensUnit(camGroup, x + d, y + d, backZ - pd, lr, 0.022, ringMat, barrelMat, lensMat, radialSegments);
  addLensUnit(camGroup, x + d, y - d, backZ - pd, lr, 0.022, ringMat, barrelMat, lensMat, radialSegments);
  addLensUnit(camGroup, x - d * 0.92, y, backZ - pd, lr, 0.022, ringMat, barrelMat, lensMat, radialSegments);

  addDot(camGroup, x - d * 0.92, y + d * 1.05, backZ - pd, 0.023, '#f7eed6', '#ffefc4');
  // LiDAR scanner dot on 12 Pro+
  const hasLidar = model.order >= 20;
  if (hasLidar) {
    addDot(camGroup, x - d * 0.92, y - d * 1.05, backZ - pd, 0.027, '#191c22');
  }
  return camGroup;
}

/**
 * Single unified entry point for building an exterior iPhone 3D group across
 * Lineup, Detail, and Compare stages. Automatically delegates to `duoFoldBuilder`
 * when `model.isFoldable === true`.
 */
export function buildIphoneExteriorGroup(
  model: IPhoneModelSpec,
  color: IPhoneColorVariant,
  budget: QualityTierBudget,
  cache?: GeometryMaterialCache
): THREE.Group {
  if (model.isFoldable) {
    return buildFoldableDuoGroup(model, color, budget, cache);
  }

  const root = new THREE.Group();
  root.name = `iphone-${model.id}`;
  root.userData.modelId = model.id;

  const width = model.dimensions.widthMm * MM_TO_UNIT;
  const height = model.dimensions.heightMm * MM_TO_UNIT;
  const depth = model.dimensions.depthMm * MM_TO_UNIT;
  const cornerRadius = getCornerRadiusMm(model.chassisProfile, model.dimensions.widthMm) * MM_TO_UNIT;
  const orderIdx = Math.max(0, model.order - 1);

  const frameMat = createChassisMaterial(color, model.chassisProfile, budget);
  const backMat = createBackBodyMaterial(color, model, budget);
  const lightBody = isLightBodyColor(color.bodyHex);
  const isHomeBezel = model.display.cutoutType === 'bezel-home';
  const useWhiteFrontBezel = isHomeBezel && lightBody && model.id !== 'iphone-se-2' && model.id !== 'iphone-se-3';

  const bezelMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(useWhiteFrontBezel ? '#f1f0ec' : '#08090c'),
    metalness: 0.12,
    roughness: useWhiteFrontBezel ? 0.18 : 0.16,
  });

  const ringMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(color.railHex),
    metalness: 0.88,
    roughness: 0.2,
  });

  const plateauMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(color.bodyHex).lerp(new THREE.Color(color.railHex), 0.22),
    metalness: 0.3,
    roughness: 0.22,
  });

  const logoMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(lightBody ? '#1d1f24' : '#ffffff'),
    metalness: 0.65,
    roughness: 0.24,
    transparent: true,
    opacity: lightBody ? 0.16 : 0.18,
  });

  // 1. Extruded outer frame chassis
  const chassisGeo = cache
    ? cache.getOrCreateChassisGeometry(
        model.chassisProfile,
        model.dimensions,
        budget.bevelSegments,
        { modelId: model.id, orderIndex: orderIdx }
      )
    : (() => {
        const s = createRoundedRectShape(width * 0.96, height * 0.96, cornerRadius * 0.92);
        const g = new THREE.ExtrudeGeometry(s, {
          depth: depth * 0.72,
          bevelEnabled: true,
          bevelThickness: depth * 0.14,
          bevelSize: width * 0.02,
          bevelSegments: budget.bevelSegments,
        });
        g.center();
        g.computeVertexNormals();
        return g;
      })();

  const chassisMesh = new THREE.Mesh(chassisGeo, frameMat);
  chassisMesh.name = 'chassis-body';
  chassisMesh.castShadow = budget.enableRealtimeShadows;
  chassisMesh.receiveShadow = budget.enableRealtimeShadows;
  root.add(chassisMesh);

  // 2. Back surface plate (-Z)
  const backInset = model.chassisProfile.startsWith('rounded-') ? 0.026 : 0.014;
  const backGeo = new THREE.ShapeGeometry(
    createRoundedRectShape(
      width - backInset,
      height - backInset,
      Math.max(0.02, cornerRadius - backInset * 0.5)
    ),
    10
  );
  const backMesh = new THREE.Mesh(backGeo, backMat);
  backMesh.rotation.y = Math.PI;
  backMesh.position.z = -depth * 0.502;
  root.add(backMesh);

  // Classic unibody antenna bands (iPhone 6 / 6s / SE1 / 7) + side frame segmented antenna bands
  const hasBackAntennaBands =
    model.id === 'iphone-6' ||
    model.id === 'iphone-6-plus' ||
    model.id === 'iphone-6s' ||
    model.id === 'iphone-6s-plus' ||
    model.id === 'iphone-se-1';

  const antennaMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(color.railHex).lerp(new THREE.Color(lightBody ? '#d8d9dd' : '#26282e'), 0.42),
    roughness: 0.46,
    metalness: 0.14,
  });

  if (hasBackAntennaBands) {
    for (const bandY of [height * 0.34, -height * 0.34]) {
      const band = new THREE.Mesh(new THREE.PlaneGeometry(width - 0.032, 0.018), antennaMat);
      band.rotation.y = Math.PI;
      band.position.set(0, bandY, -depth * 0.5045);
      root.add(band);
    }
  }

  // Segmented frame antenna bands on left/right/top/bottom rails (X -> 18 Pro)
  const sideBandGeo = new THREE.BoxGeometry(0.006, 0.014, depth * 0.72);
  for (const side of [-1, 1]) {
    for (const by of [height * 0.36, -height * 0.36]) {
      const sBand = new THREE.Mesh(sideBandGeo, antennaMat);
      sBand.position.set(side * (width * 0.5 + 0.0006), by, 0);
      root.add(sBand);
    }
  }
  const topBotBandGeo = new THREE.BoxGeometry(0.014, 0.006, depth * 0.72);
  for (const bx of [width * 0.28, -width * 0.28]) {
    const tBand = new THREE.Mesh(topBotBandGeo, antennaMat);
    tBand.position.set(bx, height * 0.5 + 0.0006, 0);
    root.add(tBand);
  }
  const bBand = new THREE.Mesh(topBotBandGeo, antennaMat);
  bBand.position.set(-width * 0.28, -height * 0.5 - 0.0006, 0);
  root.add(bBand);

  // Accurate bitten-apple vector logo on rear plate (ExtrudeGeometry on medium/high, ShapeGeometry on low)
  const appleLogoWidth = Math.min(0.165, width * 0.22);
  const logoMesh = buildAppleLogoMesh(appleLogoWidth, logoMat, budget.tier !== 'low');
  logoMesh.rotation.y = Math.PI;
  logoMesh.position.set(0, model.order >= 14 ? 0.0 : height * 0.12, -depth * 0.5055);
  root.add(logoMesh);

  // 3. Rear camera module assembly (3-layer concentric barrels + iridescent lens coat)
  const radialSegs = budget.tier === 'low' ? 14 : 24;
  const barrelBevelSegs = budget.tier === 'low' ? 2 : 4;
  const barrelMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#0c0e12'),
    roughness: 0.62,
    metalness: 0.18,
  });
  const lensMat = createOpticalLensCoatMaterial(budget);
  const camAssembly = buildRearCameraAssembly(
    model.camera.layout,
    model,
    width,
    height,
    -depth * 0.502,
    plateauMat,
    ringMat,
    barrelMat,
    lensMat,
    radialSegs,
    barrelBevelSegs
  );
  root.add(camAssembly);

  // 4. Front glass bezel + Display screen (+Z)
  const frontBezelInset = model.chassisProfile.startsWith('rounded-') ? 0.024 : 0.012;
  const frontBezelGeo = new THREE.ShapeGeometry(
    createRoundedRectShape(
      width - frontBezelInset,
      height - frontBezelInset,
      Math.max(0.02, cornerRadius - frontBezelInset * 0.5)
    ),
    10
  );
  const frontBezelMesh = new THREE.Mesh(frontBezelGeo, bezelMat);
  frontBezelMesh.position.z = depth * 0.502;
  root.add(frontBezelMesh);

  // Active screen dimensions by cutout era
  const screenW = isHomeBezel ? width - 0.082 : width - 0.048;
  const screenH = isHomeBezel ? height - 0.295 : height - 0.056;
  const screenR = isHomeBezel ? 0.012 : Math.max(0.032, cornerRadius - 0.026);

  const wpTex = cache
    ? cache.getOrCreateWallpaperTexture(model, color, budget, orderIdx, 'main')
    : createScreenWallpaperTexture(color, model, budget, 'main');

  const screenMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#ffffff'),
    map: wpTex,
    emissive: new THREE.Color('#ffffff'),
    emissiveMap: wpTex,
    emissiveIntensity: 0.62,
    roughness: 0.1,
    metalness: 0.05,
  });

  const screenGeo = makeRoundedScreenGeometry(screenW, screenH, screenR, 10);
  const screenMesh = new THREE.Mesh(screenGeo, screenMat);
  screenMesh.position.z = depth * 0.5055;
  root.add(screenMesh);

  // 5. Cutout / Touch ID details
  let homeRingMat: THREE.MeshStandardMaterial | undefined;
  let homeFillMat: THREE.MeshStandardMaterial | undefined;

  if (model.display.cutoutType === 'bezel-home') {
    const chinY = -(screenH * 0.5 + (height - screenH) * 0.25);
    const homeR = Math.min(0.068, width * 0.095);

    homeRingMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(color.railHex),
      metalness: 0.9,
      roughness: 0.18,
    });
    const homeRing = new THREE.Mesh(new THREE.RingGeometry(homeR * 0.84, homeR, 28), homeRingMat);
    homeRing.position.set(0, chinY, depth * 0.507);
    root.add(homeRing);

    homeFillMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(useWhiteFrontBezel ? '#e8e7e3' : '#050608'),
      metalness: 0.1,
      roughness: 0.28,
    });
    const homeFill = new THREE.Mesh(new THREE.CircleGeometry(homeR * 0.83, 28), homeFillMat);
    homeFill.position.set(0, chinY, depth * 0.5065);
    root.add(homeFill);

    // Classic forehead earpiece + selfie lens
    const foreheadY = screenH * 0.5 + (height - screenH) * 0.24;
    const earSlit = new THREE.Mesh(
      new THREE.PlaneGeometry(width * 0.18, 0.011),
      new THREE.MeshStandardMaterial({ color: '#1b1d22', roughness: 0.8 })
    );
    earSlit.position.set(0, foreheadY, depth * 0.507);
    root.add(earSlit);

    const selfieDot = new THREE.Mesh(
      new THREE.CircleGeometry(0.011, 14),
      new THREE.MeshStandardMaterial({ color: '#122030', roughness: 0.15, metalness: 0.4 })
    );
    selfieDot.position.set(-width * 0.16, foreheadY, depth * 0.507);
    root.add(selfieDot);
  } else if (model.display.cutoutType === 'notch') {
    const isNarrowNotch = model.order >= 22; // iPhone 13+, 14, 16e, 17e
    const notchW = width * (isNarrowNotch ? 0.34 : 0.46);
    const notchH = 0.046;
    const notchGeo = new THREE.ShapeGeometry(createRoundedRectShape(notchW, notchH, 0.019), 8);
    const notchMesh = new THREE.Mesh(notchGeo, new THREE.MeshStandardMaterial({ color: '#050608', roughness: 0.2 }));
    notchMesh.position.set(0, screenH * 0.5 - notchH * 0.34, depth * 0.508);
    root.add(notchMesh);
  } else if (model.display.cutoutType === 'dynamic-island') {
    const islandW = width * 0.275;
    const islandH = 0.048;
    const islandGeo = new THREE.ShapeGeometry(createRoundedRectShape(islandW, islandH, islandH * 0.48), 10);
    const islandMesh = new THREE.Mesh(islandGeo, new THREE.MeshStandardMaterial({ color: '#050608', roughness: 0.15 }));
    islandMesh.position.set(0, screenH * 0.5 - 0.056, depth * 0.508);
    root.add(islandMesh);

    const glint = new THREE.Mesh(
      new THREE.CircleGeometry(0.011, 12),
      new THREE.MeshStandardMaterial({ color: '#14263b', roughness: 0.1, metalness: 0.5 })
    );
    glint.position.set(islandW * 0.28, screenH * 0.5 - 0.056, depth * 0.509);
    root.add(glint);
  } else {
    const hole = new THREE.Mesh(
      new THREE.CircleGeometry(0.016, 16),
      new THREE.MeshStandardMaterial({ color: '#060709', roughness: 0.1 })
    );
    hole.position.set(0, screenH * 0.5 - 0.05, depth * 0.508);
    root.add(hole);
  }

  // 6. Side hardware buttons (left: mute/action + volume; right: power + camera control on 16+)
  const btnDepth = depth * 0.28;
  const sideBtnThickness = 0.011;
  const rightPower = new THREE.Mesh(
    new THREE.BoxGeometry(sideBtnThickness, height * 0.125, btnDepth),
    ringMat
  );
  rightPower.position.set(width * 0.5 + 0.002, height * 0.11, 0);
  root.add(rightPower);

  // Camera Control button on iPhone 16+ (excluding SE/16e/17e)
  if (model.order >= 35 && model.id !== 'iphone-16e' && model.id !== 'iphone-17e') {
    const camCtrl = new THREE.Mesh(
      new THREE.BoxGeometry(0.008, height * 0.095, btnDepth * 0.9),
      new THREE.MeshStandardMaterial({ color: new THREE.Color(color.railHex).multiplyScalar(0.85), roughness: 0.15, metalness: 0.7 })
    );
    camCtrl.position.set(width * 0.5 + 0.001, -height * 0.18, 0);
    root.add(camCtrl);
  }

  // Mute / Action Button
  const mute = new THREE.Mesh(
    new THREE.BoxGeometry(sideBtnThickness, height * 0.036, btnDepth * 0.9),
    ringMat
  );
  mute.position.set(-width * 0.5 - 0.002, height * 0.24, 0);
  root.add(mute);

  // Volume Up & Down
  for (const vy of [height * 0.14, height * 0.045]) {
    const vol = new THREE.Mesh(
      new THREE.BoxGeometry(sideBtnThickness, height * 0.072, btnDepth * 0.9),
      ringMat
    );
    vol.position.set(-width * 0.5 - 0.002, vy, 0);
    root.add(vol);
  }

  // Physical SIM tray outline + eject pinhole (for physical nano-SIM eras)
  const hasPhysicalSim = /nano-sim/i.test(model.connectivity.simSupport.en);
  if (hasPhysicalSim) {
    const simY = -height * 0.14;
    const simH = height * 0.115;
    const simD = depth * 0.36;
    const simEdgeMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#0c0e12'),
      roughness: 0.55,
      metalness: 0.25,
    });
    const simOutline = new THREE.Mesh(
      new THREE.BoxGeometry(0.004, simH, simD),
      simEdgeMat
    );
    simOutline.position.set(-width * 0.5 - 0.0008, simY, 0);
    root.add(simOutline);

    const simPlate = new THREE.Mesh(
      new THREE.BoxGeometry(0.0048, simH - 0.006, simD - 0.006),
      ringMat
    );
    simPlate.position.set(-width * 0.5 - 0.0008, simY, 0);
    root.add(simPlate);

    const pinhole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0042, 0.0042, 0.006, 10),
      simEdgeMat
    );
    pinhole.rotation.z = Math.PI * 0.5;
    pinhole.position.set(-width * 0.5 - 0.0014, simY - simH * 0.34, 0);
    root.add(pinhole);
  }

  // Bottom charging port recess (Lightning / USB-C) with metal tongue, 2 Pentalobe screws & asymmetric speaker/mic holes
  const bottomY = -height * 0.5;
  const isUsbC = model.connectivity.portType.startsWith('USB-C');
  const portW = isUsbC ? 0.092 : 0.078;
  const portH = 0.009;
  const portD = isUsbC ? depth * 0.36 : depth * 0.3;
  const cavityMat = new THREE.MeshStandardMaterial({ color: '#07080a', roughness: 0.78 });
  const portCavity = new THREE.Mesh(
    new THREE.BoxGeometry(portW, portH, portD),
    cavityMat
  );
  portCavity.position.set(0, bottomY - 0.0006, 0);
  root.add(portCavity);

  // Metal contact tongue inside port cavity
  const tongueMat = new THREE.MeshStandardMaterial({
    color: isUsbC ? '#9ea5b0' : '#d2ab64',
    metalness: 0.9,
    roughness: 0.24,
  });
  const tongue = new THREE.Mesh(
    new THREE.BoxGeometry(portW * 0.72, portH * 0.42, portD * 0.24),
    tongueMat
  );
  tongue.position.set(0, bottomY - 0.0022, 0);
  root.add(tongue);

  // 2 color-matched Pentalobe screws flanking the charging port
  const screwR = budget.tier === 'low' ? 0.0052 : 0.0056;
  const screwGeo = new THREE.CylinderGeometry(screwR, screwR, 0.004, budget.tier === 'low' ? 6 : 10);
  for (const side of [-1, 1]) {
    const screw = new THREE.Mesh(screwGeo, ringMat);
    screw.position.set(side * (portW * 0.82), bottomY - 0.0012, 0);
    root.add(screw);
  }

  // Asymmetric drilled speaker/mic holes (more holes on right side +X matching Apple design)
  const holeR = 0.0048;
  const holeGeo = new THREE.CylinderGeometry(holeR, holeR, 0.005, budget.tier === 'low' ? 6 : 10);
  const rightHoleCount = budget.tier === 'low' ? 4 : 6;
  const leftHoleCount = budget.tier === 'low' ? 2 : 4;
  const holeStart = portW * 1.15;
  const holeStep = 0.022;
  for (let i = 0; i < rightHoleCount; i++) {
    const hx = holeStart + i * holeStep;
    if (hx < width * 0.44) {
      const hMesh = new THREE.Mesh(holeGeo, cavityMat);
      hMesh.position.set(hx, bottomY - 0.001, 0);
      root.add(hMesh);
    }
  }
  for (let i = 0; i < leftHoleCount; i++) {
    const hx = -(holeStart + i * holeStep);
    if (hx > -width * 0.44) {
      const hMesh = new THREE.Mesh(holeGeo, cavityMat);
      hMesh.position.set(hx, bottomY - 0.001, 0);
      root.add(hMesh);
    }
  }

  const refs: ExteriorColorRefs = {
    frameMat,
    backMat,
    bezelMat,
    ringMat,
    plateauMat,
    screenMat,
    homeRingMat,
    homeFillMat,
    antennaMat,
    logoMat,
  };
  root.userData.colorRefs = refs;
  return root;
}

/**
 * Updates chassis, back glass, rings, and screen wallpaper finish in-place
 * without rebuilding Three.js geometry.
 */
export function updateExteriorColorFinish(
  group: THREE.Group,
  color: IPhoneColorVariant,
  model: IPhoneModelSpec,
  budget: QualityTierBudget,
  cache?: GeometryMaterialCache
): void {
  if (group.userData?.isExternalGlb === true) {
    return;
  }
  if (model.isFoldable || group.userData?.isFoldableDuo) {
    updateDuoColorFinish(group, color, model, budget, cache);
    return;
  }

  const refs = group.userData?.colorRefs as ExteriorColorRefs | undefined;
  if (!refs) return;

  const lightBody = isLightBodyColor(color.bodyHex);
  const isHomeBezel = model.display.cutoutType === 'bezel-home';
  const useWhiteFrontBezel = isHomeBezel && lightBody && model.id !== 'iphone-se-2' && model.id !== 'iphone-se-3';

  applyColorToStandardMaterial(refs.frameMat, color.railHex, Math.max(0.62, color.metalness), Math.max(0.1, color.roughness * 0.85));
  applyColorToStandardMaterial(refs.backMat, color.bodyHex);
  applyColorToStandardMaterial(refs.ringMat, color.railHex);
  if (refs.homeRingMat) applyColorToStandardMaterial(refs.homeRingMat, color.railHex);
  if (refs.homeFillMat) applyColorToStandardMaterial(refs.homeFillMat, useWhiteFrontBezel ? '#e8e7e3' : '#050608');
  if (refs.antennaMat) {
    refs.antennaMat.color.set(color.railHex).lerp(new THREE.Color(lightBody ? '#d8d9dd' : '#2a2c32'), 0.45);
  }
  refs.bezelMat.color.set(useWhiteFrontBezel ? '#f1f0ec' : '#08090c');
  refs.plateauMat.color.set(color.bodyHex).lerp(new THREE.Color(color.railHex), 0.22);
  refs.logoMat.color.set(lightBody ? '#1d1f24' : '#ffffff');

  const orderIdx = Math.max(0, model.order - 1);
  const nextTex = cache
    ? cache.getOrCreateWallpaperTexture(model, color, budget, orderIdx, 'main')
    : createScreenWallpaperTexture(color, model, budget, 'main');

  refs.screenMat.map = nextTex;
  refs.screenMat.emissiveMap = nextTex;
  refs.screenMat.needsUpdate = true;
}
