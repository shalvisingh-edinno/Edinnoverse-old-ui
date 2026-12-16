'use client';

import { Suspense, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { DiyCanvas } from '@/features/diy/shared/simulation/DiyCanvas';
import { Html, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { DiyModelsLoadingCover } from '@/features/diy/shared/DiyModelsLoadingCover';
import {
  SceneReadySignal,
  useSimulationSceneGate,
} from '@/features/diy/shared/simulation/useSimulationSceneGate';
import { useSimulationAssetWaves } from '@/features/diy/shared/simulation/useSimulationAssetWaves';
import {
  BrightNightStars,
  ENV_MODELS,
  RoadsideScenery,
  type SceneryPlacement,
} from '@/features/diy/shared/simulation/environment';
import {
  CORRIDOR_CENTER_X,
  CORRIDOR_FLOOR_Y,
  CORRIDOR_LENGTH,
  GuardWalker,
} from './MotionCorridorActors';
import {
  preloadMotionRestAssets,
  releaseMotionRestAssets,
  warmupMotionSimulationAssets,
} from './preloadMotionSimulationAssets';
import { useDiyGltf } from '@/features/diy/shared/models';

const SCHOOL_URL = '/models/motion-detection-light/high_school.glb';
const MOON_URL = ENV_MODELS.moon;
const CRADLE_URL = '/models/motion-detection-light/sprog3_dcc_command_station_programmer_cradle.glb';
const BANANA_URL = '/models/motion-detection-light/banana_plant_with_pot.glb';
const POTHOS_URL = '/models/motion-detection-light/free_pothos_potted_plant_-_money_plant.glb';

const NIGHT_SKY = '#050508';

/** Keep camera presets unchanged. */
const OVERVIEW_CAMERA: { position: [number, number, number]; target: [number, number, number] } = {
  position: [0, 16, 58],
  target: [0, 5, 0],
};

const CORRIDOR_CAMERA: { position: [number, number, number]; target: [number, number, number] } = {
  position: [CORRIDOR_CENTER_X, CORRIDOR_FLOOR_Y + 1.6, 9.8],
  target: [CORRIDOR_CENTER_X, CORRIDOR_FLOOR_Y + 1.35, -4],
};

export type MotionCameraMode = 'overview' | 'corridor';

const SCHOOL_CAMPUS_TREES = {
  stylized: [
    { position: [-30, 0, 20], rotationY: 0.3, size: 5.8 },
    { position: [30, 0, 18], rotationY: -0.5, size: 6.0 },
    { position: [-30, 0, -18], rotationY: 1.0, size: 5.6 },
    { position: [30, 0, -20], rotationY: 0.7, size: 5.9 },
    { position: [-29, 0, 4], rotationY: -0.2, size: 5.5 },
    { position: [29, 0, 2], rotationY: 1.3, size: 5.7 },
  ] as const satisfies readonly SceneryPlacement[],
  monstera: [
    { position: [-28, 0, 26], rotationY: 0.6, size: 3.6 },
    { position: [28, 0, 24], rotationY: -0.9, size: 3.8 },
    { position: [-28, 0, -26], rotationY: 1.2, size: 3.5 },
    { position: [28, 0, -28], rotationY: 0.2, size: 3.7 },
  ] as const satisfies readonly SceneryPlacement[],
  mango: [
    { position: [-31, 0, 12], rotationY: 0.8, size: 6.4 },
    { position: [31, 0, 10], rotationY: -1.1, size: 6.6 },
    { position: [-31, 0, -8], rotationY: 0.4, size: 6.2 },
    { position: [31, 0, -10], rotationY: 1.5, size: 6.5 },
    { position: [-14, 0, 28], rotationY: 0.3, size: 5.8 },
    { position: [14, 0, 29], rotationY: -0.6, size: 6.0 },
  ] as const satisfies readonly SceneryPlacement[],
  animate: [
    { position: [-29, 0, -30], rotationY: 0.4, size: 5.0 },
    { position: [29, 0, -32], rotationY: -0.5, size: 5.2 },
    { position: [-12, 0, -30], rotationY: 1.0, size: 4.8 },
    { position: [12, 0, -29], rotationY: -0.8, size: 5.0 },
  ] as const satisfies readonly SceneryPlacement[],
} as const;

const SCHOOL_CAMPUS_BUILDINGS = [
  { position: [-38, 0, 16], rotationY: Math.PI / 2, size: 15 },
  { position: [-39, 0, 0], rotationY: Math.PI / 2 + 0.06, size: 13 },
  { position: [-38, 0, -16], rotationY: Math.PI / 2 - 0.04, size: 16 },
  { position: [-40, 0, 28], rotationY: Math.PI / 2, size: 12 },
  { position: [38, 0, 14], rotationY: -Math.PI / 2, size: 15 },
  { position: [39, 0, -2], rotationY: -Math.PI / 2 + 0.08, size: 14 },
  { position: [38, 0, -18], rotationY: -Math.PI / 2, size: 17 },
  { position: [40, 0, 26], rotationY: -Math.PI / 2 - 0.05, size: 13 },
] as const satisfies readonly SceneryPlacement[];

type FitMode = 'center' | 'ground' | 'wall';

function fitClone(source: THREE.Object3D, targetSize: number, mode: FitMode = 'center') {
  const root = source.clone(true);
  const box = new THREE.Box3().setFromObject(root);
  const size = box.getSize(new THREE.Vector3());
  root.scale.setScalar(targetSize / Math.max(size.x, size.y, size.z, 0.01));
  root.updateMatrixWorld(true);
  const box2 = new THREE.Box3().setFromObject(root);
  const center = box2.getCenter(new THREE.Vector3());
  root.position.x -= center.x;
  root.position.z -= center.z;
  if (mode === 'ground') root.position.y -= box2.min.y;
  else if (mode === 'wall') root.position.y -= center.y;
  else root.position.y -= center.y;

  root.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    mesh.frustumCulled = true;
  });
  return root;
}

