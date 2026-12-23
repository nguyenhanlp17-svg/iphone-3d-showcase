import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import type { IPhoneDimensions, IPhoneModelSpec } from '@/types/iphone';
import { MM_TO_UNIT } from './constants';
import { disposeObject3DTree } from './dispose';

export interface NormalizedGlbResult {
  group: THREE.Group;
  sourceUrl: string;
}

/**
 * Normalizes any loaded 3D scene/object so its real-world height matches
 * `targetDimensionsMm.heightMm * MM_TO_UNIT` and its bounding-box center sits at `(0, 0, 0)`.
 * Guards safely against degenerate zero-height boxes.
 */
export function normalizeGlbToMillimeters(
  scene: THREE.Object3D,
  targetDimensionsMm: IPhoneDimensions
): THREE.Group {
  const wrapper = new THREE.Group();
  wrapper.name = 'normalized-glb-root';

  scene.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(scene);
  const boxSize = new THREE.Vector3();
  box.getSize(boxSize);

  const targetHeightUnits = targetDimensionsMm.heightMm * MM_TO_UNIT;
  if (
    !Number.isFinite(boxSize.y) ||
    boxSize.y <= 0 ||
    !Number.isFinite(targetHeightUnits) ||
    targetHeightUnits <= 0
  ) {
    wrapper.add(scene);
    return wrapper;
  }

  const uniformScale = targetHeightUnits / boxSize.y;
  scene.scale.multiplyScalar(uniformScale);
  wrapper.add(scene);
  wrapper.updateMatrixWorld(true);

  const scaledBox = new THREE.Box3().setFromObject(wrapper);
  const scaledCenter = new THREE.Vector3();
  scaledBox.getCenter(scaledCenter);
  scene.position.sub(scaledCenter);
  wrapper.updateMatrixWorld(true);
  return wrapper;
}

/**
 * Loads a Draco-compressed `.glb` model from `url` and normalizes it to exact 1:1 mm scale.
 */
export async function loadNormalizedGlbModel(
  url: string,
  targetDimensionsMm: IPhoneDimensions
): Promise<NormalizedGlbResult> {
  const dracoLoader = new DRACOLoader();
  dracoLoader.setDecoderPath('/draco/');

  const gltfLoader = new GLTFLoader();
  gltfLoader.setDRACOLoader(dracoLoader);

  try {
    const gltf = await gltfLoader.loadAsync(url);
    const group = normalizeGlbToMillimeters(gltf.scene, targetDimensionsMm);
    group.userData.sourceUrl = url;
    return { group, sourceUrl: url };
  } finally {
    dracoLoader.dispose();
  }
}

/**
 * Asynchronously loads and mounts an optional external `.glb` override into `containerGroup`.
 * Leaves the instant 0ms procedural mesh visible until the GLB finishes loading.
 * Sets `containerGroup.userData.isExternalGlb = true` once mounted so color-finish updates
 * never overwrite external PBR materials. Returns a cleanup abort function.
 */
export function mountOptionalGlbIntoContainer(
  model: IPhoneModelSpec,
  containerGroup: THREE.Group,
  onLoaded?: () => void
): () => void {
  const url = model.optionalExternalGlbUrl;
  if (!url) {
    return () => {};
  }

  let aborted = false;

  loadNormalizedGlbModel(url, model.dimensions)
    .then(({ group }) => {
      if (aborted) {
        disposeObject3DTree(group, { respectCacheFlags: false });
        return;
      }

      const previousChildren = [...containerGroup.children];
      for (const child of previousChildren) {
        containerGroup.remove(child);
        disposeObject3DTree(child, { respectCacheFlags: true });
      }

      containerGroup.add(group);
      containerGroup.userData.isExternalGlb = true;
      onLoaded?.();
    })
    .catch(() => {
      // Keep procedural mesh silently if optional external GLB is missing or fails to load
    });

  return () => {
    aborted = true;
  };
}
