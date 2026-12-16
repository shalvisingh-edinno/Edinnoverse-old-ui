'use client';

import { Suspense, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float, Environment, ContactShadows } from '@react-three/drei';
import * as THREE from 'three';
import { EDIBOT } from '../assets';

function EdibotBillboard({ textureUrl }: { textureUrl: string }) {
  const mesh = useRef<THREE.Mesh>(null);
  const tex = useMemo(() => {
    const loader = new THREE.TextureLoader();
    const t = loader.load(textureUrl);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, [textureUrl]);

  useFrame((state) => {
    if (!mesh.current) return;
    const t = state.clock.elapsedTime;
    mesh.current.rotation.y = Math.sin(t * 0.7) * 0.25;
    mesh.current.rotation.x = Math.sin(t * 0.45) * 0.08;
    mesh.current.position.y = Math.sin(t * 1.1) * 0.12;
  });

  return (
    <Float speed={1.6} rotationIntensity={0.35} floatIntensity={0.6}>
      <mesh ref={mesh} position={[0, 0.15, 0]}>
        <planeGeometry args={[2.1, 2.1]} />
        <meshStandardMaterial map={tex} transparent roughness={0.35} metalness={0.15} />
      </mesh>
    </Float>
  );
}

function Particles({ count = 80 }: { count?: number }) {
  const points = useRef<THREE.Points>(null);
  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 8;
      arr[i * 3 + 1] = (Math.random() - 0.5) * 6;
      arr[i * 3 + 2] = (Math.random() - 0.5) * 6;
    }
    return arr;
  }, [count]);

  useFrame((state) => {
    if (!points.current) return;
    points.current.rotation.y = state.clock.elapsedTime * 0.04;
    points.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.2) * 0.05;
  });

  return (
    <points ref={points}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={positions.length / 3} array={positions} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial size={0.035} color="#F5A623" transparent opacity={0.65} sizeAttenuation depthWrite={false} />
    </points>
  );
}

function MouseLight() {
  const light = useRef<THREE.PointLight>(null);
  useFrame((state) => {
    if (!light.current) return;
    light.current.position.x = THREE.MathUtils.lerp(light.current.position.x, state.pointer.x * 3, 0.08);
    light.current.position.y = THREE.MathUtils.lerp(light.current.position.y, state.pointer.y * 2, 0.08);
  });
  return <pointLight ref={light} intensity={1.4} distance={8} color="#F5A623" />;
}

export function HeroScene({ className = '' }: { className?: string }) {
  return (
    <div className={className}>
      <Canvas
        dpr={[1, 1.6]}
        camera={{ position: [0, 0, 4.2], fov: 42 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      >
        <color attach="background" args={['#00000000']} />
        <ambientLight intensity={0.55} />
        <directionalLight position={[3, 4, 2]} intensity={1.1} color="#ffffff" />
        <MouseLight />
        <Suspense fallback={null}>
          <EdibotBillboard textureUrl={EDIBOT.happy} />
          <Environment preset="city" />
        </Suspense>
        <Particles />
        <ContactShadows position={[0, -1.35, 0]} opacity={0.35} scale={8} blur={2.4} far={3} />
      </Canvas>
    </div>
  );
}
