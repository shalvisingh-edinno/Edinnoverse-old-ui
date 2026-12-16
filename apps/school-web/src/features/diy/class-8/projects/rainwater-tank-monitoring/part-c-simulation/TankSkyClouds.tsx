'use client';

import { useMemo } from 'react';

import * as THREE from 'three';
import { fitGltfClone } from '@/features/diy/shared/simulation/environment';
import { useDiyGltf } from '@/features/diy/shared/models';

/** Same cloud GLBs as aircraft B-scope radar. */
const DUBAI_CLOUDS = '/models/aircraft-b-scope-radar/dubai-clouds.glb?v=cdn-1';
const CLOUD_TEST = '/models/aircraft-b-scope-radar/cloud-test.glb?v=cdn-1';
/** Large enough to read from the front street camera. */
const DUBAI_FIT = 52;
const PUFF_FIT = 18;

/**
 * Keep only the GLB’s own cloud textures — no solid white planes.
 * Specular-glossiness Dubai clouds often lose alpha if we force Standard mats.
 */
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
    mesh.frustumCulled = false;
    mesh.renderOrder = 900;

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
      const opacity = Math.min(0.92, Math.max(0.62, baseOpacity < 0.2 ? 0.82 : baseOpacity * 0.95));
      return new THREE.MeshBasicMaterial({
        map,
        color: '#c8d0d8',
        transparent: true,
        opacity,
        depthWrite: false,
        depthTest: false,
        side: THREE.DoubleSide,
        toneMapped: false,
        fog: false,
      });
    });
    mesh.material = next.length === 1 ? next[0]! : next;
  });
  return root;
}

/**
 * High sky spots — far above the ground, still framed in the front street camera
 * (cam ≈ [-2, 4.2, 13] looking toward −Z).
 */
const DUBAI_CLOUD_SPOTS = [
  { position: [-20, 6, -6] as [number, number, number], yaw: 0.2, scale: 1.2 },
  { position: [-2, 8, -12] as [number, number, number], yaw: -0.4, scale: 1.1 },
  { position: [16, 7, -8] as [number, number, number], yaw: 0.7, scale: 1.15 },
  { position: [30, 5, -4] as [number, number, number], yaw: -1.0, scale: 1 },
  { position: [-28, 9, 0] as [number, number, number], yaw: 1.2, scale: 0.95 },
  { position: [8, 10, -16] as [number, number, number], yaw: -0.2, scale: 1.25 },
  { position: [22, 8, -14] as [number, number, number], yaw: 0.55, scale: 1.05 },
  { position: [-12, 4, -18] as [number, number, number], yaw: -0.75, scale: 1.12 },
] as const;

const TEST_CLOUD_SPOTS = [
  { position: [-16, 3, -2] as [number, number, number], yaw: 0.35, scale: 1.25 },
  { position: [2, 6, -6] as [number, number, number], yaw: -0.5, scale: 1.15 },
  { position: [18, 5, -10] as [number, number, number], yaw: 0.9, scale: 1.1 },
  { position: [-32, 7, -8] as [number, number, number], yaw: -1.1, scale: 1.2 },
  { position: [32, 6, -2] as [number, number, number], yaw: 0.25, scale: 1.15 },
  { position: [-6, 10, -20] as [number, number, number], yaw: 0.6, scale: 1.05 },
  { position: [10, 2, 0] as [number, number, number], yaw: -0.85, scale: 1.3 },
  { position: [26, 8, -22] as [number, number, number], yaw: 1.35, scale: 1.05 },
] as const;

/**
 * Aircraft-sim clouds for Heavy Rain — high above the street, visible in front view.
 */
export function TankSkyClouds({ visible = true }: { visible?: boolean }) {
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
  // Clone once — clouds stay mounted, so re-renders on toggles must not re-clone.
  const dubaiClones = useMemo(
    () => DUBAI_CLOUD_SPOTS.map(() => dubaiTemplate.clone(true)),
    [dubaiTemplate],
  );
  const puffClones = useMemo(
    () => TEST_CLOUD_SPOTS.map(() => puffTemplate.clone(true)),
    [puffTemplate],
  );

  // High + ahead of front camera so clouds sit in the sky, not near the ground.
  return (
    <group position={[-2, 26, -38]} visible={visible}>
      {DUBAI_CLOUD_SPOTS.map((spot, i) => (
        <group
          key={`dubai-cloud-${i}`}
          position={spot.position}
          rotation={[0, spot.yaw, 0]}
          scale={spot.scale}
        >
          <primitive object={dubaiClones[i]!} />
        </group>
      ))}
      {TEST_CLOUD_SPOTS.map((spot, i) => (
        <group
          key={`test-cloud-${i}`}
          position={spot.position}
          rotation={[0.1, spot.yaw, 0]}
          scale={spot.scale}
        >
          <primitive object={puffClones[i]!} />
        </group>
      ))}
    </group>
  );
}
