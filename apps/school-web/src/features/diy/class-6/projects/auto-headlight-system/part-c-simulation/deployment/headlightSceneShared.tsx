'use client';

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';

import * as THREE from 'three';
import { useDiyGltf } from '@/features/diy/shared/models';

export function useScaledGLTF(url: string, targetSize: number) {
  const { scene } = useDiyGltf(url);
  return useMemo(() => {
    const clone = scene.clone(true);
    const box = new THREE.Box3().setFromObject(clone);
    const size = box.getSize(new THREE.Vector3());
    clone.scale.setScalar(targetSize / Math.max(size.x, size.y, size.z));
    const box2 = new THREE.Box3().setFromObject(clone);
    const center = box2.getCenter(new THREE.Vector3());
    clone.position.sub(center);
    clone.position.y += box2.getSize(new THREE.Vector3()).y / 2;
    clone.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (mesh.isMesh) {
        mesh.castShadow = true;
        mesh.receiveShadow = true;
      }
    });
    return clone;
  }, [scene, targetSize]);
}

export function GlowWire({
  from,
  to,
  color,
  active,
  sag = 0.08,
  radius = 0.012,
}: {
  from: [number, number, number];
  to: [number, number, number];
  color: string;
  active: boolean;
  sag?: number;
  radius?: number;
}) {
  const matRef = useRef<THREE.MeshStandardMaterial>(null);
  const geometry = useMemo(() => {
    const p0 = new THREE.Vector3(...from);
    const p2 = new THREE.Vector3(...to);
    const mid = p0.clone().lerp(p2, 0.5);
    mid.y += sag;
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3([p0, mid, p2]), 28, radius, 8, false);
  }, [from, to, sag, radius]);

  useFrame(({ clock }) => {
    if (!matRef.current) return;
    const pulse = active ? 0.85 + Math.sin(clock.getElapsedTime() * 10) * 0.35 : 0.08;
    matRef.current.emissiveIntensity = pulse;
  });

  return (
    <mesh geometry={geometry} castShadow>
      <meshStandardMaterial
        ref={matRef}
        color={color}
        emissive={color}
        emissiveIntensity={active ? 0.9 : 0.06}
        roughness={0.45}
        metalness={0.2}
      />
    </mesh>
  );
}

export function Resistor({
  position,
  rotation = [0, 0, Math.PI / 2],
  bands = ['#d32f2f', '#d32f2f', '#000', '#c0c0c0'],
  label,
}: {
  position: [number, number, number];
  rotation?: [number, number, number];
  bands?: string[];
  label?: string;
}) {
  return (
    <group position={position} rotation={rotation}>
      <mesh castShadow>
        <cylinderGeometry args={[0.035, 0.035, 0.42, 16]} />
        <meshStandardMaterial color="#f5e6c8" roughness={0.65} />
      </mesh>
      {bands.map((band, i) => (
        <mesh key={i} position={[0, -0.14 + i * 0.09, 0]}>
          <cylinderGeometry args={[0.038, 0.038, 0.03, 16]} />
          <meshStandardMaterial color={band} roughness={0.5} />
        </mesh>
      ))}
      {label && (
        <mesh position={[0, 0.28, 0]}>
          <planeGeometry args={[0.35, 0.08]} />
          <meshBasicMaterial color="#111" transparent opacity={0.75} />
        </mesh>
      )}
    </group>
  );
}

export function Breadboard({ position = [0, 0, 0] as [number, number, number] }) {
  return (
    <group position={position}>
      <mesh receiveShadow castShadow>
        <boxGeometry args={[2.4, 0.06, 1.1]} />
        <meshStandardMaterial color="#eceff1" roughness={0.75} metalness={0.05} />
      </mesh>
      {Array.from({ length: 30 }).map((_, i) => (
        <mesh key={i} position={[-1.05 + (i % 15) * 0.15, 0.04, -0.35 + Math.floor(i / 15) * 0.7]}>
          <boxGeometry args={[0.04, 0.02, 0.04]} />
          <meshStandardMaterial color="#78909c" metalness={0.4} roughness={0.35} />
        </mesh>
      ))}
    </group>
  );
}

export function ArduinoUnoModel({ scale = 2.6 }: { scale?: number }) {
  const { scene } = useDiyGltf('/models/common/arduino-uno.glb');
  const obj = useMemo(() => {
    const clone = scene.clone(true);
    const box = new THREE.Box3().setFromObject(clone);
    clone.scale.setScalar(scale / (box.max.x - box.min.x));
    const box2 = new THREE.Box3().setFromObject(clone);
    clone.position.x -= (box2.max.x + box2.min.x) / 2;
    clone.position.z -= (box2.max.z + box2.min.z) / 2;
    clone.position.y -= box2.min.y;
    return clone;
  }, [scene, scale]);
  return <primitive object={obj} />;
}

export function LDRModel({ isDark }: { isDark: boolean }) {
  const { scene } = useDiyGltf('/models/common/LDR sensor.glb');
  const ref = useRef<THREE.Group>(null);
  const obj = useMemo(() => {
    const clone = scene.clone(true);
    clone.scale.setScalar(1.4 / Math.max(...clone.scale.toArray()));
    clone.rotation.x = Math.PI / 2;
    const b2 = new THREE.Box3().setFromObject(clone);
    clone.position.sub(b2.getCenter(new THREE.Vector3()));
    clone.position.y += b2.getSize(new THREE.Vector3()).y / 2;
    return clone;
  }, [scene]);

  useFrame(({ clock }) => {
    if (!ref.current) return;
    ref.current.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      const mat = mesh.material as THREE.MeshStandardMaterial;
      if (!mat?.emissive) return;
      mat.emissive.set(isDark ? '#7986cb' : '#ffca28');
      mat.emissiveIntensity = isDark ? 0.55 : 0.35 + Math.sin(clock.getElapsedTime() * 2) * 0.1;
    });
  });

  return (
    <group ref={ref} rotation={[0, Math.PI / 2, 0]}>
      <primitive object={obj} />
    </group>
  );
}

export function LEDModel({ ledOn }: { ledOn: boolean }) {
  const obj = useScaledGLTF('/models/common/led.glb', 0.32);
  const ref = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = clock.getElapsedTime();
    ref.current.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      const mat = mesh.material as THREE.MeshStandardMaterial;
      if (!mat?.emissive) return;
      if (ledOn) {
        mat.emissive.set('#ffd740');
        mat.emissiveIntensity = 1.8 + Math.sin(t * 8) * 0.6;
      } else {
        mat.emissive.set('#333');
        mat.emissiveIntensity = 0.15;
      }
    });
  });

  return (
    <group ref={ref}>
      <primitive object={obj} />
      {/* Dim to zero rather than unmount — mounting a light changes
          numPointLights and recompiles every material in the scene. */}
      <pointLight color="#ffd740" intensity={ledOn ? 2.5 : 0} distance={2.5} decay={2} />
    </group>
  );
}