function useFittedGLTF(url: string, targetSize: number, mode: FitMode = 'center') {
  const { scene } = useDiyGltf(url);
  return useMemo(() => fitClone(scene, targetSize, mode), [scene, targetSize, mode]);
}

function CameraRig({ mode }: { mode: MotionCameraMode }) {
  const controlsRef = useRef<{
    target: THREE.Vector3;
    update: () => void;
    minDistance: number;
    maxDistance: number;
  } | null>(null);
  const { camera } = useThree();
  const corridor = mode === 'corridor';

  useLayoutEffect(() => {
    const preset = corridor ? CORRIDOR_CAMERA : OVERVIEW_CAMERA;
    camera.position.set(...preset.position);
    camera.lookAt(...preset.target);
    camera.updateProjectionMatrix();
    const controls = controlsRef.current;
    if (!controls) return;
    controls.target.set(...preset.target);
    controls.minDistance = corridor ? 1.5 : 8;
    controls.maxDistance = corridor ? 14 : 55;
    controls.update();
  }, [camera, corridor]);

  useFrame(() => {
    const controls = controlsRef.current;
    if (!controls) return;
    controls.minDistance = corridor ? 1.5 : 8;
    controls.maxDistance = corridor ? 14 : 55;
    controls.update();
  });

  return (
    <OrbitControls
      ref={controlsRef as never}
      makeDefault
      enablePan
      enableDamping
      dampingFactor={0.06}
      minPolarAngle={corridor ? Math.PI / 3.6 : 0.12}
      maxPolarAngle={corridor ? Math.PI / 2.05 : Math.PI / 2.02}
      minDistance={corridor ? 1.5 : 8}
      maxDistance={corridor ? 14 : 55}
      target={corridor ? CORRIDOR_CAMERA.target : OVERVIEW_CAMERA.target}
      rotateSpeed={0.8}
    />
  );
}

function Wire({
  from,
  to,
  color,
  sag = 0.04,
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
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3([p0, mid, p2]), 12, 0.008, 5, false);
  }, [from, to, sag]);

  return (
    <mesh geometry={geometry}>
      <meshStandardMaterial color={color} roughness={0.55} metalness={0.1} />
    </mesh>
  );
}

