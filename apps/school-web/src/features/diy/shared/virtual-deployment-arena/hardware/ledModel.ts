'use client';

import { useMemo } from 'react';

import * as THREE from 'three';
import { useDiyGltf } from '@/features/diy/shared/models';

/**
 * LED component GLB — served from:
 * `apps/school-web/public/models/common/led.glb` → `/models/common/led.glb`
 */
export const LED_GLB_URL = '/models/common/led.glb';

/** Same scale as Part A Virtual Circuit Assembly */
export const PART_A_LED_SCALE = 0.8;

/**
 * Loads and bottom-aligns the LED GLB identically to Part A assembly.
 */
export function useLedGlb(targetScale = PART_A_LED_SCALE, url = LED_GLB_URL) {
  const { scene } = useDiyGltf(url);
  return useMemo(() => {
    const clone = scene.clone(true);
    const box = new THREE.Box3().setFromObject(clone);
    const size = box.getSize(new THREE.Vector3());
    clone.scale.setScalar(targetScale / Math.max(size.x, size.y, size.z));
    const aligned = new THREE.Box3().setFromObject(clone);
    clone.position.sub(aligned.getCenter(new THREE.Vector3()));
    clone.position.y += aligned.getSize(new THREE.Vector3()).y / 2;
    clone.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (mesh.isMesh) {
        mesh.castShadow = true;
        mesh.receiveShadow = true;
      }
    });
    const localBox = new THREE.Box3().setFromObject(clone);
    return {
      object: clone,
      height: localBox.getSize(new THREE.Vector3()).y,
    };
  }, [scene, targetScale]);
}

useDiyGltf.preload(LED_GLB_URL);
