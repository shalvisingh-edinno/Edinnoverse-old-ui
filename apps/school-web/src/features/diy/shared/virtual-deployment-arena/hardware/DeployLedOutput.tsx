'use client';

import { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { Vec3 } from '../types';
import type { LedVisualState } from '../arduino/ledState';
import { LED_GLB_URL, useLedGlb } from './ledModel';

export interface DeployLedOutputProps {
  position?: Vec3;
  state: LedVisualState;
  scale?: number;
  modelUrl?: string;
}

function collectEmissiveMaterials(root: THREE.Object3D): THREE.MeshStandardMaterial[] {
  const materials: THREE.MeshStandardMaterial[] = [];

  root.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh) return;

    const apply = (mat: THREE.Material) => {
      if (
        mat instanceof THREE.MeshStandardMaterial ||
        mat instanceof THREE.MeshPhysicalMaterial
      ) {
        const cloned = mat.clone();
        mesh.material = cloned;
        materials.push(cloned);
      }
    };

    if (Array.isArray(mesh.material)) {
      mesh.material = mesh.material.map((mat) => {
        if (
          mat instanceof THREE.MeshStandardMaterial ||
          mat instanceof THREE.MeshPhysicalMaterial
        ) {
          const cloned = mat.clone();
          materials.push(cloned);
          return cloned;
        }
        return mat;
      });
    } else {
      apply(mesh.material);
    }
  });

  return materials;
}

/**
 * Renders `public/models/common/led.glb` with Arduino-driven ON/OFF glow.
 */
export function DeployLedOutput({
  position = [0, 0, 0],
  state,
  scale = 0.8,
  modelUrl = LED_GLB_URL,
}: DeployLedOutputProps) {
  const { object, height } = useLedGlb(scale, modelUrl);
  const glowRadius = 0.2 * (scale / 0.8);
  const haloRadius = 0.38 * (scale / 0.8);
  const bulbY = height * 0.55;
  const lightRef = useRef<THREE.PointLight>(null);
  const glowRef = useRef<THREE.Mesh>(null);
  const haloRef = useRef<THREE.Mesh>(null);
  const materialsRef = useRef<THREE.MeshStandardMaterial[]>([]);
  const stateRef = useRef<LedVisualState>(state);

  stateRef.current = state;

  useEffect(() => {
    materialsRef.current = collectEmissiveMaterials(object);
  }, [object]);

  useFrame(({ clock }) => {
    const isOn = stateRef.current === 'on';
    const t = clock.getElapsedTime();
    const blinkOn = isOn && Math.sin(t * 14) > 0;

    const intensity = blinkOn ? 3.2 : 0;
    const emissiveIntensity = blinkOn ? 5.4 : 0;

    if (lightRef.current) {
      lightRef.current.intensity = intensity;
      lightRef.current.distance = isOn ? 5 + scale * 2.5 : 0.01;
    }
    if (glowRef.current) {
      glowRef.current.visible = blinkOn;
      const mat = glowRef.current.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity = emissiveIntensity;
      mat.opacity = blinkOn ? 0.98 : 0;
    }
    if (haloRef.current) {
      haloRef.current.visible = blinkOn;
      const mat = haloRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = blinkOn ? 0.28 : 0;
    }

    for (const mat of materialsRef.current) {
      if (blinkOn) {
        mat.emissive.set('#ff3300');
        mat.emissiveIntensity = emissiveIntensity * 0.65;
        mat.color.set('#ff5722');
      } else {
        mat.emissive.set('#000000');
        mat.emissiveIntensity = 0;
        mat.color.set('#8b2525');
      }
    }
  });

  return (
    <group position={position}>
      <primitive object={object} />
      <pointLight
        ref={lightRef}
        position={[0, bulbY, 0]}
        color="#ff3300"
        intensity={0}
        distance={4 + scale}
        decay={1.8}
      />
      <mesh ref={glowRef} position={[0, bulbY, 0]} visible={false}>
        <sphereGeometry args={[glowRadius, 16, 16]} />
        <meshStandardMaterial
          color="#ff3300"
          emissive="#ff3300"
          emissiveIntensity={0}
          transparent
          opacity={0}
          toneMapped={false}
        />
      </mesh>
      <mesh ref={haloRef} position={[0, bulbY, 0]} visible={false}>
        <sphereGeometry args={[haloRadius, 16, 16]} />
        <meshBasicMaterial color="#ff6e40" transparent opacity={0} depthWrite={false} toneMapped={false} />
      </mesh>
    </group>
  );
}
