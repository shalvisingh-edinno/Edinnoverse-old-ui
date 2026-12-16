'use client';

import { lazy, Suspense, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { DiyCanvas } from '@/features/diy/shared/simulation/DiyCanvas';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { DiyModelsLoadingCover } from '@/features/diy/shared/DiyModelsLoadingCover';
import { ENV_MODELS } from '@/features/diy/shared/simulation/environment/gltfFit';
import {
  SceneReadySignal,
  useSimulationSceneGate,
} from '@/features/diy/shared/simulation/useSimulationSceneGate';
import { useSimulationAssetWaves } from '@/features/diy/shared/simulation/useSimulationAssetWaves';
import {
  DRIP_HEAD_LOCAL,
  DRIP_HEAD_LOCAL_ROT_Y,
  DRIP_SENSOR_Y,
  WARD_BED_SPOTS,
  WARD_CENTER_Z,
  type WardBedSpot,
} from './dripWardLayout';
import { SMART_DRIP_MODELS } from './smartDripAssets';
import { isBuzzerOn, isLedOn, WARD_DRIP_FULL_CM, type WardDripLevels } from './dripWardRuntime';
import {
  preloadSmartDripInteriorAssets,
  preloadSmartDripWardAssets,
  releaseSmartDripInteriorAssets,
  warmupSmartDripSimulationAssets,
} from './preloadSmartDripSimulationAssets';
import { useDiyGltf } from '@/features/diy/shared/models';
import { DiyContactShadows } from '@/features/diy/shared/simulation/DiyContactShadows';
import { getDiyShadowsEnabled } from '@/features/diy/shared/simulation/devicePerformanceTier';

const HospitalMainGateGuard = lazy(() =>
  import('@/features/diy/class-6/projects/temperature-monitor/part-c-simulation/HospitalMainGateGuard').then(
    (mod) => ({ default: mod.HospitalMainGateGuard }),
  ),
);
const HospitalExteriorFleet = lazy(() =>
  import('@/features/diy/class-6/projects/temperature-monitor/part-c-simulation/HospitalExteriorFleet').then(
    (mod) => ({ default: mod.HospitalExteriorFleet }),
  ),
);
const HospitalExteriorScenery = lazy(() =>
  import('@/features/diy/class-6/projects/temperature-monitor/part-c-simulation/HospitalExteriorScenery').then(
    (mod) => ({ default: mod.HospitalExteriorScenery }),
  ),
);
const HospitalExteriorCommonEnvironment = lazy(() =>
  import('@/features/diy/class-6/projects/temperature-monitor/part-c-simulation/HospitalExteriorCommonEnvironment').then(
    (mod) => ({ default: mod.HospitalExteriorCommonEnvironment }),
  ),
);

const DripWardInterior = lazy(() =>
  import('./DripWardInterior').then((mod) => ({ default: mod.DripWardInterior })),
);
const DripReceptionStation = lazy(() =>
  import('./DripWardInterior').then((mod) => ({ default: mod.DripReceptionStation })),
);

const HOSPITAL_URL = SMART_DRIP_MODELS.hospital;
const SUN_URL = ENV_MODELS.sun;
const HOSPITAL_WIDTH = 20;
const HOSPITAL_YAW = Math.PI / 2;
const HOSPITAL_FRONT_Z = -1.0;
const HOSPITAL_Y_LIFT = 0.18;
const TILE = 0.95;
const TILE_X_MIN = -11;
const TILE_X_MAX = 11;
const TILE_Z_MIN = -15;
const TILE_Z_MAX = 5;

export type DripCameraMode = 'exterior' | 'interior';

const EXTERIOR_CAMERA = {
  position: [0, 6.0, 24] as [number, number, number],
  target: [0, 3.4, -1.5] as [number, number, number],
  fov: 36,
};

const INTERIOR_CAMERA = {
  position: [0, 2.35, -2.4] as [number, number, number],
  target: [0, 1.05, WARD_CENTER_Z] as [number, number, number],
  fov: 66,
};

function computeSkySunPosition(): [number, number, number] {
  const cam = new THREE.Vector3(...EXTERIOR_CAMERA.position);
  const target = new THREE.Vector3(...EXTERIOR_CAMERA.target);
  const view = target.clone().sub(cam).normalize();
  const right = new THREE.Vector3().crossVectors(view, new THREE.Vector3(0, 1, 0)).normalize();
  const pos = target
    .clone()
    .addScaledVector(view, 128)
    .add(new THREE.Vector3(0, 46, 0))
    .addScaledVector(right, 8);
  return [pos.x, pos.y, pos.z];
}

const SKY_SUN_POS = computeSkySunPosition();
const SKY_SUN_DIAMETER = 3.2;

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
        if (!mat) {
          return new THREE.MeshBasicMaterial({
            color: '#ffcc33',
            toneMapped: false,
            fog: false,
            depthWrite: false,
          });
        }
        const std = mat as THREE.MeshStandardMaterial;
        return new THREE.MeshBasicMaterial({
          map: std.map ?? undefined,
          color: '#ffe566',
          toneMapped: false,
          depthTest: true,
          depthWrite: false,
          fog: false,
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
        color: '#fff59d',
        transparent: true,
        opacity: 0.28,
        toneMapped: false,
        depthTest: true,
        depthWrite: false,
        fog: false,
      }),
    );
    glow.renderOrder = 998;
    root.add(glow);
    return root;
  }, [scene]);

  return (
    <group position={SKY_SUN_POS} renderOrder={999}>
      <primitive object={sun} visible={visible} />
      {/* Kept visible at 0 intensity: hiding it changed numPointLights on every camera switch. */}
      <pointLight color="#fff8e1" intensity={visible ? 2.8 : 0} distance={120} decay={1.2} />
    </group>
  );
}

