'use client';

import { useAssemblyGltf, preloadAssemblyGltf } from '@/features/diy/shared/assembly/three/assemblyGltf';
import { useMemo } from 'react';
import * as THREE from 'three';
import type { Vec3 } from '../types';

export const ULTRASONIC_MODEL_URL = '/models/common/Ultrasonic Sensor.glb';

/** Left→right: VCC, Trig, Echo, GND (HC-SR04 header). */
export const ULTRASONIC_TERMINAL_IDS = [
  'sensor-vcc',
  'sensor-trig',
  'sensor-echo',
  'sensor-gnd',
] as const;

/** Alias used by Class 8 rainwater tank lab. */
export const ULTRASONIC_TERMINAL_IDS_US = [
  'us-vcc',
  'us-trig',
  'us-echo',
  'us-gnd',
] as const;

const PIN_X_RATIOS = [-0.201, -0.062, 0.062, 0.201] as const;
const PIN_Y_INSET = 0.005;
const PIN_Z_RATIO = 0.31;

function findUltrasonicPinHeaderMesh(
  object: THREE.Object3D,
  localBox: THREE.Box3,
): THREE.Mesh | null {
  const size = localBox.getSize(new THREE.Vector3());
  const bodyVolume = size.x * size.y * size.z;
  let best: THREE.Mesh | null = null;
  let bestScore = -1;

  object.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh) return;

    const meshBox = new THREE.Box3().setFromObject(mesh);
    const meshSize = meshBox.getSize(new THREE.Vector3());
    const volume = meshSize.x * meshSize.y * meshSize.z;
    if (volume > bodyVolume * 0.08 || meshSize.x < size.x * 0.2) return;

    const center = meshBox.getCenter(new THREE.Vector3());
    const distFromBottom = center.y - localBox.min.y;
    if (distFromBottom < 0 || distFromBottom > size.y * 0.35) return;

    const score =
      (meshSize.x / Math.max(meshSize.y, 0.001)) * (1 - distFromBottom / (size.y * 0.35));
    if (score > bestScore) {
      bestScore = score;
      best = mesh;
    }
  });

  return best;
}

function clusterPinTipsAlongX(tips: THREE.Vector3[], count: number): THREE.Vector3[] {
  if (tips.length < count) return [];

  const xMin = Math.min(...tips.map((p) => p.x));
  const xMax = Math.max(...tips.map((p) => p.x));
  const pins: THREE.Vector3[] = [];

  for (let i = 0; i < count; i++) {
    const targetX = xMin + ((xMax - xMin) * (i + 0.5)) / count;
    const nearby = tips
      .slice()
      .sort((a, b) => Math.abs(a.x - targetX) - Math.abs(b.x - targetX))
      .slice(0, Math.max(8, Math.floor(tips.length / (count * 2))));

    const cx = nearby.reduce((sum, p) => sum + p.x, 0) / nearby.length;
    const cy = nearby.reduce((sum, p) => sum + p.y, 0) / nearby.length;
    const cz = nearby.reduce((sum, p) => sum + p.z, 0) / nearby.length;
    pins.push(new THREE.Vector3(cx, cy, cz));
  }

  return pins;
}

export function extractUltrasonicPinPositions(
  object: THREE.Object3D,
  localBox: THREE.Box3,
): Vec3[] {
  const pinHeader = findUltrasonicPinHeaderMesh(object, localBox);
  if (!pinHeader) return [];

  const meshBox = new THREE.Box3().setFromObject(pinHeader);
  const meshSize = meshBox.getSize(new THREE.Vector3());
  const tipThreshold = meshBox.min.y + meshSize.y * 0.08;
  const posAttr = pinHeader.geometry.getAttribute('position');
  if (!posAttr) return [];

  pinHeader.updateWorldMatrix(true, false);
  const v = new THREE.Vector3();
  const tips: THREE.Vector3[] = [];

  for (let i = 0; i < posAttr.count; i++) {
    v.fromBufferAttribute(posAttr as THREE.BufferAttribute, i);
    v.applyMatrix4(pinHeader.matrixWorld);
    if (v.y <= tipThreshold) tips.push(v.clone());
  }

  return clusterPinTipsAlongX(tips, 4).map((p) => [p.x, p.y, p.z] as Vec3);
}

export function useUltrasonicSensor(target = 1.8) {
  const { scene } = useAssemblyGltf(ULTRASONIC_MODEL_URL);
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
    return {
      object: clone,
      localBox,
      pinPositions: extractUltrasonicPinPositions(clone, localBox),
    };
  }, [scene, target]);
}

/** @deprecated Prefer useUltrasonicSensor */
export const useUltrasonic = useUltrasonicSensor;

export function computeUltrasonicTerminals(
  localBox: THREE.Box3,
  position: Vec3,
  pinPositions?: Vec3[],
  terminalIds: readonly [string, string, string, string] = ULTRASONIC_TERMINAL_IDS,
): Record<string, Vec3> {
  const toWorld = (local: Vec3): Vec3 => [
    position[0] + local[0],
    position[1] + local[1],
    position[2] + local[2],
  ];

  if (pinPositions && pinPositions.length >= 4) {
    const terms: Record<string, Vec3> = {};
    terminalIds.forEach((id, i) => {
      terms[id] = toWorld(pinPositions[i]);
    });
    return terms;
  }

  const halfW = (localBox.max.x - localBox.min.x) / 2;
  const cx = (localBox.max.x + localBox.min.x) / 2;
  const pinY = localBox.min.y + PIN_Y_INSET;
  const pinZ = localBox.min.z + (localBox.max.z - localBox.min.z) * PIN_Z_RATIO;

  const terms: Record<string, Vec3> = {};
  terminalIds.forEach((id, i) => {
    terms[id] = toWorld([cx + halfW * PIN_X_RATIOS[i], pinY, pinZ]);
  });
  return terms;
}

/**
 * Class 7 Smart Infra style: fan labels left/right + forward so they clear the PCB.
 * Leader lines also use depthTest={false} so they stay visible through the body.
 */
export function computeUltrasonicLabelOffsets(
  terminalIds: readonly [string, string, string, string] = ULTRASONIC_TERMINAL_IDS,
): Record<string, Vec3> {
  // Route labels in front of the transducers (+Z) so leaders don't sit inside the PCB.
  const offsets: Vec3[] = [
    [-0.75, 1.2, 1.15],
    [-0.75, 0.75, 1.0],
    [0.75, 0.75, 1.0],
    [0.75, 1.2, 1.15],
  ];
  return Object.fromEntries(terminalIds.map((id, i) => [id, offsets[i]!]));
}

preloadAssemblyGltf(ULTRASONIC_MODEL_URL);
