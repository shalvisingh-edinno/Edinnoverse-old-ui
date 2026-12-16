'use client';

import { useMemo } from 'react';

import * as THREE from 'three';
import { fitGltfClone } from '@/features/diy/shared/simulation/environment';
import { useDiyGltf } from '@/features/diy/shared/models';

/** Cloud GLBs from LMS / CDN (aircraft-b-scope-radar folder). */
export const PITCH_SKY_CLOUD_URLS = [
  '/models/aircraft-b-scope-radar/dubai-clouds.glb?v=cdn-1',
  '/models/aircraft-b-scope-radar/cloud-test.glb?v=cdn-1',
] as const;

const DUBAI_CLOUDS = PITCH_SKY_CLOUD_URLS[0];
const CLOUD_TEST = PITCH_SKY_CLOUD_URLS[1];
const DUBAI_FIT = 32;
const PUFF_FIT = 12;

function prepareCloudRoot(scene: THREE.Object3D, longest: number): THREE.Object3D {
  const root = fitGltfClone(scene, longest, {
    castShadow: false,
    receiveShadow: false,
    groundY: false,
  });
  root.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh || !mesh.material) return;
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    mesh.frustumCulled = true;
    mesh.renderOrder = 50;

    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    const next = mats.map((mat) => {
      const src = mat as THREE.MeshStandardMaterial & {
        map?: THREE.Texture | null;
        emissiveMap?: THREE.Texture | null;
        opacity?: number;
      };
      const map = src.map ?? src.emissiveMap ?? null;
      if (!map) {
        return new THREE.MeshBasicMaterial({ visible: false });
      }
      map.colorSpace = THREE.SRGBColorSpace;
      map.needsUpdate = true;
      const baseOpacity = typeof src.opacity === 'number' ? src.opacity : 1;
      const opacity = Math.min(0.72, Math.max(0.48, baseOpacity < 0.2 ? 0.62 : baseOpacity * 0.8));
      return new THREE.MeshBasicMaterial({
        map,
        color: '#c8d0d8',
        transparent: true,
        opacity,
        depthWrite: false,
        depthTest: true,
        side: THREE.DoubleSide,
        toneMapped: false,
        fog: true,
      });
    });
    mesh.material = next.length === 1 ? next[0]! : next;
  });
  return root;
}

/** Left sky flank only (|x| ≥ 55) — clear of stadium. */
const LEFT_SKY_CLOUDS = [
  { position: [-58, 36, 8] as [number, number, number], yaw: 0.4, scale: 1, kind: 'dubai' as const },
  { position: [-72, 42, -12] as [number, number, number], yaw: -0.5, scale: 0.95, kind: 'dubai' as const },
  { position: [-65, 40, 28] as [number, number, number], yaw: 0.85, scale: 0.9, kind: 'puff' as const },
  { position: [-80, 48, -30] as [number, number, number], yaw: -0.25, scale: 1.05, kind: 'puff' as const },
  { position: [-54, 44, -48] as [number, number, number], yaw: 0.55, scale: 0.88, kind: 'dubai' as const },
  { position: [-88, 38, 5] as [number, number, number], yaw: -0.7, scale: 0.92, kind: 'puff' as const },
] as const;

/** Right sky flank only (|x| ≥ 55) — clear of stadium. */
const RIGHT_SKY_CLOUDS = [
  { position: [58, 36, 8] as [number, number, number], yaw: -0.4, scale: 1, kind: 'dubai' as const },
  { position: [72, 42, -12] as [number, number, number], yaw: 0.5, scale: 0.95, kind: 'dubai' as const },
  { position: [65, 40, 28] as [number, number, number], yaw: -0.85, scale: 0.9, kind: 'puff' as const },
  { position: [80, 48, -30] as [number, number, number], yaw: 0.25, scale: 1.05, kind: 'puff' as const },
  { position: [54, 44, -48] as [number, number, number], yaw: -0.55, scale: 0.88, kind: 'dubai' as const },
  { position: [88, 38, 5] as [number, number, number], yaw: 0.7, scale: 0.92, kind: 'puff' as const },
] as const;

const SKY_CLOUD_SPOTS = [...LEFT_SKY_CLOUDS, ...RIGHT_SKY_CLOUDS];

/**
 * API cloud GLBs on left + right sky only so the stadium stays fully visible.
 */
export function PitchSkyClouds({ active }: { active: boolean }) {
  const dubai = useDiyGltf(DUBAI_CLOUDS);
  const puff = useDiyGltf(CLOUD_TEST);

  const dubaiTemplate = useMemo(
    () => prepareCloudRoot(dubai.scene, DUBAI_FIT),
    [dubai.scene],
  );
  const puffTemplate = useMemo(
    () => prepareCloudRoot(puff.scene, PUFF_FIT),
    [puff.scene],
  );

  // Cloned once and hidden when inactive: re-cloning on every render / toggle
  // hitched the frame each time the weather changed.
  const clouds = useMemo(
    () =>
      SKY_CLOUD_SPOTS.map((spot) =>
        (spot.kind === 'dubai' ? dubaiTemplate : puffTemplate).clone(true),
      ),
    [dubaiTemplate, puffTemplate],
  );

  return (
    <group name="pitch-sky-clouds" visible={active}>
      {SKY_CLOUD_SPOTS.map((spot, i) => (
        <group
          key={`sky-cloud-${i}`}
          position={spot.position}
          rotation={[0.04, spot.yaw, 0]}
          scale={spot.scale}
        >
          <primitive object={clouds[i]!} />
        </group>
      ))}
    </group>
  );
}

