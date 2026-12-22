import * as THREE from 'three';
import type {
  IPhoneColorVariant,
  IPhoneModelSpec,
  TeardownComponentCategory,
} from '@/types/iphone';
import { MM_TO_UNIT } from './constants';
import { createRoundedRectShape, getCornerRadiusMm } from './geometryCache';
import { createScreenWallpaperTexture, getCameraLensTexture } from './materials';
import type { QualityTierBudget } from './performanceTier';

interface TeardownLayerEntry {
  id: TeardownComponentCategory;
  group: THREE.Group;
  layerIndex: number;
  baseZ: number;
  materials: THREE.MeshStandardMaterial[];
  baseOpacities: number[];
  baseEmissiveIntensity: number[];
}

function tagSubtree(group: THREE.Group, componentId: TeardownComponentCategory): THREE.MeshStandardMaterial[] {
  const mats: THREE.MeshStandardMaterial[] = [];
  group.userData.componentId = componentId;
  group.traverse((obj) => {
    obj.userData.componentId = componentId;
    const mesh = obj as THREE.Mesh;
    if (mesh.material) {
      const list = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of list) {
        const std = m as THREE.MeshStandardMaterial;
        std.transparent = true;
        if (!mats.includes(std)) {
          mats.push(std);
        }
      }
    }
  });
  return mats;
}

/**
 * Lazy-built internal hardware layers (7–9 crisp sub-assemblies) matching each
 * device's real battery geometry, camera layout, wireless charging era, and foldable form.
 * Built ONLY when `detailTab === 'teardown'`.
 */
