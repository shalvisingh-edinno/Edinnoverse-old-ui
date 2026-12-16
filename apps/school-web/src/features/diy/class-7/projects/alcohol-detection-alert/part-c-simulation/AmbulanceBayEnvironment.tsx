'use client';

import { Suspense, useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { ClientCanvas } from '@/components/three/ClientCanvas';
import { DiyModelsLoadingCover } from '@/features/diy/shared/DiyModelsLoadingCover';
import { BrightNightStars, ENV_MODELS, fitGltfClone } from '@/features/diy/shared/simulation/environment';
import {
  SceneReadySignal,
  useSimulationSceneGate,
} from '@/features/diy/shared/simulation/useSimulationSceneGate';
import { useSimulationAssetWaves } from '@/features/diy/shared/simulation/useSimulationAssetWaves';
import { HospitalExteriorCommonEnvironment } from '@/features/diy/class-6/projects/temperature-monitor/part-c-simulation/HospitalExteriorCommonEnvironment';
import type { CameraPresetId, CoordinatorMood, DeparturePhase, DriverState, LightingMode } from './ambulanceBayTypes';
import {
  CAMERA_PRESETS,
  HOSPITAL_EXTERIOR_CAMERA,
  MR_ARORA_POS,
  PRIMARY_AMBULANCE_POS,
  STATION_ORIGIN,
  STATION_YAW,
} from './ambulanceBayTypes';
import { ALCOHOL_MODELS } from './alcoholAssets';
import {
  BreathStandProp,
  CoordinatorActor,
  DriverActor,
  HospitalAmbientSet,
  ParkedFleetAmbulances,
  RealisticAmbulance,
} from './HospitalSceneActors';
import {
  preloadAlcoholRestAssets,
  releaseAlcoholRestAssets,
  warmupAlcoholSimulationAssets,
} from './preloadAlcoholSimulationAssets';
import { useDiyGltf } from '@/features/diy/shared/models';
import { DiyContactShadows } from '@/features/diy/shared/simulation/DiyContactShadows';

const HOSPITAL_URL = ALCOHOL_MODELS.hospital;
const SUN_URL = ENV_MODELS.sun;
const MOON_URL = ENV_MODELS.moon;
const HOSPITAL_WIDTH = 20;
const HOSPITAL_YAW = Math.PI / 2;
const HOSPITAL_FRONT_Z = -1.0;
const HOSPITAL_Y_LIFT = 0.18;
const TILE = 0.95;
const TILE_X_MIN = -11;
const TILE_X_MAX = 11;
const TILE_Z_MIN = -15;
const TILE_Z_MAX = 5;

function computeSkySunPosition(): [number, number, number] {
  const cam = new THREE.Vector3(...HOSPITAL_EXTERIOR_CAMERA.position);
  const target = new THREE.Vector3(...HOSPITAL_EXTERIOR_CAMERA.target);
  const view = target.clone().sub(cam).normalize();
  const right = new THREE.Vector3().crossVectors(view, new THREE.Vector3(0, 1, 0)).normalize();
  const pos = target
    .clone()
    .addScaledVector(view, 72)
    .add(new THREE.Vector3(0, 22, 0))
    .addScaledVector(right, 2);
  return [pos.x, pos.y, pos.z];
}

const SKY_SUN_POS = computeSkySunPosition();
const SKY_SUN_DIAMETER = 3.8;
const SKY_MOON_DIAMETER = 2.6;
const NIGHT_SKY = '#05070e';

function computeSkyMoonPosition(): [number, number, number] {
  const cam = new THREE.Vector3(...HOSPITAL_EXTERIOR_CAMERA.position);
  const target = new THREE.Vector3(...HOSPITAL_EXTERIOR_CAMERA.target);
  const view = target.clone().sub(cam).normalize();
  const right = new THREE.Vector3().crossVectors(view, new THREE.Vector3(0, 1, 0)).normalize();
  const pos = target
    .clone()
    .addScaledVector(view, 78)
    .add(new THREE.Vector3(0, 26, 0))
    .addScaledVector(right, -16);
  return [pos.x, pos.y, pos.z];
}

const SKY_MOON_POS = computeSkyMoonPosition();

function useScaledClone(url: string, targetSize: number) {
  const { scene } = useDiyGltf(url);
  return useMemo(() => {
    const clone = scene.clone(true);
    const box = new THREE.Box3().setFromObject(clone);
    const size = box.getSize(new THREE.Vector3());
    clone.scale.setScalar(targetSize / Math.max(size.x, size.y, size.z));
    const b2 = new THREE.Box3().setFromObject(clone);
    clone.position.sub(b2.getCenter(new THREE.Vector3()));
    clone.position.y += b2.getSize(new THREE.Vector3()).y / 2;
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

function HospitalBuilding() {
  const { scene } = useDiyGltf(HOSPITAL_URL);
  const hospital = useMemo(() => {
    const model = scene.clone(true);
    const wrapper = new THREE.Group();
    wrapper.add(model);
    wrapper.rotation.y = HOSPITAL_YAW;
    wrapper.updateMatrixWorld(true);

    const box0 = new THREE.Box3().setFromObject(wrapper);
    const size0 = box0.getSize(new THREE.Vector3());
    const scale = HOSPITAL_WIDTH / Math.max(size0.x, size0.z, 0.01);
    wrapper.scale.setScalar(scale);
    wrapper.updateMatrixWorld(true);

    let box = new THREE.Box3().setFromObject(wrapper);
    const center = box.getCenter(new THREE.Vector3());
    wrapper.position.x -= center.x;
    wrapper.position.z -= center.z;
    wrapper.position.y -= box.min.y;
    wrapper.updateMatrixWorld(true);

    box = new THREE.Box3().setFromObject(wrapper);
    wrapper.position.z += HOSPITAL_FRONT_Z - box.max.z;
    wrapper.updateMatrixWorld(true);
    box = new THREE.Box3().setFromObject(wrapper);
    wrapper.position.y -= box.min.y;
    wrapper.position.y += HOSPITAL_Y_LIFT;
    wrapper.updateMatrixWorld(true);

    wrapper.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      mats.forEach((mat) => {
        if (!mat) return;
        const std = mat as THREE.MeshStandardMaterial;
        const maps = [std.map, std.normalMap, std.roughnessMap, std.metalnessMap, std.aoMap, std.emissiveMap];
        maps.forEach((tex) => {
          if (!tex) return;
          tex.anisotropy = 16;
          tex.generateMipmaps = true;
          tex.minFilter = THREE.LinearMipmapLinearFilter;
          tex.magFilter = THREE.LinearFilter;
          tex.needsUpdate = true;
        });
        if (std.map) std.map.colorSpace = THREE.SRGBColorSpace;
        if (std.emissiveMap) std.emissiveMap.colorSpace = THREE.SRGBColorSpace;
        std.needsUpdate = true;
      });
    });
    return wrapper;
  }, [scene]);

  return <primitive object={hospital} />;
}

function SkySun({ visible }: { visible: boolean }) {
  const { scene } = useDiyGltf(SUN_URL);
  const sun = useMemo(() => {
    const root = new THREE.Group();
    const clone = scene.clone(true);
    clone.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      mesh.frustumCulled = false;
      mesh.renderOrder = 999;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      mesh.material = mats.map((mat) => {
        if (!mat) return new THREE.MeshBasicMaterial({ color: '#ffcc33', toneMapped: false });
        const std = mat as THREE.MeshStandardMaterial;
        return new THREE.MeshBasicMaterial({
          map: std.map ?? undefined,
          color: '#ffeb3b',
          toneMapped: false,
          depthTest: true,
          depthWrite: false,
        });
      });
      if (Array.isArray(mesh.material) && mesh.material.length === 1) {
        mesh.material = mesh.material[0];
      }
    });
    const box = new THREE.Box3().setFromObject(clone);
    const size = box.getSize(new THREE.Vector3());
    clone.scale.setScalar(SKY_SUN_DIAMETER / Math.max(size.x, size.y, size.z, 0.01));
    const b2 = new THREE.Box3().setFromObject(clone);
    clone.position.sub(b2.getCenter(new THREE.Vector3()));
    root.add(clone);

    const glow = new THREE.Mesh(
      new THREE.SphereGeometry(SKY_SUN_DIAMETER * 0.62, 24, 24),
      new THREE.MeshBasicMaterial({
        color: '#fff176',
        transparent: true,
        opacity: 0.25,
        toneMapped: false,
        depthTest: true,
        depthWrite: false,
      }),
    );
    glow.renderOrder = 998;
    root.add(glow);
    return root;
  }, [scene]);

  return (
    <group position={SKY_SUN_POS} renderOrder={999}>
      <primitive object={sun} visible={visible} />
      {/* Light stays mounted at zero intensity: returning null removed it from
          the scene, and light counts are part of every material's shader program
          cache key — so Day/Night recompiled every shader in the scene. */}
      <pointLight color="#fff8e1" intensity={visible ? 2.8 : 0} distance={120} decay={1.2} />
    </group>
  );
}

