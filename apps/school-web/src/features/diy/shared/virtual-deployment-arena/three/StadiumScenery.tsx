'use client';

import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import type { Vec3 } from '../types';

function Tree({ position }: { position: Vec3 }) {
  const leavesRef = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (leavesRef.current) {
      leavesRef.current.rotation.z = Math.sin(clock.elapsedTime * 0.8 + position[0]) * 0.04;
    }
  });
  return (
    <group position={position}>
      <mesh position={[0, 1.2, 0]} castShadow>
        <cylinderGeometry args={[0.15, 0.22, 2.4, 8]} />
        <meshStandardMaterial color="#5d4037" roughness={0.9} />
      </mesh>
      <mesh ref={leavesRef} position={[0, 2.8, 0]} castShadow>
        <sphereGeometry args={[1.1, 10, 10]} />
        <meshStandardMaterial color="#2e7d32" roughness={0.85} />
      </mesh>
    </group>
  );
}

export function DigitalScoreboard() {
  return (
    <group position={[0, 0, -22]}>
      <mesh position={[0, 5.5, 0]} castShadow>
        <boxGeometry args={[8, 2.2, 0.4]} />
        <meshStandardMaterial color="#263238" metalness={0.4} roughness={0.5} />
      </mesh>
      <mesh position={[0, 5.5, 0.22]}>
        <planeGeometry args={[7.2, 1.6]} />
        <meshStandardMaterial color="#0d47a1" emissive="#1565c0" emissiveIntensity={0.35} />
      </mesh>
      <Html position={[0, 5.5, 0.5]} center transform sprite>
        <div className="whitespace-nowrap rounded bg-black/70 px-3 py-1 text-center font-mono text-xs font-bold text-emerald-300">
          HOME 2 — 1 AWAY · Q3
        </div>
      </Html>
    </group>
  );
}

export function StadiumScenery({ floorY }: { floorY: number }) {
  return (
    <group>
      {/* Walking pathways */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-12, floorY + 0.01, 8]} receiveShadow>
        <planeGeometry args={[3, 18]} />
        <meshStandardMaterial color="#bdbdbd" roughness={0.95} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[12, floorY + 0.01, -6]} receiveShadow>
        <planeGeometry args={[3, 16]} />
        <meshStandardMaterial color="#bdbdbd" roughness={0.95} />
      </mesh>

      {/* Benches */}
      {[[-10, 10], [10, -9], [-9, -11]].map(([x, z], i) => (
        <group key={i} position={[x, floorY, z]}>
          <mesh position={[0, 0.35, 0]} castShadow>
            <boxGeometry args={[2.2, 0.08, 0.5]} />
            <meshStandardMaterial color="#6d4c41" />
          </mesh>
          <mesh position={[-0.95, 0.18, 0]} castShadow>
            <boxGeometry args={[0.08, 0.35, 0.45]} />
            <meshStandardMaterial color="#5d4037" />
          </mesh>
          <mesh position={[0.95, 0.18, 0]} castShadow>
            <boxGeometry args={[0.08, 0.35, 0.45]} />
            <meshStandardMaterial color="#5d4037" />
          </mesh>
        </group>
      ))}

      {/* Corner flags */}
      {[[-24, 15], [24, 15], [-24, -15], [24, -15]].map(([x, z], i) => (
        <group key={i} position={[x, floorY, z]}>
          <mesh position={[0, 0.6, 0]} castShadow>
            <cylinderGeometry args={[0.03, 0.03, 1.2, 6]} />
            <meshStandardMaterial color="#ffffff" />
          </mesh>
          <mesh position={[0.25, 1.05, 0]} rotation={[0, 0, -0.2]}>
            <planeGeometry args={[0.5, 0.35]} />
            <meshStandardMaterial color={i % 2 === 0 ? '#e53935' : '#ffeb3b'} side={THREE.DoubleSide} />
          </mesh>
        </group>
      ))}

      {/* Sprinkler heads along touchline */}
      {[-16, -8, 0, 8, 16].map((x) => (
        <group key={x} position={[x, floorY, 17.2]}>
          <mesh position={[0, 0.12, 0]}>
            <cylinderGeometry args={[0.06, 0.08, 0.24, 8]} />
            <meshStandardMaterial color="#546e7a" metalness={0.6} />
          </mesh>
        </group>
      ))}

      {/* Trees around perimeter */}
      <Tree position={[-30, floorY, 8]} />
      <Tree position={[30, floorY, -4]} />
      <Tree position={[-28, floorY, -18]} />
      <Tree position={[28, floorY, 16]} />
      <Tree position={[-18, floorY, 22]} />

      <DigitalScoreboard />
    </group>
  );
}

export function AnimatedBirds({ active }: { active: boolean }) {
  const groupRef = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!groupRef.current || !active) return;
    const t = clock.elapsedTime;
    groupRef.current.position.x = Math.sin(t * 0.15) * 18;
    groupRef.current.position.z = Math.cos(t * 0.12) * 12 - 8;
    groupRef.current.position.y = 14 + Math.sin(t * 0.5) * 1.5;
  });
  if (!active) return null;
  return (
    <group ref={groupRef}>
      <mesh>
        <coneGeometry args={[0.08, 0.2, 4]} />
        <meshBasicMaterial color="#37474f" />
      </mesh>
    </group>
  );
}

export function WindGrassBlades({ wetness, count = 120 }: { wetness: number; count?: number }) {
  const blades = useRef(
    Array.from({ length: count }, () => ({
      x: (Math.random() - 0.5) * 48,
      z: (Math.random() - 0.5) * 30,
      phase: Math.random() * Math.PI * 2,
      h: 0.12 + Math.random() * 0.18,
    })),
  );
  const groupRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    const wind = 0.15 + (1 - wetness) * 0.1;
    groupRef.current.children.forEach((child, i) => {
      const b = blades.current[i];
      child.rotation.z = Math.sin(clock.elapsedTime * 1.2 + b.phase) * wind;
    });
  });

  const green = wetness > 0.5 ? '#43a047' : '#9e9d24';

  return (
    <group ref={groupRef}>
      {blades.current.map((b) => (
        <mesh key={b.phase} position={[b.x, 0.06, b.z]} rotation={[0, Math.random() * Math.PI, 0]}>
          <boxGeometry args={[0.02, b.h, 0.04]} />
          <meshStandardMaterial color={green} />
        </mesh>
      ))}
    </group>
  );
}