function ArduinoInCradle() {
  const { scene } = useDiyGltf('/models/common/arduino-uno.glb');
  const obj = useMemo(() => fitClone(scene, 0.24, 'ground'), [scene]);
  return (
    <group position={[0, 0.015, 0.015]} rotation={[-0.08, 0, 0]}>
      <primitive object={obj} />
    </group>
  );
}

function LEDComponent({ ledOn }: { ledOn: boolean }) {
  const obj = useFittedGLTF('/models/common/led.glb', 0.1, 'center');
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
        mat.emissive.set('#ff1744');
        mat.emissiveIntensity = 3.2 + Math.sin(t * 8) * 0.9;
        if (mat.color) mat.color.set('#ff5252');
      } else {
        mat.emissive.set('#4a1515');
        mat.emissiveIntensity = 0.12;
        if (mat.color) mat.color.set('#b71c1c');
      }
    });
  });
  return (
    <group ref={groupRef} position={[0.16, 0.04, 0.04]}>
      <primitive object={obj} />
      {/* Always mounted — unmounting changes numPointLights and recompiles every shader. */}
      <pointLight color="#ff1744" intensity={ledOn ? 1.1 : 0} distance={1.2} decay={2} position={[0, 0.03, 0.04]} />
    </group>
  );
}
function PIRSensorModel({ active }: { active: boolean }) {
  const obj = useFittedGLTF('/models/common/PIR sensor.glb', 0.12, 'center');
  const ref = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = clock.getElapsedTime();
    ref.current.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      const mat = mesh.material as THREE.MeshStandardMaterial;
      if (!mat?.emissive) return;
      mat.emissive.set('#7c4dff');
      mat.emissiveIntensity = active ? 1 + Math.sin(t * 6) * 0.25 : 0.2;
    });
  });
  return (
    <group ref={ref} position={[-0.16, 0.04, 0.04]}>
      <primitive object={obj} />
    </group>
  );
}

/**
 * Compact Arduino board on the front face of the left entrance pillar.
 * Scaled down so it reads as a wall-mounted board, not a large panel.
 */
function WallMountedCircuit({ ledOn, motionDetected }: { ledOn: boolean; motionDetected: boolean }) {
  const cradle = useFittedGLTF(CRADLE_URL, 0.28, 'center');

  return (
    <group position={[-1.08, CORRIDOR_FLOOR_Y + 1.45, 8.22]} scale={0.48}>
      {/* Slim backing plate — board-sized on the green wall */}
      <mesh position={[0, 0, -0.015]}>
        <boxGeometry args={[0.55, 0.4, 0.03]} />
        <meshStandardMaterial color="#1b5e20" roughness={0.75} metalness={0.05} />
      </mesh>
      {/* Tip desk Arduino (+Y) so the board faces the camera (+Z) */}
      <group position={[0, 0, 0.04]} rotation={[-Math.PI / 2, 0, 0]}>
        <primitive object={cradle} />
        <ArduinoInCradle />
        <PIRSensorModel active={motionDetected} />
        <LEDComponent ledOn={ledOn} />
        <Wire from={[-0.1, 0.03, 0.04]} to={[-0.04, 0.025, 0.05]} color="#7c4dff" />
        <Wire from={[0.04, 0.025, 0.05]} to={[0.1, 0.03, 0.04]} color="#e53935" />
      </group>
      <Html position={[0, 0.3, 0.08]} center distanceFactor={5}>
        <div className="rounded border border-emerald-400/40 bg-slate-900/85 px-1.5 py-0.5 text-[8px] font-bold text-emerald-100 whitespace-nowrap pointer-events-none shadow-lg">
          Motion Detection System
        </div>
      </Html>
    </group>
  );
}

/**
 * Large indoor potted plants at each corridor corner — visible from the corridor camera.
 * Banana + pothos from LMS folder API.
 */