function NightMoon({ visible }: { visible: boolean }) {
  const { scene } = useDiyGltf(MOON_URL);
  const moon = useMemo(() => {
    const root = fitGltfClone(scene, SKY_MOON_DIAMETER, {
      groundY: false,
      castShadow: false,
      receiveShadow: false,
    });
    root.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      mesh.frustumCulled = false;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      const next = mats.map((mat) => {
        const old = mat as THREE.MeshStandardMaterial;
        if (old.map) old.map.colorSpace = THREE.SRGBColorSpace;
        return new THREE.MeshBasicMaterial({
          color: '#ffffff',
          map: old.map,
          fog: false,
          toneMapped: false,
          depthTest: true,
          depthWrite: false,
        });
      });
      mesh.material = Array.isArray(mesh.material) ? next : next[0]!;
    });
    return root;
  }, [scene]);

  return (
    <group position={SKY_MOON_POS}>
      <primitive object={moon} visible={visible} />
      {/* Light stays mounted at zero intensity: returning null removed it from
          the scene, and light counts are part of every material's shader program
          cache key — so Day/Night recompiled every shader in the scene. */}
      <pointLight color="#e8eeff" intensity={visible ? 1.15 : 0} distance={180} decay={1.15} />
    </group>
  );
}

function GroundTiles() {
  const tiles = useMemo(() => {
    const items: { x: number; z: number; shade: number }[] = [];
    for (let xi = TILE_X_MIN; xi <= TILE_X_MAX; xi += 1) {
      for (let zi = TILE_Z_MIN; zi <= TILE_Z_MAX; zi += 1) {
        items.push({ x: xi * TILE, z: zi * TILE, shade: (xi + zi) & 1 });
      }
    }
    return items;
  }, []);

  const padW = (TILE_X_MAX - TILE_X_MIN + 1) * TILE;
  const padD = (TILE_Z_MAX - TILE_Z_MIN + 1) * TILE;
  const padCx = ((TILE_X_MIN + TILE_X_MAX) / 2) * TILE;
  const padCz = ((TILE_Z_MIN + TILE_Z_MAX) / 2) * TILE;

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.08, -15]} receiveShadow>
        <planeGeometry args={[140, 180]} />
        <meshStandardMaterial color="#2f4a32" roughness={0.96} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[padCx, 0.005, padCz]} receiveShadow>
        <planeGeometry args={[padW + 0.15, padD + 0.15]} />
        <meshStandardMaterial color="#94a3b8" roughness={0.9} />
      </mesh>
      {tiles.map((t) => (
        <mesh
          key={`${t.x}-${t.z}`}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[t.x, 0.02, t.z]}
          receiveShadow
        >
          <planeGeometry args={[TILE - 0.05, TILE - 0.05]} />
          <meshStandardMaterial color={t.shade ? '#e2e8f0' : '#f8fafc'} roughness={0.6} metalness={0} />
        </mesh>
      ))}
    </group>
  );
}

