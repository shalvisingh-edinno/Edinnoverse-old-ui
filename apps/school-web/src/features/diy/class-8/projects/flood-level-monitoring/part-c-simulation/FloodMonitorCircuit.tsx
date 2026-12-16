'use client';

import { useMemo, useRef } from 'react';

import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { FLOOD_MODELS } from './floodAssets';
import { useDiyGltf } from '@/features/diy/shared/models';

function useFittedClone(url: string, targetLongest: number) {
  const { scene } = useDiyGltf(url);
  return useMemo(() => {
    const root = scene.clone(true);
    const box = new THREE.Box3().setFromObject(root);
    const size = box.getSize(new THREE.Vector3());
    root.scale.setScalar(targetLongest / Math.max(size.x, size.y, size.z, 0.01));
    root.updateMatrixWorld(true);
    const box2 = new THREE.Box3().setFromObject(root);
    const c = box2.getCenter(new THREE.Vector3());
    root.position.set(-c.x, -box2.min.y, -c.z);
    root.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      mesh.frustumCulled = false;
    });
    return root;
  }, [scene, targetLongest]);
}

function StageLed({
  url,
  lit,
  color,
  blinkFast,
  position,
}: {
  url: string;
  lit: boolean;
  color: string;
  blinkFast?: boolean;
  position: [number, number, number];
}) {
  const model = useFittedClone(url, 0.055);
  const ref = useRef<THREE.Group>(null);
  const lightRef = useRef<THREE.PointLight>(null);

  useFrame(({ clock }) => {
    const blink = lit
      ? blinkFast
        ? Math.sin(clock.elapsedTime * 14) > 0
        : color === '#ffee58'
          ? Math.sin(clock.elapsedTime * 5) > -0.2
          : true
      : false;
    const on = blink;
    if (ref.current) {
      ref.current.traverse((child) => {
        const mesh = child as THREE.Mesh;
        if (!mesh.isMesh) return;
        const mat = mesh.material as THREE.MeshStandardMaterial;
        if (!mat?.emissive) return;
        mat.emissive.set(on ? color : '#222222');
        mat.emissiveIntensity = on ? (blinkFast ? 4.2 : 2.6) : 0.06;
      });
    }
    if (lightRef.current) lightRef.current.intensity = on ? 1.6 : 0.02;
  });

  return (
    <group ref={ref} position={position}>
      <primitive object={model} />
      <pointLight ref={lightRef} color={color} intensity={0.02} distance={0.9} decay={2} />
    </group>
  );
}

/**
 * Weatherproof enclosure circuit on the distribution pole —
 * Arduino + stacked G/Y/R LEDs + buzzer (matches outdoor junction-box look).
 */
export function FloodEnclosureCircuit({
  greenOn,
  yellowOn,
  redOn,
  buzzerOn,
}: {
  greenOn: boolean;
  yellowOn: boolean;
  redOn: boolean;
  buzzerOn: boolean;
}) {
  const arduino = useFittedClone(FLOOD_MODELS.arduino, 0.16);
  const buzzer = useFittedClone(FLOOD_MODELS.buzzer, 0.045);
  const buzzerRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (!buzzerRef.current) return;
    const s = buzzerOn ? 1 + Math.sin(clock.elapsedTime * 22) * 0.1 : 1;
    buzzerRef.current.scale.setScalar(s);
  });

  return (
    <group scale={1}>
      {/* Grey outdoor enclosure shell */}
      <mesh position={[0, 0, -0.04]}>
        <boxGeometry args={[0.42, 0.5, 0.12]} />
        <meshStandardMaterial color="#9aa3ad" roughness={0.55} metalness={0.25} />
      </mesh>
      {/* Inner back panel */}
      <mesh position={[0, 0, 0.01]}>
        <boxGeometry args={[0.38, 0.46, 0.02]} />
        <meshStandardMaterial color="#c5ccd4" roughness={0.7} metalness={0.1} />
      </mesh>
      {/* Open clear front rim */}
      <mesh position={[0, 0, 0.08]}>
        <boxGeometry args={[0.4, 0.48, 0.01]} />
        <meshStandardMaterial
          color="#dfe6ee"
          transparent
          opacity={0.22}
          roughness={0.15}
          metalness={0.05}
        />
      </mesh>
      {/* Cable glands at bottom */}
      <mesh position={[-0.08, -0.26, 0.02]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.018, 0.018, 0.04, 10]} />
        <meshStandardMaterial color="#2a2a2a" roughness={0.6} />
      </mesh>
      <mesh position={[0.08, -0.26, 0.02]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.018, 0.018, 0.04, 10]} />
        <meshStandardMaterial color="#2a2a2a" roughness={0.6} />
      </mesh>

      {/* Arduino on left */}
      <group position={[-0.08, -0.04, 0.04]} rotation={[-Math.PI / 2, 0, Math.PI / 2]}>
        <primitive object={arduino} />
      </group>

      {/* Vertical LED stack — red / yellow / green (top → bottom like photo) */}
      <StageLed
        url={FLOOD_MODELS.ledRed}
        lit={redOn}
        color="#ff1744"
        blinkFast
        position={[0.12, 0.14, 0.05]}
      />
      <StageLed
        url={FLOOD_MODELS.ledYellow}
        lit={yellowOn}
        color="#ffee58"
        blinkFast={false}
        position={[0.12, 0.06, 0.05]}
      />
      <StageLed
        url={FLOOD_MODELS.ledGreen}
        lit={greenOn}
        color="#00e676"
        position={[0.12, -0.02, 0.05]}
      />

      {/* Buzzer under LEDs */}
      <group ref={buzzerRef} position={[0.12, -0.12, 0.05]}>
        <primitive object={buzzer} />
      </group>

      {/* Simple wire stubs */}
      <mesh position={[0.02, 0.08, 0.045]}>
        <boxGeometry args={[0.08, 0.004, 0.004]} />
        <meshStandardMaterial color="#e53935" />
      </mesh>
      <mesh position={[0.02, 0.04, 0.045]}>
        <boxGeometry args={[0.08, 0.004, 0.004]} />
        <meshStandardMaterial color="#fdd835" />
      </mesh>
      <mesh position={[0.02, 0.0, 0.045]}>
        <boxGeometry args={[0.08, 0.004, 0.004]} />
        <meshStandardMaterial color="#43a047" />
      </mesh>
    </group>
  );
}

/** @deprecated use FloodEnclosureCircuit */
export const FloodMonitorCircuit = FloodEnclosureCircuit;
