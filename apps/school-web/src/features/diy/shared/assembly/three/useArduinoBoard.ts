'use client';

import { useAssemblyGltf, preloadAssemblyGltf } from '@/features/diy/shared/assembly/three/assemblyGltf';
import { useMemo } from 'react';
import * as THREE from 'three';
import type { Vec3 } from './types';

export interface BoardGeom {
  object: THREE.Object3D;
  box: THREE.Box3;
  top: number;
}

export function useArduinoGeom(targetWidth: number): BoardGeom {
  const { scene } = useAssemblyGltf('/models/common/arduino-uno.glb');
  return useMemo(() => {
    const clone = scene.clone(true);
    const box = new THREE.Box3().setFromObject(clone);
    clone.scale.setScalar(targetWidth / (box.max.x - box.min.x));
    const box2 = new THREE.Box3().setFromObject(clone);
    clone.position.x -= (box2.max.x + box2.min.x) / 2;
    clone.position.z -= (box2.max.z + box2.min.z) / 2;
    clone.position.y -= box2.min.y;
    clone.traverse((c) => {
      const m = c as THREE.Mesh;
      if (!m.isMesh) return;
      m.castShadow = true;
      m.receiveShadow = true;
    });
    clone.updateMatrixWorld(true);
    const finalBox = new THREE.Box3().setFromObject(clone);
    return { object: clone, box: finalBox, top: finalBox.max.y };
  }, [scene, targetWidth]);
}

export type PinLayoutEntry = {
  side: 'left' | 'right';
  z: number;
  /** Override default edge inset (world units). Larger = further toward board center. */
  inset?: number;
};

export function computePins(
  box: THREE.Box3,
  top: number,
  layout: Record<string, PinLayoutEntry>,
): Record<string, Vec3> {
  const defaultInset = 0.18;
  const zAt = (f: number) => box.min.z + (box.max.z - box.min.z) * f;
  const pins: Record<string, Vec3> = {};
  for (const [id, { side, z, inset }] of Object.entries(layout)) {
    const edgeInset = inset ?? defaultInset;
    const x = side === 'left' ? box.min.x + edgeInset : box.max.x - edgeInset;
    pins[id] = [x, top, zAt(z)];
  }
  return pins;
}

preloadAssemblyGltf('/models/common/arduino-uno.glb');
