'use client';

import { Suspense, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { ClientCanvas } from '@/components/three/ClientCanvas';
import type { AssemblySnapshot } from '@/features/diy/shared/assembly/assemblySnapshot';
import type { EnvironmentConditions, Vec3 } from '../../../../shared/virtual-deployment-arena/types';
import { WaterParticles, RainParticles } from '../../../../shared/virtual-deployment-arena/three/ParticleEffects';
import { DeployedCircuit } from '../circuit/DeployedCircuit';

const FLOOR_Y = 0;
export const SOIL_BED: Vec3 = [-1.2, FLOOR_Y, 0.6];
const SOIL_SIZE: [number, number, number] = [4.2, 0.18, 3.2];
const DEVICE_ANCHOR: Vec3 = [1.8, FLOOR_Y + 0.05, 1.2];

export interface SmartFarmSceneProps {
  conditions: EnvironmentConditions;
  assembly: AssemblySnapshot | null;
  ledVisualState: import('../../../../shared/virtual-deployment-arena/arduino/ledState').LedVisualState;
  oledText: string;
  isDry: boolean;
  onSoilClick: () => void;
  onViewportClick?: () => void;
  resetArmed?: boolean;
  wateringActive: boolean;
  activeTool: string | null;
}

function LowPolyTree({ position, scale = 1 }: { position: Vec3; scale?: number }) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.35, 0]} castShadow>
        <cylinderGeometry args={[0.08, 0.1, 0.7, 6]} />
        <meshStandardMaterial color="#8d6e63" flatShading />
      </mesh>
      <mesh position={[0, 0.95, 0]} castShadow>
        <sphereGeometry args={[0.45, 8, 8]} />
        <meshStandardMaterial color="#66bb6a" flatShading />
      </mesh>
    </group>
  );
}

