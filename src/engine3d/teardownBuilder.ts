import * as THREE from 'three';
import type {
  IPhoneColorVariant,
  IPhoneModelSpec,
  TeardownComponentCategory,
} from '@/types/iphone';
import { buildAppleLogoMesh } from './appleLogoGeometry';
import { MM_TO_UNIT } from './constants';
import { createRoundedRectShape, getCornerRadiusMm } from './geometryCache';
import {
  createOpticalLensCoatMaterial,
  createScreenWallpaperTexture,
  isLightBodyColor,
} from './materials';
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

// Pre-allocated staggered cascade timing tables (zero allocations inside useFrame)
// Order: outer shells/fasteners separate first -> display/sensors -> camera/battery/logic -> coil/frame/back
const LAYER_START = new Float32Array([0.0, 0.08, 0.16, 0.22, 0.28, 0.34, 0.38, 0.42, 0.0]);
const LAYER_SPAN = new Float32Array([0.58, 0.56, 0.58, 0.58, 0.56, 0.56, 0.56, 0.52, 0.58]);
const MAX_STEP_Z = 0.215;

function safeCreateCanvasTexture(
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void
): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function estimateBatteryWh(mahString: string): string {
  const digits = mahString.replace(/,/g, '').match(/(\d{3,5})/);
  if (!digits) return '12.6 Wh';
  const mah = parseInt(digits[1], 10);
  if (!Number.isFinite(mah) || mah <= 0) return '12.6 Wh';
  // Nominal Li-ion iPhone voltage ~3.87V
  return `${((mah * 3.87) / 1000).toFixed(2)} Wh`;
}

function createBatteryLabelTexture(model: IPhoneModelSpec): THREE.CanvasTexture | null {
  const mahLabel = model.connectivity.batteryMah;
  const whLabel = estimateBatteryWh(mahLabel);

  return safeCreateCanvasTexture(384, 512, (ctx, w, h) => {
    // Matte dark pouch foil background
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#181a1f');
    bg.addColorStop(0.5, '#121418');
    bg.addColorStop(1, '#1a1d22');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle border frame
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 3;
    ctx.strokeRect(20, 20, w - 40, h - 40);

    // Header
    ctx.fillStyle = 'rgba(255,255,255,0.86)';
    ctx.font = '600 22px -apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif';
    ctx.fillText('Li-ion Polymer Battery', 38, 72);

    ctx.fillStyle = 'rgba(255,255,255,0.52)';
    ctx.font = '500 14px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.fillText('3.87V  ⎓  Apple Inc.  Model A' + (2800 + model.order * 13), 38, 102);

    // Divider
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(38, 126, w - 76, 1.5);

    // Big mAh + Wh specs
    ctx.fillStyle = '#f5f5f7';
    ctx.font = '700 30px -apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif';
    ctx.fillText(mahLabel, 38, 184);

    ctx.fillStyle = '#d4a657';
    ctx.font = '600 24px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.fillText(whLabel, 38, 222);

    // Subtle safety text block
    ctx.fillStyle = 'rgba(255,255,255,0.44)';
    ctx.font = '400 12px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.fillText('WARNING: Authorized Service Provider Only.', 38, 272);
    ctx.fillText('Do not disassemble, puncture, crush, or heat.', 38, 292);
    ctx.fillText('Assembled with replaceable stretch pull tabs.', 38, 312);

    // Minimalist recycling & regulatory icons row
    ctx.strokeStyle = 'rgba(255,255,255,0.48)';
    ctx.lineWidth = 2;
    ctx.strokeRect(38, 388, 56, 36);
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.font = '700 18px sans-serif';
    ctx.fillText('CE', 52, 412);

    ctx.beginPath();
    ctx.arc(140, 406, 18, 0, Math.PI * 2);
    ctx.stroke();
    ctx.font = '600 11px sans-serif';
    ctx.fillText('Li', 134, 410);

    // Subtle diagonal line inside recycle circle
    ctx.beginPath();
    ctx.moveTo(188, 422);
    ctx.lineTo(222, 390);
    ctx.stroke();
    ctx.strokeRect(192, 392, 26, 26);

    // Bottom barcode stripe
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    for (let x = 38; x < w - 38; x += 6) {
      const bw = (x * 7) % 4 === 0 ? 3 : 1.5;
      ctx.fillRect(x, 452, bw, 24);
    }
  });
}