/** Mottled lawn, same idea as the other outdoor simulations. */
function createGrassAlbedoTexture() {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);
  ctx.fillStyle = '#2f4a28';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 1600; i += 1) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 4 + Math.random() * 16;
    ctx.fillStyle = Math.random() < 0.5 ? 'rgba(62, 110, 48, 0.55)' : 'rgba(40, 72, 34, 0.5)';
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.7, Math.random() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(28, 28);
  map.colorSpace = THREE.SRGBColorSpace;
  map.needsUpdate = true;
  return map;
}

/** Radial fade so the lawn blurs into the sky instead of ending in a hard edge. */
function createGroundEdgeAlpha() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);
  const g = ctx.createRadialGradient(size / 2, size / 2, size * 0.18, size / 2, size / 2, size / 2);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.46, '#ffffff');
  g.addColorStop(0.68, '#8a8a8a');
  g.addColorStop(0.86, '#2a2a2a');
  g.addColorStop(1, '#000000');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const map = new THREE.CanvasTexture(canvas);
  map.needsUpdate = true;
  return map;
}

/** Green lawn under the plaza. The rim fades so the ground reads as infinite. */
function InfiniteGreenGround() {
  const grass = useMemo(() => createGrassAlbedoTexture(), []);
  const edgeAlpha = useMemo(() => createGroundEdgeAlpha(), []);
  useEffect(
    () => () => {
      grass.dispose();
      edgeAlpha.dispose();
    },
    [grass, edgeAlpha],
  );
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.06, -8]} receiveShadow>
      <circleGeometry args={[420, 80]} />
      <meshStandardMaterial
        map={grass}
        alphaMap={edgeAlpha}
        color="#d7e2c4"
        roughness={0.96}
        transparent
        depthWrite={false}
        fog={false}
      />
    </mesh>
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
      <InfiniteGreenGround />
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

