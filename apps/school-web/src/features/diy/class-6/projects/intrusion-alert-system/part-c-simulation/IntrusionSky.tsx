'use client';

import { useMemo } from 'react';

import * as THREE from 'three';
import { ENV_MODELS, fitGltfClone } from '@/features/diy/shared/simulation/environment';
import { useDiyGltf } from '@/features/diy/shared/models';

const SUN_URL = ENV_MODELS.sun;
const MOON_URL = ENV_MODELS.moon;

/** Framed for Gate View cam ≈ [16, 10, 22] looking at origin. */
export const INTRUSION_SKY_SUN_POS: [number, number, number] = [22, 34, -48];
export const INTRUSION_SKY_MOON_POS: [number, number, number] = [-18, 30, -52];
export const INTRUSION_SKY_SUN_SIZE = 3.4;
export const INTRUSION_SKY_MOON_SIZE = 2.5;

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
    clone.scale.setScalar(INTRUSION_SKY_SUN_SIZE / Math.max(size.x, size.y, size.z, 0.01));
    const b2 = new THREE.Box3().setFromObject(clone);
    clone.position.sub(b2.getCenter(new THREE.Vector3()));
    root.add(clone);
    const glow = new THREE.Mesh(
      new THREE.SphereGeometry(INTRUSION_SKY_SUN_SIZE * 0.62, 24, 24),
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
    <group position={INTRUSION_SKY_SUN_POS} renderOrder={999}>
      <primitive object={sun} visible={visible} />
      {/* The light must stay outside any visibility toggle: projectObject()
          skips hidden subtrees before collecting lights, so hiding this group
          would change numPointLights and recompile every shader in the scene.
          The group keeps its position, the mesh carries the visibility. */}
      <pointLight color="#fff8e1" intensity={visible ? 2.6 : 0} distance={160} decay={1.2} />
    </group>
  );
}

function NightMoon({ visible }: { visible: boolean }) {
  const { scene } = useDiyGltf(MOON_URL);
  const moon = useMemo(() => {
    const root = fitGltfClone(scene, INTRUSION_SKY_MOON_SIZE, {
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
    <group position={INTRUSION_SKY_MOON_POS}>
      <primitive object={moon} visible={visible} />
      {/* The light must stay outside any visibility toggle: projectObject()
          skips hidden subtrees before collecting lights, so hiding this group
          would change numPointLights and recompile every shader in the scene.
          The group keeps its position, the mesh carries the visibility. */}
      <pointLight color="#e8eeff" intensity={visible ? 1.15 : 0} distance={180} decay={1.15} />
    </group>
  );
}

/** Both celestial GLBs stay mounted — Day/Night is visibility only. */
export function IntrusionSky({ showSun, showMoon }: { showSun: boolean; showMoon: boolean }) {
  return (
    <>
      <SkySun visible={showSun} />
      <NightMoon visible={showMoon} />
    </>
  );
}

useDiyGltf.preload(SUN_URL);
useDiyGltf.preload(MOON_URL);
