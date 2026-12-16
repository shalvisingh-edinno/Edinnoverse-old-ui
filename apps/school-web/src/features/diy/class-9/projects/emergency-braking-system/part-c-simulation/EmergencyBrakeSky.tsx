'use client';

import { useMemo } from 'react';
import * as THREE from 'three';
import { resolveModelUrl, useDiyGltf } from '@/features/diy/shared/models';
import { ENV_MODELS, fitGltfClone } from '@/features/diy/shared/simulation/environment';

/** Same framing as the route camera in EmergencyBrakeScene. */
const ROUTE_CAM: [number, number, number] = [0, 3.4, 19.5];
const ROUTE_TGT: [number, number, number] = [0, 1.05, 6];

/** Far sky disc ahead of the default camera — same placement Class 6 / 7 / 8 use. */
function skyCelestial(distance: number, height: number, side: number): [number, number, number] {
  const vx = ROUTE_TGT[0] - ROUTE_CAM[0];
  const vy = ROUTE_TGT[1] - ROUTE_CAM[1];
  const vz = ROUTE_TGT[2] - ROUTE_CAM[2];
  const len = Math.hypot(vx, vy, vz) || 1;
  const fx = vx / len;
  const fy = vy / len;
  const fz = vz / len;
  const rx = fz;
  const rz = -fx;
  const rLen = Math.hypot(rx, rz) || 1;
  return [
    ROUTE_TGT[0] + fx * distance + (rx / rLen) * side,
    ROUTE_TGT[1] + height + fy * distance * 0.15,
    ROUTE_TGT[2] + fz * distance + (rz / rLen) * side,
  ];
}

const SUN_POS = skyCelestial(92, 26, -11);
const MOON_POS = skyCelestial(120, 38, -14);
const SUN_SIZE = 3.2;
const MOON_SIZE = 2.15;

function SkySun({ visible }: { visible: boolean }) {
  const { scene } = useDiyGltf(resolveModelUrl(ENV_MODELS.sun));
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
        const std = mat as THREE.MeshStandardMaterial | undefined;
        if (std?.map) std.map.colorSpace = THREE.SRGBColorSpace;
        return new THREE.MeshBasicMaterial({
          map: std?.map ?? undefined,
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
    clone.scale.setScalar(SUN_SIZE / Math.max(size.x, size.y, size.z, 0.01));
    const fitted = new THREE.Box3().setFromObject(clone);
    clone.position.sub(fitted.getCenter(new THREE.Vector3()));
    root.add(clone);

    const glow = new THREE.Mesh(
      new THREE.SphereGeometry(SUN_SIZE * 0.62, 24, 24),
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
    <group position={SUN_POS} renderOrder={999}>
      <primitive object={sun} visible={visible} />
      <pointLight color="#fff8e1" intensity={visible ? 2.8 : 0} distance={140} decay={1.2} />
    </group>
  );
}

function NightMoon({ visible }: { visible: boolean }) {
  const { scene } = useDiyGltf(resolveModelUrl(ENV_MODELS.moon));
  const moon = useMemo(() => {
    const root = fitGltfClone(scene, MOON_SIZE, {
      groundY: false,
      castShadow: false,
      receiveShadow: false,
    });
    root.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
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
    <group position={MOON_POS}>
      <primitive object={moon} visible={visible} />
      <pointLight color="#e8eeff" intensity={visible ? 1.15 : 0} distance={180} decay={1.15} />
    </group>
  );
}

/** Day shows the sun. Night shows the moon. Both stay mounted so the light count does not change. */
export function EmergencyBrakeSky({ isDay }: { isDay: boolean }) {
  return (
    <>
      <SkySun visible={isDay} />
      <NightMoon visible={!isDay} />
    </>
  );
}
