import * as THREE from 'three';

const TEXTURE_SLOTS = [
  'map',
  'normalMap',
  'roughnessMap',
  'metalnessMap',
  'emissiveMap',
  'alphaMap',
  'aoMap',
  'bumpMap',
  'clearcoatMap',
  'clearcoatRoughnessMap',
  'clearcoatNormalMap',
  'envMap',
] as const;

export function disposeMaterial(
  material: THREE.Material,
  seenTextures?: Set<THREE.Texture>,
  options?: { skipSharedTextures?: boolean }
): void {
  if (material.userData?.sharedMaterial) {
    return;
  }
  const matRecord = material as unknown as Record<string, unknown>;
  for (let i = 0; i < TEXTURE_SLOTS.length; i++) {
    const candidate = matRecord[TEXTURE_SLOTS[i]];
    if (candidate instanceof THREE.Texture) {
      if (options?.skipSharedTextures && candidate.userData?.sharedTexture) {
        continue;
      }
      if (seenTextures) {
        if (seenTextures.has(candidate)) continue;
        seenTextures.add(candidate);
      }
      candidate.dispose();
    }
  }
  material.dispose();
}

/**
 * Recursively disposes geometries, materials, and attached textures in an Object3D subtree.
 * Respects `userData.sharedGeometry`, `userData.sharedMaterial`, and `userData.sharedTexture`
 * flags so assets owned by GeometryMaterialCache are not prematurely destroyed.
 */
export function disposeObject3DTree(
  root: THREE.Object3D | null | undefined,
  options?: { respectCacheFlags?: boolean }
): void {
  if (!root) return;
  const respect = options?.respectCacheFlags ?? true;
  const seenGeometries = new Set<THREE.BufferGeometry>();
  const seenMaterials = new Set<THREE.Material>();
  const seenTextures = new Set<THREE.Texture>();

  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry && mesh.geometry instanceof THREE.BufferGeometry) {
      const isShared = respect && Boolean(mesh.geometry.userData?.sharedGeometry);
      if (!isShared && !seenGeometries.has(mesh.geometry)) {
        seenGeometries.add(mesh.geometry);
        mesh.geometry.dispose();
      }
    }

    const mat = mesh.material;
    if (!mat) return;

    if (Array.isArray(mat)) {
      for (let i = 0; i < mat.length; i++) {
        const entry = mat[i];
        if (!entry || seenMaterials.has(entry)) continue;
        if (respect && entry.userData?.sharedMaterial) continue;
        seenMaterials.add(entry);
        disposeMaterial(entry, seenTextures, { skipSharedTextures: respect });
      }
    } else if (!seenMaterials.has(mat)) {
      if (respect && mat.userData?.sharedMaterial) return;
      seenMaterials.add(mat);
      disposeMaterial(mat, seenTextures, { skipSharedTextures: respect });
    }
  });
}
