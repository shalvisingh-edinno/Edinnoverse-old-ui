'use client';

import { useMemo } from 'react';
import { preloadAssemblyGltf, useAssemblyGltf } from '@/features/diy/shared/assembly/three/assemblyGltf';
import type { Vec3 } from '../types';
import { fitPartModel, offsetTerminals, partPointsToLocal } from './fitPartModel';

export const IR_SENSOR_MODEL_URL = '/models/common/IR sensor.glb';

/**
 * Right-angle header pins in GLB space (millimetres, Y-up). They point along +X;
 * the points sit just inside the tips at x = 20.7. The IR LED pair is on the −X end.
 * Silkscreen from −Z to +Z: VCC, GND, OUT.
 */
const PIN_TIPS: readonly Vec3[] = [
  [20.4, 5, -2.54],
  [20.4, 5, 0],
  [20.4, 5, 2.54],
];

export const IR_SENSOR_TERMINAL_IDS = ['ir-vcc', 'ir-gnd', 'ir-out'] as const;

/**
 * yaw = 0 → pins face +X, IR LEDs face −X. `target` is the board length
 * including pins and LEDs; below ~1.9 the terminal spheres overlap.
 */
export function useIRSensor(target = 2.0, yaw = 0) {
  const { scene } = useAssemblyGltf(IR_SENSOR_MODEL_URL);
  return useMemo(() => {
    const { object, model, localBox } = fitPartModel(scene, { target, yaw });
    return { object, localBox, pinPositions: partPointsToLocal(model, PIN_TIPS) };
  }, [scene, target, yaw]);
}

export function computeIRSensorTerminals(
  position: Vec3,
  pinPositions: readonly Vec3[],
  terminalIds: readonly string[] = IR_SENSOR_TERMINAL_IDS,
): Record<string, Vec3> {
  return offsetTerminals(position, pinPositions, terminalIds);
}

/** Labels for the yaw = 0 pose: fanned along the header and lifted so the three stay apart. */
export function computeIRSensorLabelOffsets(
  terminalIds: readonly string[] = IR_SENSOR_TERMINAL_IDS,
): Record<string, Vec3> {
  const offsets: Vec3[] = [
    [0.3, 0.8, -0.38],
    [0.45, 0.5, 0],
    [0.3, 0.8, 0.38],
  ];
  return Object.fromEntries(terminalIds.map((id, i) => [id, offsets[i]!]));
}

preloadAssemblyGltf(IR_SENSOR_MODEL_URL);
