'use client';

import { useAssemblyGltf, preloadAssemblyGltf } from '@/features/diy/shared/assembly/three/assemblyGltf';
import { useMemo } from 'react';
import * as THREE from 'three';
import type { Vec3 } from '../types';

export const DHT_MODEL_URL = '/models/common/DHT  Sensor.glb';

/** Hotspot order used by labs: VCC → GND → Data. */
export const DHT_TERMINAL_IDS = ['dht-vcc', 'dht-gnd', 'dht-data'] as const;

function clusterAlongAxis(tips: THREE.Vector3[], count: number, axis: 'x' | 'z'): THREE.Vector3[] {
  if (tips.length < count) return [];
  const vals = tips.map((p) => (axis === 'x' ? p.x : p.z));
  const min = Math.min(...vals);
  const max = Math.max(...vals);
  if (Math.abs(max - min) < 1e-4) return [];
  const pins: THREE.Vector3[] = [];
  for (let i = 0; i < count; i++) {
    const target = min + ((max - min) * (i + 0.5)) / count;
    const nearby = tips
      .slice()
      .sort((a, b) => {
        const da = Math.abs((axis === 'x' ? a.x : a.z) - target);
        const db = Math.abs((axis === 'x' ? b.x : b.z) - target);
        return da - db;
      })
      .slice(0, Math.max(6, Math.floor(tips.length / (count * 2))));
    pins.push(
      new THREE.Vector3(
        nearby.reduce((s, p) => s + p.x, 0) / nearby.length,
        nearby.reduce((s, p) => s + p.y, 0) / nearby.length,
        nearby.reduce((s, p) => s + p.z, 0) / nearby.length,
      ),
    );
  }
  return pins.sort((a, b) => (axis === 'x' ? a.x - b.x : a.z - b.z));
}

/** Silk L→R on the header: VCC, DATA, GND → terminal order VCC, GND, DATA. */
function mapSilkToTerminals(three: THREE.Vector3[]): Vec3[] {
  const [vcc, data, gnd] = three;
  return [
    [vcc!.x, vcc!.y, vcc!.z],
    [gnd!.x, gnd!.y, gnd!.z],
    [data!.x, data!.y, data!.z],
  ];
}

/**
 * Prefer small/tall meshes near the top of the module (the three upright header pins).
 */
function extractFromPinMeshes(object: THREE.Object3D, localBox: THREE.Box3): Vec3[] {
  const size = localBox.getSize(new THREE.Vector3());
  const bodyVolume = Math.max(size.x * size.y * size.z, 1e-6);
  const candidates: THREE.Vector3[] = [];

  object.updateMatrixWorld(true);
  object.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh || !mesh.geometry) return;
    const meshBox = new THREE.Box3().setFromObject(mesh);
    const meshSize = meshBox.getSize(new THREE.Vector3());
    const volume = meshSize.x * meshSize.y * meshSize.z;
    if (volume <= 0 || volume > bodyVolume * 0.04) return;

    const center = meshBox.getCenter(new THREE.Vector3());
    // Header sits on the top of the grey faceplate.
    if (center.y < localBox.max.y - size.y * 0.35) return;

    const footprint = Math.max(meshSize.x, meshSize.z);
    const tall = meshSize.y >= footprint * 0.8 || meshBox.max.y >= localBox.max.y - size.y * 0.08;
    if (!tall) return;

    candidates.push(new THREE.Vector3(center.x, meshBox.max.y, center.z));
  });

  if (candidates.length < 3) return [];

  const spanX = Math.max(...candidates.map((p) => p.x)) - Math.min(...candidates.map((p) => p.x));
  const spanZ = Math.max(...candidates.map((p) => p.z)) - Math.min(...candidates.map((p) => p.z));
  const axis: 'x' | 'z' = spanX >= spanZ ? 'x' : 'z';
  const three = clusterAlongAxis(candidates, 3, axis);
  return three.length >= 3 ? mapSilkToTerminals(three) : [];
}

/**
 * DHT11 breakout pins stick up from the top edge (Engine Overheat / upright placement).
 * Typical 3-pin silk left→right facing the grille: VCC, DATA, GND.
 */
export function extractDHTPinPositions(
  object: THREE.Object3D,
  localBox: THREE.Box3,
): Vec3[] {
  const fromMeshes = extractFromPinMeshes(object, localBox);
  if (fromMeshes.length >= 3) return fromMeshes;

  const size = localBox.getSize(new THREE.Vector3());
  // Only the very top of the model — avoid blue-grille side geometry.
  const yCut = localBox.max.y - size.y * 0.1;
  const tips: THREE.Vector3[] = [];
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
      if (v.y >= yCut) tips.push(v.clone());
    }
  });

  if (tips.length < 12) return [];

  const spanX = Math.max(...tips.map((p) => p.x)) - Math.min(...tips.map((p) => p.x));
  const spanZ = Math.max(...tips.map((p) => p.z)) - Math.min(...tips.map((p) => p.z));
  const axis: 'x' | 'z' = spanX >= spanZ ? 'x' : 'z';
  const three = clusterAlongAxis(tips, 3, axis);
  if (three.length < 3) return [];

  // Keep tips near the topmost ridge (reject mid-body false clusters).
  const avgY = three.reduce((s, p) => s + p.y, 0) / three.length;
  if (avgY < localBox.max.y - size.y * 0.18) return [];

  return mapSilkToTerminals(three);
}