function CameraPresetRig({ preset }: { preset: CameraPresetId }) {
  const { camera } = useThree();
  const controls = useThree((s) => s.controls as { target: THREE.Vector3; update: () => void } | null);
  const goalPos = useRef(new THREE.Vector3());
  const goalTarget = useRef(new THREE.Vector3());
  const animating = useRef(false);

  useEffect(() => {
    const p = CAMERA_PRESETS[preset];
    goalPos.current.set(...p.position);
    goalTarget.current.set(...p.target);
    animating.current = true;
    if ('fov' in camera) {
      (camera as THREE.PerspectiveCamera).fov = preset === 'bay' ? HOSPITAL_EXTERIOR_CAMERA.fov : 42;
      camera.updateProjectionMatrix();
    }
  }, [camera, preset]);

  useFrame(() => {
    if (!animating.current) return;
    camera.position.lerp(goalPos.current, 0.14);
    if (controls) {
      controls.target.lerp(goalTarget.current, 0.16);
      controls.update();
    }
    const posDone = camera.position.distanceTo(goalPos.current) < 0.06;
    const tgtDone = !controls || controls.target.distanceTo(goalTarget.current) < 0.06;
    if (posDone && tgtDone) {
      camera.position.copy(goalPos.current);
      if (controls) {
        controls.target.copy(goalTarget.current);
        controls.update();
      }
      animating.current = false;
    }
  });

  return null;
}

