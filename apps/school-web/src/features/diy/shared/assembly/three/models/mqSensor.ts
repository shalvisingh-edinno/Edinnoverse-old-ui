'use client';

import { useAssemblyGltf, preloadAssemblyGltf } from '@/features/diy/shared/assembly/three/assemblyGltf';
import { useMemo } from 'react';
import * as THREE from 'three';
import type { Vec3 } from '../types';

/** MQ2 / MQ3 gas sensor scaled model + terminal positions on +X face. */
export function useMQSensor(modelUrl: string, target = 1.8) {
  const { scene } = useAssemblyGltf(modelUrl);
  return useMemo(() => {
    const clone = scene.clone(true);
    const box = new THREE.Box3().setFromObject(clone);
    const size = box.getSize(new THREE.Vector3());
    clone.scale.setScalar(target / Math.max(size.x, size.y, size.z));
    const b2 = new THREE.Box3().setFromObject(clone);
    clone.position.sub(b2.getCenter(new THREE.Vector3()));
    clone.position.y += b2.getSize(new THREE.Vector3()).y / 2;
    clone.traverse((m) => {
      const mm = m as THREE.Mesh;
      if (mm.isMesh) {
        mm.castShadow = true;
        mm.receiveShadow = true;
      }
    });
    const localBox = new THREE.Box3().setFromObject(clone);
    return { object: clone, localBox };
  }, [scene, target]);
}

export function computeMQTerminals(
  localBox: THREE.Box3,
  position: Vec3,
  prefix: string,
): Record<string, Vec3> {
  const size = localBox.getSize(new THREE.Vector3());
  const pinX = position[0] + size.x * 0.48;
  const pinY = position[1] + size.y * 0.02;
  const spread = size.z * 0.14;
  const cz = position[2] + (localBox.max.z + localBox.min.z) / 2 - position[2];
  return {
    [`${prefix}-vcc`]: [pinX, pinY, position[2] + cz - spread] as Vec3,
    [`${prefix}-gnd`]: [pinX, pinY, position[2] + cz] as Vec3,
    [`${prefix}-ao`]: [pinX, pinY, position[2] + cz + spread] as Vec3,
  };
}

export function computeMQ2Terminals(localBox: THREE.Box3, position: Vec3): Record<string, Vec3> {
  const w = localBox.max.x - localBox.min.x;
  const step = w * 0.20;
  const cx = position[0];
  const pinY = position[1] + localBox.min.y - 0.08;
  const pinZ = position[2] + localBox.min.z + (localBox.max.z - localBox.min.z) * 0.15;
  return {
    'mq2-vcc': [cx - step, pinY, pinZ] as Vec3,
    'mq2-gnd': [cx, pinY, pinZ] as Vec3,
    'mq2-ao': [cx + step, pinY, pinZ] as Vec3,
  };
}

preloadAssemblyGltf('/models/common/MQ2 sensor (Smoke sensor).glb');
