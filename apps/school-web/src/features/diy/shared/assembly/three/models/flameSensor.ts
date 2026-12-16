'use client';

import { useMemo } from 'react';
import { preloadAssemblyGltf, useAssemblyGltf } from '@/features/diy/shared/assembly/three/assemblyGltf';
import type { Vec3 } from '../types';
import { fitPartModel, offsetTerminals, partPointsToLocal } from './fitPartModel';

export const FLAME_SENSOR_MODEL_URL = '/models/common/Flame Sensor.glb';

/**
 * Right-angle header pins in GLB space (millimetres, Z-up), ordered along +X.
 * They point along −Y; the points sit just inside the tips at y = −20.32.
 * The IR flame LED lies along +Y on the far end.
 */
const PIN_TIPS: readonly Vec3[] = [
  [-3.05, -20, 4.95],
  [0, -20, 4.95],
  [3.05, -20, 4.95],
];

/** With yaw = π/2 the pins face +X and GLB +X becomes world −Z, so D0 has the highest Z. */
export const FLAME_SENSOR_TERMINAL_IDS = ['flame-d0', 'flame-gnd', 'flame-vcc'] as const;

/**
 * yaw = π/2 → pins face +X (sensor left of the Uno, flame LED outward).
 * `target` is the board length including pins and LED; below ~1.8 the
 * terminal spheres overlap.
 */
export function useFlameSensor(target = 1.9, yaw = Math.PI / 2) {
  const { scene } = useAssemblyGltf(FLAME_SENSOR_MODEL_URL);
  return useMemo(() => {
    const { object, model, localBox } = fitPartModel(scene, { target, yaw, zUp: true });
    return { object, localBox, pinPositions: partPointsToLocal(model, PIN_TIPS) };
  }, [scene, target, yaw]);
}

export function computeFlameSensorTerminals(
  position: Vec3,
  pinPositions: readonly Vec3[],
  terminalIds: readonly string[] = FLAME_SENSOR_TERMINAL_IDS,
): Record<string, Vec3> {
  return offsetTerminals(position, pinPositions, terminalIds);
}

preloadAssemblyGltf(FLAME_SENSOR_MODEL_URL);
