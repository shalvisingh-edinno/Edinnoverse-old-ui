'use client';

import { useAssemblyGltf, preloadAssemblyGltf } from '@/features/diy/shared/assembly/three/assemblyGltf';
import { useMemo } from 'react';
import * as THREE from 'three';
import type { Vec3 } from '../types';

export const RAIN_SENSOR_MODEL_URL =
  '/models/common/rain-drop-sensor-module.glb';

/** Hotspot order used by labs: VCC → GND → AO (DO is unused). */
export const RAIN_TERMINAL_IDS = ['rain-vcc', 'rain-gnd', 'rain-ao'] as const;

/**
 * PCB silk on the Arduino header is left→right: AO, DO, GND, VCC.
 * We skip DO and expose only the three wired terminals.
 */
const SILK_ORDER = ['AO', 'DO', 'GND', 'VCC'] as const;

/** Fallback when mesh pin tips cannot be detected — Arduino header on −X face. */
const RAIN_PIN_FALLBACK: Vec3[] = [
  [-0.58, 0.04, 0.28], // VCC
  [-0.58, 0.04, 0.08], // GND
  [-0.58, 0.04, -0.32], // AO
];

function clusterPinTipsAlongZ(tips: THREE.Vector3[], count: number): THREE.Vector3[] {
  if (tips.length < count) return [];
  const zMin = Math.min(...tips.map((p) => p.z));
  const zMax = Math.max(...tips.map((p) => p.z));
  if (Math.abs(zMax - zMin) < 1e-4) return [];
  const pins: THREE.Vector3[] = [];
  for (let i = 0; i < count; i++) {
    const targetZ = zMin + ((zMax - zMin) * (i + 0.5)) / count;
    const nearby = tips
      .slice()
      .sort((a, b) => Math.abs(a.z - targetZ) - Math.abs(b.z - targetZ))
      .slice(0, Math.max(6, Math.floor(tips.length / (count * 2))));
    const cx = nearby.reduce((sum, p) => sum + p.x, 0) / nearby.length;
    const cy = nearby.reduce((sum, p) => sum + p.y, 0) / nearby.length;
    const cz = nearby.reduce((sum, p) => sum + p.z, 0) / nearby.length;
    pins.push(new THREE.Vector3(cx, cy, cz));
  }
  return pins.sort((a, b) => a.z - b.z);
}

function collectTipsOnFace(
  object: THREE.Object3D,
  localBox: THREE.Box3,
  face: 'minX' | 'maxX',
): THREE.Vector3[] {
  const size = localBox.getSize(new THREE.Vector3());
  const tips: THREE.Vector3[] = [];
  const band = size.x * 0.22;
  const pinFaceMinX = face === 'maxX' ? localBox.max.x - band : localBox.min.x;
  const pinFaceMaxX = face === 'maxX' ? localBox.max.x : localBox.min.x + band;
  // Arduino header pins sit near the board underside / mid height — exclude tall body tops.
  const maxTipY = localBox.min.y + size.y * 0.45;
  const minTipY = localBox.min.y - size.y * 0.05;
  const v = new THREE.Vector3();
  object.updateMatrixWorld(true);
  object.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh || !mesh.geometry) return;
    const attr = mesh.geometry.getAttribute('position');
    if (!attr) return;
    for (let i = 0; i < attr.count; i++) {
      v.fromBufferAttribute(attr as THREE.BufferAttribute, i);
      v.applyMatrix4(mesh.matrixWorld);
      if (v.x >= pinFaceMinX && v.x <= pinFaceMaxX && v.y >= minTipY && v.y <= maxTipY) {
        tips.push(v.clone());
      }
    }
  });
  return tips;
}

function zSpan(pins: THREE.Vector3[]): number {
  if (pins.length < 2) return 0;
  return Math.max(...pins.map((p) => p.z)) - Math.min(...pins.map((p) => p.z));
}

/**
 * Map 4 silk pins (AO, DO, GND, VCC) → [VCC, GND, AO] hotspot locals.
 * `flipZ` reverses which end of the header is AO vs VCC.
 */
function mapSilkPinsToTerminals(four: THREE.Vector3[], flipZ: boolean): Vec3[] {
  const ordered = flipZ ? [...four].reverse() : four;
  // ordered matches silk L→R: AO, DO, GND, VCC
  const byName: Record<(typeof SILK_ORDER)[number], THREE.Vector3> = {
    AO: ordered[0]!,
    DO: ordered[1]!,
    GND: ordered[2]!,
    VCC: ordered[3]!,
  };
  return [byName.VCC, byName.GND, byName.AO].map((p) => [p.x, p.y, p.z] as Vec3);
}

