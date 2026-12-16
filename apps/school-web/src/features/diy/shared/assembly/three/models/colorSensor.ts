'use client';

import { useAssemblyGltf, preloadAssemblyGltf } from '@/features/diy/shared/assembly/three/assemblyGltf';
import { useMemo } from 'react';
import * as THREE from 'three';
import type { Vec3 } from '../types';

export const COLOR_SENSOR_MODEL_URL = '/models/common/color-sensor-tcs3200.glb';

/**
 * TCS3200 wiring used by Color Sorting Machine (7 of 8+ header pins).
 * Physical module has two rows of pins on the −X edge; we use 4 top + 3 bottom.
 */
export const COLOR_SENSOR_TERMINAL_IDS = [
  'color-vcc',
  'color-gnd',
  'color-out',
  'color-s0',
  'color-s1',
  'color-s2',
  'color-s3',
] as const;

/**
 * Extract pin-tip positions from the −X edge of the PCB.
 * The TCS3200 GLB has metal pins protruding from the left (−X) side; the header
 * housing sits on the right (+X) side.  Vertices on the −X edge cluster into
 * two Y bands (top / bottom rows) and multiple Z clusters (individual pins).
 *
 * Returns: [top_pins…, bottom_pins…] sorted −Z → +Z within each row.
 */
export function extractColorSensorPinPositions(
  object: THREE.Object3D,
  _localBox: THREE.Box3,
): Vec3[] {
  const worldBox = new THREE.Box3().setFromObject(object);
  const minX = worldBox.min.x;
  const yMid = (worldBox.min.y + worldBox.max.y) / 2;

  const v = new THREE.Vector3();
  const leftVerts: THREE.Vector3[] = [];

  object.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh) return;
    const posAttr = mesh.geometry?.getAttribute('position');
    if (!posAttr) return;
    mesh.updateWorldMatrix(true, false);
    for (let i = 0; i < posAttr.count; i++) {
      v.fromBufferAttribute(posAttr as THREE.BufferAttribute, i);
      v.applyMatrix4(mesh.matrixWorld);
      if (v.x < minX + 0.06) leftVerts.push(v.clone());
    }
  });

  if (leftVerts.length < 8) return [];

  const topVerts = leftVerts.filter((p) => p.y > yMid);
  const botVerts = leftVerts.filter((p) => p.y <= yMid);

  function clusterZ(verts: THREE.Vector3[]): Vec3[] {
    if (!verts.length) return [];
    const sorted = [...verts].sort((a, b) => a.z - b.z);
    const groups: THREE.Vector3[][] = [];
    let cur = [sorted[0]!];
    for (let i = 1; i < sorted.length; i++) {
      if (sorted[i]!.z - sorted[i - 1]!.z > 0.06) {
        groups.push(cur);
        cur = [sorted[i]!];
      } else {
        cur.push(sorted[i]!);
      }
    }
    groups.push(cur);

    return groups.map((g) => {
      const cx = g.reduce((s, p) => s + p.x, 0) / g.length;
      const cy = g.reduce((s, p) => s + p.y, 0) / g.length;
      const cz = g.reduce((s, p) => s + p.z, 0) / g.length;
      return [cx, cy, cz] as Vec3;
    });
  }

  return [...clusterZ(topVerts), ...clusterZ(botVerts)];
}

export function useColorSensor(target = 1.8, modelUrl = COLOR_SENSOR_MODEL_URL) {
  const { scene } = useAssemblyGltf(modelUrl);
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
      pinPositions: extractColorSensorPinPositions(clone, localBox),
    };
  }, [scene, target, modelUrl]);
}

/**
 * Map 7 circuit terminals onto the pin rows:
 *   Top row  (−Z→+Z, up to 5 pins): S0, S1, S2, S3  (first four)
 *   Bot row  (−Z→+Z, up to 5 pins): VCC, GND, OUT    (first three)
 */
export function computeColorSensorTerminals(
  localBox: THREE.Box3,
  position: Vec3,
  pinPositions?: Vec3[],
  terminalIds: readonly string[] = COLOR_SENSOR_TERMINAL_IDS,
): Record<string, Vec3> {
  const toWorld = (local: Vec3): Vec3 => [
    position[0] + local[0],
    position[1] + local[1],
    position[2] + local[2],
  ];

  if (pinPositions && pinPositions.length >= 7) {
    // Split into top and bottom rows by Y.
    const yMid = (Math.min(...pinPositions.map((p) => p[1])) + Math.max(...pinPositions.map((p) => p[1]))) / 2;
    const top = pinPositions.filter((p) => p[1] > yMid).sort((a, b) => a[2] - b[2]);
    const bot = pinPositions.filter((p) => p[1] <= yMid).sort((a, b) => a[2] - b[2]);

    const map: [string, Vec3 | undefined][] = [
      ['color-s0', top[0]],
      ['color-s1', top[1]],
      ['color-s2', top[2]],
      ['color-s3', top[3]],
      ['color-vcc', bot[0]],
      ['color-gnd', bot[1]],
      ['color-out', bot[2]],
    ];

    const terms: Record<string, Vec3> = {};
    for (const [id, pin] of map) {
      if (pin && terminalIds.includes(id as (typeof COLOR_SENSOR_TERMINAL_IDS)[number])) {
        terms[id] = toWorld(pin);
      }
    }
    return terms;
  }

  // Geometric fallback: pins on −X face.
  const pinX = position[0] + localBox.min.x + 0.02;
  const yTop = position[1] + localBox.min.y + (localBox.max.y - localBox.min.y) * 0.88;
  const yBot = position[1] + localBox.min.y + (localBox.max.y - localBox.min.y) * 0.14;
  const z0 = position[2] + localBox.min.z + (localBox.max.z - localBox.min.z) * 0.2;
  const z1 = position[2] + localBox.max.z - (localBox.max.z - localBox.min.z) * 0.2;
  const zAt = (i: number, n: number) => z0 + ((z1 - z0) * i) / Math.max(n - 1, 1);

  return {
    'color-s0': [pinX, yTop, zAt(0, 4)],
    'color-s1': [pinX, yTop, zAt(1, 4)],
    'color-s2': [pinX, yTop, zAt(2, 4)],
    'color-s3': [pinX, yTop, zAt(3, 4)],
    'color-vcc': [pinX, yBot, zAt(0, 3)],
    'color-gnd': [pinX, yBot, zAt(1, 3)],
    'color-out': [pinX, yBot, zAt(2, 3)],
  };
}

export function computeColorSensorLabelOffsets(
  terminalIds: readonly string[] = COLOR_SENSOR_TERMINAL_IDS,
): Record<string, Vec3> {
  // Labels fan out from the −X pin side (left of the board).
  const byId: Record<string, Vec3> = {
    'color-s0': [-0.85, 0.55, -0.55],
    'color-s1': [-1.05, 0.75, -0.2],
    'color-s2': [-1.05, 0.75, 0.2],
    'color-s3': [-0.85, 0.55, 0.55],
    'color-vcc': [-0.85, -0.15, -0.55],
    'color-gnd': [-1.05, -0.35, -0.15],
    'color-out': [-1.05, -0.35, 0.25],
  };
  const offsets: Record<string, Vec3> = {};
  terminalIds.forEach((id, i) => {
    offsets[id] = byId[id] ?? [-0.9, 1.0 - i * 0.15, 0];
  });
  return offsets;
}

preloadAssemblyGltf(COLOR_SENSOR_MODEL_URL);