function CorridorPlants() {
  const banana = useFittedGLTF(BANANA_URL, 1.55, 'ground');
  const pothos = useFittedGLTF(POTHOS_URL, 0.95, 'ground');

  const plants = useMemo(() => {
    // Four corridor corners (near entrance + far doors), plus mid-wall accents
    const placements: {
      kind: 'banana' | 'pothos';
      position: [number, number, number];
      rotationY: number;
    }[] = [
      // Near entrance — left & right (closest to camera)
      { kind: 'banana', position: [-1.08, CORRIDOR_FLOOR_Y, 7.4], rotationY: 0.5 },
      { kind: 'pothos', position: [1.08, CORRIDOR_FLOOR_Y, 7.5], rotationY: -0.55 },
      // Mid corridor corners
      { kind: 'pothos', position: [-1.08, CORRIDOR_FLOOR_Y, 2.4], rotationY: 0.25 },
      { kind: 'banana', position: [1.08, CORRIDOR_FLOOR_Y, 2.2], rotationY: -0.35 },
      // Far end near doors — left & right
      { kind: 'banana', position: [-1.08, CORRIDOR_FLOOR_Y, -6.6], rotationY: 0.4 },
      { kind: 'pothos', position: [1.08, CORRIDOR_FLOOR_Y, -6.5], rotationY: -0.3 },
    ];

    return placements.map((p, i) => ({
      ...p,
      object: (p.kind === 'banana' ? banana : pothos).clone(true),
      key: `${p.kind}-${i}`,
    }));
  }, [banana, pothos]);

  return (
    <group>
      {plants.map((p) => (
        <group key={p.key} position={p.position} rotation={[0, p.rotationY, 0]}>
          <primitive object={p.object} />
        </group>
      ))}
    </group>
  );
}

function HighSchoolBuilding() {
  const { scene } = useDiyGltf(SCHOOL_URL);
  const school = useMemo(() => {
    const root = scene.clone(true);
    root.position.set(0, 0, 0);
    root.rotation.set(0, 0, 0);
    root.scale.set(1, 1, 1);
    root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(root);
    const size = box.getSize(new THREE.Vector3());
    root.scale.setScalar(38 / Math.max(size.x, size.z, 0.01));
    root.updateMatrixWorld(true);
    const box2 = new THREE.Box3().setFromObject(root);
    const center = box2.getCenter(new THREE.Vector3());
    root.position.x -= center.x;
    root.position.z -= center.z;
    root.position.y -= box2.min.y;
    root.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = false;
      mesh.receiveShadow = true;
      mesh.frustumCulled = true;
    });
    return root;
  }, [scene]);

  return <primitive object={school} />;
}

function NightMoon() {
  const { scene } = useDiyGltf(MOON_URL);
  const moon = useMemo(() => {
    const root = fitClone(scene, 2.4, 'center');
    root.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.frustumCulled = false;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      mats.forEach((mat) => {
        const m = mat as THREE.MeshStandardMaterial;
        if (!m) return;
        m.fog = false;
        if ('emissiveIntensity' in m) m.emissiveIntensity = Math.max(m.emissiveIntensity ?? 0, 0.4);
      });
    });
    return root;
  }, [scene]);

  return (
    <group position={[-16, 30, -42]}>
      <primitive object={moon} />
    </group>
  );
}

function NightCampusGround() {
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]}>
        <planeGeometry args={[110, 110]} />
        <meshStandardMaterial color="#2a3a28" roughness={0.96} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 18]}>
        <planeGeometry args={[24, 16]} />
        <meshStandardMaterial color="#3a424c" roughness={0.9} />
      </mesh>
    </group>
  );
}

