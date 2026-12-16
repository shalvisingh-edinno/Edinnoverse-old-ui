'use client';

import { Suspense, useMemo } from 'react';

import * as THREE from 'three';
import { ENV_MODELS, fitGltfClone } from '@/features/diy/shared/simulation/environment';
import { FLOOD_MODELS } from './floodAssets';
import {
  FLOOD_SKY_MOON_POS,
  FLOOD_SKY_MOON_SIZE,
  FLOOD_SKY_SUN_POS,
  FLOOD_SKY_SUN_SIZE,
} from './floodRuntime';
import { useDiyGltf } from '@/features/diy/shared/models';

const SUN_URL = ENV_MODELS.sun;
const MOON_URL = ENV_MODELS.moon;

function SkySun({ visible }: { visible: boolean }) {
  const { scene } = useDiyGltf(SUN_URL);
  const sun = useMemo(() => {
    const root = new THREE.Group();
    const clone = scene.clone(true);
    clone.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      mesh.frustumCulled = false;
      mesh.renderOrder = 999;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      const next = mats.map((mat) => {
        if (!mat) {
          return new THREE.MeshBasicMaterial({
            color: '#ffcc33',
            toneMapped: false,
            depthTest: true,
            depthWrite: false,
            fog: false,
          });
        }
        const std = mat as THREE.MeshStandardMaterial;
        if (std.map) std.map.colorSpace = THREE.SRGBColorSpace;
        return new THREE.MeshBasicMaterial({
          map: std.map ?? undefined,
          color: '#ffe566',
          toneMapped: false,
          depthTest: true,
          depthWrite: false,
          fog: false,
        });
      });
      mesh.material = next.length === 1 ? next[0]! : next;
    });
    const box = new THREE.Box3().setFromObject(clone);
    const size = box.getSize(new THREE.Vector3());
    clone.scale.setScalar(FLOOD_SKY_SUN_SIZE / Math.max(size.x, size.y, size.z, 0.01));
    const b2 = new THREE.Box3().setFromObject(clone);
    clone.position.sub(b2.getCenter(new THREE.Vector3()));
    root.add(clone);
    const glow = new THREE.Mesh(
      new THREE.SphereGeometry(FLOOD_SKY_SUN_SIZE * 0.62, 24, 24),
      new THREE.MeshBasicMaterial({
        color: '#fff59d',
        transparent: true,
        opacity: 0.28,
        toneMapped: false,
        depthTest: true,
        depthWrite: false,
        fog: false,
      }),
    );
    glow.renderOrder = 998;
    root.add(glow);
    return root;
  }, [scene]);

  return (
    <group position={FLOOD_SKY_SUN_POS} renderOrder={999}>
      <primitive object={sun} visible={visible} />
      {/* Light stays mounted at zero intensity: returning null removed it from
          the scene, and light counts are part of every material's shader program
          cache key — so Day/Night recompiled every shader in the scene. */}
      <pointLight color="#fff8e1" intensity={visible ? 2.6 : 0} distance={160} decay={1.2} />
    </group>
  );
}

function NightMoon({ visible }: { visible: boolean }) {
  const { scene } = useDiyGltf(MOON_URL);
  const moon = useMemo(() => {
    const root = fitGltfClone(scene, FLOOD_SKY_MOON_SIZE, {
      groundY: false,
      castShadow: false,
      receiveShadow: false,
    });
    root.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      mesh.frustumCulled = false;
      mesh.renderOrder = 0;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      const next = mats.map((mat) => {
        const old = mat as THREE.MeshStandardMaterial;
        if (old.map) old.map.colorSpace = THREE.SRGBColorSpace;
        return new THREE.MeshBasicMaterial({
          color: '#ffffff',
          map: old.map,
          fog: false,
          toneMapped: false,
          depthTest: true,
          depthWrite: false,
        });
      });
      mesh.material = Array.isArray(mesh.material) ? next : next[0]!;
    });
    return root;
  }, [scene]);

  return (
    <group position={FLOOD_SKY_MOON_POS}>
      <primitive object={moon} visible={visible} />
      {/* Light stays mounted at zero intensity: returning null removed it from
          the scene, and light counts are part of every material's shader program
          cache key — so Day/Night recompiled every shader in the scene. */}
      <pointLight color="#e8eeff" intensity={visible ? 1.15 : 0} distance={180} decay={1.15} />
    </group>
  );
}

