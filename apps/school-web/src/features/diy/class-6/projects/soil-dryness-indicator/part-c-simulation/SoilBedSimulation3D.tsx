'use client';

import { Suspense, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { DiyCanvas } from '@/features/diy/shared/simulation/DiyCanvas';
import { Html, OrbitControls } from '@react-three/drei';

import * as THREE from 'three';
import { OledScreenMesh } from '@/features/diy/shared/virtual-deployment-arena/three/OledScreenMesh';
import { WaterParticles } from '@/features/diy/shared/virtual-deployment-arena/three/ParticleEffects';
import { SOIL_PART_MODELS } from '@/features/diy/class-7/projects/soil-dryness-detection/soilDrynessAssets';
import { useDiyGltf } from '@/features/diy/shared/models';
import { DiyContactShadows } from '@/features/diy/shared/simulation/DiyContactShadows';

useDiyGltf.preload(SOIL_PART_MODELS.arduino);
useDiyGltf.preload(SOIL_PART_MODELS.sensorModule);
useDiyGltf.preload(SOIL_PART_MODELS.sensorProbe);
useDiyGltf.preload(SOIL_PART_MODELS.led);
useDiyGltf.preload(SOIL_PART_MODELS.oled);

function useScaledClone(url: string, targetSize: number) {
  const { scene } = useDiyGltf(url);
  return useMemo(() => {
    const clone = scene.clone(true);
    const box = new THREE.Box3().setFromObject(clone);
    const size = box.getSize(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z);
    clone.scale.setScalar(targetSize / maxDim);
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

const SOIL_BED: [number, number, number] = [-1.2, 0, 0.6];
const SOIL_SIZE: [number, number, number] = [4.2, 0.18, 3.2];
const DEVICE_ANCHOR: [number, number, number] = [1.8, 0.05, 1.2];

// ── Environment ─────────────────────────────────────────────────────────

function Sun({ intense }: { intense?: boolean }) {
  return (
    <group position={[12, 14, -6]}>
      <mesh>
        <sphereGeometry args={[intense ? 1.35 : 1.1, 16, 16]} />
        <meshBasicMaterial color={intense ? '#ffe082' : '#fff59d'} />
      </mesh>
      <mesh visible={Boolean(intense)}>
        <sphereGeometry args={[2.2, 16, 16]} />
        <meshBasicMaterial color="#fff59d" transparent opacity={0.15} />
      </mesh>
      <pointLight color="#fff8e1" intensity={intense ? 2.4 : 1.4} distance={55} decay={1.2} />
    </group>
  );
}

function DistantHills() {
  return (
    <group>
      <mesh position={[-14, 1.2, -18]} rotation={[-0.15, 0.3, 0]} receiveShadow>
        <sphereGeometry args={[8, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#6aaf6a" flatShading roughness={1} />
      </mesh>
      <mesh position={[10, 1.0, -20]} rotation={[-0.12, -0.2, 0]} receiveShadow>
        <sphereGeometry args={[9, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#5cb85c" flatShading roughness={1} />
      </mesh>
    </group>
  );
}

function MeadowGround() {
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
        <planeGeometry args={[50, 50]} />
        <meshStandardMaterial color="#7cb342" roughness={0.95} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, -8]} receiveShadow>
        <planeGeometry args={[30, 4]} />
        <meshStandardMaterial color="#8d6e63" roughness={0.98} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-9, -0.008, 2]} receiveShadow>
        <planeGeometry args={[3, 18]} />
        <meshStandardMaterial color="#42a5f5" transparent opacity={0.88} roughness={0.2} metalness={0.1} />
      </mesh>
    </group>
  );
}

function VillageHut({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.35, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.4, 0.7, 1.1]} />
        <meshStandardMaterial color="#d4a574" flatShading roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.85, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
        <coneGeometry args={[1.1, 0.55, 4]} />
        <meshStandardMaterial color="#c4a035" flatShading roughness={0.9} />
      </mesh>
      <mesh position={[0.35, 0.38, 0.56]}>
        <planeGeometry args={[0.22, 0.28]} />
        <meshStandardMaterial color="#5c3d1e" />
      </mesh>
    </group>
  );
}

function VillageCluster() {
  return (
    <group position={[4, 0, -11]}>
      <VillageHut position={[0, 0, 0]} scale={1.1} />
      <VillageHut position={[2.2, 0, 0.8]} scale={0.9} />
      <VillageHut position={[-2, 0, 1]} scale={0.85} />
      <VillageHut position={[1, 0, 2.2]} scale={1} />
      <Html center position={[0, 2.2, 0]} distanceFactor={14}>
        <div className="whitespace-nowrap rounded-lg bg-black/50 px-2 py-1 text-[9px] font-bold text-white">
          🏘️ Village Edge
        </div>
      </Html>
    </group>
  );
}

function FarmHouse({ position }: { position: [number, number, number] }) {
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
      <mesh position={[-0.5, 0.55, 0.91]}>
        <planeGeometry args={[0.35, 0.3]} />
        <meshStandardMaterial color="#87ceeb" emissive="#b3e5fc" emissiveIntensity={0.3} />
      </mesh>
    </group>
  );
}