export function buildTeardownAssemblies(
  model: IPhoneModelSpec,
  budget: QualityTierBudget,
  color?: IPhoneColorVariant
): THREE.Group {
  const root = new THREE.Group();
  root.name = `teardown-${model.id}`;

  const activeColor =
    color ?? model.colors.find((c) => c.id === model.heroColorId) ?? model.colors[0];

  const isFoldable = Boolean(model.isFoldable);
  const width = model.dimensions.widthMm * MM_TO_UNIT;
  const height = model.dimensions.heightMm * MM_TO_UNIT;
  const depth = model.dimensions.depthMm * MM_TO_UNIT;
  const radius = getCornerRadiusMm(model.chassisProfile, model.dimensions.widthMm) * MM_TO_UNIT;

  const layers: TeardownLayerEntry[] = [];

  const registerLayer = (
    id: TeardownComponentCategory,
    group: THREE.Group,
    fallbackIndex: number
  ) => {
    const spec = model.teardownComponents.find((c) => c.id === id);
    const layerIndex = spec ? spec.layerIndex : fallbackIndex;
    const mats = tagSubtree(group, id);
    layers.push({
      id,
      group,
      layerIndex,
      baseZ: (4 - layerIndex) * 0.012,
      materials: mats,
      baseOpacities: mats.map((m) => (typeof m.opacity === 'number' ? m.opacity : 1)),
      baseEmissiveIntensity: mats.map((m) => m.emissiveIntensity ?? 0),
    });
    group.position.z = (4 - layerIndex) * 0.012;
    root.add(group);
  };

  // 1. Display Assembly (frontmost OLED/LCD slab)
  {
    const g = new THREE.Group();
    const wpTex = createScreenWallpaperTexture(
      activeColor,
      model,
      budget,
      isFoldable ? 'inner' : 'main'
    );
    const frame = new THREE.Mesh(
      new THREE.ExtrudeGeometry(
        createRoundedRectShape(width * 0.96, height * 0.96, radius * 0.92),
        { depth: 0.014, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.003, bevelSegments: 2 }
      ),
      new THREE.MeshStandardMaterial({ color: '#111318', roughness: 0.25, metalness: 0.4 })
    );
    frame.geometry.center();
    g.add(frame);

    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(width * 0.9, height * 0.9),
      new THREE.MeshStandardMaterial({
        map: wpTex,
        emissive: new THREE.Color('#ffffff'),
        emissiveMap: wpTex,
        emissiveIntensity: 0.36,
        roughness: 0.14,
      })
    );
    screen.position.z = 0.011;
    g.add(screen);
    registerLayer('display-assembly', g, 0);
  }

  // 2. Front Sensor Array (TrueDepth Face ID OR Touch ID module)
  {
    const g = new THREE.Group();
    const moduleMat = new THREE.MeshStandardMaterial({
      color: '#1f242e',
      metalness: 0.72,
      roughness: 0.3,
    });
    const opticMat = new THREE.MeshStandardMaterial({
      color: '#2d62a3',
      metalness: 0.4,
      roughness: 0.15,
      emissive: new THREE.Color('#1a3d66'),
      emissiveIntensity: 0.25,
    });
    if (model.connectivity.biometrics === 'Face ID') {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(width * 0.42, 0.078, 0.02), moduleMat);
      bar.position.set(0, height * 0.38, 0);
      g.add(bar);
      for (const ox of [-0.09, 0, 0.09]) {
        const dot = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.024, 14), opticMat);
        dot.rotation.x = Math.PI * 0.5;
        dot.position.set(ox, height * 0.38, 0.002);
        g.add(dot);
      }
    } else {
      const ear = new THREE.Mesh(new THREE.BoxGeometry(width * 0.32, 0.055, 0.018), moduleMat);
      ear.position.set(0, height * 0.41, 0);
      g.add(ear);
      const touchId = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.018, 22), moduleMat);
      touchId.rotation.x = Math.PI * 0.5;
      touchId.position.set(0, -height * 0.41, 0);
      g.add(touchId);
    }
    registerLayer('front-sensor-array', g, 1);
  }

  // 3. Battery Cell (straight-bar / l-shaped-single / dual-cell-split)
  {
    const g = new THREE.Group();
    const cellMat = new THREE.MeshStandardMaterial({
      color: '#1b1d22',
      metalness: 0.28,
      roughness: 0.48,
    });
    const tabMat = new THREE.MeshStandardMaterial({
      color: '#d4a657',
      metalness: 0.85,
      roughness: 0.28,
    });
    const shapeType = model.connectivity.batteryShape;

    if (shapeType === 'dual-cell-split' || isFoldable) {
      // Twin symmetrical thin high-density pouch cells across spine
      for (const side of [-1, 1]) {
        const cell = new THREE.Mesh(
          new THREE.BoxGeometry(width * 0.34, height * 0.62, 0.024),
          cellMat
        );
        cell.position.set(side * (width * 0.24), -height * 0.06, 0);
        g.add(cell);

        const stripe = new THREE.Mesh(
          new THREE.BoxGeometry(width * 0.14, 0.024, 0.026),
          tabMat
        );
        stripe.position.set(side * (width * 0.24), height * 0.18, 0);
        g.add(stripe);
      }
    } else if (shapeType === 'l-shaped-single') {
      const mainBlock = new THREE.Mesh(
        new THREE.BoxGeometry(width * 0.52, height * 0.46, 0.032),
        cellMat
      );
      mainBlock.position.set(-width * 0.11, -height * 0.09, 0);
      g.add(mainBlock);

      const footBlock = new THREE.Mesh(
        new THREE.BoxGeometry(width * 0.72, height * 0.18, 0.032),
        cellMat
      );
      footBlock.position.set(-width * 0.01, -height * 0.24, 0);
      g.add(footBlock);

      const flexTab = new THREE.Mesh(
        new THREE.BoxGeometry(0.11, 0.032, 0.034),
        tabMat
      );
      flexTab.position.set(width * 0.18, height * 0.02, 0);
      g.add(flexTab);
    } else {
      const bar = new THREE.Mesh(
        new THREE.BoxGeometry(width * 0.54, height * 0.60, 0.030),
        cellMat
      );
      bar.position.set(-width * 0.10, -height * 0.04, 0);
      g.add(bar);

      const flexTab = new THREE.Mesh(
        new THREE.BoxGeometry(0.095, 0.028, 0.032),
        tabMat
      );
      flexTab.position.set(width * 0.16, height * 0.16, 0);
      g.add(flexTab);
    }
    registerLayer('battery-cell', g, 2);
  }

  // 4. Logic Board & Apple Silicon SoC
  {
    const g = new THREE.Group();
    const pcbMat = new THREE.MeshStandardMaterial({
      color: '#18382e',
      roughness: 0.42,
      metalness: 0.24,
    });
    const shieldMat = new THREE.MeshStandardMaterial({
      color: '#9aa0a8',
      roughness: 0.26,
      metalness: 0.88,
    });
    const socMat = new THREE.MeshStandardMaterial({
      color: '#1e2128',
      roughness: 0.22,
      metalness: 0.65,
      emissive: new THREE.Color('#284b63'),
      emissiveIntensity: 0.18,
    });

    const boardW = isFoldable ? width * 0.34 : width * 0.27;
    const boardH = isFoldable ? height * 0.54 : height * 0.52;
    const boardX = isFoldable ? -width * 0.24 : width * 0.26;
    const pcb = new THREE.Mesh(new THREE.BoxGeometry(boardW, boardH, 0.018), pcbMat);
    pcb.position.set(boardX, height * 0.04, 0);
    g.add(pcb);

    // Apple Silicon SoC die package
    const soc = new THREE.Mesh(
      new THREE.BoxGeometry(boardW * 0.52, boardW * 0.52, 0.026),
      socMat
    );
    soc.position.set(boardX, height * 0.14, 0.008);
    g.add(soc);

    // EMI RF shield cans
    for (const sy of [-0.04, -0.17]) {
      const shield = new THREE.Mesh(
        new THREE.BoxGeometry(boardW * 0.66, 0.095, 0.024),
        shieldMat
      );
      shield.position.set(boardX, sy, 0.007);
      g.add(shield);
    }
    registerLayer('logic-board-soc', g, 3);
  }

  // 5. Rear Camera Module Assembly
  {
    const g = new THREE.Group();
    const housingMat = new THREE.MeshStandardMaterial({
      color: '#252830',
      metalness: 0.82,
      roughness: 0.28,
    });
    const lensTex = getCameraLensTexture();
    const lensMat = new THREE.MeshStandardMaterial({
      map: lensTex,
      roughness: 0.08,
      metalness: 0.3,
    });

    const isBar =
      model.camera.layout === 'triple-pro-bar' || model.camera.layout === 'dual-foldable-bar';
    const hw = isBar ? width * 0.72 : width * 0.42;
    const hh = isBar ? 0.22 : 0.29;
    const hx = isBar ? 0 : width * 0.18;
    const hy = height * 0.31;

    const housing = new THREE.Mesh(new THREE.BoxGeometry(hw, hh, 0.036), housingMat);
    housing.position.set(hx, hy, 0);
    g.add(housing);

    const lensCount = model.camera.layout.startsWith('triple')
      ? 3
      : model.camera.layout.startsWith('dual')
        ? 2
        : 1;
    for (let i = 0; i < lensCount; i++) {
      const lx = hx + (i - (lensCount - 1) * 0.5) * 0.11;
      const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.048, 0.044, 20), lensMat);
      lens.rotation.x = Math.PI * 0.5;
      lens.position.set(lx, hy, 0.002);
      g.add(lens);
    }
    registerLayer('rear-camera-module', g, 4);
  }

  // 6. Taptic Engine & Speaker Module
  {
    const g = new THREE.Group();
    const metalMat = new THREE.MeshStandardMaterial({
      color: '#737982',
      metalness: 0.86,
      roughness: 0.28,
    });
    const speakerMat = new THREE.MeshStandardMaterial({
      color: '#202329',
      metalness: 0.25,
      roughness: 0.55,
    });

    const taptic = new THREE.Mesh(new THREE.BoxGeometry(width * 0.34, 0.105, 0.026), metalMat);
    taptic.position.set(-width * 0.17, -height * 0.39, 0);
    g.add(taptic);

    const speaker = new THREE.Mesh(new THREE.BoxGeometry(width * 0.36, 0.108, 0.028), speakerMat);
    speaker.position.set(width * 0.18, -height * 0.39, 0);
    g.add(speaker);

    registerLayer('taptic-speaker-module', g, 5);
  }

  // 7. Wireless Charging Coil / MagSafe Magnet Ring
  {
    const g = new THREE.Group();
    const hasMagSafe = model.order >= 18; // iPhone 12+
    const hasQi = model.order >= 8; // iPhone 8+
    const coilMat = new THREE.MeshStandardMaterial({
      color: hasQi ? '#c98a4c' : '#585e68',
      metalness: 0.85,
      roughness: 0.26,
    });
    const ringRadius = Math.min(0.24, width * 0.30);
    const coil = new THREE.Mesh(new THREE.TorusGeometry(ringRadius, 0.024, 12, 36), coilMat);
    coil.position.set(0, -height * 0.02, 0);
    g.add(coil);

    if (hasMagSafe) {
      const magMat = new THREE.MeshStandardMaterial({
        color: '#a4aab3',
        metalness: 0.9,
        roughness: 0.22,
      });
      const magRing = new THREE.Mesh(
        new THREE.TorusGeometry(ringRadius * 1.18, 0.011, 10, 36),
        magMat
      );
      magRing.position.set(0, -height * 0.02, 0);
      g.add(magRing);

      const alignBar = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.085, 0.014), magMat);
      alignBar.position.set(0, -height * 0.02 - ringRadius * 1.5, 0);
      g.add(alignBar);
    }
    registerLayer('charging-coil-magsafe', g, 6);
  }

  // 8. Chassis Midframe Perimeter
  {
    const g = new THREE.Group();
    const railMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(activeColor.railHex),
      metalness: Math.max(0.75, activeColor.metalness),
      roughness: Math.max(0.2, activeColor.roughness),
    });

    const outer = createRoundedRectShape(width, height, radius);
    const hole = createRoundedRectShape(width * 0.91, height * 0.94, Math.max(0.01, radius * 0.86));
    outer.holes.push(hole);

    const frameGeo = new THREE.ExtrudeGeometry(outer, {
      depth: Math.max(0.032, depth * 0.72),
      bevelEnabled: true,
      bevelSize: 0.004,
      bevelThickness: 0.004,
      bevelSegments: 2,
    });
    frameGeo.center();
    const frameMesh = new THREE.Mesh(frameGeo, railMat);
    g.add(frameMesh);

    if (isFoldable) {
      const spine = new THREE.Mesh(
        new THREE.BoxGeometry(0.028, height * 0.94, Math.max(0.034, depth * 0.74)),
        railMat
      );
      g.add(spine);
    }
    registerLayer('chassis-frame', g, 7);
  }

  // 9. Back Glass Assembly (rearmost plate)
  {
    const g = new THREE.Group();
    const backMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(activeColor.bodyHex),
      metalness: 0.25,
      roughness: 0.3,
    });
    const backPlateGeo = new THREE.ExtrudeGeometry(
      createRoundedRectShape(width * 0.98, height * 0.98, radius * 0.95),
      { depth: 0.012, bevelEnabled: true, bevelSize: 0.003, bevelThickness: 0.003, bevelSegments: 2 }
    );
    backPlateGeo.center();
    const plate = new THREE.Mesh(backPlateGeo, backMat);
    g.add(plate);
    registerLayer('back-glass-assembly', g, 8);
  }

  root.userData.teardownLayers = layers;
  root.userData.modelId = model.id;
  return root;
}

