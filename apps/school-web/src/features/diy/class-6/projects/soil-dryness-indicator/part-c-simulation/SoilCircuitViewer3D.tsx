'use client';

import { Suspense, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { DiyCanvas } from '@/features/diy/shared/simulation/DiyCanvas';
import { Grid, OrbitControls } from '@react-three/drei';

import * as THREE from 'three';
import { OledScreenMesh } from '@/features/diy/shared/virtual-deployment-arena/three/OledScreenMesh';
import { SOIL_PART_MODELS } from '@/features/diy/class-7/projects/soil-dryness-detection/soilDrynessAssets';
import { useDiyGltf } from '@/features/diy/shared/models';
import { DiyContactShadows } from '@/features/diy/shared/simulation/DiyContactShadows';

useDiyGltf.preload(SOIL_PART_MODELS.arduino);
useDiyGltf.preload(SOIL_PART_MODELS.sensorModule);
useDiyGltf.preload(SOIL_PART_MODELS.sensorProbe);
useDiyGltf.preload(SOIL_PART_MODELS.led);
useDiyGltf.preload(SOIL_PART_MODELS.oled);

function useScaledGLTF(url: string, targetSize: number) {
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

function Wire({
  from,
  to,
  color,
  sag = 0.28,
}: {
  from: [number, number, number];
  to: [number, number, number];
  color: string;
  sag?: number;
}) {
  const geometry = useMemo(() => {
    const p0 = new THREE.Vector3(...from);
    const p2 = new THREE.Vector3(...to);
    const mid = p0.clone().lerp(p2, 0.5);
    mid.y += sag;
    const curve = new THREE.CatmullRomCurve3([p0, mid, p2]);
    return new THREE.TubeGeometry(curve, 24, 0.022, 8, false);
  }, [from, to, sag]);

  return (
    <mesh geometry={geometry} castShadow>
      <meshStandardMaterial color={color} roughness={0.55} metalness={0.15} />
    </mesh>
  );
}

function ArduinoBoard() {
  const { scene } = useDiyGltf(SOIL_PART_MODELS.arduino);
  const obj = useMemo(() => {
    const clone = scene.clone(true);
    const box = new THREE.Box3().setFromObject(clone);
    const xSize = box.max.x - box.min.x;
    const scale = 3.0 / xSize;
    clone.scale.setScalar(scale);
    const box2 = new THREE.Box3().setFromObject(clone);
    clone.position.x -= (box2.max.x + box2.min.x) / 2;
    clone.position.z -= (box2.max.z + box2.min.z) / 2;
    clone.position.y -= box2.min.y;
    return clone;
  }, [scene]);

  return (
    <group position={[0, -0.1, 0]}>
      <primitive object={obj} />
    </group>
  );
}

function SoilSensorModule() {
  const obj = useScaledGLTF(SOIL_PART_MODELS.sensorModule, 0.7);
  return (
    <group position={[-0.95, 0.06, 0]} rotation={[0, Math.PI / 2, 0]}>
      <primitive object={obj} />
    </group>
  );
}

function SoilSensorProbe() {
  const obj = useScaledGLTF(SOIL_PART_MODELS.sensorProbe, 0.5);
  return (
    <group position={[-0.55, 0.02, 0.42]} rotation={[Math.PI / 2.2, 0.3, 0]}>
      <primitive object={obj} />
    </group>
  );
}

function LEDComponent({ ledOn }: { ledOn: boolean }) {
  const obj = useScaledGLTF(SOIL_PART_MODELS.led, 0.36);
  const groupRef = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    const t = clock.getElapsedTime();
    groupRef.current.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      const mat = mesh.material as THREE.MeshStandardMaterial;
      if (!mat?.emissive) return;
      if (ledOn) {
        const pulse = (Math.sin(t * 5) + 1) / 2;
        mat.emissiveIntensity = 1.4 + pulse * 0.8;
      } else {
        mat.emissiveIntensity = 0.25;
      }
    });
  });

  return (
    <group ref={groupRef} position={[0.95, 0.06, 0]}>
      <primitive object={obj} />
      {/* Hidden, not unmounted — the first LED-on would otherwise compile its program. */}
      <mesh visible={ledOn}>
        <sphereGeometry args={[0.2, 16, 16]} />
        <meshStandardMaterial
          color="#ffff00"
          emissive="#ffff00"
          emissiveIntensity={2.2}
          transparent
          opacity={0.1}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

function OledDisplay({
  oledText,
  isDry,
  active,
}: {
  oledText: string;
  isDry: boolean;
  active: boolean;
}) {
  const obj = useScaledGLTF(SOIL_PART_MODELS.oled, 0.58);
  return (
    <group position={[1.18, 0.08, -0.48]} rotation={[0, -0.55, 0]}>
      <primitive object={obj} />
      {active && <OledScreenMesh text={oledText} isDry={isDry} />}
    </group>
  );
}

function AssembledCircuit({
  simulating,
  ledOn,
  showOled,
  oledText,
  isDry,
  programReady,
}: {
  simulating: boolean;
  ledOn: boolean;
  showOled: boolean;
  oledText: string;
  isDry: boolean;
  programReady: boolean;
}) {
  const showLed = ledOn;
  const oledActive = programReady && showOled;

  return (
    <group>
      <ArduinoBoard />
      <SoilSensorModule />
      <SoilSensorProbe />
      <LEDComponent ledOn={showLed} />
      {showOled && <OledDisplay oledText={oledText} isDry={isDry} active={oledActive} />}
      <Wire from={[-0.6, 0.07, 0.06]} to={[0.68, 0.07, 0.06]} color="#e53935" sag={0.22} />
      <Wire from={[-0.6, 0.07, -0.06]} to={[0.68, 0.07, -0.06]} color="#212121" sag={0.2} />
      <Wire from={[-0.95, 0.0, 0.0]} to={[-0.95, -0.08, 0.0]} color="#ffeb3b" sag={0.04} />
      <Wire from={[-0.55, 0.0, 0.35]} to={[-0.85, 0.0, 0.08]} color="#ff9800" sag={0.08} />
      <Wire from={[0.95, 0.0, 0.0]} to={[0.95, -0.08, 0.0]} color="#ffeb3b" sag={0.04} />
      {showOled && (
        <>
          <Wire from={[0.35, 0.07, -0.35]} to={[1.0, 0.07, -0.42]} color="#ab47bc" sag={0.18} />
          <Wire from={[0.35, 0.07, -0.42]} to={[1.0, 0.07, -0.5]} color="#26a69a" sag={0.2} />
        </>
      )}
      <Grid
        args={[40, 40]}
        position={[0, -0.22, 0]}
        cellSize={0.5}
        cellThickness={0.4}
        cellColor="#1a2e1a"
        sectionSize={2.5}
        sectionThickness={0.8}
        sectionColor="#243824"
        fadeDistance={18}
        infiniteGrid
      />
    </group>
  );
}

export interface SoilCircuitViewer3DProps {
  simulating: boolean;
  ledOn: boolean;
  showOled?: boolean;
  oledText?: string;
  isDry?: boolean;
  programReady?: boolean;
}

export function SoilCircuitViewer3D({
  simulating,
  ledOn,
  showOled = false,
  oledText = '---',
  isDry = false,
  programReady = false,
}: SoilCircuitViewer3DProps) {
  return (
    <DiyCanvas
      style={{ width: '100%', height: '100%' }}
      camera={{ position: [0, 1.6, 3.8], fov: 52 }}
      shadows
      gl={{ alpha: true, antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 0.95 }}
    >
      <color attach="background" args={['#87ceeb']} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.225, 0]} receiveShadow>
        <planeGeometry args={[40, 40]} />
        <meshStandardMaterial color="#4ade80" />
      </mesh>
      <ambientLight intensity={0.62} />
      <directionalLight position={[4, 7, 5]} intensity={0.85} castShadow shadow-mapSize={[2048, 2048]} />
      <directionalLight position={[-4, 4, -3]} intensity={0.35} />
      <pointLight position={[-4, 3, -3]} intensity={0.2} color="#69f0ae" />
      <pointLight position={[1, 2, 0]} intensity={ledOn ? 1.0 : 0} color="#ffee00" />
      <Suspense fallback={null}>
        <AssembledCircuit
          simulating={simulating}
          ledOn={ledOn}
          showOled={showOled}
          oledText={oledText}
          isDry={isDry}
          programReady={programReady}
        />
        <DiyContactShadows position={[0, -0.22, 0]} opacity={0.4} scale={7} blur={2} />
        <hemisphereLight args={['#dcedc8', '#37474f', 0.45]} />
      </Suspense>
      <OrbitControls
        enablePan={false}
        minDistance={2}
        maxDistance={9}
        minPolarAngle={Math.PI / 6}
        maxPolarAngle={Math.PI / 1.8}
        autoRotate={!simulating}
        autoRotateSpeed={0.5}
      />
    </DiyCanvas>
  );
}