function createPcbTraceTexture(): THREE.CanvasTexture | null {
  return safeCreateCanvasTexture(256, 512, (ctx, w, h) => {
    ctx.fillStyle = '#0f2c22';
    ctx.fillRect(0, 0, w, h);

    // Copper ground-plane traces
    ctx.strokeStyle = 'rgba(62, 168, 120, 0.36)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 28; i++) {
      const y = 16 + i * 17;
      ctx.beginPath();
      ctx.moveTo(10, y);
      ctx.lineTo(64 + (i % 5) * 18, y);
      ctx.lineTo(94 + (i % 5) * 18, y + (i % 2 === 0 ? 12 : -12));
      ctx.lineTo(w - 12, y + (i % 2 === 0 ? 12 : -12));
      ctx.stroke();
    }

    // Gold test vias
    ctx.fillStyle = '#c8a354';
    for (let r = 0; r < 14; r++) {
      for (let c = 0; c < 6; c++) {
        if ((r + c) % 2 === 0) {
          ctx.beginPath();
          ctx.arc(24 + c * 40, 24 + r * 34, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Micro silk-screen reference marks
    ctx.fillStyle = 'rgba(220,240,230,0.42)';
    ctx.font = '600 9px monospace';
    ctx.fillText('MLB-REV 2.4', 16, 20);
    ctx.fillText('J4200  TP12', 16, h - 14);
  });
}

function createSocLabelTexture(chipName: string): THREE.CanvasTexture | null {
  return safeCreateCanvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#181b21';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(180,192,210,0.28)';
    ctx.lineWidth = 4;
    ctx.strokeRect(14, 14, w - 28, h - 28);

    // Subtle Apple etched badge corner
    ctx.fillStyle = 'rgba(235,240,248,0.86)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const shortName = chipName.replace(/^Apple\s+/i, '').trim() || chipName;
    ctx.font = '700 38px -apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif';
    ctx.fillText(shortName, w * 0.5, h * 0.45);

    ctx.fillStyle = 'rgba(185,198,214,0.62)';
    ctx.font = '500 18px monospace';
    ctx.fillText('ARM64 · SoC', w * 0.5, h * 0.63);
    ctx.fillText('APPLE SILICON', w * 0.5, h * 0.76);
  });
}

function createSpiralCoilTexture(): THREE.CanvasTexture | null {
  return safeCreateCanvasTexture(256, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    const c = w * 0.5;

    ctx.fillStyle = '#1b1d22';
    ctx.beginPath();
    ctx.arc(c, c, c * 0.96, 0, Math.PI * 2);
    ctx.fill();

    // Concentric fine enameled copper windings
    for (let r = c * 0.46; r <= c * 0.88; r += 3.5) {
      ctx.beginPath();
      ctx.arc(c, c, r, 0, Math.PI * 2);
      ctx.strokeStyle = Math.round(r) % 2 === 0 ? '#cf8b49' : '#a8672e';
      ctx.lineWidth = 2.2;
      ctx.stroke();
    }

    // Center dark ferrite window
    ctx.fillStyle = '#16181c';
    ctx.beginPath();
    ctx.arc(c, c, c * 0.42, 0, Math.PI * 2);
    ctx.fill();
  });
}

function createTapticLabelTexture(): THREE.CanvasTexture | null {
  return safeCreateCanvasTexture(256, 96, (ctx, w, h) => {
    ctx.fillStyle = '#686f78';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 3;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.fillStyle = 'rgba(24,26,30,0.82)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 26px -apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif';
    ctx.fillText('TAPTIC ENGINE', w * 0.5, h * 0.52);
  });
}

