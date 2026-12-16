'use client';

import { Suspense, useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { ClientCanvas } from '@/components/three/ClientCanvas';
import { DiyModelsLoadingCover } from '@/features/diy/shared/DiyModelsLoadingCover';
import {
  SceneReadySignal,
  useSimulationSceneGate,
} from '@/features/diy/shared/simulation/useSimulationSceneGate';
import { useSimulationAssetWaves } from '@/features/diy/shared/simulation/useSimulationAssetWaves';
import {
  RoadsideScenery,
  type SceneryPlacement,
} from '@/features/diy/shared/simulation/environment/RoadsideScenery';
import { LaunchSkyCelestials } from '@/features/diy/class-7/projects/launch-countdown-aerospace/part-c-simulation/LaunchSkyCelestials';
import type { LightingMode as LaunchCelestialMode } from '@/features/diy/class-7/projects/launch-countdown-aerospace/part-c-simulation/launchCountdownTypes';
import {
  ActiveReversingCar,
  CarPlayerRearSensor,
  EntranceGate,
  LincolnTownCarModel,
  MiniCooperModel,
  ParkedFleet,
  ParkingBystanders,
  SecurityGuard,
} from './ParkingActors';
import {
  CAMERA_PRESETS,
  ENTRANCE_GATE_POS,
  FRONT_CAMERA_FOV,
  PARKING_GATE_SCALE,
  RAMP_CLIMB_GATE_POS,
  setRuntimeSecondFloorY,
  ORBIT_MIN_DISTANCE,
  ORBIT_MAX_DISTANCE,
  type CameraPresetId,
  type LightingMode,
  type SelectedCar,
} from './parkingTypes';
import {
  preloadParkingRestAssets,
  releaseParkingRestAssets,
  warmupParkingSimulationAssets,
} from './preloadParkingSimulationAssets';
import { useDiyGltf } from '@/features/diy/shared/models';
import { DiyContactShadows } from '@/features/diy/shared/simulation/DiyContactShadows';

const PARKING_LOT_MODEL = '/models/display-parking-distance/car_parking_game_ready_assets.glb';

/** Trees — kept away from entrance ramp, stairs & parking sign area. */
const PARKING_TREES: {
  stylized: readonly SceneryPlacement[];
  mango: readonly SceneryPlacement[];
  monstera: readonly SceneryPlacement[];
  animate: readonly SceneryPlacement[];
} = {
  stylized: [
    { position: [-19, 0, 22], rotationY: 1.0, size: 6.8 },
    { position: [19, 0, 28], rotationY: -0.8, size: 7.2 },
    { position: [-17, 0, 38], rotationY: 0.2, size: 6.5 },
    { position: [18.5, 0, 42], rotationY: 0.6, size: 7 },
  ],
  mango: [
    { position: [-22, 0, 14], rotationY: 0.8, size: 8 },
    { position: [22, 0, 18], rotationY: -1.0, size: 8.5 },
    { position: [-21, 0, 32], rotationY: 0.4, size: 7.5 },
    { position: [21, 0, 36], rotationY: -0.6, size: 8 },
  ],
  // No monstera / animated trees — defaults spawn on the second-floor ramp path.
  monstera: [],
  animate: [],
};

/** Houses & buildings from common folder along both sides of the lot. */
const PARKING_BUILDINGS: readonly SceneryPlacement[] = [
  { position: [-28, 0, 10], rotationY: Math.PI / 2, size: 14 },
  { position: [-29, 0, 26], rotationY: Math.PI / 2 + 0.1, size: 16 },
  { position: [-28.5, 0, 40], rotationY: Math.PI / 2, size: 13 },
  { position: [28, 0, 8], rotationY: -Math.PI / 2, size: 15 },
  { position: [29, 0, 24], rotationY: -Math.PI / 2 + 0.08, size: 14 },
  { position: [28.5, 0, 38], rotationY: -Math.PI / 2, size: 17 },
];

const PARKING_OLD_BUILDINGS: readonly SceneryPlacement[] = [
  { position: [-26, 0, -2], rotationY: Math.PI / 2, size: 12 },
  { position: [26, 0, 2], rotationY: -Math.PI / 2, size: 13 },
];

function createSoilTerrainTexture() {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);

  ctx.fillStyle = '#9a8f78';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 2800; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 3 + Math.random() * 22;
    const tone = Math.random();
    ctx.fillStyle =
      tone < 0.3
        ? 'rgba(120, 110, 92, 0.45)'
        : tone < 0.6
          ? 'rgba(168, 158, 135, 0.4)'
          : tone < 0.82
            ? 'rgba(90, 84, 70, 0.35)'
            : 'rgba(140, 128, 105, 0.38)';
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * (0.55 + Math.random() * 0.5), Math.random() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 12000; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const v = 90 + Math.floor(Math.random() * 70);
    ctx.fillStyle = `rgba(${v}, ${v - 8}, ${v - 18}, ${0.15 + Math.random() * 0.25})`;
    ctx.fillRect(x, y, 1 + Math.random() * 1.5, 1 + Math.random() * 1.5);
  }

  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(18, 18);
  map.colorSpace = THREE.SRGBColorSpace;
  map.needsUpdate = true;
  return map;
}

