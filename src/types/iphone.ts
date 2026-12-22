export type ChassisProfile =
  | 'rounded-aluminum-home'     // iPhone 6, 6s, 7, 8, SE2, SE3
  | 'flat-aluminum-home'        // iPhone SE (1st gen)
  | 'rounded-glass-steel-notch' // iPhone X, XS, XS Max
  | 'rounded-aluminum-notch'    // iPhone XR, 11
  | 'flat-aluminum-notch'       // iPhone 12, 12 mini, 13, 13 mini, 14, 14 Plus
  | 'flat-steel-notch'          // iPhone 12 Pro, 12 Pro Max, 13 Pro, 13 Pro Max
  | 'flat-steel-island'         // iPhone 14 Pro, 14 Pro Max
  | 'contoured-aluminum-notch'  // iPhone 16e, 17e
  | 'contoured-aluminum-island' // iPhone 15, 15 Plus, 16, 16 Plus, 17
  | 'contoured-titanium-island' // iPhone 15 Pro, 15 Pro Max, 16 Pro, 16 Pro Max, 17 Air, 17 Pro, 17 Pro Max, 18 Pro, 18 Pro Max
  | 'foldable-book-titanium';   // iPhone Duo

export type CameraLayoutType =
  | 'single-flat'               // 6, 6s, 7, 8, SE1, SE2, SE3, XR, 16e, 17e, 17 Air
  | 'dual-horizontal-pill'      // 7 Plus, 8 Plus
  | 'dual-vertical-pill'        // X, XS, XS Max, 16, 16 Plus, 17
  | 'dual-diagonal-square'      // 13, 13 mini, 14, 14 Plus, 15, 15 Plus
  | 'dual-vertical-square'      // 11, 12, 12 mini
  | 'triple-pro-square'         // 11 Pro -> 16 Pro Max
  | 'triple-pro-bar'            // 17 Pro, 17 Pro Max, 18 Pro, 18 Pro Max
  | 'dual-foldable-bar';        // iPhone Duo

export type BatteryShapeType = 'straight-bar' | 'l-shaped-single' | 'dual-cell-split';

export interface BilingualText {
  en: string;
  vi: string;
}

export interface IPhoneColorVariant {
  id: string;
  name: BilingualText;
  bodyHex: string;             // Main back glass / anodized tone
  railHex: string;             // Frame / chassis edge tone
  metalness: number;           // 0.0 - 1.0
  roughness: number;           // 0.0 - 1.0
  wallpaperGradient: [string, string, string]; // Synced 3D screen wallpaper colors
  stageBackgroundHex: string;  // Stage backdrop color synced to this finish
  stageFloorTintHex: string;   // Subtle floor reflection tint
}

export interface IPhoneDimensions {
  heightMm: number;
  widthMm: number;
  depthMm: number;
  weightG: number;
  folded?: {
    heightMm: number;
    widthMm: number;
    depthMm: number;
  };
}

export interface IPhoneDisplaySpec {
  sizeInches: number;
  panelType: BilingualText;
  resolutionPx: string;
  ppi: number;
  refreshRateHz: string;       // e.g., "60Hz" or "1–120Hz ProMotion"
  peakBrightnessNits: string;
  cutoutType: 'bezel-home' | 'notch' | 'dynamic-island' | 'under-display-hole';
  outerDisplay?: {             // Dedicated to iPhone Duo
    sizeInches: number;
    resolutionPx: string;
    ppi: number;
    refreshRateHz: string;
  };
}

export interface IPhoneCameraSpec {
  layout: CameraLayoutType;
  rearModules: BilingualText[]; // Each lens detail (Main, Ultra Wide, Telephoto)
  frontCamera: BilingualText;
  videoRecording: BilingualText;
}

export interface IPhoneChipMemorySpec {
  chipName: string;
  processNm: string;
  cpuSpec: BilingualText;
  gpuSpec: BilingualText;
  neuralEngine: BilingualText;
  ramGb: string;
  storageOptions: string[];    // e.g. ["256GB", "512GB", "1TB", "2TB"]
}

export interface IPhoneBatteryConnectivitySpec {
  batteryMah: string;
  batteryShape: BatteryShapeType;
  videoPlaybackHours: string;
  wiredCharging: BilingualText;
  wirelessCharging: BilingualText;
  portType: 'Lightning' | 'USB-C (USB 2.0)' | 'USB-C (USB 3.2 Gen 2)';
  simSupport: BilingualText;
  cellular: string;
  wifiBluetooth: string;
  biometrics: 'Touch ID' | 'Face ID';
  waterResistance: string;     // e.g. "None", "IP67", "IP68 (6m / 30 min)"
  frameMaterial: BilingualText;
}

export type TeardownComponentCategory =
  | 'display-assembly'
  | 'front-sensor-array'
  | 'battery-cell'
  | 'logic-board-soc'
  | 'rear-camera-module'
  | 'taptic-speaker-module'
  | 'charging-coil-magsafe'
  | 'chassis-frame'
  | 'back-glass-assembly';

export interface TeardownComponentSpec {
  id: TeardownComponentCategory;
  name: BilingualText;
  shortLabel: BilingualText;   // Micro-label shown on hover in Teardown mode
  layerIndex: number;          // Explode depth ordering (front to back)
  summary: BilingualText;
  keySpecs: Array<{
    label: BilingualText;
    value: BilingualText;
  }>;
}

export interface IPhoneModelSpec {
  id: string;                  // URL-safe slug e.g. "iphone-6", "iphone-18-pro-max", "iphone-duo"
  order: number;               // 1..47 chronological starting at iPhone 6
  name: string;                // Display title e.g. "iPhone 15 Pro Max"
  shortStripLabel: string;     // Concise bottom strip label e.g. "15 Pro Max", "Duo"
  watermarkText: string;       // Huge subtle backdrop word e.g. "15 PRO MAX", "DUO"
  seriesGroup: string;         // "6", "6s", "SE", "7", "8", "X", "11", "12", "13", "14", "15", "16", "17", "18", "Duo"
  releaseYear: number;
  isFoldable?: boolean;
  chassisProfile: ChassisProfile;
  heroColorId: string;         // Most popular / signature finish shown in Lineup Stage
  colors: IPhoneColorVariant[];
  dimensions: IPhoneDimensions;
  display: IPhoneDisplaySpec;
  camera: IPhoneCameraSpec;
  performance: IPhoneChipMemorySpec;
  connectivity: IPhoneBatteryConnectivitySpec;
  teardownComponents: TeardownComponentSpec[];
  optionalExternalGlbUrl?: string; // Future Phase 2+ high-detail CAD override hook
}