function HospitalPlazaAtmosphere({ night }: { night: boolean }) {
  const background = night ? NIGHT_SKY : '#ebe2b4';
  return (
    <>
      <color attach="background" args={[background]} />
      <fog attach="fog" args={[night ? NIGHT_SKY : '#ebe2b4', night ? 48 : 48, night ? 140 : 160]} />
      <ambientLight intensity={night ? 0.38 : 0.72} color={night ? '#dfe7f2' : '#fff8e1'} />
      {/* Props, not args: changing args rebuilds the light on every Day/Night switch. */}
      <hemisphereLight
        color={night ? '#90caf9' : '#ffe9b0'}
        groundColor={night ? '#1a237e' : '#4a6b42'}
        intensity={night ? 0.34 : 0.52}
      />
      <directionalLight
        position={night ? SKY_MOON_POS : SKY_SUN_POS}
        intensity={night ? 0.42 : 1.25}
        color={night ? '#d8e4ff' : '#fff8e1'}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0002}
      />
      {/*
        Daytime fill lights, mounted always and dimmed at night.

        Gating them on `!night` added three lights to the scene the first time
        the student switched Night → Day. numDirLights and numPointLights are
        part of every material's shader program cache key, so that one click
        invalidated and recompiled every shader in the scene — several seconds
        of freeze, and only on the first switch because the programs are then
        cached.
      */}
      <directionalLight position={[-10, 10, 6]} intensity={night ? 0 : 0.4} color="#ffe9a8" />
      <directionalLight position={[8, 6, -4]} intensity={night ? 0 : 0.28} color="#fffde7" />
      <pointLight
        position={[0, 3.2, -3]}
        intensity={night ? 0 : 0.35}
        distance={18}
        decay={2}
        color="#fff8e1"
      />
    </>
  );
}

const TABLE_H = 0.78;
const TABLE_W = 0.92;
const TABLE_D = 0.58;
const TABLE_TOP_Y = TABLE_H;

function CircuitLed({ lit }: { lit: boolean }) {
  const led = useScaledClone(ALCOHOL_MODELS.led, 0.14);
  const ref = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (!ref.current) return;
    const pulse = lit ? 2.2 + Math.sin(clock.getElapsedTime() * 12) * 0.6 : 0.1;
    ref.current.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      const mat = mesh.material as THREE.MeshStandardMaterial;
      if (!mat?.emissive) return;
      mat.emissive.set(lit ? '#ff1744' : '#333333');
      mat.emissiveIntensity = pulse;
    });
  });

  return (
    <group ref={ref} position={[0.28, TABLE_TOP_Y + 0.02, 0.1]}>
      <primitive object={led} />
      <pointLight color="#ff1744" intensity={lit ? 1.6 : 0} distance={1.6} decay={2} />
    </group>
  );
}

