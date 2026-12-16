'use client';

import { useMemo } from 'react';

import * as THREE from 'three';
import { ENV_MODELS, fitGltfClone } from '@/features/diy/shared/simulation/environment';
import {
  COLOR_SORT_SKY_MOON_POS,
  COLOR_SORT_SKY_MOON_SIZE,
  COLOR_SORT_SKY_SUN_POS,
  COLOR_SORT_SKY_SUN_SIZE,
} from './colorSortRuntime';
import { useDiyGltf } from '@/features/diy/shared/models';

const SUN_URL = ENV_MODELS.sun;
const MOON_URL = ENV_MODELS.moon;

/**
 * Common-folder sun GLB — unlit sky disc (same pattern as hospital / dustbin).
 * depthTest off so factory / buildings never hide it.
 */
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
    clone.scale.setScalar(COLOR_SORT_SKY_SUN_SIZE / Math.max(size.x, size.y, size.z, 0.01));
    const b2 = new THREE.Box3().setFromObject(clone);
    clone.position.sub(b2.getCenter(new THREE.Vector3()));
    root.add(clone);

    const glow = new THREE.Mesh(
      new THREE.SphereGeometry(COLOR_SORT_SKY_SUN_SIZE * 0.62, 24, 24),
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
    <group position={COLOR_SORT_SKY_SUN_POS} renderOrder={999}>
      <primitive object={sun} visible={visible} />
      {/* Light stays mounted at zero intensity: returning null removed it from
          the scene, and light counts are part of every material's shader program
          cache key — so Day/Night recompiled every shader in the scene. */}
      <pointLight color="#fff8e1" intensity={visible ? 2.8 : 0} distance={140} decay={1.2} />
    </group>
  );
}

function NightMoon({ visible }: { visible: boolean }) {
  const { scene } = useDiyGltf(MOON_URL);
  const moon = useMemo(() => {
    const root = fitGltfClone(scene, COLOR_SORT_SKY_MOON_SIZE, {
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
          // Depth-test so buildings correctly occlude — moon stays in the sky.
          depthTest: true,
          depthWrite: false,
        });
      });
      mesh.material = Array.isArray(mesh.material) ? next : next[0]!;
    });
    return root;
  }, [scene]);

  return (
    <group position={COLOR_SORT_SKY_MOON_POS}>
      <primitive object={moon} visible={visible} />
      {/* Light stays mounted at zero intensity: returning null removed it from
          the scene, and light counts are part of every material's shader program
          cache key — so Day/Night recompiled every shader in the scene. */}
      <pointLight color="#e8eeff" intensity={visible ? 1.15 : 0} distance={180} decay={1.15} />
    </group>
  );
}

/** Shared sun / moon sky props used by day & night modes. */
export function ColorSortSky({ isDay }: { isDay: boolean }) {
  return (
    <>
      <SkySun visible={isDay} />
      <NightMoon visible={!isDay} />
    </>
  );
}
