'use client';

import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { Vec3 } from '../types';

export function WaterParticles({ active, target }: { active: boolean; target: Vec3 }) {
  const drops = useRef(
    Array.from({ length: 20 }, () => ({
      x: (Math.random() - 0.5) * 1.6,
      z: (Math.random() - 0.5) * 1.2,
      speed: 0.9 + Math.random() * 0.5,
      offset: Math.random() * 2,
    })),
  );
  const groupRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (!groupRef.current || !active) return;
    groupRef.current.children.forEach((child, i) => {
      const d = drops.current[i];
      const t = (clock.getElapsedTime() * d.speed + d.offset) % 1.4;
      child.position.set(d.x, 2.6 - t * 2.4, d.z);
      child.visible = t < 1.1;
    });
  });

  if (!active) return null;

  return (
    <group ref={groupRef} position={target}>
      {drops.current.map((d) => (
        <mesh key={d.offset} position={[d.x, 2.4, d.z]}>
          <sphereGeometry args={[0.05, 6, 6]} />
          <meshStandardMaterial color="#4fc3f7" transparent opacity={0.85} />
        </mesh>
      ))}
    </group>
  );
}

export function SplashParticles({ active, position }: { active: boolean; position: Vec3 }) {
  const splashes = useRef(
    Array.from({ length: 12 }, () => ({
      angle: Math.random() * Math.PI * 2,
      speed: 0.4 + Math.random() * 0.6,
      offset: Math.random(),
    })),
  );
  const groupRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (!groupRef.current || !active) return;
    const t = clock.getElapsedTime() % 1.2;
    groupRef.current.children.forEach((child, i) => {
      const s = splashes.current[i];
      const life = (t + s.offset) % 1;
      const r = life * s.speed * 1.2;
      child.position.set(Math.cos(s.angle) * r, life * 0.5, Math.sin(s.angle) * r);
      child.visible = life < 0.85;
      const scale = 1 - life;
      child.scale.setScalar(Math.max(0.1, scale));
    });
  });

  if (!active) return null;

  return (
    <group ref={groupRef} position={position}>
      {splashes.current.map((s) => (
        <mesh key={s.offset}>
          <sphereGeometry args={[0.06, 6, 6]} />
          <meshStandardMaterial color="#81d4fa" transparent opacity={0.7} />
        </mesh>
      ))}
    </group>
  );
}

export function RainParticles({
  intensity,
  spread,
  count = 80,
  /** World-space center so outdoor scenes can put rain over the play area. */
  position = [0, 0, 0] as [number, number, number],
}: {
  intensity: number;
  spread: number;
  /** More drops for large outdoor spreads. */
  count?: number;
  position?: [number, number, number];
}) {
  const drops = useRef(
    Array.from({ length: count }, () => ({
      x: (Math.random() - 0.5) * spread,
      z: (Math.random() - 0.5) * spread,
      speed: 3.4 + Math.random() * 2.4,
      offset: Math.random() * 4,
    })),
  );
  const groupRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (!groupRef.current || intensity < 0.02) return;
    groupRef.current.children.forEach((child, i) => {
      const d = drops.current[i];
      if (!d) return;
      const t = (clock.getElapsedTime() * d.speed + d.offset) % 3;
      child.position.set(d.x, 24 - t * 8.2, d.z);
      child.visible = t < 2.85;
    });
  });

  if (intensity < 0.02) return null;

  return (
    <group ref={groupRef} position={position}>
      {drops.current.map((d, i) => (
        <mesh key={`${d.offset}-${i}`} position={[d.x, 18, d.z]}>
          {/* Visible thin water streaks — between heavy rods and invisible pins. */}
          <boxGeometry args={[0.022, 0.42, 0.022]} />
          <meshBasicMaterial
            color="#4eb8c6"
            transparent
            opacity={0.58 * intensity}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      ))}
    </group>
  );
}

export function AnimatedClouds({ cover, sunActive }: { cover: number; sunActive: boolean }) {
  const cloudA = useRef<THREE.Group>(null);
  const cloudB = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (cloudA.current) {
      cloudA.current.position.x = -8 + Math.sin(t * 0.08) * 3;
      cloudA.current.position.y = 14 + Math.sin(t * 0.15) * 0.5;
    }
    if (cloudB.current) {
      cloudB.current.position.x = 6 + Math.cos(t * 0.06) * 4;
      cloudB.current.position.y = 15 + Math.cos(t * 0.12) * 0.4;
    }
  });

  const show = cover > 0.15 || sunActive;
  if (!show) return null;

  const opacity = Math.max(cover, sunActive ? 0.25 : 0);

  return (
    <>
      <group ref={cloudA} position={[-8, 14, -12]}>
        <mesh>
          <sphereGeometry args={[2.5, 12, 12]} />
          <meshStandardMaterial color="#eceff1" transparent opacity={0.85 * opacity} />
        </mesh>
        <mesh position={[1.5, -0.3, 0]}>
          <sphereGeometry args={[1.8, 10, 10]} />
          <meshStandardMaterial color="#cfd8dc" transparent opacity={0.8 * opacity} />
        </mesh>
      </group>
      <group ref={cloudB} position={[6, 15, -8]}>
        <mesh>
          <sphereGeometry args={[2, 12, 12]} />
          <meshStandardMaterial color="#cfd8dc" transparent opacity={0.8 * opacity} />
        </mesh>
      </group>
    </>
  );
}