/**
 * Geometric fallback: three upright pins centered on the TOP face of the module
 * (not the left side — that was misaligned for the upright Engine Overheat placement).
 */
function geometricTopPins(localBox: THREE.Box3): Vec3[] {
  const size = localBox.getSize(new THREE.Vector3());
  const y = localBox.max.y + 0.05;
  const spanAlongX = size.x >= size.z;

  if (spanAlongX) {
    const z = localBox.min.z + size.z * 0.52;
    const x0 = localBox.min.x + size.x * 0.28;
    const x1 = localBox.max.x - size.x * 0.28;
    const xAt = (t: number) => x0 + (x1 - x0) * t;
    // silk L→R (+X): VCC, DATA, GND
    const vcc: Vec3 = [xAt(0), y, z];
    const data: Vec3 = [xAt(0.5), y, z];
    const gnd: Vec3 = [xAt(1), y, z];
    return [vcc, gnd, data];
  }

  const x = localBox.min.x + size.x * 0.52;
  const z0 = localBox.min.z + size.z * 0.28;
  const z1 = localBox.max.z - size.z * 0.28;
  const zAt = (t: number) => z0 + (z1 - z0) * t;
  // silk L→R (+Z): VCC, DATA, GND
  const vcc: Vec3 = [x, y, zAt(0)];
  const data: Vec3 = [x, y, zAt(0.5)];
  const gnd: Vec3 = [x, y, zAt(1)];
  return [vcc, gnd, data];
}

export function useDHT(target = 2.0, modelUrl = DHT_MODEL_URL) {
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
      pinPositions: extractDHTPinPositions(clone, localBox),
    };
  }, [scene, target]);
}

/**
 * Place VCC / GND / Data on the three upright header pins (default upright model).
 * Pass `pinPositions` from `useDHT()` when available.
 */
export function computeDHTTerminals(
  localBox: THREE.Box3,
  position: Vec3,
  pinPositions?: Vec3[],
  terminalIds: readonly [string, string, string] = DHT_TERMINAL_IDS,
): Record<string, Vec3> {
  const toWorld = (local: Vec3): Vec3 => [
    position[0] + local[0],
    position[1] + local[1],
    position[2] + local[2],
  ];
  const locals =
    pinPositions && pinPositions.length >= 3 ? pinPositions : geometricTopPins(localBox);
  const terms: Record<string, Vec3> = {};
  terminalIds.forEach((id, i) => {
    const p = locals[i]!;
    // Sit just above the pin tip so the hotspot reads on the metal.
    terms[id] = toWorld([p[0], p[1] + 0.04, p[2]]);
  });
  return terms;
}

/**
 * Fan DHT labels clear of each other (rain-sensor style).
 * Tight top-header pins need large Y + lateral spread so HTML badges don't stack.
 * Order: VCC, GND, Data.
 */
export function computeDHTLabelOffsets(
  terminalIds: readonly [string, string, string] = DHT_TERMINAL_IDS,
): Record<string, Vec3> {
  const offsets: Vec3[] = [
    [-0.95, 1.85, -0.7], // VCC — high, outer −Z
    [-1.25, 1.15, 0], // GND — mid, furthest out
    [-0.95, 0.45, 0.7], // Data — low, outer +Z
  ];
  return Object.fromEntries(terminalIds.map((id, i) => [id, offsets[i]!]));
}

/** Anchor label offset to each pin so leaders stay separated along the header. */
export function computeDHTLabelOffsetsFromPins(
  pinPositions: Vec3[],
  terminalIds: readonly [string, string, string] = DHT_TERMINAL_IDS,
): Record<string, Vec3> {
  if (pinPositions.length < 3) return computeDHTLabelOffsets(terminalIds);
  const spanX =
    Math.max(...pinPositions.map((p) => p[0])) - Math.min(...pinPositions.map((p) => p[0]));
  const spanZ =
    Math.max(...pinPositions.map((p) => p[2])) - Math.min(...pinPositions.map((p) => p[2]));
  const alongX = spanX >= spanZ;
  const mid = pinPositions[1]!;
  // Minimum screen separation — pin spacing alone is too tight for HTML badges.
  const yFan = [1.85, 1.15, 0.45];
  const sideFan = [-0.75, 0, 0.75];
  const outFan = [-1.05, -1.35, -1.05];
  const out: Record<string, Vec3> = {};
  terminalIds.forEach((id, i) => {
    const pin = pinPositions[i]!;
    if (alongX) {
      const along = (pin[0] - mid[0]) * 2.2 + sideFan[i]!;
      out[id] = [along, yFan[i]!, outFan[i]!];
    } else {
      const along = (pin[2] - mid[2]) * 2.2 + sideFan[i]!;
      out[id] = [outFan[i]!, yFan[i]!, along];
    }
  });
  return out;
}

preloadAssemblyGltf(DHT_MODEL_URL);
