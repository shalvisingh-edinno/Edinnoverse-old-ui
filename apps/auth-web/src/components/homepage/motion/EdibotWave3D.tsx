'use client';

import { Suspense, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { ContactShadows, Float, Environment } from '@react-three/drei';
import * as THREE from 'three';
import { motion } from 'framer-motion';

function WaveArm() {
  const arm = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (!arm.current) return;
    const t = state.clock.elapsedTime;
    // Friendly Hi wave from the hand
    arm.current.rotation.z = -0.55 + Math.sin(t * 5.2) * 0.55;
    arm.current.rotation.x = Math.sin(t * 2.6) * 0.12;
  });

  return (
    <group ref={arm} position={[0.42, 0.22, 0]} rotation={[0, 0, -0.4]}>
      {/* Upper arm */}
      <mesh position={[0, -0.18, 0]} castShadow>
        <capsuleGeometry args={[0.08, 0.22, 6, 12]} />
        <meshStandardMaterial color="#F4F7FB" roughness={0.35} metalness={0.2} />
      </mesh>
      {/* Forearm */}
      <mesh position={[0.02, -0.42, 0.02]} castShadow>
        <capsuleGeometry args={[0.07, 0.18, 6, 12]} />
        <meshStandardMaterial color="#F4F7FB" roughness={0.35} metalness={0.2} />
      </mesh>
      {/* Glove / waving hand */}
      <mesh position={[0.04, -0.62, 0.04]} castShadow>
        <sphereGeometry args={[0.11, 20, 20]} />
        <meshStandardMaterial color="#F5A623" roughness={0.4} metalness={0.15} emissive="#F5A623" emissiveIntensity={0.12} />
      </mesh>
      <mesh position={[0.1, -0.68, 0.08]} castShadow>
        <capsuleGeometry args={[0.03, 0.08, 4, 8]} />
        <meshStandardMaterial color="#F5A623" roughness={0.4} metalness={0.1} />
      </mesh>
    </group>
  );
}

function EdibotBody() {
  const body = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (!body.current) return;
    const t = state.clock.elapsedTime;
    body.current.position.y = Math.sin(t * 1.4) * 0.05;
    body.current.rotation.y = Math.sin(t * 0.55) * 0.18;
  });

  return (
    <group ref={body} position={[0, -0.15, 0]}>
      {/* Head */}
      <mesh position={[0, 0.78, 0]} castShadow>
        <sphereGeometry args={[0.38, 32, 32]} />
        <meshStandardMaterial color="#F7FAFF" roughness={0.28} metalness={0.25} />
      </mesh>
      {/* Face screen */}
      <mesh position={[0, 0.78, 0.3]}>
        <circleGeometry args={[0.26, 32]} />
        <meshStandardMaterial
          color="#0b1229"
          roughness={0.25}
          metalness={0.55}
          emissive="#1A2B8C"
          emissiveIntensity={0.35}
        />
      </mesh>
      {/* Eyes */}
      <mesh position={[-0.09, 0.84, 0.32]}>
        <torusGeometry args={[0.05, 0.012, 8, 24, Math.PI]} />
        <meshStandardMaterial color="#5B8CFF" emissive="#5B8CFF" emissiveIntensity={0.9} />
      </mesh>
      <mesh position={[0.09, 0.84, 0.32]}>
        <torusGeometry args={[0.05, 0.012, 8, 24, Math.PI]} />
        <meshStandardMaterial color="#5B8CFF" emissive="#5B8CFF" emissiveIntensity={0.9} />
      </mesh>
      {/* Smile */}
      <mesh position={[0, 0.72, 0.32]} rotation={[0, 0, Math.PI]}>
        <torusGeometry args={[0.08, 0.012, 8, 24, Math.PI]} />
        <meshStandardMaterial color="#5B8CFF" emissive="#5B8CFF" emissiveIntensity={0.9} />
      </mesh>
      {/* Antenna */}
      <mesh position={[0, 1.12, 0]}>
        <cylinderGeometry args={[0.018, 0.018, 0.18, 8]} />
        <meshStandardMaterial color="#D6DEEA" metalness={0.4} roughness={0.3} />
      </mesh>
      <mesh position={[0, 1.24, 0]}>
        <sphereGeometry args={[0.045, 16, 16]} />
        <meshStandardMaterial color="#F5A623" emissive="#F5A623" emissiveIntensity={0.55} />
      </mesh>

      {/* Torso */}
      <mesh position={[0, 0.18, 0]} castShadow>
        <capsuleGeometry args={[0.28, 0.35, 8, 16]} />
        <meshStandardMaterial color="#F4F7FB" roughness={0.32} metalness={0.22} />
      </mesh>
      {/* Chest badge */}
      <mesh position={[0, 0.28, 0.26]}>
        <circleGeometry args={[0.08, 24]} />
        <meshStandardMaterial color="#1A2B8C" emissive="#1A2B8C" emissiveIntensity={0.25} />
      </mesh>

      {/* Left arm (still) */}
      <group position={[-0.42, 0.22, 0]} rotation={[0.15, 0, 0.45]}>
        <mesh position={[0, -0.2, 0]} castShadow>
          <capsuleGeometry args={[0.08, 0.25, 6, 12]} />
          <meshStandardMaterial color="#F4F7FB" roughness={0.35} metalness={0.2} />
        </mesh>
        <mesh position={[0, -0.48, 0]} castShadow>
          <sphereGeometry args={[0.1, 16, 16]} />
          <meshStandardMaterial color="#F5A623" roughness={0.4} metalness={0.1} />
        </mesh>
      </group>

      {/* Right arm — waving Hi */}
      <WaveArm />

      {/* Legs */}
      <mesh position={[-0.12, -0.42, 0]} castShadow>
        <capsuleGeometry args={[0.09, 0.28, 6, 12]} />
        <meshStandardMaterial color="#F4F7FB" roughness={0.35} metalness={0.2} />
      </mesh>
      <mesh position={[0.12, -0.42, 0]} castShadow>
        <capsuleGeometry args={[0.09, 0.28, 6, 12]} />
        <meshStandardMaterial color="#F4F7FB" roughness={0.35} metalness={0.2} />
      </mesh>
      <mesh position={[-0.12, -0.68, 0.02]} castShadow>
        <sphereGeometry args={[0.1, 16, 16]} />
        <meshStandardMaterial color="#F5A623" roughness={0.4} metalness={0.12} />
      </mesh>
      <mesh position={[0.12, -0.68, 0.02]} castShadow>
        <sphereGeometry args={[0.1, 16, 16]} />
        <meshStandardMaterial color="#F5A623" roughness={0.4} metalness={0.12} />
      </mesh>
    </group>
  );
}