function CircuitBuzzer({ active }: { active: boolean }) {
  const buzzer = useScaledClone(ALCOHOL_MODELS.buzzer, 0.11);
  const ref = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (!ref.current) return;
    const pulse = active ? 1.05 + Math.sin(clock.getElapsedTime() * 18) * 0.08 : 1;
    ref.current.scale.setScalar(pulse);
  });

  return (
    <group ref={ref} position={[0.28, TABLE_TOP_Y + 0.015, -0.12]}>
      <primitive object={buzzer} />
    </group>
  );
}

function BreathStationRig({
  ledOn,
  buzzerActive,
}: {
  ledOn: boolean;
  buzzerActive: boolean;
}) {
  const arduino = useScaledClone(ALCOHOL_MODELS.arduino, 0.38);
  const mq3 = useScaledClone(ALCOHOL_MODELS.mq3, 0.16);

  const legPositions: [number, number][] = [
    [-TABLE_W / 2 + 0.06, -TABLE_D / 2 + 0.06],
    [TABLE_W / 2 - 0.06, -TABLE_D / 2 + 0.06],
    [-TABLE_W / 2 + 0.06, TABLE_D / 2 - 0.06],
    [TABLE_W / 2 - 0.06, TABLE_D / 2 - 0.06],
  ];

  return (
    <group position={[STATION_ORIGIN[0], 0, STATION_ORIGIN[2]]} rotation={[0, STATION_YAW, 0]}>
      <pointLight position={[0, 1.15, 0.35]} intensity={0.45} distance={2.6} color="#fecdd3" />
      {legPositions.map(([lx, lz], i) => (
        <mesh key={`leg-${i}`} position={[lx, TABLE_H / 2, lz]} castShadow receiveShadow>
          <boxGeometry args={[0.045, TABLE_H, 0.045]} />
          <meshStandardMaterial color="#64748b" metalness={0.35} roughness={0.55} />
        </mesh>
      ))}
      <mesh position={[0, TABLE_TOP_Y - 0.02, 0]} castShadow receiveShadow>
        <boxGeometry args={[TABLE_W, 0.04, TABLE_D]} />
        <meshStandardMaterial color="#e2e8f0" metalness={0.15} roughness={0.7} />
      </mesh>
      <group position={[-0.2, TABLE_TOP_Y, 0]}>
        <primitive object={arduino} />
      </group>
      <group position={[0.06, TABLE_TOP_Y + 0.012, 0.12]}>
        <primitive object={mq3} />
      </group>
      <CircuitLed lit={ledOn} />
      <CircuitBuzzer active={buzzerActive} />
    </group>
  );
}

