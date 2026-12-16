'use client';

import { useMemo } from 'react';
import { preloadAssemblyGltf, useAssemblyGltf } from '@/features/diy/shared/assembly/three/assemblyGltf';
import type { Vec3 } from '../types';
import { fitPartModel, offsetTerminals, partPointsToLocal } from './fitPartModel';

export const L293D_MODEL_URL = '/models/common/L293D Motor Driver.glb';

/**
 * Header pin tips in GLB space (millimetres, Z-up), ordered along +X.
 * The screw-terminal block sits on the opposite (+Y) edge.
 */
const HEADER_PIN_TIPS: readonly Vec3[] = [
  [-3.44, -13.5, 11],
  [-0.81, -13.5, 11],
  [1.81, -13.5, 11],
  [4.44, -13.5, 11],
  [7.06, -13.5, 11],
  [9.69, -13.5, 11],
];

/**
 * Terminal ids in header order. With yaw = π/2 the header faces +X and the last
 * pin has the lowest Z, so M1A lines up with the lowest digital pin on the Uno.
 */
export const L293D_TERMINAL_IDS = ['m-vcc', 'm-gnd', 'm2b', 'm2a', 'm1b', 'm1a'] as const;

/**
 * yaw = 0 → header faces +Z. yaw = π/2 → header faces +X (board left of the Uno).
 * `target` is the longest footprint side; below ~1.8 the six terminal spheres
 * on the header overlap.
 */
export function useL293DDriver(target = 1.8, yaw = Math.PI / 2) {
  const { scene } = useAssemblyGltf(L293D_MODEL_URL);
  return useMemo(() => {
    const { object, model, localBox } = fitPartModel(scene, { target, yaw, zUp: true });
    return { object, localBox, pinPositions: partPointsToLocal(model, HEADER_PIN_TIPS) };
  }, [scene, target, yaw]);
}

export function computeL293DTerminals(
  position: Vec3,
  pinPositions: readonly Vec3[],
  terminalIds: readonly string[] = L293D_TERMINAL_IDS,
): Record<string, Vec3> {
  return offsetTerminals(position, pinPositions, terminalIds);
}

/** Fans the six labels out along the header so adjacent pins stay readable. */
export function computeL293DLabelOffsets(
  terminalIds: readonly string[] = L293D_TERMINAL_IDS,
): Record<string, Vec3> {
  const mid = (terminalIds.length - 1) / 2;
  return Object.fromEntries(
    terminalIds.map((id, i) => [id, [-0.35, 0.55 + (i % 2) * 0.32, (mid - i) * 0.24] as Vec3]),
  );
}

preloadAssemblyGltf(L293D_MODEL_URL);