/** Dim night corridor — brightens when the motion light is on. */
function CorridorAmbientLights({ lit }: { lit: boolean }) {
  const lightsRef = useRef<(THREE.PointLight | null)[]>([]);
  const matsRef = useRef<(THREE.MeshStandardMaterial | null)[]>([]);
  const boostRef = useRef<THREE.PointLight | null>(null);

  useFrame(() => {
    const target = lit ? 0.75 : 0.035;
    const emissive = lit ? 0.7 : 0.02;
    lightsRef.current.forEach((l) => {
      if (l) l.intensity = THREE.MathUtils.lerp(l.intensity, target, 0.12);
    });
    matsRef.current.forEach((m) => {
      if (!m) return;
      m.emissiveIntensity = THREE.MathUtils.lerp(m.emissiveIntensity, emissive, 0.12);
      m.color.set(lit ? '#fff8e1' : '#1a2030');
      m.emissive.set(lit ? '#ffe082' : '#0c1018');
    });
    if (boostRef.current) {
      boostRef.current.intensity = THREE.MathUtils.lerp(boostRef.current.intensity, lit ? 1.1 : 0, 0.12);
    }
  });

  return (
    <group>
      {[-6, -2, 2, 6].map((z, i) => (
        <group key={z} position={[0, CORRIDOR_FLOOR_Y + 2.55, z]}>
          <pointLight
            ref={(el) => {
              lightsRef.current[i] = el;
            }}
            intensity={0.035}
            color="#fff3c4"
            distance={9}
            decay={1.85}
          />
          <mesh>
            <boxGeometry args={[1.1, 0.06, 0.28]} />
            <meshStandardMaterial
              ref={(el) => {
                matsRef.current[i] = el as THREE.MeshStandardMaterial | null;
              }}
              color="#1a2030"
              emissive="#0c1018"
              emissiveIntensity={0.02}
            />
          </mesh>
        </group>
      ))}
      <pointLight
        ref={(el) => {
          boostRef.current = el;
        }}
        position={[0, CORRIDOR_FLOOR_Y + 1.55, 0]}
        intensity={0}
        color="#ffe8b8"
        distance={11}
        decay={1.65}
      />
    </group>
  );
}

export interface MotionCorridorViewer3DProps {
  ledOn: boolean;
  motionDetected: boolean;
  guardWalking: boolean;
  cameraMode?: MotionCameraMode;
  onEnterZone: () => void;
  onLeaveZone: () => void;
  onWalkComplete: () => void;
}

export function MotionCorridorViewer3D({
  ledOn,
  motionDetected,
  guardWalking,
  cameraMode = 'overview',
  onEnterZone,
  onLeaveZone,
  onWalkComplete,
}: MotionCorridorViewer3DProps) {
  // Circuit LED stays ON for the same window as the roof lights.
  const corridorLit = guardWalking || ledOn;
  const { sceneReady, firstWaveReady, markSceneReady, markFirstWaveReady, coverVisible } =
    useSimulationSceneGate();

  useSimulationAssetWaves(
    warmupMotionSimulationAssets,
    preloadMotionRestAssets,
    firstWaveReady,
    releaseMotionRestAssets,
  );

  return (
    <div className="relative h-full w-full min-h-[280px] overflow-hidden bg-[#050508]">
      <DiyModelsLoadingCover visible={coverVisible} />
      <DiyCanvas
        style={{ width: '100%', height: '100%' }}
        camera={{ position: OVERVIEW_CAMERA.position, fov: 48, near: 0.1, far: 280 }}
        dpr={[1, 1.75]}
        shadows
        gl={{ toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05 }}
      >
        <color attach="background" args={[NIGHT_SKY]} />
        <fog attach="fog" args={[NIGHT_SKY, 55, 130]} />
        <BrightNightStars count={4500} />

        <ambientLight intensity={0.42} color="#c5d0e0" />
        <directionalLight position={[18, 28, 12]} intensity={0.85} color="#fff8e1" castShadow={false} />
        <hemisphereLight args={['#90caf9', '#1a237e', 0.28]} />
        <pointLight position={[-16, 30, -42]} color="#e8eeff" intensity={0.9} distance={130} decay={1.3} />

        <Suspense fallback={null}>
          <NightMoon />
          <NightCampusGround />
          <HighSchoolBuilding />
          <SceneReadySignal onReady={markSceneReady} />
          <SceneReadySignal onReady={markFirstWaveReady} />
        </Suspense>

        {sceneReady && (
          <Suspense fallback={null}>
            <RoadsideScenery
              trees={SCHOOL_CAMPUS_TREES}
              buildings={SCHOOL_CAMPUS_BUILDINGS}
              buildingShadows={false}
            />
            <CorridorAmbientLights lit={corridorLit} />
            <CorridorPlants />
            <WallMountedCircuit ledOn={corridorLit} motionDetected={motionDetected} />
            <GuardWalker
              walking={guardWalking}
              corridorLength={CORRIDOR_LENGTH}
              onEnterZone={onEnterZone}
              onLeaveZone={onLeaveZone}
              onWalkComplete={onWalkComplete}
            />
          </Suspense>
        )}

        <CameraRig mode={cameraMode} />
      </DiyCanvas>
    </div>
  );
}