/** Place AO / DO / GND / VCC evenly on one board face (Arduino header). */
function geometricSilkPins(localBox: THREE.Box3, face: 'minX' | 'maxX'): THREE.Vector3[] {
  const size = localBox.getSize(new THREE.Vector3());
  const x = face === 'minX' ? localBox.min.x - 0.05 : localBox.max.x + 0.05;
  const y = localBox.min.y + Math.max(0.03, size.y * 0.12);
  const z0 = localBox.min.z + size.z * 0.16;
  const z1 = localBox.max.z - size.z * 0.16;
  const zAt = (t: number) => z0 + (z1 - z0) * t;
  // Looking at −X face from outside: viewer L→R ≈ +Z → −Z → silk AO…VCC
  // Looking at +X face from outside: viewer L→R ≈ −Z → +Z → silk AO…VCC
  const ts = face === 'minX' ? [1, 2 / 3, 1 / 3, 0] : [0, 1 / 3, 2 / 3, 1];
  return ts.map((t) => new THREE.Vector3(x, y, zAt(t)));
}

export function extractRainPinPositions(
  object: THREE.Object3D,
  localBox: THREE.Box3,
): Vec3[] {
  // Prefer the face whose pin tips span farther along Z (4-pin Arduino header vs 2-wire plate).
  const faces: Array<'minX' | 'maxX'> = ['minX', 'maxX'];
  let bestFace: 'minX' | 'maxX' = 'minX';
  let bestSpan = -1;

  for (const face of faces) {
    const tips = collectTipsOnFace(object, localBox, face);
    const four = clusterPinTipsAlongZ(tips, 4);
    const three = four.length >= 4 ? four : clusterPinTipsAlongZ(tips, 3);
    const span = zSpan(three);
    if (span > bestSpan) {
      bestSpan = span;
      bestFace = face;
    }
  }

  // Always snap to silk geometry on the chosen face so labels hit AO / GND / VCC (skip DO).
  return mapSilkPinsToTerminals(geometricSilkPins(localBox, bestFace), false);
}

export function useRainSensor(target = 2.1, modelUrl = RAIN_SENSOR_MODEL_URL) {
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
      pinPositions: extractRainPinPositions(clone, localBox),
    };
  }, [scene, target]);
}

export function computeRainTerminals(
  localBox: THREE.Box3,
  position: Vec3,
  pinPositions?: Vec3[],
  terminalIds: readonly [string, string, string] = RAIN_TERMINAL_IDS,
): Record<string, Vec3> {
  const toWorld = (local: Vec3): Vec3 => [
    position[0] + local[0],
    position[1] + local[1],
    position[2] + local[2],
  ];
  const nudgeOut = (local: Vec3): Vec3 => {
    const sign = local[0] >= 0 ? 1 : -1;
    return [local[0] + sign * 0.04, local[1], local[2]];
  };
  const locals =
    pinPositions && pinPositions.length >= 3
      ? pinPositions
      : mapSilkPinsToTerminals(geometricSilkPins(localBox, 'minX'), false);
  const terms: Record<string, Vec3> = {};
  terminalIds.forEach((id, i) => {
    terms[id] = toWorld(nudgeOut(locals[i] ?? RAIN_PIN_FALLBACK[i]!));
  });
  return terms;
}

/**
 * Class 6/7 style fan: keep Rain VCC / GND / AO from stacking in the camera view.
 * Large Y + Z spread, labels pushed clear of the module body.
 */
export function computeRainLabelOffsets(
  terminalIds: readonly [string, string, string] = RAIN_TERMINAL_IDS,
  /** Labels fan outward from the Arduino-header face (−X by default). */
  outwardSign: 1 | -1 = -1,
): Record<string, Vec3> {
  const s = outwardSign;
  // Order matches RAIN_TERMINAL_IDS: VCC, GND, AO
  const offsets: Vec3[] = [
    [s * 1.45, 1.75, 0.55], // VCC — high + outer Z
    [s * 1.7, 1.05, 0.0], // GND — mid height, furthest out
    [s * 1.45, 0.4, -0.55], // AO — low + opposite Z
  ];
  return Object.fromEntries(terminalIds.map((id, i) => [id, offsets[i]!]));
}

/** Fan labels away from the detected Arduino-header face using local pin tips. */
export function computeRainLabelOffsetsFromPins(
  pinPositions: Vec3[],
  terminalIds: readonly [string, string, string] = RAIN_TERMINAL_IDS,
): Record<string, Vec3> {
  if (pinPositions.length < 3) return computeRainLabelOffsets(terminalIds);
  const avgX = (pinPositions[0]![0] + pinPositions[1]![0] + pinPositions[2]![0]) / 3;
  const outward: 1 | -1 = avgX >= 0 ? 1 : -1;
  const base = computeRainLabelOffsets(terminalIds, outward);
  // Anchor each label’s Z to its pin so leaders stay separated along the header.
  const zSpread = [0.35, 0, -0.35];
  const yFan = [1.75, 1.05, 0.4];
  const xFan = [1.45, 1.7, 1.45];
  const out: Record<string, Vec3> = {};
  terminalIds.forEach((id, i) => {
    const pin = pinPositions[i]!;
    const b = base[id] ?? [outward * xFan[i]!, yFan[i]!, zSpread[i]!];
    out[id] = [
      outward * Math.max(Math.abs(b[0]), xFan[i]!),
      yFan[i]!,
      pin[2] + zSpread[i]!,
    ];
  });
  return out;
}

preloadAssemblyGltf(RAIN_SENSOR_MODEL_URL);