function Sparkles() {
  const ref = useRef<THREE.Points>(null);
  const positions = useMemo(() => {
    const arr = new Float32Array(60 * 3);
    for (let i = 0; i < 60; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 4;
      arr[i * 3 + 1] = Math.random() * 2.4 - 0.4;
      arr[i * 3 + 2] = (Math.random() - 0.5) * 3;
    }
    return arr;
  }, []);

  useFrame((state) => {
    if (!ref.current) return;
    ref.current.rotation.y = state.clock.elapsedTime * 0.08;
  });

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={60} array={positions} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial size={0.03} color="#F5A623" transparent opacity={0.7} sizeAttenuation depthWrite={false} />
    </points>
  );
}

function Scene() {
  return (
    <>
      <ambientLight intensity={0.75} />
      <directionalLight position={[3, 5, 2]} intensity={1.35} castShadow color="#ffffff" />
      <pointLight position={[-2, 2, 2]} intensity={0.7} color="#8eb0ff" />
      <pointLight position={[2, 1, 1]} intensity={0.85} color="#F5A623" />
      <Float speed={1.4} rotationIntensity={0.15} floatIntensity={0.25}>
        <EdibotBody />
      </Float>
      <Sparkles />
      <ContactShadows position={[0, -0.85, 0]} opacity={0.35} scale={6} blur={2.4} far={3} />
      <Environment preset="city" />
    </>
  );
}

export function EdibotWave3D({ className = '' }: { className?: string }) {
  return (
    <div className={`relative ${className}`}>
      <Canvas
        dpr={[1, 1.6]}
        camera={{ position: [0, 0.35, 3.2], fov: 38 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        style={{ width: '100%', height: '100%', background: 'transparent' }}
      >
        <Suspense fallback={null}>
          <Scene />
        </Suspense>
      </Canvas>

      <motion.div
        className="pointer-events-none absolute right-[8%] top-[12%] z-10 rounded-2xl border border-white/80 bg-white/95 px-3.5 py-2 text-sm font-bold text-[#1A2B8C] shadow-[0_12px_30px_-12px_rgba(26,43,140,0.45)] backdrop-blur-md sm:text-base"
        initial={{ opacity: 0, scale: 0.8, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: [0, -5, 0] }}
        transition={{
          opacity: { duration: 0.45, delay: 0.35 },
          scale: { duration: 0.45, delay: 0.35 },
          y: { duration: 2.4, repeat: Infinity, ease: 'easeInOut', delay: 0.6 },
        }}
      >
        Hi! Enter with me 👋
        <span
          aria-hidden
          className="absolute -bottom-1.5 left-6 h-3 w-3 rotate-45 border-b border-r border-white/80 bg-white/95"
        />
      </motion.div>
    </div>
  );
}