function LowPolyTree({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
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

function WoodenFence({ center, size }: { center: [number, number, number]; size: [number, number] }) {
  const [w, d] = size;
  const posts: [number, number, number][] = [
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
        <mesh key={i} position={[p[0], 0.22, p[2]]} castShadow>
          <boxGeometry args={[0.08, 0.44, 0.08]} />
          <meshStandardMaterial color="#a1887f" flatShading />
        </mesh>
      ))}
      {([-d / 2, d / 2] as const).map((z) => (
        <mesh key={z} position={[0, 0.28, z]} castShadow>
          <boxGeometry args={[w + 0.1, 0.05, 0.05]} />
          <meshStandardMaterial color="#bcaaa4" flatShading />
        </mesh>
      ))}
    </group>
  );
}

// ── Crops & soil bed ──────────────────────────────────────────────────────

function TomatoPlant({ x, z, moisture }: { x: number; z: number; moisture: number }) {
  const wilt = moisture < 0.35 ? 1 : moisture < 0.5 ? 0.5 : 0;
  const stemColor = wilt > 0.5 ? '#8d6e63' : '#2e7d32';
  const fruitVisible = moisture > 0.25;
  return (
    <group position={[x, SOIL_SIZE[1] / 2 + 0.02, z]} rotation={[wilt * 0.35, 0, wilt * 0.2]}>
      <mesh position={[0, 0.18, 0]} castShadow>
        <cylinderGeometry args={[0.02, 0.025, 0.36, 6]} />
        <meshStandardMaterial color={stemColor} />
      </mesh>
      {fruitVisible && (
        <>
          <mesh position={[0.08, 0.32, 0]} castShadow>
            <sphereGeometry args={[0.09, 8, 8]} />
            <meshStandardMaterial color={moisture > 0.4 ? '#e53935' : '#8d6e63'} />
          </mesh>
          <mesh position={[-0.06, 0.28, 0.04]} castShadow>
            <sphereGeometry args={[0.07, 8, 8]} />
            <meshStandardMaterial color={moisture > 0.4 ? '#ef5350' : '#a1887f'} />
          </mesh>
        </>
      )}
      <mesh position={[0, 0.42, 0]} castShadow>
        <sphereGeometry args={[0.1, 8, 8]} />
        <meshStandardMaterial color={moisture > 0.4 ? '#43a047' : '#795548'} />
      </mesh>
    </group>
  );
}

function SpinachRow({ z, moisture }: { z: number; moisture: number }) {
  const color = moisture > 0.4 ? '#43a047' : moisture > 0.25 ? '#8d6e63' : '#6d4c41';
  return (
    <group position={[0, 0, z]}>
      {Array.from({ length: 5 }, (_, i) => {
        const x = (i - 2) * 0.55;
        const lean = moisture < 0.35 ? 0.4 : 0;
        return (
          <mesh key={i} position={[x, SOIL_SIZE[1] / 2 + 0.12, 0]} rotation={[lean, 0, lean * 0.3]} castShadow>
            <coneGeometry args={[0.12, 0.35, 6]} />
            <meshStandardMaterial color={color} flatShading />
          </mesh>
        );
      })}
    </group>
  );
}

function VegetablePatch({ moisture }: { moisture: number }) {
  const meshRef = useRef<THREE.Mesh>(null);
  const dryColor = useMemo(() => new THREE.Color('#c49a6c'), []);
  const wetColor = useMemo(() => new THREE.Color('#5d4037'), []);

  useFrame(() => {
    if (!meshRef.current) return;
    (meshRef.current.material as THREE.MeshStandardMaterial).color.lerpColors(dryColor, wetColor, moisture);
  });

  return (
    <group position={SOIL_BED}>
      <mesh ref={meshRef} receiveShadow castShadow>
        <boxGeometry args={SOIL_SIZE} />
        <meshStandardMaterial roughness={1} flatShading />
      </mesh>
      <SpinachRow z={-0.7} moisture={moisture} />
      <SpinachRow z={0} moisture={moisture} />
      <SpinachRow z={0.7} moisture={moisture} />
      <TomatoPlant x={-1.2} z={-0.3} moisture={moisture} />
      <TomatoPlant x={1.1} z={0.4} moisture={moisture} />
      <TomatoPlant x={-0.4} z={0.9} moisture={moisture} />
      <Html center position={[0, 1.1, 0]} distanceFactor={10}>
        <div className="whitespace-nowrap rounded-lg bg-black/55 px-2 py-1 text-[9px] font-bold text-white">
          🌱 Mohan&apos;s Patch
        </div>
      </Html>
    </group>
  );
}