/**
 * Smoothly separates internal teardown layers along Z based on `progress` (0..1),
 * dims unselected layers to opacity 0.22 when a component is selected, and highlights
 * hovered / selected sub-assemblies. Zero allocations — safe inside `useFrame`.
 */
export function applyExplodeProgress(
  group: THREE.Group,
  progress: number,
  selectedId: TeardownComponentCategory | null,
  hoveredId: TeardownComponentCategory | null
): void {
  const layers = group.userData?.teardownLayers as TeardownLayerEntry[] | undefined;
  if (!layers) return;

  const clamped = Math.max(0, Math.min(1, progress));
  const maxStepZ = 0.205;
  const centerIdx = (layers.length - 1) * 0.5;

  for (let i = 0; i < layers.length; i++) {
    const layer = layers[i];
    const targetZ = (centerIdx - layer.layerIndex) * (0.015 + clamped * maxStepZ);
    layer.group.position.z += (targetZ - layer.group.position.z) * 0.16;

    const isSelected = selectedId === layer.id;
    const isHovered = hoveredId === layer.id;
    const shouldDim = selectedId !== null && !isSelected;

    for (let m = 0; m < layer.materials.length; m++) {
      const mat = layer.materials[m];
      const targetOpacity = shouldDim ? 0.22 : layer.baseOpacities[m];
      mat.opacity += (targetOpacity - mat.opacity) * 0.18;

      const boost = isSelected ? 0.34 : isHovered ? 0.18 : 0;
      const targetEmissive = layer.baseEmissiveIntensity[m] + boost;
      mat.emissiveIntensity += (targetEmissive - mat.emissiveIntensity) * 0.18;
      if (isSelected && mat.emissive.r === 0 && mat.emissive.g === 0 && mat.emissive.b === 0) {
        mat.emissive.set('#6cb4ff');
      } else if (isHovered && !isSelected && mat.emissive.r === 0 && mat.emissive.g === 0 && mat.emissive.b === 0) {
        mat.emissive.set('#9ec9ff');
      }
    }
  }
}
