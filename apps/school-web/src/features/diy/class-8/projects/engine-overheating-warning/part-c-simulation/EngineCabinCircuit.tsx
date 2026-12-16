'use client';

import { useMemo, useRef } from 'react';

import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ENGINE_COMMON } from './engineAssets';
import { useDiyGltf } from '@/features/diy/shared/models';

/**
 * Dash-mounted Part B assembly (Arduino + LED + buzzer).
 * Same common GLBs as alcohol / radar — LED hard-blinks when overheating.
 */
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

export function EngineCabinCircuit({
  ledOn,
  buzzerOn,
}: {
  ledOn: boolean;
  buzzerOn: boolean;
}) {
  const arduino = useFittedClone(ENGINE_COMMON.arduino, 0.11);
  const led = useFittedClone(ENGINE_COMMON.led, 0.045);
  const buzzer = useFittedClone(ENGINE_COMMON.buzzer, 0.04);
  const ledGroupRef = useRef<THREE.Group>(null);
  const buzzerGroupRef = useRef<THREE.Group>(null);
  const lightRef = useRef<THREE.PointLight>(null);
  const oledRef = useRef<THREE.MeshStandardMaterial>(null);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const blink = ledOn && Math.sin(t * 14) > 0;

    if (ledGroupRef.current) {
      ledGroupRef.current.traverse((child) => {
        const mesh = child as THREE.Mesh;
        if (!mesh.isMesh) return;
        const mat = mesh.material as THREE.MeshStandardMaterial;
        if (!mat?.emissive) return;
        mat.emissive.set(blink ? '#ff1744' : ledOn ? '#ff5252' : '#333333');
        mat.emissiveIntensity = blink ? 4.2 : ledOn ? 1.4 : 0.08;
      });
    }
    if (lightRef.current) {
      lightRef.current.intensity = blink ? 2.8 : ledOn ? 0.45 : 0.02;
    }
    if (oledRef.current) {
      oledRef.current.color.set(ledOn ? (blink ? '#ff1744' : '#ff8a80') : '#69f0ae');
      oledRef.current.emissive.set(ledOn ? (blink ? '#ff0000' : '#d50000') : '#00e676');
      oledRef.current.emissiveIntensity = blink ? 3.2 : ledOn ? 1.5 : 0.55;
    }
    if (buzzerGroupRef.current) {
      const s = buzzerOn ? 1 + Math.sin(t * 22) * 0.07 : 1;
      buzzerGroupRef.current.scale.setScalar(s);
    }
  });

  return (
    /*
     * Opel cabin local — passenger / center console shelf (seat is +X).
     * Hood is +Z after fit; keep this rearward of the hood steam.
     */
    <group position={[-0.08, 0.42, -0.05]} rotation={[-0.35, 0.08, 0]} scale={1.15}>
      {/* Mount plate */}
      <mesh position={[0, -0.008, 0]} receiveShadow>
        <boxGeometry args={[0.28, 0.01, 0.18]} />
        <meshStandardMaterial color="#1a1f2a" roughness={0.65} metalness={0.25} />
      </mesh>
      <mesh position={[0, -0.002, 0]}>
        <boxGeometry args={[0.24, 0.006, 0.14]} />
        <meshStandardMaterial color="#1b5e20" roughness={0.8} metalness={0.05} />
      </mesh>

      <group position={[-0.04, 0.002, 0.01]} rotation={[0, Math.PI / 2, 0]}>
        <primitive object={arduino} />
      </group>

      {/* Tiny OLED — shows green ok / red alert */}
      <mesh position={[0.06, 0.012, -0.04]}>
        <boxGeometry args={[0.055, 0.008, 0.03]} />
        <meshStandardMaterial color="#111" roughness={0.4} />
      </mesh>
      <mesh position={[0.06, 0.017, -0.04]}>
        <boxGeometry args={[0.045, 0.002, 0.022]} />
        <meshStandardMaterial
          ref={oledRef}
          color="#69f0ae"
          emissive="#00e676"
          emissiveIntensity={0.55}
          toneMapped={false}
        />
      </mesh>

      <group ref={ledGroupRef} position={[0.09, 0.01, 0.04]}>
        <primitive object={led} />
        <pointLight
          ref={lightRef}
          color="#ff1744"
          intensity={0.02}
          distance={1.4}
          decay={2}
          position={[0, 0.04, 0]}
        />
      </group>

      <group ref={buzzerGroupRef} position={[0.02, 0.008, 0.045]}>
        <primitive object={buzzer} />
      </group>
    </group>
  );
}