export interface DripLevelViewer3DProps {
  buzzerOn: boolean;
  ledOn?: boolean;
  alertFactor: number;
  cameraMode?: DripCameraMode;
  wardLevels?: WardDripLevels;
  warningLevel?: number;
  alertBedId?: string | null;
  nurseEnabled?: boolean;
  refillRequest?: number;
  muted?: boolean;
  bedSpots?: readonly WardBedSpot[];
  bedsideTableUrl?: string;
  alarmPanelUrl?: string;
  medicineBoxUrl?: string;
  medicineUrl?: string;
  patientSleepUrl?: string;
  patientCallUrl?: string;
  assistanceOn?: boolean;
  nurseHome?: { x: number; z: number; faceY: number };
  /** Reception desk scale. 1 keeps the Class 8 size. */
  receptionScale?: number;
  /** Moves the nurse station into the building. Class 8 stays at the origin. */
  receptionOffset?: [number, number, number];
  /** Narrows the station from the left and right. 1 keeps the Class 8 width. */
  receptionWidthScale?: number;
  /** Lines drawn on the reception desk monitors. Omitted leaves the model screens. */
  stationAlerts?: readonly string[];
  /** Interior camera override for ward, bedside, and nurse-station views. */
  look?: {
    position: [number, number, number];
    target: [number, number, number];
    /** Hold this framing while a patient is in trouble or touching the alarm. */
    hold?: boolean;
  } | null;
  onNurseArrived?: (bedId: string) => void;
  onNurseRefill?: (bedId: string) => void;
  onAlarmTouch?: (touching: boolean, bedId?: string | null) => void;
  /** Fires once the exterior can draw, so a borrowed scene can parse its own rest wave. */
  onFirstWaveReady?: () => void;
  /** Speech cloud above the nurse while she is assisting at the bed. */
  assistCloud?: string | null;
  /** Neighbor buildings and people on the plaza. Class 8 keeps them. */
  exteriorCrowd?: boolean;
}

function lerpHex(from: string, to: string, t: number): string {
  return new THREE.Color(from).lerp(new THREE.Color(to), t).getStyle();
}

function WardAlertAtmosphere({
  alertFactor,
  interior,
}: {
  alertFactor: number;
  interior: boolean;
}) {
  const urgent = interior ? Math.min(1, Math.max(0, alertFactor)) : 0;
  const background = interior ? lerpHex('#c8d4e0', '#ffe0e0', urgent * 0.65) : '#6ec0ea';
  const ambientColor = interior ? lerpHex('#f8fafc', '#fff0f0', urgent * 0.55) : '#f4fbff';
  const ambientIntensity = interior ? 0.52 + urgent * 0.18 : 0.58;

  return (
    <>
      <color attach="background" args={[background]} />
      {/* Always mounted (pushed out of range indoors): adding/removing scene.fog
          is part of every material's program key, like light counts. */}
      <fog attach="fog" args={[background, interior ? 1e5 : 72, interior ? 1e5 + 1 : 190]} />
      <ambientLight intensity={ambientIntensity} color={ambientColor} />
      <hemisphereLight
        color={interior ? lerpHex('#f0f9ff', '#ffcdd2', urgent * 0.5) : '#e7f6ff'}
        groundColor={interior ? lerpHex('#94a3b8', '#b71c1c', urgent * 0.2) : '#4a6b42'}
        intensity={interior ? 0.38 + urgent * 0.2 : 0.52}
      />
    </>
  );
}

/**
 * Ward ceiling + drip-stand LED lights. Always mounted here (not in the lazy
 * interior subtree) and zeroed outdoors: mounting 15 point lights on each
 * camera switch changed numPointLights and recompiled every shader.
 */
function DripWardLights({
  active,
  alertFactor,
  wardLevels,
  warningLevel,
  bedSpots,
  onAlarm,
}: {
  active: boolean;
  alertFactor: number;
  wardLevels?: WardDripLevels;
  warningLevel: number;
  bedSpots: readonly WardBedSpot[];
  onAlarm: boolean;
}) {
  const urgent = Math.min(1, Math.max(0, alertFactor));
  const on = active ? 1 : 0;

  return (
    <>
      <pointLight
        position={[0, 3.4, -6.5]}
        intensity={(1.0 + urgent * 0.4) * on}
        distance={22}
        decay={2}
        color={lerpHex('#f8fafc', '#ffcdd2', urgent * 0.85)}
      />
      <pointLight
        position={[-1.8, 3.0, -5]}
        intensity={(0.55 + urgent * 0.25) * on}
        distance={14}
        decay={2}
        color={lerpHex('#e0f2fe', '#ef9a9a', urgent * 0.7)}
      />
      <pointLight
        position={[1.8, 3.0, -7]}
        intensity={(0.55 + urgent * 0.25) * on}
        distance={14}
        decay={2}
        color={lerpHex('#fef9c3', '#ef9a9a', urgent * 0.65)}
      />
      <BedLedLightPool
        active={active}
        wardLevels={wardLevels}
        warningLevel={warningLevel}
        bedSpots={bedSpots}
        onAlarm={onAlarm}
      />
    </>
  );
}