function createSoilEdgeAlpha() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);
  const g = ctx.createRadialGradient(size / 2, size / 2, size * 0.2, size / 2, size / 2, size / 2);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.72, '#ffffff');
  g.addColorStop(1, '#000000');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const map = new THREE.CanvasTexture(canvas);
  map.needsUpdate = true;
  return map;
}

/** Sandy soil ground under the entire parking lot and approach road. */
function ParkingSoilGround({ night }: { night: boolean }) {
  const terrainMap = useMemo(() => createSoilTerrainTexture(), []);
  const edgeAlpha = useMemo(() => createSoilEdgeAlpha(), []);

  useEffect(() => {
    return () => {
      terrainMap.dispose();
      edgeAlpha.dispose();
    };
  }, [terrainMap, edgeAlpha]);

  return (
    <mesh
      name="parking-soil-ground"
      rotation={[-Math.PI / 2, 0, 0]}
      position={[0, -0.06, 18]}
      scale={[130, 160, 1]}
      receiveShadow
    >
      <circleGeometry args={[1, 80]} />
      <meshStandardMaterial
        map={terrainMap}
        alphaMap={edgeAlpha}
        color={night ? '#a89880' : '#c4b89a'}
        roughness={0.96}
        metalness={0.02}
        transparent
        depthWrite={false}
      />
    </mesh>
  );
}

function ParkingExteriorScenery() {
  return (
    <Suspense fallback={null}>
      <RoadsideScenery
        trees={PARKING_TREES}
        buildings={PARKING_BUILDINGS}
        oldBuildings={PARKING_OLD_BUILDINGS}
        buildingShadows
      />
    </Suspense>
  );
}

function ParkingSkyCelestials({ lighting }: { lighting: LightingMode }) {
  const celestialMode: LaunchCelestialMode = lighting === 'night' ? 'launch' : 'lab';
  return <LaunchSkyCelestials lighting={celestialMode} animateGalaxy={false} skyLayout="parking" />;
}

/** Soft fill that follows the active car so the body stays readable at night. */
function NightCarFillLight({
  position,
  active,
}: {
  position: [number, number, number];
  active: boolean;
}) {
  // No `return null`: dropping a light changes numPointLights, which is part of
  // every material's shader program cache key — the whole scene recompiles.
  const [x, y, z] = position;
  const on = active ? 1 : 0;
  return (
    <>
      <pointLight
        position={[x, y + 2.8, z + 1.2]}
        intensity={3.2 * on}
        distance={20}
        decay={1.5}
        color="#eef2ff"
      />
      <pointLight
        position={[x - 1.5, y + 1.4, z - 1.8]}
        intensity={2.0 * on}
        distance={14}
        decay={1.8}
        color="#fff6e8"
      />
    </>
  );
}