function makeTriPointScrew(
  x: number,
  y: number,
  z: number,
  mat: THREE.Material,
  slotMat: THREE.Material
): THREE.Group {
  const sg = new THREE.Group();
  sg.name = 'screw-tripoint';
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.008, 12), mat);
  head.rotation.x = Math.PI * 0.5;
  sg.add(head);
  const slot = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.009, 3), slotMat);
  slot.rotation.x = Math.PI * 0.5;
  slot.position.z = 0.0008;
  sg.add(slot);
  sg.position.set(x, y, z);
  return sg;
}

function makePentalobeScrew(x: number, y: number, z: number, mat: THREE.Material): THREE.Mesh {
  const s = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.007, 0.016, 5), mat);
  s.name = 'screw-pentalobe';
  s.position.set(x, y, z);
  return s;
}

function tagSubtree(
  group: THREE.Group,
  componentId: TeardownComponentCategory
): THREE.MeshStandardMaterial[] {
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
 * Lazy-built 9-layer mechanical/electronic teardown sub-assemblies matching each
 * device's real battery spec (mAh/Wh), Apple Silicon SoC label, camera layout,
 * vapor chamber (Pro/Duo), discrete 18-magnet MagSafe ring, flex ribbons,
 * EMI retaining brackets, screws, and hollowed CNC midframe.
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
  const hasMagSafe = /magsafe/i.test(model.connectivity.wirelessCharging.en);
  const hasQi = /qi|magsafe/i.test(model.connectivity.wirelessCharging.en);
  const hasVaporChamber =
    isFoldable ||
    /vapor/i.test(
      model.teardownComponents
        .map((c) => `${c.summary.en} ${c.keySpecs.map((k) => k.value.en).join(' ')}`)
        .join(' ')
    );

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

  const copperMat = new THREE.MeshStandardMaterial({
    color: '#c87f47',
    metalness: 0.86,
    roughness: 0.28,
  });
  const flexMat = new THREE.MeshStandardMaterial({
    color: '#22201c',
    metalness: 0.35,
    roughness: 0.45,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: '#d9b25f',
    metalness: 0.92,
    roughness: 0.22,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: '#aeb5bf',
    metalness: 0.9,
    roughness: 0.22,
  });
  const darkSlotMat = new THREE.MeshStandardMaterial({
    color: '#1b1e24',
    roughness: 0.65,
  });

  // Layer 0: Display Assembly (OLED/LCD + copper backing + waterproof gasket + flex ribbon)
  {
    const g = new THREE.Group();
    g.name = 'display-assembly';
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

    // Front screen face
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

    // Copper thermal backing sheet behind OLED panel
    const copperSheet = new THREE.Mesh(
      new THREE.PlaneGeometry(width * 0.84, height * 0.82),
      copperMat
    );
    copperSheet.rotation.y = Math.PI;
    copperSheet.position.z = -0.011;
    g.add(copperSheet);

    // Waterproof perimeter adhesive gasket
    const gasketOuter = createRoundedRectShape(width * 0.955, height * 0.955, radius * 0.91);
    const gasketHole = createRoundedRectShape(width * 0.91, height * 0.915, Math.max(0.01, radius * 0.86));
    gasketOuter.holes.push(gasketHole);
    const gasket = new THREE.Mesh(
      new THREE.ShapeGeometry(gasketOuter, 8),
      new THREE.MeshStandardMaterial({ color: '#1b1d22', roughness: 0.88 })
    );
    gasket.position.z = -0.012;
    g.add(gasket);

    // Display flex ribbon & gold BTB connector
    const displayFlex = new THREE.Group();
    displayFlex.name = 'flex-display-ribbon';
    const ribbon = new THREE.Mesh(new THREE.BoxGeometry(0.055, height * 0.18, 0.004), flexMat);
    ribbon.position.set(width * 0.18, -height * 0.18, -0.014);
    displayFlex.add(ribbon);
    const connector = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.022, 0.006), goldMat);
    connector.position.set(width * 0.18, -height * 0.09, -0.014);
    displayFlex.add(connector);
    g.add(displayFlex);

    registerLayer('display-assembly', g, 0);
  }

  // Layer 1: Front Sensor Array (TrueDepth / Touch ID + steel EMI retaining bracket + 3 tri-point screws)
  {
    const g = new THREE.Group();
    g.name = 'front-sensor-array';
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
      const bar = new THREE.Mesh(new THREE.BoxGeometry(width * 0.44, 0.082, 0.02), moduleMat);
      bar.position.set(0, height * 0.38, 0);
      g.add(bar);
      for (const ox of [-0.09, 0, 0.09]) {
        const dot = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.024, 14), opticMat);
        dot.rotation.x = Math.PI * 0.5;
        dot.position.set(ox, height * 0.38, 0.002);
        g.add(dot);
      }

      // Steel EMI retaining bracket + 3 discrete tri-point screws
      const bracket = new THREE.Mesh(new THREE.BoxGeometry(width * 0.48, 0.032, 0.006), steelMat);
      bracket.name = 'emi-retaining-bracket';
      bracket.position.set(0, height * 0.335, 0.014);
      g.add(bracket);

      const screwGroup = new THREE.Group();
      screwGroup.name = 'screws-tripoint-bracket';
      screwGroup.add(makeTriPointScrew(-width * 0.2, height * 0.335, 0.018, steelMat, darkSlotMat));
      screwGroup.add(makeTriPointScrew(0, height * 0.335, 0.018, steelMat, darkSlotMat));
      screwGroup.add(makeTriPointScrew(width * 0.2, height * 0.335, 0.018, steelMat, darkSlotMat));
      g.add(screwGroup);
    } else {
      const ear = new THREE.Mesh(new THREE.BoxGeometry(width * 0.34, 0.056, 0.018), moduleMat);
      ear.position.set(0, height * 0.41, 0);
      g.add(ear);
      const touchId = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.018, 22), moduleMat);
      touchId.rotation.x = Math.PI * 0.5;
      touchId.position.set(0, -height * 0.41, 0);
      g.add(touchId);

      // Steel retaining bracket + 2 tri-point screws
      const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.03, 0.006), steelMat);
      bracket.name = 'emi-retaining-bracket';
      bracket.position.set(0, -height * 0.41, 0.012);
      g.add(bracket);

      const screwGroup = new THREE.Group();
      screwGroup.name = 'screws-tripoint-bracket';
      screwGroup.add(makeTriPointScrew(-0.072, -height * 0.41, 0.016, steelMat, darkSlotMat));
      screwGroup.add(makeTriPointScrew(0.072, -height * 0.41, 0.016, steelMat, darkSlotMat));
      g.add(screwGroup);
    }
    registerLayer('front-sensor-array', g, 1);
  }

  // Layer 2: Battery Cell (CanvasTexture label with real mAh/Wh, white pull tabs, copper BMS flex)
  {
    const g = new THREE.Group();
    g.name = 'battery-cell';
    const labelTex = createBatteryLabelTexture(model);
    const cellMat = new THREE.MeshStandardMaterial({
      color: '#1b1d22',
      metalness: 0.28,
      roughness: 0.48,
    });
    const labelMatParams: THREE.MeshStandardMaterialParameters = {
      color: '#ffffff',
      metalness: 0.14,
      roughness: 0.46,
    };
    if (labelTex) labelMatParams.map = labelTex;
    const labelMat = new THREE.MeshStandardMaterial(labelMatParams);
    const pullTabMat = new THREE.MeshStandardMaterial({
      color: '#eef0f4',
      roughness: 0.65,
      metalness: 0.05,
    });
    const shapeType = model.connectivity.batteryShape;

    const addPullTabs = (cx: number, bottomY: number, spanW: number) => {
      for (const side of [-1, 1]) {
        const tab = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.05, 0.004), pullTabMat);
        tab.position.set(cx + side * (spanW * 0.26), bottomY - 0.02, 0.016);
        g.add(tab);
      }
    };

    const addBmsFlex = (x: number, y: number) => {
      const bms = new THREE.Group();
      bms.name = 'flex-battery-bms';
      const lead = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.026, 0.032), copperMat);
      lead.position.set(x, y, 0);
      bms.add(lead);
      const plug = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.018, 0.034), goldMat);
      plug.position.set(x + 0.04, y, 0);
      bms.add(plug);
      g.add(bms);
    };

    if (shapeType === 'dual-cell-split' || isFoldable) {
      for (const side of [-1, 1]) {
        const cw = width * 0.34;
        const ch = height * 0.62;
        const cx = side * (width * 0.24);
        const cy = -height * 0.06;
        const cell = new THREE.Mesh(new THREE.BoxGeometry(cw, ch, 0.024), cellMat);
        cell.position.set(cx, cy, 0);
        g.add(cell);

        const sticker = new THREE.Mesh(new THREE.PlaneGeometry(cw * 0.88, ch * 0.84), labelMat);
        sticker.position.set(cx, cy, 0.013);
        g.add(sticker);

        addPullTabs(cx, cy - ch * 0.5, cw);
        addBmsFlex(cx, cy + ch * 0.42);
      }
    } else if (shapeType === 'l-shaped-single') {
      const mainW = width * 0.52;
      const mainH = height * 0.46;
      const mainBlock = new THREE.Mesh(new THREE.BoxGeometry(mainW, mainH, 0.032), cellMat);
      mainBlock.position.set(-width * 0.11, -height * 0.09, 0);
      g.add(mainBlock);

      const footBlock = new THREE.Mesh(
        new THREE.BoxGeometry(width * 0.72, height * 0.18, 0.032),
        cellMat
      );
      footBlock.position.set(-width * 0.01, -height * 0.24, 0);
      g.add(footBlock);

      const sticker = new THREE.Mesh(new THREE.PlaneGeometry(mainW * 0.88, mainH * 0.84), labelMat);
      sticker.position.set(-width * 0.11, -height * 0.09, 0.017);
      g.add(sticker);

      addPullTabs(-width * 0.01, -height * 0.33, width * 0.6);
      addBmsFlex(width * 0.18, height * 0.02);
    } else {
      const bw = width * 0.54;
      const bh = height * 0.6;
      const bar = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, 0.03), cellMat);
      bar.position.set(-width * 0.1, -height * 0.04, 0);
      g.add(bar);

      const sticker = new THREE.Mesh(new THREE.PlaneGeometry(bw * 0.88, bh * 0.84), labelMat);
      sticker.position.set(-width * 0.1, -height * 0.04, 0.016);
      g.add(sticker);

      addPullTabs(-width * 0.1, -height * 0.34, bw);
      addBmsFlex(width * 0.16, height * 0.16);
    }
    registerLayer('battery-cell', g, 2);
  }

  // Layer 3: Logic Board & SoC (Traced PCB CanvasTexture, 3D SMD caps, EMI shields, etched SoC, vapor chamber)
  {
    const g = new THREE.Group();
    g.name = 'logic-board-soc';
    const pcbTex = createPcbTraceTexture();
    const socTex = createSocLabelTexture(model.performance.chipName);

    const pcbMatParams: THREE.MeshStandardMaterialParameters = {
      color: pcbTex ? '#ffffff' : '#18382e',
      roughness: 0.42,
      metalness: 0.24,
    };
    if (pcbTex) pcbMatParams.map = pcbTex;
    const pcbMat = new THREE.MeshStandardMaterial(pcbMatParams);
    const shieldMat = new THREE.MeshStandardMaterial({
      color: '#9aa0a8',
      roughness: 0.26,
      metalness: 0.88,
    });
    const socMatParams: THREE.MeshStandardMaterialParameters = {
      color: socTex ? '#ffffff' : '#1e2128',
      roughness: 0.22,
      metalness: 0.58,
    };
    if (socTex) socMatParams.map = socTex;
    const socMat = new THREE.MeshStandardMaterial(socMatParams);
    const smdMat = new THREE.MeshStandardMaterial({
      color: '#c89e5a',
      roughness: 0.32,
      metalness: 0.85,
    });

    const boardW = isFoldable ? width * 0.34 : width * 0.27;
    const boardH = isFoldable ? height * 0.54 : height * 0.52;
    const boardX = isFoldable ? -width * 0.24 : width * 0.26;
    const pcb = new THREE.Mesh(new THREE.BoxGeometry(boardW, boardH, 0.018), pcbMat);
    pcb.name = 'pcb-mainboard';
    pcb.position.set(boardX, height * 0.04, 0);
    g.add(pcb);

    // Apple Silicon SoC chip with etched chipName texture
    const socSize = boardW * 0.56;
    const soc = new THREE.Mesh(new THREE.BoxGeometry(socSize, socSize, 0.026), socMat);
    soc.name = 'soc-apple-silicon';
    soc.position.set(boardX, height * 0.14, 0.008);
    g.add(soc);

    // EMI RF shield cans
    for (const sy of [-0.04, -0.17]) {
      const shield = new THREE.Mesh(
        new THREE.BoxGeometry(boardW * 0.66, 0.095, 0.024),
        shieldMat
      );
      shield.name = 'emi-shield-can';
      shield.position.set(boardX, sy, 0.007);
      g.add(shield);
    }

    // Raised 3D SMD capacitors/resistors
    const smdCount = budget.tier === 'low' ? 6 : 12;
    const smdGeo = new THREE.BoxGeometry(0.014, 0.008, 0.008);
    for (let i = 0; i < smdCount; i++) {
      const col = i % 3;
      const row = Math.floor(i / 3);
      const sx = boardX + (col - 1) * (boardW * 0.24);
      const sy = height * 0.26 - row * 0.032;
      const cap = new THREE.Mesh(smdGeo, smdMat);
      cap.position.set(sx, sy, 0.013);
      g.add(cap);
    }

    // Copper vapor chamber thermal spreader (Pro/Duo models)
    if (hasVaporChamber) {
      const vc = new THREE.Mesh(
        new THREE.BoxGeometry(boardW * 1.15, boardH * 0.85, 0.008),
        copperMat
      );
      vc.name = 'copper-vapor-chamber';
      vc.position.set(boardX, height * 0.02, -0.014);
      g.add(vc);
    }
    registerLayer('logic-board-soc', g, 3);
  }

  // Layer 4: Rear Camera Module (1/2/3 lenses + LiDAR + triple gold-tipped flex ribbon)
  {
    const g = new THREE.Group();
    g.name = 'rear-camera-module';
    const housingMat = new THREE.MeshStandardMaterial({
      color: '#252830',
      metalness: 0.82,
      roughness: 0.28,
    });
    const lensMat = createOpticalLensCoatMaterial(budget);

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

    // LiDAR module on 12 Pro+
    if (lensCount === 3 && model.order >= 20) {
      const lidar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.024, 0.024, 0.032, 16),
        new THREE.MeshStandardMaterial({ color: '#141923', metalness: 0.55, roughness: 0.2 })
      );
      lidar.rotation.x = Math.PI * 0.5;
      lidar.position.set(hx + hw * 0.32, hy - hh * 0.26, 0.006);
      g.add(lidar);
    }

    // Triple gold-tipped camera flex ribbons
    const camFlexGroup = new THREE.Group();
    camFlexGroup.name = 'flex-camera-ribbons';
    for (let i = 0; i < 3; i++) {
      const fx = hx - 0.075 + i * 0.075;
      const ribbon = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.11, 0.005), flexMat);
      ribbon.position.set(fx, hy - hh * 0.5 - 0.045, 0.004);
      camFlexGroup.add(ribbon);
      const tip = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.018, 0.006), goldMat);
      tip.position.set(fx, hy - hh * 0.5 - 0.098, 0.004);
      camFlexGroup.add(tip);
    }
    g.add(camFlexGroup);

    registerLayer('rear-camera-module', g, 4);
  }

  // Layer 5: Taptic Engine & Speaker Module (laser-etched Taptic + speaker box + charging port flex)
  {
    const g = new THREE.Group();
    g.name = 'taptic-speaker-module';
    const tapticTex = createTapticLabelTexture();
    const metalMatParams: THREE.MeshStandardMaterialParameters = {
      color: tapticTex ? '#ffffff' : '#737982',
      metalness: 0.82,
      roughness: 0.3,
    };
    if (tapticTex) metalMatParams.map = tapticTex;
    const metalMat = new THREE.MeshStandardMaterial(metalMatParams);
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

    // Charging port flex assembly
    const portFlex = new THREE.Group();
    portFlex.name = 'flex-charging-port';
    const portBody = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.042, 0.024), steelMat);
    portBody.position.set(0, -height * 0.455, 0);
    portFlex.add(portBody);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.08, 0.006), flexMat);
    tail.position.set(0, -height * 0.405, 0.008);
    portFlex.add(tail);
    g.add(portFlex);

    registerLayer('taptic-speaker-module', g, 5);
  }

  // Layer 6: Wireless Charging Coil & 18-Magnet Discrete MagSafe Ring
  {
    const g = new THREE.Group();
    g.name = 'charging-coil-magsafe';
    const ringRadius = Math.min(0.24, width * 0.3);
    const coilTex = hasQi ? createSpiralCoilTexture() : null;

    if (coilTex) {
      const coilDisk = new THREE.Mesh(
        new THREE.CircleGeometry(ringRadius * 1.05, 36),
        new THREE.MeshStandardMaterial({
          map: coilTex,
          metalness: 0.78,
          roughness: 0.28,
        })
      );
      coilDisk.position.set(0, -height * 0.02, 0);
      g.add(coilDisk);
    } else {
      const coil = new THREE.Mesh(
        new THREE.TorusGeometry(ringRadius, 0.024, 12, 36),
        new THREE.MeshStandardMaterial({
          color: hasQi ? '#c98a4c' : '#585e68',
          metalness: 0.85,
          roughness: 0.26,
        })
      );
      coil.position.set(0, -height * 0.02, 0);
      g.add(coil);
    }

    if (hasMagSafe) {
      const magGroup = new THREE.Group();
      magGroup.name = 'magsafe-magnet-ring';
      const magMat = new THREE.MeshStandardMaterial({
        color: '#b0b6bf',
        metalness: 0.92,
        roughness: 0.2,
      });
      const magCount = 18;
      const magRingRadius = ringRadius * 1.2;
      const magnetGeo = new THREE.BoxGeometry(0.032, 0.016, 0.014);
      for (let i = 0; i < magCount; i++) {
        const theta = (i / magCount) * Math.PI * 2;
        const m = new THREE.Mesh(magnetGeo, magMat);
        m.name = `magsafe-magnet-${i}`;
        m.position.set(
          Math.cos(theta) * magRingRadius,
          -height * 0.02 + Math.sin(theta) * magRingRadius,
          0.004
        );
        m.rotation.z = theta + Math.PI * 0.5;
        magGroup.add(m);
      }

      // Vertical alignment magnet below ring
      const alignBar = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.088, 0.014), magMat);
      alignBar.name = 'magsafe-alignment-magnet';
      alignBar.position.set(0, -height * 0.02 - magRingRadius * 1.38, 0.004);
      magGroup.add(alignBar);
      g.add(magGroup);
    }
    registerLayer('charging-coil-magsafe', g, 6);
  }

  // Layer 7: Hollowed CNC Chassis Midframe + 2 detached Pentalobe screws
  {
    const g = new THREE.Group();
    g.name = 'chassis-frame';
    const railMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(activeColor.railHex),
      metalness: Math.max(0.75, activeColor.metalness),
      roughness: Math.max(0.2, activeColor.roughness),
    });

    const outer = createRoundedRectShape(width, height, radius);
    const hole = createRoundedRectShape(width * 0.9, height * 0.935, Math.max(0.01, radius * 0.85));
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
    frameMesh.name = 'cnc-hollow-midframe';
    g.add(frameMesh);

    // 2 detached bottom Pentalobe screws hovering just below frame
    const pentalobeGroup = new THREE.Group();
    pentalobeGroup.name = 'screws-pentalobe-bottom';
    pentalobeGroup.add(makePentalobeScrew(-0.075, -height * 0.545, 0, railMat));
    pentalobeGroup.add(makePentalobeScrew(0.075, -height * 0.545, 0, railMat));
    g.add(pentalobeGroup);

    if (isFoldable) {
      const spine = new THREE.Mesh(
        new THREE.BoxGeometry(0.028, height * 0.94, Math.max(0.034, depth * 0.74)),
        railMat
      );
      g.add(spine);
    }
    registerLayer('chassis-frame', g, 7);
  }

  // Layer 8: Back Glass Assembly with inner Apple logo
  {
    const g = new THREE.Group();
    g.name = 'back-glass-assembly';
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

    const lightBody = isLightBodyColor(activeColor.bodyHex);
    const innerLogoMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(lightBody ? '#1f2329' : '#e6ebf5'),
      metalness: 0.55,
      roughness: 0.28,
      transparent: true,
      opacity: 0.22,
    });
    const logo = buildAppleLogoMesh(
      Math.min(0.155, width * 0.2),
      innerLogoMat,
      budget.tier !== 'low'
    );
    logo.position.set(0, model.order >= 14 ? 0 : height * 0.12, 0.009);
    g.add(logo);

    registerLayer('back-glass-assembly', g, 8);
  }

  root.userData.teardownLayers = layers;
  root.userData.modelId = model.id;
  return root;
}