function SensorProbeInSoil() {
  const probe = useScaledClone(SOIL_PART_MODELS.sensorProbe, 0.55);
  return (
    <group position={[SOIL_BED[0] - 0.75, SOIL_SIZE[1] / 2 + 0.02, SOIL_BED[2] + 0.55]} rotation={[Math.PI / 2.1, 0.15, 0]}>
      <primitive object={probe} />
    </group>
  );
}

function DeviceStation({
  ledOn,
  showOled,
  oledText,
  isDry,
  programReady,
  simulating,
}: {
  ledOn: boolean;
  showOled: boolean;
  oledText: string;
  isDry: boolean;
  programReady: boolean;
  simulating: boolean;
}) {
  const arduino = useScaledClone(SOIL_PART_MODELS.arduino, 0.38);
  const ledModel = useScaledClone(SOIL_PART_MODELS.led, 0.12);
  const oledModel = useScaledClone(SOIL_PART_MODELS.oled, 0.22);
  const sensorModule = useScaledClone(SOIL_PART_MODELS.sensorModule, 0.18);
  const ledRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    if (!ledRef.current) return;
    const mat = ledRef.current.material as THREE.MeshStandardMaterial;
    mat.emissiveIntensity = ledOn ? 1.4 + Math.sin(clock.getElapsedTime() * 6) * 0.7 : 0.05;
  });

  const oledActive = simulating && programReady && showOled;

  return (
    <group position={DEVICE_ANCHOR} scale={0.9}>
      <mesh position={[0, 0.04, 0]} receiveShadow castShadow>
        <boxGeometry args={[1.1, 0.05, 0.75]} />
        <meshStandardMaterial color="#5d4037" roughness={0.85} />
      </mesh>
      <group position={[-0.15, 0.08, 0]}>
        <primitive object={arduino} />
      </group>
      <group position={[-0.42, 0.1, 0.22]} rotation={[0, Math.PI / 3, 0]}>
        <primitive object={sensorModule} />
      </group>
      <group position={[0.28, 0.12, 0.18]}>
        <primitive object={ledModel} />
        <mesh ref={ledRef} position={[0, 0.08, 0]}>
          <sphereGeometry args={[0.04, 10, 10]} />
          <meshStandardMaterial color="#ffee00" emissive="#ffee00" emissiveIntensity={0.05} />
        </mesh>
      </group>
      {showOled && (
        <group position={[0.35, 0.12, -0.2]} rotation={[0, -0.7, 0]}>
          <primitive object={oledModel} />
          {oledActive && <OledScreenMesh text={oledText} isDry={isDry} />}
        </group>
      )}
      <Html center position={[0, 0.65, 0]} distanceFactor={9}>
        <div className="whitespace-nowrap rounded bg-black/60 px-1.5 py-0.5 text-[8px] font-bold text-white">
          {ledOn ? '💡 DRY ALERT' : showOled ? `📺 ${oledActive ? oledText : 'Arduino'}` : 'Arduino + Sensor'}
        </div>
      </Html>
    </group>
  );
}

function FarmerMohan({ watering }: { watering: boolean }) {
  const groupRef = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    groupRef.current.rotation.y = Math.sin(clock.getElapsedTime() * 0.4) * 0.08;
  });

  return (
    <group ref={groupRef} position={[SOIL_BED[0] + 2.8, 0, SOIL_BED[2] + 1.8]}>
      <mesh position={[0, 0.55, 0]} castShadow>
        <cylinderGeometry args={[0.14, 0.16, 0.7, 8]} />
        <meshStandardMaterial color="#ff9800" />
      </mesh>
      <mesh position={[0, 1.05, 0]} castShadow>
        <sphereGeometry args={[0.16, 10, 10]} />
        <meshStandardMaterial color="#ffcc80" />
      </mesh>
      <mesh position={[0.18, 0.5, 0]} rotation={[0, 0, watering ? -0.8 : -0.3]} castShadow>
        <cylinderGeometry args={[0.04, 0.04, 0.35, 6]} />
        <meshStandardMaterial color="#ffcc80" />
      </mesh>
      {watering && (
        <mesh position={[0.35, 0.75, 0.15]} rotation={[0.5, 0, 0]} castShadow>
          <cylinderGeometry args={[0.12, 0.08, 0.2, 8]} />
          <meshStandardMaterial color="#78909c" metalness={0.5} />
        </mesh>
      )}
      <Html center position={[0, 1.45, 0]} distanceFactor={10}>
        <div className="whitespace-nowrap rounded bg-black/50 px-1.5 py-0.5 text-[8px] font-bold text-white">
          {watering ? '💧 Mohan watering' : '👨‍🌾 Mohan'}
        </div>
      </Html>
    </group>
  );
}