/** World position of each alert LED. Class 8 uses the drip stand; an alarm panel uses the bedside alarm. */
function bedLedWorldPositions(spots: readonly WardBedSpot[], onAlarm: boolean): THREE.Vector3[] {
  const bed = new THREE.Object3D();
  const head = new THREE.Object3D();
  const led = new THREE.Object3D();
  bed.add(head);
  head.add(led);
  if (onAlarm) {
    head.position.set(0.268, 0.808, -0.05);
  } else {
    head.position.set(...DRIP_HEAD_LOCAL);
    head.rotation.set(0, DRIP_HEAD_LOCAL_ROT_Y, 0);
    led.position.set(0.08, DRIP_SENSOR_Y + 0.1, 0);
  }
  return spots.map((spot) => {
    bed.position.set(...spot.bedPosition);
    bed.rotation.set(0, spot.bedRotationY, 0);
    bed.updateMatrixWorld(true);
    return led.getWorldPosition(new THREE.Vector3());
  });
}

/**
 * Each LED glow only reaches 1.6 m, so a light per bed (12) mostly lit empty
 * floor while costing every lit pixel in both views. A fixed pool goes to the
 * lit LEDs nearest the camera; the LED meshes themselves still glow on every
 * bed. Fixed size keeps numPointLights constant.
 */
const BED_LED_POOL_SIZE = 4;
const BED_LED_REFRESH_S = 0.25;

function BedLedLightPool({
  active,
  wardLevels,
  warningLevel,
  bedSpots,
  onAlarm,
}: {
  active: boolean;
  wardLevels?: WardDripLevels;
  warningLevel: number;
  bedSpots: readonly WardBedSpot[];
  onAlarm: boolean;
}) {
  const lights = useRef<Array<THREE.PointLight | null>>([]);
  const nextRefresh = useRef(0);
  const ledWorld = useMemo(() => bedLedWorldPositions(bedSpots, onAlarm), [bedSpots, onAlarm]);

  const lit = useMemo(
    () =>
      bedSpots.flatMap((spot, i) => {
        const distanceCm = wardLevels?.[spot.id] ?? WARD_DRIP_FULL_CM;
        if (!active || !isLedOn(distanceCm, warningLevel)) return [];
        const pos = ledWorld[i];
        if (!pos) return [];
        return [{ pos, critical: isBuzzerOn(distanceCm) }];
      }),
    [active, bedSpots, ledWorld, wardLevels, warningLevel],
  );

  // Reassign on the next frame whenever an LED switches.
  useEffect(() => {
    nextRefresh.current = 0;
  }, [lit]);

  useFrame(({ camera, clock }) => {
    const now = clock.getElapsedTime();
    if (now < nextRefresh.current) return;
    nextRefresh.current = now + BED_LED_REFRESH_S;

    const nearest = lit
      .map((entry) => ({ ...entry, d: entry.pos.distanceToSquared(camera.position) }))
      .sort((a, b) => a.d - b.d);

    for (let i = 0; i < BED_LED_POOL_SIZE; i++) {
      const light = lights.current[i];
      if (!light) continue;
      const entry = nearest[i];
      if (!entry) {
        light.intensity = 0;
        continue;
      }
      light.position.copy(entry.pos);
      light.color.set(entry.critical ? '#ff1744' : '#ff5252');
      light.intensity = entry.critical ? 2.4 : 1.4;
    }
  });

  return (
    <>
      {Array.from({ length: BED_LED_POOL_SIZE }, (_, i) => (
        <pointLight
          key={`bed-led-${i}`}
          ref={(node) => {
            lights.current[i] = node;
          }}
          intensity={0}
          distance={1.6}
          decay={2}
        />
      ))}
    </>
  );
}