/**
 * Staggered cascade explode separation along Z (zero allocations per frame):
 * outer shells/fasteners separate first, followed progressively by display,
 * sensors, battery, logic board, rear cameras, taptic/speaker, MagSafe coil,
 * and CNC midframe.
 */
export function applyExplodeProgress(
  group: THREE.Group,
  progress: number,
  selectedId: TeardownComponentCategory | null,
  hoveredId: TeardownComponentCategory | null
): void {
  const layers = group.userData?.teardownLayers as TeardownLayerEntry[] | undefined;
  if (!layers) return;

  const clamped = progress < 0 ? 0 : progress > 1 ? 1 : progress;
  const centerIdx = (layers.length - 1) * 0.5;

  for (let i = 0; i < layers.length; i++) {
    const layer = layers[i];
    const idx = layer.layerIndex;
    const start = idx < LAYER_START.length ? LAYER_START[idx] : 0;
    const span = idx < LAYER_SPAN.length ? LAYER_SPAN[idx] : 0.6;
    const localRaw = (clamped - start) / span;
    const localT = localRaw < 0 ? 0 : localRaw > 1 ? 1 : localRaw;
    // Cubic ease-out for silky mechanical settling
    const inv = 1 - localT;
    const eased = 1 - inv * inv * inv;

    const targetZ = (centerIdx - idx) * (0.015 + eased * MAX_STEP_Z);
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
      } else if (
        isHovered &&
        !isSelected &&
        mat.emissive.r === 0 &&
        mat.emissive.g === 0 &&
        mat.emissive.b === 0
      ) {
        mat.emissive.set('#9ec9ff');
      }
    }
  }
}