function BayScene({
  statusLine,
  statusSub,
  sensorReading,
  ledOn,
  buzzerActive,
  drivers,
  coordinatorMood,
  lighting,
  cameraPreset,
  ambulanceDeparting,
  departurePhase,
  driverInCab,
  onHospitalReady,
  onActorsReady,
  sceneReady,
  firstWaveReady: _firstWaveReady,
}: {
  statusLine: string;
  statusSub: string;
  sensorReading: number;
  ledOn: boolean;
  buzzerActive: boolean;
  drivers: DriverState[];
  coordinatorMood: CoordinatorMood;
  lighting: LightingMode;
  cameraPreset: CameraPresetId;
  ambulanceDeparting: boolean;
  departurePhase: DeparturePhase;
  driverInCab: boolean;
  onHospitalReady: () => void;
  onActorsReady: () => void;
  sceneReady: boolean;
  firstWaveReady: boolean;
}) {
  const night = lighting === 'night';
  const wave = coordinatorMood === 'cleared' || coordinatorMood === 'alert';
  const followDeparture = departurePhase === 'driving';

  return (
    <>
      <HospitalPlazaAtmosphere night={night} />
      {/* Kept mounted; `visible` flips a cached points object — no rebuild, no lights. */}
      <BrightNightStars count={4500} visible={night} />
      <CameraPresetRig preset={cameraPreset} />
      <Suspense fallback={null}>
        <GroundTiles />
        <HospitalBuilding />
        <DiyContactShadows position={[0, 0.02, 0]} opacity={night ? 0.32 : 0.18} scale={28} blur={1.2} far={10} />
        <SceneReadySignal onReady={onHospitalReady} />
      </Suspense>
      {sceneReady && (
        <Suspense fallback={null}>
          <SkySun visible={!night} />
          <NightMoon visible={night} />
          <ParkedFleetAmbulances />
          <BreathStandProp />
          <CoordinatorActor />
          {drivers.map((d) => (
            <DriverActor key={d.id} driver={d} />
          ))}
          <RealisticAmbulance
            position={PRIMARY_AMBULANCE_POS}
            homePosition={PRIMARY_AMBULANCE_POS}
            departing={ambulanceDeparting}
            driverInCab={driverInCab}
            doorOpen={
              (departurePhase === 'walking' ||
                departurePhase === 'open-door' ||
                departurePhase === 'boarding') &&
              !driverInCab &&
              !ambulanceDeparting
            }
            headlightsOn={
              departurePhase === 'starting' || departurePhase === 'driving' || ambulanceDeparting
            }
          />
          <BreathStationRig ledOn={ledOn} buzzerActive={buzzerActive} />
          <SceneReadySignal onReady={onActorsReady} />
        </Suspense>
      )}
      <Suspense fallback={null}>
        <HospitalExteriorCommonEnvironment />
        <HospitalAmbientSet />
      </Suspense>
      <hemisphereLight
        color={night ? '#93c5fd' : '#ffe0b2'}
        groundColor={night ? '#0f172a' : '#5d4037'}
        intensity={night ? 0.45 : 0.65}
      />
      <OrbitControls
        makeDefault
        minPolarAngle={0.12}
        maxPolarAngle={Math.PI / 2.08}
        minDistance={1.2}
        maxDistance={36}
        target={
          followDeparture
            ? [PRIMARY_AMBULANCE_POS[0], 1.4, 12]
            : HOSPITAL_EXTERIOR_CAMERA.target
        }
        enableDamping
        dampingFactor={0.06}
        enablePan
      />
      <pointLight position={[MR_ARORA_POS[0], 1.8, MR_ARORA_POS[2]]} intensity={wave ? 0.3 : 0} distance={4} color="#93c5fd" />
    </>
  );
}

export interface AmbulanceBaySceneProps {
  statusLine: string;
  statusSub: string;
  sensorReading: number;
  ledOn: boolean;
  buzzerActive: boolean;
  drivers: DriverState[];
  coordinatorMood: CoordinatorMood;
  lighting: LightingMode;
  cameraPreset: CameraPresetId;
  ambulanceDeparting: boolean;
  departurePhase: DeparturePhase;
  driverInCab: boolean;
}

export function AmbulanceBayCanvas(props: AmbulanceBaySceneProps) {
  const { sceneReady, firstWaveReady, markSceneReady, markFirstWaveReady, coverVisible } =
    useSimulationSceneGate();

  useSimulationAssetWaves(
    warmupAlcoholSimulationAssets,
    preloadAlcoholRestAssets,
    firstWaveReady,
    releaseAlcoholRestAssets,
  );

  return (
    <div className={`relative h-full w-full min-h-[280px] overflow-hidden ${props.lighting === 'night' ? 'bg-[#05070e]' : 'bg-[#ebe2b4]'}`}>
      <DiyModelsLoadingCover visible={coverVisible} />
      <ClientCanvas
        containerClassName="h-full w-full"
        shadows
        camera={{
          position: HOSPITAL_EXTERIOR_CAMERA.position,
          fov: HOSPITAL_EXTERIOR_CAMERA.fov,
          near: 0.05,
          far: 280,
        }}
        dpr={[1, 1.75]}
        gl={{
          antialias: true,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: props.lighting === 'night' ? 1.0 : 1.15,
        }}
      >
        <BayScene
          {...props}
          sceneReady={sceneReady}
          firstWaveReady={firstWaveReady}
          onHospitalReady={markSceneReady}
          onActorsReady={markFirstWaveReady}
        />
      </ClientCanvas>
    </div>
  );
}

