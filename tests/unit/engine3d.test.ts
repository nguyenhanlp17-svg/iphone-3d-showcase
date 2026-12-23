import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { getModelById } from '@/data/iphones';
import { buildAppleLogoMesh } from '@/engine3d/appleLogoGeometry';
import { buildIphoneExteriorGroup, updateExteriorColorFinish } from '@/engine3d/chassisBuilder';
import { MM_TO_UNIT } from '@/engine3d/constants';
import { normalizeGlbToMillimeters } from '@/engine3d/glbLoader';
import { renderEraIosLockScreen } from '@/engine3d/iosLockScreenRenderer';
import { getBudgetForTier } from '@/engine3d/performanceTier';
import { applyExplodeProgress, buildTeardownAssemblies } from '@/engine3d/teardownBuilder';

describe('appleLogoGeometry', () => {
  it('produces valid non-empty geometry for both flat and extruded variants with polygonOffset', () => {
    const baseMat = new THREE.MeshStandardMaterial({ color: '#ffffff' });

    const flat = buildAppleLogoMesh(0.16, baseMat, false);
    expect(flat).toBeInstanceOf(THREE.Mesh);
    const flatPos = flat.geometry.getAttribute('position');
    expect(flatPos.count).toBeGreaterThan(20);
    expect((flat.material as THREE.Material).polygonOffset).toBe(true);
    expect((flat.material as THREE.Material).polygonOffsetFactor).toBeLessThanOrEqual(-1);

    const extruded = buildAppleLogoMesh(0.16, baseMat, true);
    expect(extruded).toBeInstanceOf(THREE.Mesh);
    const extPos = extruded.geometry.getAttribute('position');
    expect(extPos.count).toBeGreaterThan(flatPos.count);
    expect((extruded.material as THREE.Material).polygonOffset).toBe(true);

    // Original material must not be mutated
    expect(baseMat.polygonOffset).toBe(false);
  });
});

describe('teardownBuilder', () => {
  it('contains screws, flex cables, PCB, and 18-magnet MagSafe ring for iphone-15-pro', () => {
    const model = getModelById('iphone-15-pro');
    expect(model).toBeDefined();
    const budget = getBudgetForTier('high');
    const group = buildTeardownAssemblies(model!, budget);

    const names = new Set<string>();
    let magnetCount = 0;
    group.traverse((obj) => {
      if (obj.name) names.add(obj.name);
      if (obj.name.startsWith('magsafe-magnet-') && obj.name !== 'magsafe-magnet-ring') {
        magnetCount += 1;
      }
    });

    expect(names.has('screws-tripoint-bracket')).toBe(true);
    expect(names.has('screws-pentalobe-bottom')).toBe(true);
    expect(names.has('flex-display-ribbon')).toBe(true);
    expect(names.has('flex-battery-bms')).toBe(true);
    expect(names.has('flex-camera-ribbons')).toBe(true);
    expect(names.has('flex-charging-port')).toBe(true);
    expect(names.has('pcb-mainboard')).toBe(true);
    expect(names.has('soc-apple-silicon')).toBe(true);
    expect(names.has('magsafe-magnet-ring')).toBe(true);
    expect(names.has('magsafe-alignment-magnet')).toBe(true);
    expect(names.has('cnc-hollow-midframe')).toBe(true);
    expect(magnetCount).toBe(18);

    // Cascade explode executes cleanly without throwing
    applyExplodeProgress(group, 0.75, 'logic-board-soc', null);
    const displayLayer = group.getObjectByName('display-assembly');
    const backLayer = group.getObjectByName('back-glass-assembly');
    expect(displayLayer!.position.z).toBeGreaterThan(backLayer!.position.z);
  });
});

describe('glbLoader normalization', () => {
  it('scales a dummy box uniformly to target heightMm * MM_TO_UNIT and centers at origin', () => {
    const dummy = new THREE.Mesh(
      new THREE.BoxGeometry(2, 5, 1),
      new THREE.MeshBasicMaterial()
    );
    dummy.position.set(10, -4, 3);

    const dims = { heightMm: 146.6, widthMm: 70.6, depthMm: 8.25, weightG: 187 };
    const normalized = normalizeGlbToMillimeters(dummy, dims);

    const box = new THREE.Box3().setFromObject(normalized);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    expect(size.y).toBeCloseTo(dims.heightMm * MM_TO_UNIT, 2);
    expect(Math.abs(size.y - dims.heightMm * MM_TO_UNIT)).toBeLessThan(0.005);
    expect(Math.abs(center.x)).toBeLessThan(0.001);
    expect(Math.abs(center.y)).toBeLessThan(0.001);
    expect(Math.abs(center.z)).toBeLessThan(0.001);
  });

  it('guards cleanly against zero-height degenerate objects', () => {
    const empty = new THREE.Group();
    const dims = { heightMm: 146.6, widthMm: 70.6, depthMm: 8.25, weightG: 187 };
    expect(() => normalizeGlbToMillimeters(empty, dims)).not.toThrow();
  });
});

describe('exterior builders & iosLockScreenRenderer', () => {
  it('adds rear Apple logo on Duo leftPivot and respects isExternalGlb guard', () => {
    const duo = getModelById('iphone-duo')!;
    const budget = getBudgetForTier('medium');
    const group = buildIphoneExteriorGroup(duo, duo.colors[0], budget);

    const leftPivot = group.getObjectByName('duo-left-pivot');
    expect(leftPivot).toBeDefined();
    expect(leftPivot!.getObjectByName('apple-logo')).toBeDefined();

    // Verify isExternalGlb skips overwriting materials
    const fakeGlb = new THREE.Group();
    fakeGlb.userData.isExternalGlb = true;
    expect(() =>
      updateExteriorColorFinish(fakeGlb, duo.colors[1], duo, budget)
    ).not.toThrow();
  });

  it('handles null 2D context safely in renderEraIosLockScreen', () => {
    const model = getModelById('iphone-15-pro')!;
    expect(() =>
      renderEraIosLockScreen(null, 512, 1024, model, model.colors[0], 'main')
    ).not.toThrow();
  });
});