// ── Scene ─────────────────────────────────────────────────────────────────

function VillageFarmScene({
  moisture,
  ledOn,
  watering,
  sunning,
  showOled,
  oledText,
  isDry,
  programReady,
  simulating,
}: {
  moisture: number;
  ledOn: boolean;
  watering: boolean;
  sunning: boolean;
  showOled: boolean;
  oledText: string;
  isDry: boolean;
  programReady: boolean;
  simulating: boolean;
}) {
  return (
    <>
      <color attach="background" args={[sunning ? '#fff8e1' : '#e3f2fd']} />
      <fog attach="fog" args={[sunning ? '#fff3e0' : '#e3f2fd', 28, 55]} />

      {/* Props, not args — args changes rebuild the light on every sunning toggle. */}
      <hemisphereLight color={sunning ? '#fff9c4' : '#e8f5e9'} groundColor="#558b2f" intensity={sunning ? 0.75 : 0.55} />
      <ambientLight intensity={sunning ? 0.85 : 0.65} />
      <directionalLight
        position={[8, 14, 6]}
        intensity={sunning ? 1.45 : 1.1}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-far={45}
        shadow-camera-left={-18}
        shadow-camera-right={18}
        shadow-camera-top={18}
        shadow-camera-bottom={-18}
      />

      <Sun intense={sunning} />
      <DistantHills />
      <MeadowGround />
      <VillageCluster />
      <FarmHouse position={[9, 0, 6]} />
      <LowPolyTree position={[-8, 0, -4]} />
      <LowPolyTree position={[6, 0, -5]} scale={0.85} />
      <LowPolyTree position={[-5, 0, 7]} scale={1.1} />
      <LowPolyTree position={[11, 0, 2]} scale={0.9} />

      <VegetablePatch moisture={moisture} />
      <WoodenFence center={SOIL_BED} size={[SOIL_SIZE[0] + 0.6, SOIL_SIZE[2] + 0.6]} />
      <SensorProbeInSoil />
      <DeviceStation
        ledOn={ledOn}
        showOled={showOled}
        oledText={oledText}
        isDry={isDry}
        programReady={programReady}
        simulating={simulating}
      />
      <FarmerMohan watering={watering} />

      <WaterParticles active={watering} target={[SOIL_BED[0], 0.5, SOIL_BED[2]]} />
      <pointLight position={[DEVICE_ANCHOR[0], 1.2, DEVICE_ANCHOR[2]]} color="#ffee00" intensity={ledOn ? 1.2 : 0} distance={6} />

      <DiyContactShadows position={[0, 0.001, 0]} opacity={0.28} scale={22} blur={2.5} far={1} />
    </>
  );
}

export interface SoilBedSimulation3DProps {
  moisture: number;
  ledOn: boolean;
  simulating: boolean;
  watering?: boolean;
  sunning?: boolean;
  showOled?: boolean;
  oledText?: string;
  isDry?: boolean;
  programReady?: boolean;
}

export default function SoilBedSimulation3D({
  moisture,
  ledOn,
  simulating,
  watering = false,
  sunning = false,
  showOled = false,
  oledText = '---',
  isDry = false,
  programReady = false,
}: SoilBedSimulation3DProps) {
  return (
    <div className="relative h-full w-full bg-[#e3f2fd]">
      {sunning && (
        <div className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-b from-amber-200/35 via-yellow-100/15 to-transparent" />
      )}
      <DiyCanvas
        style={{ width: '100%', height: '100%' }}
        camera={{ position: [7, 11, 12], fov: 38, near: 0.1, far: 120 }}
        shadows
        gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.08 }}
      >
        <Suspense fallback={null}>
          <VillageFarmScene
            moisture={moisture}
            ledOn={ledOn}
            watering={watering}
            sunning={sunning}
            showOled={showOled}
            oledText={oledText}
            isDry={isDry}
            programReady={programReady}
            simulating={simulating}
          />
          <hemisphereLight args={['#c8e6c9', '#5d4037', 0.7]} />
        </Suspense>
        <OrbitControls
          enablePan={false}
          minDistance={8}
          maxDistance={26}
          minPolarAngle={Math.PI / 6}
          maxPolarAngle={Math.PI / 2.3}
          target={[-0.5, 0.5, 0.8]}
          autoRotate={!simulating}
          autoRotateSpeed={0.35}
        />
      </DiyCanvas>
    </div>
  );
}
