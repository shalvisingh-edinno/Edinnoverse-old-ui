'use client';

import { Suspense, useMemo } from 'react';

import * as THREE from 'three';
import { ENV_MODELS, fitGltfClone } from '@/features/diy/shared/simulation/environment';
import {
  DRAIN_SKY_MOON_POS,
  DRAIN_SKY_MOON_SIZE,
  DRAIN_SKY_SUN_POS,
  DRAIN_SKY_SUN_SIZE,
} from './drainRuntime';
import { useDiyGltf } from '@/features/diy/shared/models';

const DUBAI_CLOUDS = '/models/aircraft-b-scope-radar/dubai-clouds.glb?v=cdn-1';
const CLOUD_TEST = '/models/aircraft-b-scope-radar/cloud-test.glb?v=cdn-1';
/** Small front-camera sky puffs (cam ≈ [0.5, 5.6, 20] → look −Z). */
const DUBAI_FIT = 18;
const PUFF_FIT = 7;

const SUN_URL = ENV_MODELS.sun;
const MOON_URL = ENV_MODELS.moon;

/** Common CDN sun — same pattern as tank / flood / engine. */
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
    clone.scale.setScalar(DRAIN_SKY_SUN_SIZE / Math.max(size.x, size.y, size.z, 0.01));
    const b2 = new THREE.Box3().setFromObject(clone);
    clone.position.sub(b2.getCenter(new THREE.Vector3()));
    root.add(clone);
    const glow = new THREE.Mesh(
      new THREE.SphereGeometry(DRAIN_SKY_SUN_SIZE * 0.62, 24, 24),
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
    <group position={DRAIN_SKY_SUN_POS} renderOrder={999}>
      <primitive object={sun} visible={visible} />
      {/* The light must stay outside any visibility toggle: projectObject()
          skips hidden subtrees before collecting lights, so hiding this group
          would change numPointLights and recompile every shader in the scene.
          The group keeps its position, the mesh carries the visibility. */}
      <pointLight color="#fff8e1" intensity={visible ? 2.6 : 0} distance={160} decay={1.2} />
    </group>
  );
}

/** Common CDN moon — hide on Heavy Rain (day or night). */
function NightMoon({ visible }: { visible: boolean }) {
  const { scene } = useDiyGltf(MOON_URL);
  const moon = useMemo(() => {
    const root = fitGltfClone(scene, DRAIN_SKY_MOON_SIZE, {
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
    <group position={DRAIN_SKY_MOON_POS}>
      <primitive object={moon} visible={visible} />
      {/* The light must stay outside any visibility toggle: projectObject()
          skips hidden subtrees before collecting lights, so hiding this group
          would change numPointLights and recompile every shader in the scene.
          The group keeps its position, the mesh carries the visibility. */}
      <pointLight color="#e8eeff" intensity={visible ? 1.15 : 0} distance={180} decay={1.15} />
    </group>
  );
}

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
 * World-ish spots relative to group — keep them in the upper frame of the
 * front street camera (not huge banks above the fog line).
 */
const DUBAI_CLOUD_SPOTS = [
  { position: [-14, 10, -18] as [number, number, number], yaw: 0.25, scale: 0.85 },
  { position: [-4, 12, -22] as [number, number, number], yaw: -0.35, scale: 0.75 },
  { position: [8, 11, -20] as [number, number, number], yaw: 0.55, scale: 0.8 },
  { position: [18, 9, -16] as [number, number, number], yaw: -0.9, scale: 0.7 },
  { position: [-20, 13, -12] as [number, number, number], yaw: 1.1, scale: 0.72 },
  { position: [2, 14, -28] as [number, number, number], yaw: -0.15, scale: 0.9 },
  { position: [14, 12, -26] as [number, number, number], yaw: 0.45, scale: 0.78 },
  { position: [-10, 8, -30] as [number, number, number], yaw: -0.7, scale: 0.82 },
] as const;

const TEST_CLOUD_SPOTS = [
  { position: [-12, 9, -10] as [number, number, number], yaw: 0.4, scale: 1.05 },
  { position: [-2, 11, -14] as [number, number, number], yaw: -0.5, scale: 0.95 },
  { position: [6, 10, -12] as [number, number, number], yaw: 0.85, scale: 1 },
  { position: [16, 8, -8] as [number, number, number], yaw: -1.0, scale: 0.9 },
  { position: [-18, 12, -6] as [number, number, number], yaw: 0.2, scale: 1.1 },
  { position: [10, 13, -18] as [number, number, number], yaw: -0.65, scale: 0.88 },
  { position: [-6, 7, -4] as [number, number, number], yaw: 1.2, scale: 1.15 },
  { position: [20, 11, -22] as [number, number, number], yaw: 0.3, scale: 0.92 },
  { position: [0, 15, -8] as [number, number, number], yaw: -0.25, scale: 0.85 },
  { position: [-16, 10, -24] as [number, number, number], yaw: 0.7, scale: 1 },
  { position: [12, 9, -2] as [number, number, number], yaw: -0.4, scale: 1.05 },
  { position: [-8, 14, -16] as [number, number, number], yaw: 0.95, scale: 0.9 },
] as const;

/** Small scattered rain clouds framed for the front street camera. */
function DrainRainClouds({ visible }: { visible: boolean }) {
  const dubai = useDiyGltf(DUBAI_CLOUDS);
  const puff = useDiyGltf(CLOUD_TEST);
  const dubaiTemplate = useMemo(() => prepareCloudRoot(dubai.scene, DUBAI_FIT), [dubai.scene]);
  const puffTemplate = useMemo(() => prepareCloudRoot(puff.scene, PUFF_FIT), [puff.scene]);
  // Clone once — clouds stay mounted, so re-renders on toggles must not re-clone.
  const dubaiClones = useMemo(
    () => DUBAI_CLOUD_SPOTS.map(() => dubaiTemplate.clone(true)),
    [dubaiTemplate],
  );
  const puffClones = useMemo(
    () => TEST_CLOUD_SPOTS.map(() => puffTemplate.clone(true)),
    [puffTemplate],
  );

  // Near street sky: in front of cam (z≈20) and above the canal horizon.
  return (
    <group position={[0, 8, 6]} name="drain-rain-clouds" visible={visible}>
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
          rotation={[0.08, spot.yaw, 0]}
          scale={spot.scale}
        >
          <primitive object={puffClones[i]!} />
        </group>
      ))}
    </group>
  );
}

export function DrainSky({
  showSun,
  showMoon,
  raining = false,
  loadClouds = true,
}: {
  showSun: boolean;
  showMoon: boolean;
  raining?: boolean;
  /** Rain cloud GLBs (rest wave) — mount once the scene is ready. */
  loadClouds?: boolean;
}) {
  // Clear day → sun; clear night → moon; Heavy Rain → neither (clouds only).
  const sunOn = showSun && !raining;
  const moonOn = showMoon && !raining;
  return (
    <>
      <SkySun visible={sunOn} />
      <NightMoon visible={moonOn} />
      {/* Stays mounted once loaded (mesh visibility is free); own Suspense so loading never hides the sun/moon lights. */}
      {loadClouds || raining ? (
        <Suspense fallback={null}>
          <DrainRainClouds visible={raining} />
        </Suspense>
      ) : null}
    </>
  );
}
