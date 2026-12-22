'use client';

import React, { useMemo } from 'react';
import { Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';
import { getBakedContactShadowTexture, getStudioFloorSweepTexture } from './materials';
import type { QualityTierBudget } from './performanceTier';

export interface StudioLightingProps {
  floorTintHex: string;
  isLightBackground: boolean;
  budget: QualityTierBudget;
  showFloor?: boolean;
  shadowPositions?: readonly [number, number, number][];
}

/**
 * Single-pass procedural Apple studio lighting rig with zero MeshReflectorMaterial
 * double-render overhead and zero expensive multi-pass transmission.
 * Uses baked radial contact shadows and a soft radial alpha-feathered floor sweep
 * so the stage blends seamlessly into the backdrop with zero harsh horizon seam.
 */
export default function StudioLighting({
  floorTintHex,
  isLightBackground,
  budget,
  showFloor = true,
  shadowPositions,
}: StudioLightingProps) {
  const shadowTex = useMemo(() => getBakedContactShadowTexture(), []);
  const floorSweepTex = useMemo(() => getStudioFloorSweepTexture(), []);

  const floorColor = useMemo(() => {
    const base = new THREE.Color(floorTintHex);
    if (isLightBackground) {
      base.lerp(new THREE.Color('#ffffff'), 0.22);
    } else {
      base.lerp(new THREE.Color('#090b10'), 0.16);
    }
    return base;
  }, [floorTintHex, isLightBackground]);

  const keyIntensity = isLightBackground ? 2.15 : 2.45;
  const fillIntensity = isLightBackground ? 1.15 : 0.95;
  const hemiIntensity = isLightBackground ? 1.1 : 0.72;

  return (
    <>
      {/* Balanced 3-point procedural studio rig */}
      <hemisphereLight
        args={[
          isLightBackground ? '#f8fafc' : '#c8d6eb',
          isLightBackground ? '#d8dce2' : '#161820',
          hemiIntensity,
        ]}
      />
      <directionalLight
        position={[3.8, 5.2, 4.6]}
        intensity={keyIntensity}
        color={isLightBackground ? '#fffdf9' : '#f7faff'}
      />
      <directionalLight
        position={[-4.2, 2.4, 2.6]}
        intensity={fillIntensity}
        color={isLightBackground ? '#e8f0fa' : '#b7c9e6'}
      />
      {/* Crisp back rim light to trace rounded aluminum / brushed titanium edges */}
      <directionalLight
        position={[0.4, 2.6, -4.8]}
        intensity={isLightBackground ? 1.25 : 1.75}
        color={isLightBackground ? '#ffffff' : '#dce8ff'}
      />

      {/* Lightweight procedural environment reflections (disabled on low tier) */}
      {budget.enableEnvironmentMap && (
        <Environment resolution={128} frames={1} environmentIntensity={isLightBackground ? 0.52 : 0.65}>
          <Lightformer
            form="rect"
            intensity={2.2}
            position={[0, 6, 3]}
            rotation={[Math.PI / 2.6, 0, 0]}
            scale={[10, 4, 1]}
            color="#ffffff"
          />
          <Lightformer
            form="rect"
            intensity={1.5}
            position={[-6, 1.5, 2]}
            rotation={[0, Math.PI / 2.4, 0]}
            scale={[4, 8, 1]}
            color={isLightBackground ? '#eef4ff' : '#c5d8f5'}
          />
          <Lightformer
            form="rect"
            intensity={1.8}
            position={[6, 2, 1]}
            rotation={[0, -Math.PI / 2.4, 0]}
            scale={[4, 8, 1]}
            color="#fff6ea"
          />
          <Lightformer
            form="ring"
            intensity={0.9}
            position={[0, 1, -6]}
            scale={6}
            color="#e2ecff"
          />
        </Environment>
      )}

      {/* Single-pass seamless radial studio sweep floor (no horizon seam) */}
      {showFloor && (
        <mesh
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, -0.96, 0.1]}
          scale={[1.45, 0.9, 1]}
          receiveShadow={false}
        >
          <planeGeometry args={[12, 10]} />
          <meshBasicMaterial
            color={floorColor}
            map={floorSweepTex}
            alphaMap={floorSweepTex}
            transparent
            opacity={isLightBackground ? 0.56 : 0.62}
            depthWrite={false}
          />
        </mesh>
      )}

      {/* Single-pass baked radial contact shadows (zero extra render target) */}
      {shadowPositions &&
        shadowPositions.map((pos, idx) => (
          <mesh
            key={idx}
            rotation={[-Math.PI / 2, 0, 0]}
            position={[pos[0], -0.945, pos[2]]}
            renderOrder={1}
          >
            <planeGeometry args={[1.38, 0.72]} />
            <meshBasicMaterial
              map={shadowTex}
              transparent
              opacity={isLightBackground ? 0.34 : 0.52}
              depthWrite={false}
            />
          </mesh>
        ))}
    </>
  );
}
