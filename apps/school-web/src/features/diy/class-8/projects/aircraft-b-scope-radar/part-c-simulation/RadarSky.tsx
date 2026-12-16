'use client';

import { useMemo } from 'react';

import * as THREE from 'three';
import { ENV_MODELS } from '@/features/diy/shared/simulation/environment';
import { RADAR_SKY_SUN_POS, RADAR_SKY_SUN_SIZE } from './radarRuntime';
import { useDiyGltf } from '@/features/diy/shared/models';

const SUN_URL = ENV_MODELS.sun;

/**
 * Common-folder sun GLB — same treatment as color-sorting / hospital.
 * depthTest off so the terminal never hides it.
 */
function SkySun() {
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
            depthTest: false,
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
          depthTest: false,
          depthWrite: false,
          fog: false,
        });
      });
      mesh.material = next.length === 1 ? next[0]! : next;
    });
    const box = new THREE.Box3().setFromObject(clone);
    const size = box.getSize(new THREE.Vector3());
    clone.scale.setScalar(RADAR_SKY_SUN_SIZE / Math.max(size.x, size.y, size.z, 0.01));
    const b2 = new THREE.Box3().setFromObject(clone);
    clone.position.sub(b2.getCenter(new THREE.Vector3()));
    root.add(clone);

    const glow = new THREE.Mesh(
      new THREE.SphereGeometry(RADAR_SKY_SUN_SIZE * 0.62, 24, 24),
      new THREE.MeshBasicMaterial({
        color: '#fff59d',
        transparent: true,
        opacity: 0.28,
        toneMapped: false,
        depthTest: false,
        depthWrite: false,
        fog: false,
      }),
    );
    glow.renderOrder = 998;
    root.add(glow);
    return root;
  }, [scene]);

  return (
    <group position={RADAR_SKY_SUN_POS} renderOrder={999}>
      <primitive object={sun} />
      <pointLight color="#fff8e1" intensity={2.2} distance={220} decay={1.05} />
    </group>
  );
}

/** Clear day sky — sun GLB only (no fake discs). */
export function RadarSky() {
  return <SkySun />;
}

