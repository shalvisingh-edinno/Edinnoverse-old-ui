'use client';

import { useAssemblyGltf, preloadAssemblyGltf } from '@/features/diy/shared/assembly/three/assemblyGltf';
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { Vec3 } from '../types';

export function useBuzzer(target = 0.9) {
  const { scene } = useAssemblyGltf('/models/common/Buzzer.glb');
  return useMemo(() => {
    const clone = scene.clone(true);
    const box = new THREE.Box3().setFromObject(clone);
    const size = box.getSize(new THREE.Vector3());
    clone.scale.setScalar(target / Math.max(size.x, size.y, size.z));
    const b2 = new THREE.Box3().setFromObject(clone);
    const c2 = b2.getCenter(new THREE.Vector3());
    clone.position.sub(c2);
    clone.position.y += b2.getSize(new THREE.Vector3()).y / 2;
    clone.traverse((m) => {
      const mm = m as THREE.Mesh;
      if (mm.isMesh) {
        mm.castShadow = true;
        mm.receiveShadow = true;
      }
    });
    const localBox = new THREE.Box3().setFromObject(clone);
    return { object: clone, localBox };
  }, [scene, target]);
}

export function computeBuzzerTerminals(
  localBox: THREE.Box3,
  position: Vec3,
): Record<string, Vec3> {
  const size = localBox.getSize(new THREE.Vector3());
  const pinY = position[1] + size.y * 0.8;
  const pinZ = position[2];
  const pinX = position[0] + size.x * 0.54;
  const spread = size.z * 0.15;
  return {
    'buzz-pos': [pinX + 0.05, pinY, pinZ - spread] as Vec3,
    'buzz-neg': [pinX + 0.05, pinY, pinZ + spread] as Vec3,
  };
}

/** Class 7 labs — buzzer pins on right face (+X), stacked along Z. */
export function computeBuzzerTerminalsSideMount(
  localBox: THREE.Box3,
  position: Vec3,
): Record<string, Vec3> {
  const pinX = position[0] + localBox.max.x + 0.08;
  const pinY = position[1] + (localBox.max.y - localBox.min.y) * 0.5;
  const depth = localBox.max.z - localBox.min.z;
  const step = depth * 0.2;
  const cz = position[2] + (localBox.max.z + localBox.min.z) / 2;
  return {
    'buzz-pos': [pinX, pinY, cz - step] as Vec3,
    'buzz-neg': [pinX, pinY, cz + step] as Vec3,
  };
}

export function BuzzerModel({
  buzzer,
  position,
  active = false,
}: {
  buzzer: { object: THREE.Object3D };
  position: Vec3;
  active?: boolean;
}) {
  const ref = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (!ref.current || !active) return;
    const t = clock.getElapsedTime();
    ref.current.position.y = position[1] + Math.sin(t * 18) * 0.012;
  });

  return (
    <group ref={ref} position={position}>
      <primitive object={buzzer.object} />
      {/* Dim to zero rather than unmount — see LedModel: toggling a light's
          presence changes numPointLights and recompiles every material. */}
      <pointLight color="#f9a825" intensity={active ? 1.5 : 0} distance={2.5} decay={2} />
    </group>
  );
}

preloadAssemblyGltf('/models/common/Buzzer.glb');
