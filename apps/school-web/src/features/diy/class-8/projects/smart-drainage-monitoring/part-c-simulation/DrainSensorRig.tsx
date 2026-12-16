'use client';

import { useMemo, useRef } from 'react';

import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { DRAIN_MODELS } from './drainAssets';
import { DRAIN_SENSOR, NALA_CENTER_X } from './drainRuntime';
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
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
    });
    return root;
  }, [scene, targetLongest]);
}

/**
 * Control box on the FAR brick wall + bracket arm holding ultrasonic over dirty water
 * (same layout as the story mockup).
 */
export function DrainSensorRig({ buzzerOn }: { buzzerOn: boolean }) {
  const arduino = useFittedClone(DRAIN_MODELS.arduino, 0.18);
  const ultrasonic = useFittedClone(DRAIN_MODELS.ultrasonic, 0.14);
  const buzzer = useFittedClone(DRAIN_MODELS.buzzer, 0.055);
  const buzzerRef = useRef<THREE.Group>(null);
  const h = DRAIN_SENSOR.postHeight;
  const arm = DRAIN_SENSOR.armLength;
  /** Circuit / Arduino enclosure — kept high on the wall above flood water. */
  const circuitY = h * 0.82;
  /** Reach from far wall toward nala center (negative X). */
  const towardWater = NALA_CENTER_X - DRAIN_SENSOR.position[0];

  useFrame(({ clock }) => {
    if (!buzzerRef.current) return;
    const s = buzzerOn ? 1 + Math.sin(clock.elapsedTime * 22) * 0.12 : 1;
    buzzerRef.current.scale.setScalar(s);
  });

  return (
    <group position={DRAIN_SENSOR.position}>
      {/* Wall plate behind the circuit box */}
      <mesh position={[0.08, circuitY, 0]} castShadow>
        <boxGeometry args={[0.08, 0.85, 0.55]} />
        <meshStandardMaterial color="#6b7280" roughness={0.55} metalness={0.35} />
      </mesh>

      {/* Enclosure on wall facing the road/channel */}
      <group position={[-0.22, circuitY, 0]} rotation={[0, -Math.PI / 2, 0]}>
        <mesh position={[0, 0, -0.03]}>
          <boxGeometry args={[0.38, 0.44, 0.12]} />
          <meshStandardMaterial color="#9aa3ad" roughness={0.55} metalness={0.25} />
        </mesh>
        <mesh position={[0, 0, 0.03]}>
          <boxGeometry args={[0.34, 0.4, 0.02]} />
          <meshStandardMaterial color="#c5ccd4" roughness={0.7} />
        </mesh>
        <group position={[-0.05, -0.02, 0.06]} rotation={[-Math.PI / 2, 0, Math.PI / 2]}>
          <primitive object={arduino} />
        </group>
        <group ref={buzzerRef} position={[0.1, 0.1, 0.07]}>
          <primitive object={buzzer} />
        </group>
        {/* Always mounted — mounting on buzzer toggle changed numPointLights and recompiled every shader. */}
        <pointLight
          color="#fbbf24"
          intensity={buzzerOn ? 1.4 : 0}
          distance={3.5}
          decay={2}
          position={[0.1, 0.1, 0.25]}
        />
      </group>

      {/* Bracket arm over the drain */}
      <mesh
        position={[towardWater * 0.45, h - 0.05, 0]}
        castShadow
      >
        <boxGeometry args={[arm, 0.07, 0.07]} />
        <meshStandardMaterial color="#64748b" roughness={0.45} metalness={0.5} />
      </mesh>
      <mesh position={[towardWater * 0.9, h - 0.35, 0]} castShadow>
        <boxGeometry args={[0.06, 0.55, 0.06]} />
        <meshStandardMaterial color="#64748b" roughness={0.45} metalness={0.5} />
      </mesh>

      {/* Ultrasonic looking straight down into dirty water */}
      <group
        position={[towardWater * 0.9, h - 0.65, 0]}
        rotation={[Math.PI / 2, 0, 0]}
      >
        <primitive object={ultrasonic} />
      </group>
    </group>
  );
}