function CropRow({ z, count }: { z: number; count: number }) {
  return (
    <group position={[0, 0, z]}>
      {Array.from({ length: count }, (_, i) => {
        const x = (i - (count - 1) / 2) * 0.55;
        return (
          <group key={i} position={[x, FLOOR_Y + SOIL_SIZE[1] / 2 + 0.02, 0]}>
            <mesh castShadow>
              <coneGeometry args={[0.12, 0.35, 6]} />
              <meshStandardMaterial color="#43a047" flatShading />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

function WoodenFence({ center, size }: { center: Vec3; size: [number, number] }) {
  const [w, d] = size;
  const posts: Vec3[] = [
    [-w / 2, 0, -d / 2],
    [w / 2, 0, -d / 2],
    [w / 2, 0, d / 2],
    [-w / 2, 0, d / 2],
    [0, 0, -d / 2],
    [0, 0, d / 2],
  ];
  return (
    <group position={center}>
      {posts.map((p, i) => (
        <mesh key={i} position={[p[0], FLOOR_Y + 0.22, p[2]]} castShadow>
          <boxGeometry args={[0.08, 0.44, 0.08]} />
          <meshStandardMaterial color="#a1887f" flatShading />
        </mesh>
      ))}
      {([-d / 2, d / 2] as const).map((z) => (
        <mesh key={z} position={[0, FLOOR_Y + 0.28, z]} castShadow>
          <boxGeometry args={[w + 0.1, 0.05, 0.05]} />
          <meshStandardMaterial color="#bcaaa4" flatShading />
        </mesh>
      ))}
    </group>
  );
}

function FarmHouse({ position }: { position: Vec3 }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.5, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.2, 1, 1.8]} />
        <meshStandardMaterial color="#efebe9" flatShading />
      </mesh>
      <mesh position={[0, 1.15, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
        <coneGeometry args={[1.65, 0.75, 4]} />
        <meshStandardMaterial color="#e53935" flatShading />
      </mesh>
    </group>
  );
}

function SoilBed({
  wetness,
  onClick,
  clickable,
}: {
  wetness: number;
  onClick?: () => void;
  clickable?: boolean;
}) {
  const dry = new THREE.Color('#c49a6c');
  const wet = new THREE.Color('#5d4037');
  const color = dry.clone().lerp(wet, wetness);

  return (
    <group position={SOIL_BED}>
      <mesh
        receiveShadow
        castShadow
        onClick={(e) => {
          if (clickable) {
            e.stopPropagation();
            onClick?.();
          }
        }}
        onPointerOver={() => {
          if (clickable) document.body.style.cursor = 'crosshair';
        }}
        onPointerOut={() => document.body.style.cursor = 'auto'}
      >
        <boxGeometry args={SOIL_SIZE} />
        <meshStandardMaterial color={color} flatShading roughness={1} />
      </mesh>
      <CropRow z={-0.7} count={5} />
      <CropRow z={0} count={5} />
      <CropRow z={0.7} count={5} />
    </group>
  );
}

function FarmScene({
  conditions,
  assembly,
  ledVisualState,
  oledText,
  isDry,
  onSoilClick,
  wateringActive,
  activeTool,
}: SmartFarmSceneProps) {
  const { sunIntensity, rainIntensity, cloudCover, soilWetnessVisual } = conditions;
  const sunRef = useRef<THREE.DirectionalLight>(null);
  const hasAssembly = assembly != null && assembly.layout.components.length > 0;

  useFrame(() => {
    if (!sunRef.current) return;
    const eff = sunIntensity * (1 - cloudCover * 0.65);
    sunRef.current.intensity = 0.9 + eff * 0.6;
  });

  const skyColor = cloudCover > 0.35 ? '#b0bec5' : sunIntensity > 0.3 ? '#e3f2fd' : '#b3e5fc';

  return (
    <>
      <OrbitControls
        enablePan={false}
        minDistance={10}
        maxDistance={28}
        minPolarAngle={Math.PI / 5}
        maxPolarAngle={Math.PI / 2.4}
        target={[-0.5, 0.5, 0.8]}
      />

      <color attach="background" args={[skyColor]} />
      <ambientLight intensity={0.75} />
      <directionalLight
        ref={sunRef}
        position={[8, 14, 6]}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-far={40}
        shadow-camera-left={-15}
        shadow-camera-right={15}
        shadow-camera-top={15}
        shadow-camera-bottom={-15}
      />
      <hemisphereLight args={['#e8f5e9', '#558b2f', 0.5]} />

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, FLOOR_Y - 0.02, 0]} receiveShadow>
        <planeGeometry args={[50, 50]} />
        <meshStandardMaterial color="#7cb342" flatShading roughness={1} />
      </mesh>

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, FLOOR_Y - 0.01, -8]} receiveShadow>
        <planeGeometry args={[30, 4]} />
        <meshStandardMaterial color="#9e9e9e" flatShading />
      </mesh>

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-9, FLOOR_Y - 0.008, 2]} receiveShadow>
        <planeGeometry args={[3, 18]} />
        <meshStandardMaterial color="#42a5f5" flatShading transparent opacity={0.9} />
      </mesh>

      <SoilBed
        wetness={soilWetnessVisual}
        clickable={activeTool === 'water' && hasAssembly}
        onClick={onSoilClick}
      />

      <WoodenFence center={[SOIL_BED[0], 0, SOIL_BED[2]]} size={[SOIL_SIZE[0] + 0.6, SOIL_SIZE[2] + 0.6]} />

      {hasAssembly && (
        <group position={DEVICE_ANCHOR}>
          <DeployedCircuit
            layout={assembly!.layout}
            ledVisualState={ledVisualState}
            oledText={oledText}
            isDry={isDry}
          />
        </group>
      )}

      <WaterParticles active={wateringActive} target={[SOIL_BED[0], 0.5, SOIL_BED[2]]} />
      <RainParticles intensity={rainIntensity} spread={30} />

      <FarmHouse position={[9, FLOOR_Y, 6]} />
      <LowPolyTree position={[-8, FLOOR_Y, -4]} />
      <LowPolyTree position={[6, FLOOR_Y, -5]} scale={0.85} />
      <LowPolyTree position={[-5, FLOOR_Y, 7]} scale={1.1} />

      <mesh position={[12, 14, -6]} visible={sunIntensity > 0.15}>
        <sphereGeometry args={[1, 12, 12]} />
        <meshBasicMaterial color="#fff59d" />
      </mesh>
    </>
  );
}

export function SmartFarmCanvas(props: SmartFarmSceneProps) {
  return (
    <div className="absolute inset-0 bg-[#b3e5fc]">
      <ClientCanvas
        shadows
        camera={{ position: [7, 11, 12], fov: 38, near: 0.1, far: 120 }}
        gl={{ antialias: true }}
        style={{ width: '100%', height: '100%' }}
        onPointerMissed={() => {
          if (props.resetArmed) props.onViewportClick?.();
        }}
      >
        <Suspense fallback={null}>
          <FarmScene {...props} />
        </Suspense>
      </ClientCanvas>
    </div>
  );
}
