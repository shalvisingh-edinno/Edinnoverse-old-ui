'use client';

import { useMemo } from 'react';
import * as THREE from 'three';
import { preloadAssemblyGltf, useAssemblyGltf } from '@/features/diy/shared/assembly/three/assemblyGltf';
import type { Vec3 } from '../types';

/** Class 9 Laser Protection — KY-008 module. */
export const LASER_DIODE_MODEL_URL = '/models/common/laser-diode-sensor.glb';

/**
 * The source mesh is long on X, wide on Y, and thin on Z, with the laser can at −X
 * and the header at +X. Lay it flat so the pins face the Arduino.
 */
export function useLaserDiodeSensor(target = 1.15) {
  const { scene } = useAssemblyGltf(LASER_DIODE_MODEL_URL);
  return useMemo(() => {
    const clone = scene.clone(true);
    clone.rotation.x = -Math.PI / 2;
    clone.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(clone);
    const size = box.getSize(new THREE.Vector3());
    clone.scale.setScalar(target / Math.max(size.x, size.y, size.z, 0.001));
    clone.updateMatrixWorld(true);
    const fitted = new THREE.Box3().setFromObject(clone);
    const center = fitted.getCenter(new THREE.Vector3());
    clone.position.sub(center);
    clone.position.y += fitted.getSize(new THREE.Vector3()).y / 2;
    clone.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
    });
    const localBox = new THREE.Box3().setFromObject(clone);
    return { object: clone, localBox };
  }, [scene, target]);
}

/** VCC, GND, and Signal along the header edge that faces the Arduino (+X). */
export function computeLaserTerminals(localBox: THREE.Box3, position: Vec3): Record<string, Vec3> {
  const pinX = position[0] + localBox.max.x + 0.05;
  const pinY = position[1] + localBox.max.y + 0.06;
  const z0 = position[2] + localBox.min.z;
  const z1 = position[2] + localBox.max.z;
  const zAt = (t: number) => z0 + (z1 - z0) * t;
  return {
    'laser-vcc': [pinX, pinY, zAt(0.22)],
    'laser-gnd': [pinX, pinY, zAt(0.5)],
    'laser-sig': [pinX, pinY, zAt(0.78)],
  };
}

preloadAssemblyGltf(LASER_DIODE_MODEL_URL);