function CameraPresetRig({ preset }: { preset: CameraPresetId }) {
  const { camera } = useThree();
  const controls = useThree((s) => s.controls as { target: THREE.Vector3; update: () => void } | null);
  const goalPos = useRef(new THREE.Vector3());
  const goalTarget = useRef(new THREE.Vector3());
  const animating = useRef(false);

  useEffect(() => {
    if (preset === 'car_follow') {
      animating.current = false;
      return;
    }
    const p = CAMERA_PRESETS[preset] ?? CAMERA_PRESETS.parking_wide;
    goalPos.current.set(...p.position);
    goalTarget.current.set(...p.target);
    animating.current = true;
  }, [preset]);

  useFrame(() => {
    if (!animating.current) return;

    camera.position.lerp(goalPos.current, 0.12);
    if (controls) {
      controls.target.lerp(goalTarget.current, 0.14);
      controls.update();
    }

    const posDone = camera.position.distanceTo(goalPos.current) < 0.05;
    const tgtDone = !controls || controls.target.distanceTo(goalTarget.current) < 0.05;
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

/** Orbit target tracks the car — camera position stays under user control (free orbit). */
function CarOrbitTarget({
  carPosition,
  carRotationY,
  active,
}: {
  carPosition: [number, number, number];
  carRotationY: number;
  active: boolean;
}) {
  const { camera } = useThree();
  const controls = useThree((s) => s.controls as { target: THREE.Vector3; update: () => void } | null);
  const initialSnapDone = useRef(false);

  useEffect(() => {
    initialSnapDone.current = false;
  }, [active]);

  useFrame(() => {
    if (!active || !controls) return;

    const [x, y, z] = carPosition;
    controls.target.lerp(new THREE.Vector3(x, y + 1.15, z), 0.14);

    // One-time snap behind the car when driving starts; after that the user orbits freely.
    if (!initialSnapDone.current) {
      const dist = 10;
      const height = 5.5;
      const behindX = x + Math.sin(carRotationY) * dist;
      const behindZ = z + Math.cos(carRotationY) * dist;
      camera.position.set(behindX, y + height, behindZ);
      initialSnapDone.current = true;
    }

    controls.update();
  });

  return null;
}

/** Parking Bay Ground Markings Helper supporting Horizontal and Vertical orientations */
function BayMarking({
  position,
  bayNumber,
  isTarget = false,
  orientation = 'horizontal',
}: {
  position: [number, number, number];
  bayNumber: string;
  isTarget?: boolean;
  orientation?: 'horizontal' | 'vertical';
}) {
  if (orientation === 'horizontal') {
    return (
      <group position={position}>
        {/* Top White Bay Line (along X) */}
        <mesh position={[0, 0.03, -1.35]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[5.2, 0.12]} />
          <meshBasicMaterial color="#ffffff" />
        </mesh>
        {/* Bottom White Bay Line (along X) */}
        <mesh position={[0, 0.03, 1.35]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[5.2, 0.12]} />
          <meshBasicMaterial color="#ffffff" />
        </mesh>
        {/* Wall Stopper Line (along Z) */}
        <mesh
          position={[position[0] < 0 ? -2.6 : 2.6, 0.03, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <planeGeometry args={[0.14, 2.7]} />
          <meshBasicMaterial color={isTarget ? '#eab308' : '#cbd5e1'} />
        </mesh>
      </group>
    );
  }

  return (
    <group position={position}>
      {/* Left White Bay Line */}
      <mesh position={[-1.5, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.12, 5.5]} />
        <meshBasicMaterial color="#ffffff" />
      </mesh>
      {/* Right White Bay Line */}
      <mesh position={[1.5, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.12, 5.5]} />
        <meshBasicMaterial color="#ffffff" />
      </mesh>
      {/* Rear Stopper Line */}
      <mesh position={[0, 0.03, -2.6]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[3.0, 0.14]} />
        <meshBasicMaterial color={isTarget ? '#eab308' : '#cbd5e1'} />
      </mesh>
    </group>
  );
}

/** Parking Lot Base Ground & Markings */
function ParkingLotBase() {
  const { scene } = useDiyGltf(PARKING_LOT_MODEL);
  const lot = useMemo(() => {
    const root = scene.clone(true);
    root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(root);
    const size = box.getSize(new THREE.Vector3());
    const longest = Math.max(size.x, size.y, size.z, 0.01);
    root.scale.setScalar(32 / longest);
    root.updateMatrixWorld(true);
    const fitted = new THREE.Box3().setFromObject(root);
    const center = fitted.getCenter(new THREE.Vector3());
    root.position.x -= center.x;
    root.position.z -= center.z;
    root.position.y -= fitted.min.y;

    // Hide decorative plants near the entrance sign / ramp (embedded in GLB).
    root.traverse((node) => {
      const name = node.name.toLowerCase();
      if (/plant|tree|monstera|foliage|bush|palm|fern|leaf|flower/i.test(name)) {
        node.visible = false;
      }
    });

    // Detect upper-deck floor height from thin horizontal slabs in the GLB.
    let upperFloorY = 0;
    root.traverse((node) => {
      if (!(node as THREE.Mesh).isMesh) return;
      const meshBox = new THREE.Box3().setFromObject(node);
      const size = meshBox.getSize(new THREE.Vector3());
      const isFloorSlab =
        meshBox.min.y > 1.8 &&
        size.y < 1.0 &&
        Math.max(size.x, size.z) > 4;
      if (isFloorSlab) {
        upperFloorY = Math.max(upperFloorY, meshBox.min.y);
      }
    });
    if (upperFloorY > 2) {
      setRuntimeSecondFloorY(upperFloorY);
    }

    return root;
  }, [scene]);

  return (
    <group name="parking-lot-environment">
      <primitive object={lot} position={[0, 0, 0]} />

      {/* Main Garage Floor Pad */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 2]} receiveShadow>
        <planeGeometry args={[36, 42]} />
        <meshStandardMaterial color="#1e2430" roughness={0.8} />
      </mesh>

      {/* Outside Approach Road extending far back to z = 48 */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 32]} receiveShadow>
        <planeGeometry args={[14, 32]} />
        <meshStandardMaterial color="#0f172a" roughness={0.75} />
      </mesh>

      {/* Target Bay 01 (Vertical Reversing Bay in front of Rear Wall) */}
      <BayMarking position={[0, 0, -4.5]} bayNumber="BAY 01" orientation="vertical" isTarget />

      {/* Left Row Horizontal Parking Bays (Rotated 90°, 2.7m bay width side-by-side) */}
      <BayMarking position={[-7.5, 0, -3.2]} bayNumber="BAY L1" orientation="horizontal" />
      <BayMarking position={[-7.5, 0, -0.5]} bayNumber="BAY L2" orientation="horizontal" />
      <BayMarking position={[-7.5, 0, 2.2]} bayNumber="BAY L3" orientation="horizontal" />

      {/* Right Row Horizontal Parking Bays (Rotated 90°, 2.7m bay width side-by-side) */}
      <BayMarking position={[7.5, 0, -3.2]} bayNumber="BAY R1" orientation="horizontal" />
      <BayMarking position={[7.5, 0, -0.5]} bayNumber="BAY R2" orientation="horizontal" />
      <BayMarking position={[7.5, 0, 2.2]} bayNumber="BAY R3" orientation="horizontal" />
    </group>
  );
}

export interface ParkedVehicle {
  id: string;
  type: SelectedCar;
  position: [number, number, number];
  rotationY: number;
}

export function ParkingCanvas({
  cameraPreset,
  lighting,
  selectedCar,
  carPosition,
  carRotationY,
  carPitch = 0,
  showRearSensor = true,
  brakeLights,
  isMoving,
  isReversing,
  isParked,
  isParkingActive,
  parkedCars = [],
  distanceCm,
  redLed,
  greenLed,
  blueLed,
  buzzerActive,
  oledText,
  groundGateOpen,
  rampGateOpen,
}: {
  cameraPreset: CameraPresetId;
  lighting: LightingMode;
  selectedCar: SelectedCar;
  carPosition: [number, number, number];
  carRotationY: number;
  carPitch?: number;
  showRearSensor?: boolean;
  brakeLights: boolean;
  isMoving: boolean;
  isReversing: boolean;
  isParked: boolean;
  isParkingActive: boolean;
  parkedCars?: ParkedVehicle[];
  distanceCm: number;
  redLed: boolean;
  greenLed: boolean;
  blueLed: boolean;
  buzzerActive: boolean;
  oledText: string;
  groundGateOpen: boolean;
  rampGateOpen: boolean;
}) {
  const initialCam = CAMERA_PRESETS.parking_wide;
  const isNight = lighting === 'night';
  const sky = isNight ? '#182436' : '#87ceeb';
  const fogNear = isNight ? 58 : 72;
  const fogFar = isNight ? 200 : 210;
  const { sceneReady, firstWaveReady, markSceneReady, markFirstWaveReady, coverVisible } =
    useSimulationSceneGate();

  useSimulationAssetWaves(
    warmupParkingSimulationAssets,
    preloadParkingRestAssets,
    firstWaveReady,
    releaseParkingRestAssets,
  );

  return (
    <div className="relative h-full w-full min-h-0 overflow-hidden">
      <DiyModelsLoadingCover visible={coverVisible} accent="#34d399" />
      <ClientCanvas
      containerClassName="h-full w-full min-h-0 min-w-0 relative"
      shadows
      dpr={[1, 1.75]}
      camera={{ position: initialCam.position, fov: FRONT_CAMERA_FOV, near: 0.2, far: 240 }}
      gl={{
        antialias: true,
        alpha: false,
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: isNight ? 1.48 : 1.15,
        powerPreference: 'high-performance',
      }}
    >
      <color attach="background" args={[sky]} />
      <fog attach="fog" args={[sky, fogNear, fogFar]} />

      <CameraPresetRig preset={cameraPreset} />
      <CarOrbitTarget
        carPosition={carPosition}
        carRotationY={carRotationY}
        active={isParkingActive && cameraPreset === 'car_follow'}
      />
      <OrbitControls
        makeDefault
        minPolarAngle={0.05}
        // Stop just above the horizon — prevents looking under the terrain disc
        // (same constraint as smoke-alert / launch sims).
        maxPolarAngle={Math.PI / 2 - 0.04}
        minDistance={ORBIT_MIN_DISTANCE}
        maxDistance={ORBIT_MAX_DISTANCE}
        target={initialCam.target}
        enableDamping
        dampingFactor={0.06}
      />

      {/* Sky sun / moon / stars */}
      <ParkingSkyCelestials lighting={lighting} />

      {/* Ambient & scene lighting */}
      {/* Props, not args: changing args rebuilds the light on every Day/Night switch. */}
      <hemisphereLight
        color={isNight ? '#3d5278' : '#87ceeb'}
        groundColor={isNight ? '#141c28' : '#6b5a42'}
        intensity={isNight ? 0.78 : 0.65}
      />
      <ambientLight intensity={isNight ? 0.62 : 0.55} color={isNight ? '#c8d4f0' : '#ffffff'} />
      <directionalLight
          position={[14, 22, 10]}
          intensity={(!isNight) ? 1.4 : 0}
          color="#fff4e0"
          castShadow
          shadow-mapSize-width={2048}
          shadow-mapSize-height={2048}
          shadow-bias={-0.0001}
        />
      <directionalLight
          position={[8, 18, 12]}
          intensity={isNight ? 0.72 : 0}
          color="#d8e4ff"
          castShadow={false}
        />
      {/* Garage interior ceiling spotlights */}
      <pointLight
        position={[0, 5.5, -4.5]}
        intensity={isNight ? 3.4 : 1.2}
        distance={14}
        decay={2}
        color={isNight ? '#fff8e8' : '#f8fafc'}
      />
      <pointLight
        position={[0, 5.0, 4.0]}
        intensity={isNight ? 3.0 : 0.9}
        distance={16}
        decay={2}
        color={isNight ? '#fff8e8' : '#f8fafc'}
      />
      {/* Mounted always, dimmed instead of unmounted: light counts are part of
          every material's shader program cache key, so gating these on state
          recompiled every shader in the scene on the first toggle. */}
          <pointLight
            position={[0, 6.5, 18]}
            intensity={isNight ? 2.2 : 0}
            distance={32}
            decay={1.8}
            color="#e8eeff"
          />
          {/* Upper-deck / ramp area — ground-floor lights do not reach here */}
          <pointLight
            position={[2, 6.8, 0]}
            intensity={isNight ? 3.8 : 0}
            distance={18}
            decay={1.6}
            color="#fff6e8"
          />
          <pointLight
            position={[8, 6.8, 4]}
            intensity={isNight ? 3.2 : 0}
            distance={16}
            decay={1.7}
            color="#fff6e8"
          />
          <pointLight
            position={[-2, 6.8, -2]}
            intensity={isNight ? 3.0 : 0}
            distance={16}
            decay={1.7}
            color="#fff6e8"
          />

      <NightCarFillLight position={carPosition} active={isNight && isParkingActive} />

      <Suspense fallback={null}>
        <ParkingSoilGround night={isNight} />
        <ParkingLotBase />
        <EntranceGate
          gateOpen={groundGateOpen}
          position={ENTRANCE_GATE_POS}
          scale={PARKING_GATE_SCALE}
        />
        <EntranceGate
          gateOpen={rampGateOpen}
          position={RAMP_CLIMB_GATE_POS}
          scale={PARKING_GATE_SCALE}
        />
        <ParkedFleet
          isReversingInTargetBay={isReversing || isParked}
          targetBayDistanceCm={distanceCm}
        />
        <SceneReadySignal onReady={markSceneReady} />
      </Suspense>

      <Suspense fallback={null}>
        <ParkingExteriorScenery />
      </Suspense>

      {sceneReady && (
        <Suspense fallback={null}>
          <ParkingBystanders />
          {parkedCars.map((pCar) => (
            <group key={pCar.id} position={pCar.position} rotation={[0, pCar.rotationY, 0]}>
              {pCar.type === 'town_car' ? (
                <LincolnTownCarModel isMoving={false} isReversing={false} length={4.8} />
              ) : (
                <MiniCooperModel isMoving={false} isReversing={false} length={3.8} />
              )}
              <CarPlayerRearSensor
                carType={pCar.type}
                distanceText="Parked Safely"
                status="safe"
                showWaves={false}
              />
            </group>
          ))}
          {/* Always mounted, hidden between drives: the car carries six lamp lights,
              and mounting it per drive changed the scene's light count. */}
          <ActiveReversingCar
            active={isParkingActive}
            carType={selectedCar}
            position={carPosition}
            rotationY={carRotationY}
            pitch={carPitch}
            showRearSensor={showRearSensor}
            lighting={lighting}
            brakeLights={brakeLights}
            isMoving={isMoving}
            isReversing={isReversing}
            isParked={isParked}
            distanceCm={distanceCm}
            redLed={redLed}
            blueLed={blueLed}
          />
          <SecurityGuard parkingSuccess={isParked || parkedCars.length > 0} />
          <SceneReadySignal onReady={markFirstWaveReady} />
        </Suspense>
      )}

      <DiyContactShadows
        position={[0, 0.04, 0]}
        opacity={isNight ? 0.42 : 0.45}
        scale={36}
        blur={2.4}
        far={15}
      />
    </ClientCanvas>
    </div>
  );
}