function CameraRig({
  mode,
  wardCenterZ,
  look,
}: {
  mode: DripCameraMode;
  wardCenterZ: number;
  look?: {
    position: [number, number, number];
    target: [number, number, number];
    hold?: boolean;
  } | null;
}) {
  const controlsRef = useRef<{
    target: THREE.Vector3;
    update: () => void;
    enabled: boolean;
    minDistance: number;
    maxDistance: number;
    minPolarAngle: number;
    maxPolarAngle: number;
  } | null>(null);
  const { camera } = useThree();
  const exterior = mode === 'exterior';
  const hold = Boolean(!exterior && look?.hold);
  const holdPosition = useRef(new THREE.Vector3());
  const holdTarget = useRef(new THREE.Vector3());

  useLayoutEffect(() => {
    const preset = exterior ? EXTERIOR_CAMERA : INTERIOR_CAMERA;
    const lookAt: [number, number, number] =
      !exterior && look ? look.target : exterior ? preset.target : [0, 1.05, wardCenterZ];
    const position = !exterior && look ? look.position : preset.position;
    camera.position.set(...position);
    if ('fov' in camera) {
      (camera as THREE.PerspectiveCamera).fov = preset.fov;
      camera.updateProjectionMatrix();
    }
    camera.lookAt(...lookAt);
    const controls = controlsRef.current;
    if (!controls) return;
    controls.target.set(...lookAt);
    if (exterior) {
      controls.minDistance = 8;
      controls.maxDistance = 36;
      controls.minPolarAngle = 0.12;
      controls.maxPolarAngle = Math.PI / 2.08;
    } else {
      controls.minDistance = 0.6;
      controls.maxDistance = 14;
      controls.minPolarAngle = 0.2;
      controls.maxPolarAngle = Math.PI / 2.05;
    }
    controls.update();
  }, [camera, exterior, look, wardCenterZ]);

  useFrame((_, delta) => {
    const controls = controlsRef.current;
    if (!controls) return;
    if (hold && look) {
      const alpha = 1 - Math.exp(-delta * 3.2);
      holdPosition.current.set(...look.position);
      holdTarget.current.set(...look.target);
      camera.position.lerp(holdPosition.current, alpha);
      controls.target.lerp(holdTarget.current, alpha);
      controls.enabled = false;
    } else {
      controls.enabled = true;
    }
    controls.update();
  });

  return (
    <OrbitControls
      ref={controlsRef as never}
      makeDefault
      enablePan={!hold}
      enableZoom={!hold}
      enableDamping
      dampingFactor={0.06}
      zoomSpeed={1.15}
      panSpeed={0.9}
    />
  );
}