/** Same prepare path as aircraft B-scope radar — keep GLB textures, soft grey tint. */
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
      // Soft grey tint — same look as aircraft B-scope sky clouds
      const baseOpacity = typeof src.opacity === 'number' ? src.opacity : 1;
      const opacity = Math.min(0.9, Math.max(0.55, baseOpacity < 0.2 ? 0.75 : baseOpacity * 0.9));
      return new THREE.MeshBasicMaterial({
        map,
        color: '#d0d6dc',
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

const DUBAI_CLOUD_SPOTS = [
  { position: [-28, 22, -26] as [number, number, number], yaw: 0.2, scale: 1.05 },
  { position: [-8, 26, -30] as [number, number, number], yaw: -0.4, scale: 0.95 },
  { position: [12, 24, -28] as [number, number, number], yaw: 0.7, scale: 1 },
  { position: [32, 20, -24] as [number, number, number], yaw: -1.0, scale: 0.9 },
  { position: [-36, 28, -18] as [number, number, number], yaw: 1.2, scale: 0.85 },
  { position: [4, 30, -36] as [number, number, number], yaw: -0.2, scale: 1.1 },
  { position: [24, 27, -32] as [number, number, number], yaw: 0.55, scale: 0.88 },
  { position: [-18, 18, -34] as [number, number, number], yaw: -0.75, scale: 1 },
  // Extra cover over beach / sea for the flood front camera
  { position: [-14, 20, 6] as [number, number, number], yaw: 0.4, scale: 1.05 },
  { position: [10, 23, 2] as [number, number, number], yaw: -0.55, scale: 1 },
  { position: [28, 21, -6] as [number, number, number], yaw: 0.9, scale: 0.95 },
  { position: [-30, 25, -4] as [number, number, number], yaw: -1.15, scale: 0.9 },
] as const;

const TEST_CLOUD_SPOTS = [
  { position: [-22, 19, -20] as [number, number, number], yaw: 0.35, scale: 1.1 },
  { position: [0, 23, -22] as [number, number, number], yaw: -0.5, scale: 1 },
  { position: [18, 21, -26] as [number, number, number], yaw: 0.9, scale: 0.95 },
  { position: [-40, 24, -28] as [number, number, number], yaw: -1.1, scale: 1.05 },
  { position: [38, 22, -20] as [number, number, number], yaw: 0.25, scale: 1 },
  { position: [-12, 29, -38] as [number, number, number], yaw: 0.6, scale: 0.9 },
  { position: [8, 17, -18] as [number, number, number], yaw: -0.85, scale: 1.15 },
  { position: [28, 25, -40] as [number, number, number], yaw: 1.35, scale: 0.92 },
  { position: [-6, 18, 10] as [number, number, number], yaw: 0.2, scale: 1.05 },
  { position: [16, 20, 8] as [number, number, number], yaw: -0.7, scale: 1 },
  { position: [36, 19, 0] as [number, number, number], yaw: 1.05, scale: 0.95 },
  { position: [-24, 22, 4] as [number, number, number], yaw: -0.3, scale: 1.1 },
] as const;

/**
 * Same Dubai + puff cloud field as aircraft B-scope radar —
 * shown while Heavy Rain is on.
 */
function RainSkyClouds({ visible }: { visible: boolean }) {
  const dubai = useDiyGltf(FLOOD_MODELS.dubaiClouds);
  const puff = useDiyGltf(FLOOD_MODELS.cloudTest);

  const dubaiTemplate = useMemo(
    () => prepareCloudRoot(dubai.scene, 48),
    [dubai.scene],
  );
  const puffTemplate = useMemo(
    () => prepareCloudRoot(puff.scene, 16),
    [puff.scene],
  );
  // Clone once — clouds now stay mounted, so re-renders on toggles must not re-clone.
  const dubaiClones = useMemo(
    () => DUBAI_CLOUD_SPOTS.map(() => dubaiTemplate.clone(true)),
    [dubaiTemplate],
  );
  const puffClones = useMemo(
    () => TEST_CLOUD_SPOTS.map(() => puffTemplate.clone(true)),
    [puffTemplate],
  );

  return (
    <group position={[4, 8, -2]} name="flood-rain-clouds" visible={visible}>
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
          rotation={[0.15, spot.yaw, 0]}
          scale={spot.scale}
        >
          <primitive object={puffClones[i]!} />
        </group>
      ))}
    </group>
  );
}

export function FloodSky({
  isDay,
  raining = false,
  loadClouds = true,
}: {
  isDay: boolean;
  raining?: boolean;
  /** Heavy rain cloud GLBs — defer until after first-paint cover. */
  loadClouds?: boolean;
}) {
  return (
    <>
      <SkySun visible={isDay && !raining} />
      <NightMoon visible={!isDay} />
      {/* Stays mounted once loaded (mesh visibility is free); own Suspense so loading never hides the sun/moon lights. */}
      {loadClouds ? (
        <Suspense fallback={null}>
          <RainSkyClouds visible={raining} />
        </Suspense>
      ) : null}
    </>
  );
}
