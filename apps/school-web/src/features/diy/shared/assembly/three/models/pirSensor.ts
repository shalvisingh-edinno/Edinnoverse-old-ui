'use client';

import { useAssemblyGltf, preloadAssemblyGltf } from '@/features/diy/shared/assembly/three/assemblyGltf';
import { useMemo } from 'react';
import * as THREE from 'three';
import type { Vec3 } from '../types';

export const PIR_LAY_ROT: Vec3 = [2, Math.PI / 2, 1.2];

export function usePIR(target = 2.2) {
  const { scene } = useAssemblyGltf('/models/common/PIR sensor.glb');
  return useMemo(() => {
    const clone = scene.clone(true);
    const box = new THREE.Box3().setFromObject(clone);
    const size = box.getSize(new THREE.Vector3());
    clone.scale.setScalar(target / Math.max(size.x, size.y, size.z));
    const b2 = new THREE.Box3().setFromObject(clone);
    const c2 = b2.getCenter(new THREE.Vector3());
    clone.position.sub(c2);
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

export function computePIRTerminals(
  localBox: THREE.Box3,
  position: Vec3,
  prefix = 'pir',
): Record<string, Vec3> {
  const size = localBox.getSize(new THREE.Vector3());
  const pinX = position[0] - size.x * 0.3 - 0.05;
  const pinY = position[1] + size.y * 0.01;
  const spread = size.z * 0.12;
  return {
    [`${prefix}-vcc`]: [pinX, pinY, position[2] - spread] as Vec3,
    [`${prefix}-gnd`]: [pinX, pinY, position[2]] as Vec3,
    [`${prefix}-out`]: [pinX, pinY, position[2] + spread] as Vec3,
  };
}

preloadAssemblyGltf('/models/common/PIR sensor.glb');
