'use client';

import { useAssemblyGltf, preloadAssemblyGltf } from '@/features/diy/shared/assembly/three/assemblyGltf';
import { useMemo } from 'react';
import * as THREE from 'three';
import type { Vec3 } from '../types';

export const SERVO_MODEL_URL = '/models/common/Servo Motor MG90.glb';

export const SERVO_TERMINAL_IDS = ['servo-signal', 'servo-vcc', 'servo-gnd'] as const;

export function extractServoPinPositions(
  object: THREE.Object3D,
  localBox: THREE.Box3,
): Vec3[] {
  const size = localBox.getSize(new THREE.Vector3());
  const bodyVolume = size.x * size.y * size.z;
  const candidates: THREE.Vector3[] = [];

  object.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh) return;
    const meshBox = new THREE.Box3().setFromObject(mesh);
    const meshSize = meshBox.getSize(new THREE.Vector3());
    const volume = meshSize.x * meshSize.y * meshSize.z;
    if (volume > bodyVolume * 0.06) return;
    const center = meshBox.getCenter(new THREE.Vector3());
    const centerX = (localBox.max.x + localBox.min.x) / 2;
    if (Math.abs(center.x - centerX) < size.x * 0.2) return;
    candidates.push(center);
  });

  if (candidates.length < 3) return [];
  candidates.sort((a, b) => b.y - a.y);
  return candidates.slice(0, 3).map((p) => [p.x, p.y, p.z] as Vec3);
}

export function useServoMotor(target = 2.0, modelUrl = SERVO_MODEL_URL) {
  const { scene } = useAssemblyGltf(modelUrl);
  return useMemo(() => {
    const clone = scene.clone(true);
    const box = new THREE.Box3().setFromObject(clone);
    clone.scale.setScalar(target / Math.max(...box.getSize(new THREE.Vector3()).toArray()));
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
    return {
      object: clone,
      localBox,
      pinPositions: extractServoPinPositions(clone, localBox),
    };
  }, [scene, target]);
}

export function computeServoTerminals(
  localBox: THREE.Box3,
  position: Vec3,
  pinPositions?: Vec3[],
  terminalIds: readonly [string, string, string] = SERVO_TERMINAL_IDS,
): Record<string, Vec3> {
  const toWorld = (local: Vec3): Vec3 => [
    position[0] + local[0],
    position[1] + local[1],
    position[2] + local[2],
  ];

  if (pinPositions?.length === 3) {
    const terms: Record<string, Vec3> = {};
    terminalIds.forEach((id, i) => {
      terms[id] = toWorld(pinPositions[i]!);
    });
    return terms;
  }

  const h = localBox.max.y - localBox.min.y;
  const step = h * 0.18;
  const px = localBox.min.x - 0.08;
  const pz = (localBox.max.z + localBox.min.z) / 2;
  const topY = localBox.min.y + h * 0.72;

  return {
    [terminalIds[0]]: toWorld([px, topY, pz]),
    [terminalIds[1]]: toWorld([px, topY - step, pz]),
    [terminalIds[2]]: toWorld([px, topY - step * 2, pz]),
  };
}

/**
 * MG90 connector in the model's own frame at size 1.35: on the +X face near the +Z end,
 * signal above VCC above GND. The model is one merged mesh, so `extractServoPinPositions`
 * finds nothing and the `computeServoTerminals` fallback lands on the wrong (−X) face.
 * A servo left of the Uno faces this connector at the board.
 */
const MG90_CONNECTOR = { size: 1.35, x: 0.599, z: 0.474, y: [0.3, 0.255, 0.21] } as const;

export function computeServoConnectorTerminals(
  target: number,
  position: Vec3,
  terminalIds: readonly [string, string, string] = SERVO_TERMINAL_IDS,
): Record<string, Vec3> {
  const k = target / MG90_CONNECTOR.size;
  return Object.fromEntries(
    terminalIds.map((id, i) => [
      id,
      [
        position[0] + MG90_CONNECTOR.x * k,
        position[1] + MG90_CONNECTOR.y[i]! * k,
        position[2] + MG90_CONNECTOR.z * k,
      ] as Vec3,
    ]),
  );
}

export function computeServoLabelOffsets(
  terminalIds: readonly [string, string, string] = SERVO_TERMINAL_IDS,
): Record<string, Vec3> {
  const offsets: Vec3[] = [
    [0.7, 0.6, 0],
    [0.7, 0.3, 0],
    [0.7, 0.0, 0],
  ];
  return Object.fromEntries(terminalIds.map((id, i) => [id, offsets[i]!]));
}

preloadAssemblyGltf(SERVO_MODEL_URL);
