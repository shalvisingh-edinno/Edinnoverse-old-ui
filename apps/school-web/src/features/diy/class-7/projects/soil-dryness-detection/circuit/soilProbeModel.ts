'use client';

import { useAssemblyGltf, preloadAssemblyGltf } from '@/features/diy/shared/assembly/three/assemblyGltf';
import { useMemo } from 'react';
import * as THREE from 'three';

import { SOIL_PART_MODELS } from '../soilDrynessAssets';

/** Soil moisture probe — LMS folder / common catalog via `/models/soil-dryness-detection/…`. */
export const SOIL_PROBE_GLB_URL = SOIL_PART_MODELS.sensorProbe;

/** Same scale as Part A Virtual Circuit Assembly (WiringLabClass7 useSensorProbe) */
export const PART_A_PROBE_SCALE = 2.2;

/** Part A breadboard orientation */
export const SENSOR_LAY_ROT: [number, number, number] = [-Math.PI / 2, 0, 0];

/**
 * Loads and scales the probe GLB identically to Part A assembly.
 * Returns bottom-aligned object (local origin at base).
 */
export function useSoilProbeGlb(targetScale = PART_A_PROBE_SCALE) {
  const { scene } = useAssemblyGltf(SOIL_PROBE_GLB_URL);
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
      localBox,
    };
  }, [scene, targetScale]);
}

preloadAssemblyGltf(SOIL_PROBE_GLB_URL);
