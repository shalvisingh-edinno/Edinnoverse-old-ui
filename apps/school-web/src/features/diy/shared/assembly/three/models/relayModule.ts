'use client';

import { useMemo } from 'react';
import * as THREE from 'three';
import { preloadAssemblyGltf, useAssemblyGltf } from '@/features/diy/shared/assembly/three/assemblyGltf';
import type { Vec3 } from '../types';
import { fitPartModel, offsetTerminals, partPointsToLocal } from './fitPartModel';

export const RELAY_MODEL_URL = '/models/common/Relay Module.glb';

/** Input header pin tips in GLB space (millimetres, Y-up), ordered along +Z. Header is on the +X end. */
const INPUT_PIN_TIPS: readonly Vec3[] = [
  [16.88, 9.7, -2.48],
  [16.88, 9.7, 0],
  [16.88, 9.7, 2.48],
];

/** Screw-terminal heads on the −X end, ordered along +Z. */
const SCREW_TOPS: readonly Vec3[] = [
  [-16.72, 10, -5.5],
  [-16.72, 10, 0],
  [-16.72, 10, 5.5],
];

/** With yaw = π the input header faces −X and GLB +Z becomes world −Z, so GND has the lowest Z. */
export const RELAY_INPUT_IDS = ['relay-in', 'relay-vcc', 'relay-gnd'] as const;
export const RELAY_SCREW_IDS = ['NC', 'COM', 'NO'] as const;

/** Material name of the on-board status LED in the GLB. */
const STATUS_LED_MATERIAL = 'FF0606';

/**
 * yaw = π → input header faces −X (relay right of the Uno, screw terminal outward).
 * `target` is the board length; below ~2.1 the three input terminals overlap.
 */
export function useRelayModule(target = 2.2, yaw = Math.PI) {
  const { scene } = useAssemblyGltf(RELAY_MODEL_URL);
  return useMemo(() => {
    const { object, model, localBox } = fitPartModel(scene, { target, yaw });
    const led: { material: THREE.MeshStandardMaterial | null } = { material: null };
    object.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      const material = mesh.material as THREE.MeshStandardMaterial;
      if (material?.name !== STATUS_LED_MATERIAL) return;
      led.material ??= material.clone();
      mesh.material = led.material;
    });
    return {
      object,
      localBox,
      statusLed: led.material,
      inputPinPositions: partPointsToLocal(model, INPUT_PIN_TIPS),
      screwPositions: partPointsToLocal(model, SCREW_TOPS),
    };
  }, [scene, target, yaw]);
}

export function computeRelayInputTerminals(
  position: Vec3,
  inputPinPositions: readonly Vec3[],
  terminalIds: readonly string[] = RELAY_INPUT_IDS,
): Record<string, Vec3> {
  return offsetTerminals(position, inputPinPositions, terminalIds);
}

export function computeRelayScrewTerminals(
  position: Vec3,
  screwPositions: readonly Vec3[],
  terminalIds: readonly string[] = RELAY_SCREW_IDS,
): Record<string, Vec3> {
  return offsetTerminals(position, screwPositions, terminalIds);
}

export function setRelayStatusLed(material: THREE.MeshStandardMaterial | null, on: boolean) {
  if (!material) return;
  material.emissive.set(on ? '#ef4444' : '#000000');
  material.emissiveIntensity = on ? 1.4 : 0;
}

preloadAssemblyGltf(RELAY_MODEL_URL);
