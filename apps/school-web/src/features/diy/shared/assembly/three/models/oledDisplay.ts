'use client';

import { useAssemblyGltf, preloadAssemblyGltf } from '@/features/diy/shared/assembly/three/assemblyGltf';
import { useMemo } from 'react';
import * as THREE from 'three';
import type { Vec3 } from '../types';

export const OLED_MODEL_URL = '/models/common/OLED display.glb';

/** Left→right along header: GND, VCC, SCL, SDA */
export const OLED_TERMINAL_IDS = ['oled-gnd', 'oled-vcc', 'oled-scl', 'oled-sda'] as const;

export function extractOLEDPinPositions(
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
    if (volume > bodyVolume * 0.05) return;

    const center = meshBox.getCenter(new THREE.Vector3());
    const distFromTop = localBox.max.y - center.y;
    if (distFromTop < -size.y * 0.12 || distFromTop > size.y * 0.4) return;
    candidates.push(center);
  });

  if (candidates.length < 4) return [];

  const topY = Math.max(...candidates.map((p) => p.y));
  return candidates
    .filter((p) => Math.abs(p.y - topY) < size.y * 0.18)
    .sort((a, b) => a.x - b.x)
    .slice(0, 4)
    .map((p) => [p.x, p.y, p.z] as Vec3);
}

export function useOLED(target = 1.6, modelUrl: string = OLED_MODEL_URL) {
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
      if (!mm.isMesh || !mm.material) return;
      mm.castShadow = true;
      mm.receiveShadow = true;
      mm.frustumCulled = false;
      // Clone materials so assembly lighting never mutates the shared GLB cache.
      const mats = Array.isArray(mm.material) ? mm.material : [mm.material];
      const next = mats.map((mat) => {
        const src = mat as THREE.MeshStandardMaterial;
        const cloned = src.clone();
        if (cloned.map) {
          cloned.map.colorSpace = THREE.SRGBColorSpace;
          cloned.map.needsUpdate = true;
        }
        if (cloned.emissiveMap) {
          cloned.emissiveMap.colorSpace = THREE.SRGBColorSpace;
          cloned.emissiveMap.needsUpdate = true;
        }
        // Specular / high metalness washes the OLED PCB + bezel to flat black under ACES.
        if ('metalness' in cloned) {
          cloned.metalness = Math.min(cloned.metalness ?? 0, 0.08);
          cloned.roughness = Math.max(cloned.roughness ?? 0.5, 0.4);
        }
        cloned.needsUpdate = true;
        return cloned;
      });
      mm.material = next.length === 1 ? next[0]! : next;
    });
    const localBox = new THREE.Box3().setFromObject(clone);
    return {
      object: clone,
      localBox,
      pinPositions: extractOLEDPinPositions(clone, localBox),
    };
  }, [scene, target]);
}

export function computeOLEDTerminals(
  localBox: THREE.Box3,
  position: Vec3,
  pinPositions?: Vec3[],
  terminalIds: readonly [string, string, string, string] = OLED_TERMINAL_IDS,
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

  const halfW = (localBox.max.x - localBox.min.x) * 0.5;
  const pinStep = halfW * 0.45;
  const pinY = localBox.max.y + 0.02;
  const pinZ = (localBox.max.z + localBox.min.z) / 2;
  const cx = (localBox.max.x + localBox.min.x) / 2;

  return {
    [terminalIds[0]]: toWorld([cx - pinStep * 0.8, pinY, pinZ]),
    [terminalIds[1]]: toWorld([cx - pinStep * 0.3, pinY, pinZ]),
    [terminalIds[2]]: toWorld([cx + pinStep * 0.3, pinY, pinZ]),
    [terminalIds[3]]: toWorld([cx + pinStep * 0.8, pinY, pinZ]),
  };
}

/**
 * Class 6/7 style: short leader lines fanned above the header (GND/VCC/SCL/SDA).
 * Avoids sideways spaghetti and overlapping HTML labels.
 */
export function computeOLEDLabelOffsets(
  terminalIds: readonly [string, string, string, string] = OLED_TERMINAL_IDS,
): Record<string, Vec3> {
  const offsets: Vec3[] = [
    [-0.22, 0.95, 0.05],
    [-0.28, 1.35, 0.05],
    [0.28, 1.35, 0.05],
    [0.22, 0.95, 0.05],
  ];
  return Object.fromEntries(terminalIds.map((id, i) => [id, offsets[i]!]));
}

preloadAssemblyGltf(OLED_MODEL_URL);