export function DripLevelViewer3D({
  buzzerOn: _buzzerOn,
  ledOn: _ledOn = false,
  alertFactor,
  cameraMode = 'exterior',
  wardLevels,
  warningLevel = 20,
  alertBedId = null,
  nurseEnabled = false,
  refillRequest = 0,
  muted = false,
  bedSpots = WARD_BED_SPOTS,
  bedsideTableUrl,
  alarmPanelUrl,
  medicineBoxUrl,
  medicineUrl,
  patientSleepUrl,
  patientCallUrl,
  assistanceOn = false,
  nurseHome,
  receptionScale = 1,
  receptionOffset = [0, 0, 0],
  receptionWidthScale = 1,
  stationAlerts,
  look = null,
  onNurseArrived,
  onNurseRefill,
  onAlarmTouch,
  onFirstWaveReady,
  assistCloud = null,
  exteriorCrowd = true,
}: DripLevelViewer3DProps) {
  const interior = cameraMode === 'interior';
  const wardCenterZ = useMemo(() => {
    let minZ = Infinity;
    let maxZ = -Infinity;
    for (const spot of bedSpots) {
      const z = spot.bedPosition[2];
      minZ = Math.min(minZ, z);
      maxZ = Math.max(maxZ, z);
    }
    if (!Number.isFinite(minZ) || !Number.isFinite(maxZ)) return WARD_CENTER_Z;
    return (minZ + maxZ) / 2;
  }, [bedSpots]);
  const { sceneReady, firstWaveReady, markSceneReady, markFirstWaveReady, coverVisible } =
    useSimulationSceneGate();

  useSimulationAssetWaves(
    warmupSmartDripSimulationAssets,
    preloadSmartDripInteriorAssets,
    firstWaveReady,
    releaseSmartDripInteriorAssets,
  );

  useEffect(() => {
    if (firstWaveReady) onFirstWaveReady?.();
  }, [firstWaveReady, onFirstWaveReady]);

  useEffect(() => {
    if (interior) preloadSmartDripWardAssets();
  }, [interior]);

  return (
    <div className="relative h-full w-full min-h-[280px] overflow-hidden bg-[#0a1628]">
      <DiyModelsLoadingCover visible={coverVisible} />
      <DiyCanvas
        style={{ width: '100%', height: '100%' }}
        camera={{
          position: EXTERIOR_CAMERA.position,
          fov: EXTERIOR_CAMERA.fov,
          near: 0.05,
          far: 280,
        }}
        dpr={[1, 1.75]}
        shadows
        gl={{
          antialias: true,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.15,
        }}
      >
        <WardAlertAtmosphere alertFactor={alertFactor} interior={interior} />
        <directionalLight
          position={SKY_SUN_POS}
          intensity={interior ? 0.75 : 1.25}
          color={interior ? '#ffffff' : '#fff8e1'}
          castShadow={getDiyShadowsEnabled()}
          shadow-mapSize={[2048, 2048]}
          shadow-bias={-0.0002}
        />
        {/* Mounted always, dimmed instead of unmounted: light counts are part of
          every material's shader program cache key, so gating these on state
          recompiled every shader in the scene on the first toggle. */}
            <directionalLight position={[-10, 10, 6]} intensity={(!interior) ? 0.4 : 0} color="#ffe9a8" />
            <directionalLight position={[8, 6, -4]} intensity={(!interior) ? 0.28 : 0} color="#fffde7" />
            <pointLight position={[0, 3.2, -3]} intensity={(!interior) ? 0.35 : 0} distance={18} decay={2} color="#fff8e1" />
        <DripWardLights
          active={interior}
          alertFactor={alertFactor}
          wardLevels={wardLevels}
          warningLevel={warningLevel}
          bedSpots={bedSpots}
          onAlarm={Boolean(alarmPanelUrl)}
        />

        <Suspense fallback={null}>
          <GroundTiles />
          <HospitalBuilding />
          <DiyContactShadows position={[0, 0.02, 0]} opacity={0.18} scale={28} blur={1.2} far={10} />
          <SceneReadySignal onReady={markSceneReady} />
        </Suspense>

        {sceneReady && (
          <Suspense fallback={null}>
            <SkySun visible={cameraMode === 'exterior'} />
            <SceneReadySignal onReady={markFirstWaveReady} />
          </Suspense>
        )}

        {cameraMode === 'exterior' && (
          <Suspense fallback={null}>
            <HospitalExteriorFleet />
            {exteriorCrowd ? (
              <>
                <HospitalExteriorScenery />
                <HospitalExteriorCommonEnvironment />
                <HospitalMainGateGuard />
              </>
            ) : (
              <>
                <HospitalExteriorScenery people={false} />
                <HospitalExteriorCommonEnvironment nearbyOnly />
              </>
            )}
          </Suspense>
        )}

        {cameraMode === 'interior' && (
          <Suspense fallback={null}>
            <DripWardInterior
              alertFactor={alertFactor}
              wardLevels={wardLevels}
              warningLevel={warningLevel}
              alertBedId={alertBedId}
              nurseEnabled={nurseEnabled}
              refillRequest={refillRequest}
              muted={muted}
              bedSpots={bedSpots}
              bedsideTableUrl={bedsideTableUrl}
              alarmPanelUrl={alarmPanelUrl}
              medicineBoxUrl={medicineBoxUrl}
              medicineUrl={medicineUrl}
              patientSleepUrl={patientSleepUrl}
              patientCallUrl={patientCallUrl}
              assistanceOn={assistanceOn}
              nurseHome={nurseHome}
              onNurseArrived={onNurseArrived}
              onNurseRefill={onNurseRefill}
              onAlarmTouch={onAlarmTouch}
              assistCloud={assistCloud}
            />
            <DripReceptionStation
              scale={receptionScale}
              alerts={stationAlerts}
              offset={receptionOffset}
              widthScale={receptionWidthScale}
            />
          </Suspense>
        )}

        <CameraRig mode={cameraMode} wardCenterZ={wardCenterZ} look={look} />
      </DiyCanvas>
    </div>
  );
}
