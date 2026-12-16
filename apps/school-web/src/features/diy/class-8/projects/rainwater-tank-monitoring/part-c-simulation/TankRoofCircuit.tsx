'use client';

import { useEffect, useMemo, useRef } from 'react';

import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { fitGltfClone } from '@/features/diy/shared/simulation/environment';
import { TANK_MODELS } from './tankAssets';
import { useDiyGltf } from '@/features/diy/shared/models';

function useFittedClone(url: string, targetLongest: number) {
  const { scene } = useDiyGltf(url);
  return useMemo(() => {
    const root = fitGltfClone(scene, targetLongest, {
      castShadow: false,
      receiveShadow: false,
      groundY: false,
    });
    root.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.frustumCulled = false;
    });
    return root;
  }, [scene, targetLongest]);
}

/**
 * Roof-mounted monitor — ultrasonic aimed into the tank,
 * OLED + LED + buzzer for Mr. Nair’s live reading.
 * Full tank → buzzer beeps, LED off. Warning → LED glows, buzzer off.
 */
export function TankRoofCircuit({
  ledOn,
  buzzerOn,
}: {
  ledOn: boolean;
  buzzerOn: boolean;
}) {
  const arduino = useFittedClone(TANK_MODELS.arduino, 0.22);
  const ultrasonic = useFittedClone(TANK_MODELS.ultrasonic, 0.18);
  const oled = useFittedClone(TANK_MODELS.oled, 0.28);
  const led = useFittedClone(TANK_MODELS.led, 0.08);
  const buzzer = useFittedClone(TANK_MODELS.buzzer, 0.07);
  const ledLight = useRef<THREE.PointLight>(null);
  const ledMats = useRef<THREE.MeshStandardMaterial[]>([]);
  const buzzerGroup = useRef<THREE.Group>(null);

  useEffect(() => {
    const mats: THREE.MeshStandardMaterial[] = [];
    led.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      const list = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      const next = list.map((raw) => {
        const m = (raw as THREE.MeshStandardMaterial).clone();
        if (m.emissive) mats.push(m);
        return m;
      });
      mesh.material = next.length === 1 ? next[0]! : next;
    });
    ledMats.current = mats;
  }, [led]);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const warnGlow = ledOn;

    if (ledLight.current) {
      ledLight.current.color.set(warnGlow ? '#fbbf24' : '#64748b');
      ledLight.current.intensity = warnGlow ? 0.7 : 0.02;
    }

    for (const mat of ledMats.current) {
      if (warnGlow) {
        mat.emissive.set('#f59e0b');
        mat.emissiveIntensity = 1.2;
        mat.color.set('#fbbf24');
      } else {
        mat.emissive.set('#111111');
        mat.emissiveIntensity = 0.05;
        mat.color.set('#64748b');
      }
    }

    if (buzzerGroup.current) {
      buzzerGroup.current.rotation.z = buzzerOn ? Math.sin(t * 40) * 0.08 : 0;
    }
  });

  return (
    <group position={[0.85, 0.15, 0.55]} rotation={[0, -0.6, 0]}>
      <mesh position={[0, -0.04, 0]} receiveShadow>
        <boxGeometry args={[0.55, 0.04, 0.4]} />
        <meshStandardMaterial color="#374151" roughness={0.85} />
      </mesh>

      <group position={[-0.12, 0.02, 0]}>
        <primitive object={arduino} />
      </group>

      <group position={[0.14, 0.12, -0.05]} rotation={[-Math.PI / 2, 0, 0]}>
        <primitive object={ultrasonic} />
      </group>

      <group position={[0.02, 0.18, 0.14]} rotation={[-0.15, 0, 0]}>
        <primitive object={oled} />
      </group>

      <group position={[-0.18, 0.1, 0.14]}>
        <primitive object={led} />
        <pointLight
          ref={ledLight}
          color="#ef4444"
          intensity={0.02}
          distance={1.8}
          decay={2}
          position={[0, 0.04, 0]}
        />
      </group>

      <group ref={buzzerGroup} position={[0.2, 0.08, 0.14]}>
        <primitive object={buzzer} />
      </group>
    </group>
  );
}
