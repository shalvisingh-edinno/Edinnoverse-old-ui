'use client';

import {
  Component,
  Suspense,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, useProgress } from '@react-three/drei';
import * as THREE from 'three';
import { ClientCanvas } from '@/components/three/ClientCanvas';
import { DiyModelsLoadingCover } from '@/features/diy/shared/DiyModelsLoadingCover';
import type { AssemblySnapshot } from '@/features/diy/shared/assembly/assemblySnapshot';
import type { EnvironmentConditions, Vec3 } from '../../../../shared/virtual-deployment-arena/types';
import type { LedVisualState } from '../../../../shared/virtual-deployment-arena/arduino/ledState';
import {
  RainParticles,
} from '../../../../shared/virtual-deployment-arena/three/ParticleEffects';
import {
  RealisticFootballMatch,
  RealisticWateringGroundsman,
  SOIL_DRYNESS_MODELS,
  PITCH_SURFACE_Y,
  preloadMatchAssets,
} from '../../../../shared/virtual-deployment-arena/three/FootballGroundActors';
import {
  RoadsideScenery,
  fitGltfClone,
  type SceneryPlacement,
} from '../../../../shared/simulation/environment';
import { useSimulationAssetWaves } from '@/features/diy/shared/simulation/useSimulationAssetWaves';
import { DeployedCircuit } from '../circuit/DeployedCircuit';
import { DeployedFieldProbe } from '../circuit/DeployedFieldProbe';
import { SOIL_DRYNESS_MODELS_DIR } from '../soilDrynessAssets';
import {
  preloadSoilDrynessRestPlayers,
  releaseSoilDrynessRestPlayers,
  warmupSoilDrynessSimulationAssets,
} from './preloadSoilDrynessSimulationAssets';
import { MoistureStatusPole, STATUS_CORNER } from './MoistureStatusPole';
import { PitchSkyClouds } from './PitchSkyClouds';
import { useDiyGltf } from '@/features/diy/shared/models';

/** Overview orbit — full pitch (original free camera). */
const OVERVIEW_CAMERA = {
  position: [16, 14, 20] as [number, number, number],
  target: [0, 1, 0] as [number, number, number],
  fov: 42,
};

/** Soft look-at for Sensor View — same free OrbitControls as overview. */
const SENSOR_LOOK_AT = {
  position: [-6, 8, -2] as [number, number, number],
  target: [
    STATUS_CORNER.pole[0],
    PITCH_SURFACE_Y + 4.2,
    STATUS_CORNER.pole[2],
  ] as [number, number, number],
  fov: 42,
};

/** Arduino outside the pitch, beside the status pole at the near corner. */
const DEVICE_ANCHOR: Vec3 = STATUS_CORNER.circuit;
/** Soil probe on the corner turf edge (outside play). */
export const SOIL_PATCH: Vec3 = STATUS_CORNER.soil;
const PATCH_HIT: [number, number, number] = [2.4, 0.08, 2.2];
const SOIL_SURFACE_Y = PITCH_SURFACE_Y;
/** Slightly larger so the corner circuit stays readable from the default camera. */
const CIRCUIT_SCALE = 0.48;

/** Longest-axis size for Al Wakrah stadium (metres in scene units). */
const STADIUM_SIZE = 95;

/** Overcast thresholds — dim lighting and hide match while raining/cloudy. */
const CLOUDY_PLAYER_HIDE = 0.42;
const RAIN_PLAYER_HIDE = 0.2;

/** Land + common-folder trees/buildings ring the stadium (outside the bowl). */
const STADIUM_TREES = {
  stylized: [
    { position: [-52, 0, 18], rotationY: 0.3, size: 9 },
    { position: [-48, 0, -22], rotationY: 1.1, size: 8.5 },
    { position: [54, 0, 16], rotationY: -0.5, size: 10 },
    { position: [50, 0, -26], rotationY: 0.6, size: 9.5 },
  ] as const satisfies readonly SceneryPlacement[],
  monstera: [
    { position: [-50, 0, 4], rotationY: -0.9, size: 5 },
    { position: [48, 0, -10], rotationY: 1.2, size: 5.8 },
    { position: [46, 0, 22], rotationY: 0.4, size: 5.5 },
  ] as const satisfies readonly SceneryPlacement[],
  mango: [
    { position: [-58, 0, -8], rotationY: 0.8, size: 11 },
    { position: [-55, 0, 28], rotationY: 0.2, size: 10.5 },
    { position: [58, 0, 4], rotationY: -1.1, size: 12 },
    { position: [56, 0, -28], rotationY: 1.5, size: 11.5 },
  ] as const satisfies readonly SceneryPlacement[],
  animate: [
    { position: [-44, 0, 32], rotationY: 0.5, size: 7 },
    { position: [45, 0, 30], rotationY: -0.4, size: 7.5 },
    { position: [-46, 0, -36], rotationY: 1.0, size: 8 },
    { position: [48, 0, -38], rotationY: -0.8, size: 7.5 },
  ] as const satisfies readonly SceneryPlacement[],
} as const;

/** Mid-range buildings — left and right flanks only (not a ring around the bowl). */
const STADIUM_BUILDINGS = [
  { position: [-68, 0, 22], rotationY: Math.PI / 2, size: 22 },
  { position: [-72, 0, 2], rotationY: Math.PI / 2 + 0.08, size: 20 },
  { position: [-70, 0, -22], rotationY: Math.PI / 2 - 0.06, size: 21 },
  { position: [-74, 0, -42], rotationY: Math.PI / 2 + 0.12, size: 19 },
  { position: [68, 0, 20], rotationY: -Math.PI / 2, size: 24 },
  { position: [72, 0, 0], rotationY: -Math.PI / 2 - 0.08, size: 21 },
  { position: [70, 0, -24], rotationY: -Math.PI / 2 + 0.05, size: 22 },
  { position: [74, 0, -44], rotationY: -Math.PI / 2 - 0.1, size: 18 },
] as const satisfies readonly SceneryPlacement[];

/**
 * Distant skyline — left + right rows facing the stadium (no circular arc).
 */
const PARK_BUILDING = `${SOIL_DRYNESS_MODELS_DIR}/building_06.glb`;

const FAR_SKYLINE = [
  // Left flank
  { url: PARK_BUILDING, targetLongest: 42, position: [-95, 0, 35] as [number, number, number], rotationY: Math.PI / 2 },
  { url: PARK_BUILDING, targetLongest: 36, position: [-102, 0, 10] as [number, number, number], rotationY: Math.PI / 2 + 0.08 },
  { url: PARK_BUILDING, targetLongest: 48, position: [-98, 0, -18] as [number, number, number], rotationY: Math.PI / 2 - 0.06 },
  { url: PARK_BUILDING, targetLongest: 34, position: [-108, 0, -42] as [number, number, number], rotationY: Math.PI / 2 + 0.12 },
  { url: PARK_BUILDING, targetLongest: 40, position: [-92, 0, -65] as [number, number, number], rotationY: Math.PI / 2 },
  { url: PARK_BUILDING, targetLongest: 30, position: [-115, 0, 28] as [number, number, number], rotationY: Math.PI / 2 - 0.1 },
  // Right flank
  { url: PARK_BUILDING, targetLongest: 44, position: [95, 0, 32] as [number, number, number], rotationY: -Math.PI / 2 },
  { url: PARK_BUILDING, targetLongest: 38, position: [102, 0, 8] as [number, number, number], rotationY: -Math.PI / 2 - 0.08 },
  { url: PARK_BUILDING, targetLongest: 50, position: [98, 0, -20] as [number, number, number], rotationY: -Math.PI / 2 + 0.06 },
  { url: PARK_BUILDING, targetLongest: 34, position: [108, 0, -45] as [number, number, number], rotationY: -Math.PI / 2 - 0.1 },
  { url: PARK_BUILDING, targetLongest: 40, position: [92, 0, -68] as [number, number, number], rotationY: -Math.PI / 2 },
  { url: PARK_BUILDING, targetLongest: 32, position: [115, 0, 26] as [number, number, number], rotationY: -Math.PI / 2 + 0.1 },
] as const;

function applyDistanceHaze(root: THREE.Object3D) {
  const haze = new THREE.Color('#c8d4b8');
  root.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh || !mesh.material) return;
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    mesh.frustumCulled = true;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    mesh.material = mats.map((mat) => {
      const next = mat.clone();
      const std = next as THREE.MeshStandardMaterial;
      if (std.color) std.color.lerp(haze, 0.12);
      if ('roughness' in std) std.roughness = Math.min(1, (std.roughness ?? 0.7) + 0.08);
      if ('metalness' in std) std.metalness = Math.min(std.metalness ?? 0, 0.12);
      if ('envMapIntensity' in std) std.envMapIntensity = 0.45;
      std.transparent = false;
      std.opacity = 1;
      std.depthWrite = true;
      std.needsUpdate = true;
      return next;
    });
  });
}

function HazySkylineBuilding({
  url,
  targetLongest,
  position,
  rotationY,
}: {
  url: string;
  targetLongest: number;
  position: [number, number, number];
  rotationY: number;
}) {
  const { scene } = useDiyGltf(url);
  const obj = useMemo(() => {
    const clone = fitGltfClone(scene, targetLongest, {
      groundY: true,
      castShadow: false,
      receiveShadow: false,
    });
    applyDistanceHaze(clone);
    return clone;
  }, [scene, targetLongest]);

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <primitive object={obj} />
    </group>
  );
}

function DistantParkSkyline() {
  return (
    <group name="distant-park-skyline">
      {FAR_SKYLINE.map((b, i) => (
        <HazySkylineBuilding
          key={`park-skyline-${i}`}
          url={b.url}
          targetLongest={b.targetLongest}
          position={b.position}
          rotationY={b.rotationY}
        />
      ))}
    </group>
  );
}

class AssetErrorBoundary extends Component<
  { children: ReactNode; fallback?: ReactNode; onFailed?: () => void },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    this.props.onFailed?.();
  }

  render() {
    if (this.state.failed) return this.props.fallback ?? null;
    return this.props.children;
  }
}

/** Invisible hit target on the grass — probe sits in turf, no green plate. */
function SoilHitArea({
  onClick,
  onHoldStart,
  onHoldEnd,
  clickable,
  holdable,
}: {
  onClick?: () => void;
  onHoldStart?: () => void;
  onHoldEnd?: () => void;
  clickable?: boolean;
  holdable?: boolean;
}) {
  return (
    <mesh
      position={[SOIL_PATCH[0], SOIL_SURFACE_Y + 0.02, SOIL_PATCH[2]]}
      rotation={[-Math.PI / 2, 0, 0]}
      onClick={(e) => {
        if (clickable || holdable) {
          e.stopPropagation();
          onClick?.();
        }
      }}
      onPointerDown={(e) => {
        if (holdable) {
          e.stopPropagation();
          onHoldStart?.();
        }
      }}
      onPointerUp={() => onHoldEnd?.()}
      onPointerLeave={() => onHoldEnd?.()}
      onPointerOver={() => {
        if (clickable || holdable) document.body.style.cursor = 'crosshair';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
        onHoldEnd?.();
      }}
    >
      <planeGeometry args={[PATCH_HIT[0], PATCH_HIT[2]]} />
      <meshBasicMaterial transparent opacity={0} depthWrite={false} />
    </mesh>
  );
}

function AlWakrahStadium({ onReady }: { onReady?: () => void }) {
  const { scene } = useDiyGltf(SOIL_DRYNESS_MODELS.stadium);
  const stadium = useMemo(() => {
    const clone = scene.clone(true);
    const box = new THREE.Box3().setFromObject(clone);
    const size = box.getSize(new THREE.Vector3());
    const longest = Math.max(size.x, size.y, size.z) || 1;
    clone.scale.setScalar(STADIUM_SIZE / longest);

    const box2 = new THREE.Box3().setFromObject(clone);
    const center = box2.getCenter(new THREE.Vector3());
    clone.position.x -= center.x;
    clone.position.z -= center.z;
    clone.position.y -= box2.min.y;

    clone.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      mesh.frustumCulled = false;
      // Overlapping roof petals + double-sided materials cause black z-fight seams.
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const mat of mats) {
        if (!mat || !(mat instanceof THREE.MeshStandardMaterial)) continue;
        mat.flatShading = false;
        mat.polygonOffset = true;
        mat.polygonOffsetFactor = 1;
        mat.polygonOffsetUnits = 1;
        // Opaque shell should not render both faces — that paints black depth seams.
        if (mat.transparent !== true && mat.opacity >= 1) {
          mat.side = THREE.FrontSide;
        }
        mat.needsUpdate = true;
      }
      const geom = mesh.geometry;
      if (geom && !geom.getAttribute('normal')) {
        geom.computeVertexNormals();
      }
    });
    return clone;
  }, [scene]);

  useEffect(() => {
    onReady?.();
  }, [onReady]);

  return <primitive object={stadium} />;
}

/** Park / apron ground under the stadium — textured grass, not flat neon green. */
function createParkGroundTexture() {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);

  ctx.fillStyle = '#3d6a38';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 2400; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 3 + Math.random() * 16;
    const tone = Math.random();
    ctx.fillStyle =
      tone < 0.35
        ? 'rgba(62, 120, 52, 0.55)'
        : tone < 0.7
          ? 'rgba(40, 88, 36, 0.5)'
          : tone < 0.88
            ? 'rgba(88, 140, 58, 0.35)'
            : 'rgba(52, 96, 44, 0.4)';
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * (0.55 + Math.random() * 0.5), Math.random() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 7000; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const len = 2 + Math.random() * 5;
    const ang = -0.35 + Math.random() * 0.7;
    const bright = Math.random();
    ctx.strokeStyle =
      bright < 0.5
        ? 'rgba(70, 130, 55, 0.35)'
        : bright < 0.85
          ? 'rgba(28, 70, 30, 0.4)'
          : 'rgba(110, 155, 70, 0.28)';
    ctx.lineWidth = 0.7 + Math.random();
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.sin(ang) * len, y - Math.cos(ang) * len);
    ctx.stroke();
  }

  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(36, 36);
  map.anisotropy = 8;
  map.colorSpace = THREE.SRGBColorSpace;
  map.needsUpdate = true;
  return map;
}

/** Ground under / around the stadium — continuous green park grass (no sand rings). */
function OutdoorLand() {
  const grassMap = useMemo(() => createParkGroundTexture(), []);
  useEffect(() => () => grassMap.dispose(), [grassMap]);

  return (
    <group name="outdoor-land">
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
        <circleGeometry args={[220, 64]} />
        <meshStandardMaterial map={grassMap} color="#e8f0d8" roughness={0.96} metalness={0} />
      </mesh>
    </group>
  );
}

/** Lights + stadium + land/scenery — mounts before any players. */
function StadiumScene({
  conditions,
  onStadiumReady,
}: {
  conditions: EnvironmentConditions;
  onStadiumReady: () => void;
}) {
  const { sunIntensity, rainIntensity, cloudCover } = conditions;
  const sunRef = useRef<THREE.DirectionalLight>(null);
  const ambientRef = useRef<THREE.AmbientLight>(null);
  const hemiRef = useRef<THREE.HemisphereLight>(null);
  const [coreReady, setCoreReady] = useState(false);
  const overcast = cloudCover > CLOUDY_PLAYER_HIDE || rainIntensity > RAIN_PLAYER_HIDE;
  /** 0 = clear, 1 = fully overcast — drives even whole-scene dimming (no local plane). */
  const gloom = Math.min(1, Math.max(cloudCover * 0.85, rainIntensity * 0.9));

  useFrame(() => {
    const dim = 1 - gloom * 0.45;
    const eff = sunIntensity * (1 - gloom * 0.55);
    if (sunRef.current) {
      sunRef.current.intensity = (0.85 + eff * 0.65) * dim;
    }
    if (ambientRef.current) {
      ambientRef.current.intensity = (0.62 + sunIntensity * 0.12) * dim;
    }
    if (hemiRef.current) {
      hemiRef.current.intensity = 0.5 * dim;
    }
  });

  const onCoreReady = useMemo(
    () => () => {
      setCoreReady(true);
      onStadiumReady();
    },
    [onStadiumReady],
  );

  return (
    <>
      <ambientLight ref={ambientRef} intensity={0.7} />
      <directionalLight ref={sunRef} position={[18, 28, 12]} castShadow={false} intensity={1.15} />
      <hemisphereLight ref={hemiRef} args={['#e8f5e9', '#33691e', 0.55]} />
      <OutdoorLand />
      <AlWakrahStadium onReady={onCoreReady} />
      {coreReady && (
        <Suspense fallback={null}>
          <RoadsideScenery
            trees={STADIUM_TREES}
            buildings={STADIUM_BUILDINGS}
            modelBase={SOIL_DRYNESS_MODELS_DIR}
          />
          <DistantParkSkyline />
          <PitchSkyClouds active={cloudCover > 0.18 || rainIntensity > 0.15} />
        </Suspense>
      )}
      <RainParticles intensity={rainIntensity} spread={180} count={220} />
      <mesh position={[22, 24, -12]} visible={sunIntensity > 0.15 && !overcast}>
        <sphereGeometry args={[1.4, 16, 16]} />
        <meshBasicMaterial color="#fff59d" />
      </mesh>
    </>
  );
}

/**
 * Same free orbit as before — Sensor View only moves the look target once,
 * then you can rotate / zoom normally.
 */
function PitchCameraRig({ sensorView }: { sensorView: boolean }) {
  const controlsRef = useRef<{ target: THREE.Vector3; update: () => void } | null>(null);
  const { camera } = useThree();
  const prevModeRef = useRef<boolean | null>(null);

  useLayoutEffect(() => {
    if (prevModeRef.current === sensorView) return;
    prevModeRef.current = sensorView;

    const preset = sensorView ? SENSOR_LOOK_AT : OVERVIEW_CAMERA;
    camera.position.set(...preset.position);
    if ('fov' in camera) {
      (camera as THREE.PerspectiveCamera).fov = preset.fov;
      camera.updateProjectionMatrix();
    }
    camera.lookAt(...preset.target);
    const controls = controlsRef.current;
    if (controls) {
      controls.target.set(...preset.target);
      controls.update();
    }
  }, [camera, sensorView]);

  return (
    <OrbitControls
      ref={(node) => {
        controlsRef.current = node;
      }}
      makeDefault
      enablePan={false}
      enableRotate
      enableZoom
      minDistance={10}
      maxDistance={95}
      minPolarAngle={Math.PI / 8}
      maxPolarAngle={Math.PI / 2.05}
    />
  );
}

/** Clearer backdrop — light fog only at the far horizon (not a heavy blur). */
function StadiumBackdrop({ conditions }: { conditions: EnvironmentConditions }) {
  const { sunIntensity, rainIntensity, cloudCover } = conditions;
  const skyColor = useMemo(() => {
    if (rainIntensity > 0.3) return '#8a9aaa';
    if (cloudCover > 0.4) return '#9aabba';
    if (sunIntensity > 0.3) return '#c8daf0';
    return '#b8cce0';
  }, [cloudCover, sunIntensity, rainIntensity]);

  // near/far: fog starts far past the stadium so the bowl stays sharp.
  const fogNear = rainIntensity > 0.3 ? 95 : 120;
  const fogFar = rainIntensity > 0.3 ? 260 : 320;

  return (
    <>
      <color attach="background" args={[skyColor]} />
      <fog attach="fog" args={[skyColor, fogNear, fogFar]} />
    </>
  );
}

/** Probe / circuit / match — after stadium. Groundsman mounts separately on Water. */
function PitchActors({
  assembly,
  ledVisualState,
  oledText,
  isDry,
  moisturePercent,
  threshold,
  onSoilClick,
  onSoilHoldStart,
  onSoilHoldEnd,
  activeTool,
  showMatch = true,
  matchActive = true,
  onFirstWaveReady,
}: Omit<
  FootballGroundSceneProps,
  'conditions' | 'onViewportClick' | 'resetArmed' | 'groundUnsafe' | 'pitchDryAlert' | 'wateringActive'
> & {
  showMatch?: boolean;
  /** False when cloudy — players stay loaded but hidden (no remount freeze). */
  matchActive?: boolean;
  onFirstWaveReady?: () => void;
}) {
  const layout = assembly?.layout;
  const hasAssembly = layout != null && layout.components.length > 0;
  const clickable = activeTool === 'water';
  const holdable = activeTool === 'heat' || activeTool === 'cold';

  return (
    <>
      <SoilHitArea
        clickable={clickable}
        holdable={holdable}
        onClick={onSoilClick}
        onHoldStart={onSoilHoldStart}
        onHoldEnd={onSoilHoldEnd}
      />

      <AssetErrorBoundary>
        <Suspense fallback={null}>
          <DeployedFieldProbe
            layout={layout}
            soilSurfaceY={SOIL_SURFACE_Y}
            soilPosition={SOIL_PATCH}
            deviceAnchor={DEVICE_ANCHOR}
            benchScale={CIRCUIT_SCALE}
            ledVisualState={ledVisualState}
            mountLedOnProbe={false}
            showFieldWires={false}
          />
        </Suspense>
      </AssetErrorBoundary>

      <AssetErrorBoundary fallback={null}>
        <Suspense fallback={null}>
          <MoistureStatusPole
            moisturePercent={moisturePercent ?? 0}
            threshold={threshold ?? 40}
            ledVisualState={ledVisualState}
          />
        </Suspense>
      </AssetErrorBoundary>

      {showMatch && (
        <AssetErrorBoundary onFailed={onFirstWaveReady}>
          <Suspense fallback={null}>
            <RealisticFootballMatch
              floorY={PITCH_SURFACE_Y}
              active={matchActive}
              onFirstWaveReady={onFirstWaveReady}
            />
          </Suspense>
        </AssetErrorBoundary>
      )}

      {hasAssembly && (
        <AssetErrorBoundary>
          <Suspense fallback={null}>
            <group position={DEVICE_ANCHOR} rotation={[0, STATUS_CORNER.circuitRotY, 0]}>
              <DeployedCircuit
                layout={layout!}
                scale={CIRCUIT_SCALE}
                ledVisualState={ledVisualState}
                oledText={oledText}
                isDry={isDry}
                ledOnArduino
                hidePlatform
              />
            </group>
          </Suspense>
        </AssetErrorBoundary>
      )}
    </>
  );
}

export interface FootballGroundSceneProps {
  conditions: EnvironmentConditions;
  assembly: AssemblySnapshot | null;
  ledVisualState: LedVisualState;
  oledText: string;
  isDry: boolean;
  pitchDryAlert?: boolean;
  onSoilClick: () => void;
  onSoilHoldStart?: () => void;
  onSoilHoldEnd?: () => void;
  onViewportClick?: () => void;
  resetArmed?: boolean;
  wateringActive: boolean;
  activeTool: string | null;
  groundUnsafe?: boolean;
  onPouringChange?: (pouring: boolean) => void;
  /** Sideline TV board — live Arduino moisture / threshold / LED. */
  moisturePercent?: number;
  threshold?: number;
}

export function FootballGroundCanvas(props: FootballGroundSceneProps) {
  const [stadiumReady, setStadiumReady] = useState(false);
  const [matchReady, setMatchReady] = useState(false);
  const [firstWaveReady, setFirstWaveReady] = useState(false);
  /** Groundsman stands outside once stadium is up (not only after Water). */
  const [groundsmanMounted, setGroundsmanMounted] = useState(false);
  /** True while groundsman is entering / pouring / exiting — players stay hidden. */
  const [groundsmanBusy, setGroundsmanBusy] = useState(false);
  const waterRequested = props.activeTool === 'water' || props.wateringActive;

  const markStadiumReady = useMemo(
    () => () => {
      setStadiumReady(true);
    },
    [],
  );
  const markFirstWaveReady = useMemo(
    () => () => {
      setFirstWaveReady(true);
    },
    [],
  );

  useSimulationAssetWaves(
    warmupSoilDrynessSimulationAssets,
    preloadSoilDrynessRestPlayers,
    firstWaveReady,
    releaseSoilDrynessRestPlayers,
  );

  // Stadium first → players → groundsman waits outside the pitch.
  useEffect(() => {
    if (!stadiumReady) {
      setMatchReady(false);
      setFirstWaveReady(false);
      setGroundsmanMounted(false);
      setGroundsmanBusy(false);
      return;
    }
    setMatchReady(true);
    const manId = window.setTimeout(() => setGroundsmanMounted(true), 900);
    return () => {
      window.clearTimeout(manId);
    };
  }, [stadiumReady]);

  // Soft-preload local watering man + can (public/models only — never API).
  useEffect(() => {
    if (!stadiumReady) return;
    let cancelled = false;
    const run = () => {
      if (!cancelled) preloadMatchAssets();
    };
    let idleId: number | undefined;
    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
      idleId = window.requestIdleCallback(run, { timeout: 2500 });
    } else {
      timeoutId = setTimeout(run, 1200);
    }
    return () => {
      cancelled = true;
      if (idleId != null && 'cancelIdleCallback' in window) {
        window.cancelIdleCallback(idleId);
      }
      if (timeoutId != null) clearTimeout(timeoutId);
    };
  }, [stadiumReady]);

  useEffect(() => {
    if (!stadiumReady || firstWaveReady) return;
    const id = window.setTimeout(() => setFirstWaveReady(true), 45000);
    return () => window.clearTimeout(id);
  }, [stadiumReady, firstWaveReady]);

  const { active, progress, loaded, total } = useProgress();
  const managerIdle =
    !active && (progress >= 100 || (total > 0 && loaded >= total) || (total === 0 && loaded === 0 && !active));
  const [assetsSettled, setAssetsSettled] = useState(false);
  useEffect(() => {
    if (!stadiumReady || !firstWaveReady) {
      setAssetsSettled(false);
      return;
    }
    if (total === 0 && loaded === 0 && !active) {
      const id = window.setTimeout(() => setAssetsSettled(true), 800);
      return () => window.clearTimeout(id);
    }
    if (!managerIdle) {
      setAssetsSettled(false);
      return;
    }
    const id = window.setTimeout(() => setAssetsSettled(true), 450);
    return () => window.clearTimeout(id);
  }, [stadiumReady, firstWaveReady, managerIdle, total, loaded, active]);
  useEffect(() => {
    if (!stadiumReady || !firstWaveReady || assetsSettled) return;
    const id = window.setTimeout(() => setAssetsSettled(true), 12000);
    return () => window.clearTimeout(id);
  }, [stadiumReady, firstWaveReady, assetsSettled]);

  const matchActive =
    !groundsmanBusy &&
    !waterRequested &&
    !props.isDry &&
    !props.pitchDryAlert &&
    !props.groundUnsafe &&
    props.conditions.cloudCover < CLOUDY_PLAYER_HIDE &&
    props.conditions.rainIntensity < RAIN_PLAYER_HIDE;

  const coverVisible = !stadiumReady || !firstWaveReady || !assetsSettled;
  const sensorView = props.activeTool === 'sensor-view';

  return (
    <div className="relative h-full w-full min-h-[320px] overflow-hidden bg-[#0a1628]">
      <DiyModelsLoadingCover visible={coverVisible} />
      <ClientCanvas
        shadows={false}
        dpr={[1, 1]}
        containerStyle={{ minHeight: 320 }}
        camera={{ position: [...OVERVIEW_CAMERA.position], fov: OVERVIEW_CAMERA.fov, near: 0.1, far: 320 }}
        gl={{
          antialias: false,
          powerPreference: 'high-performance',
          logarithmicDepthBuffer: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.05,
        }}
        style={{ width: '100%', height: '100%' }}
        fallback={null}
        onPointerMissed={() => {
          if (props.resetArmed) props.onViewportClick?.();
        }}
      >
        <PitchCameraRig sensorView={sensorView} />
        <StadiumBackdrop conditions={props.conditions} />
        <AssetErrorBoundary onFailed={markStadiumReady} fallback={null}>
          <Suspense fallback={null}>
            <StadiumScene conditions={props.conditions} onStadiumReady={markStadiumReady} />
          </Suspense>
        </AssetErrorBoundary>

        {stadiumReady && (
          <AssetErrorBoundary fallback={null}>
            <Suspense fallback={null}>
              <PitchActors
                assembly={props.assembly}
                ledVisualState={props.ledVisualState}
                oledText={props.oledText}
                isDry={props.isDry}
                moisturePercent={props.moisturePercent ?? props.conditions.moisture}
                threshold={props.threshold ?? 40}
                onSoilClick={props.onSoilClick}
                onSoilHoldStart={props.onSoilHoldStart}
                onSoilHoldEnd={props.onSoilHoldEnd}
                activeTool={props.activeTool}
                showMatch={matchReady}
                matchActive={matchActive}
                onFirstWaveReady={markFirstWaveReady}
              />
            </Suspense>
          </AssetErrorBoundary>
        )}

        {stadiumReady && groundsmanMounted && (
          <AssetErrorBoundary fallback={null}>
            <Suspense fallback={null}>
              <RealisticWateringGroundsman
                active={waterRequested}
                floorY={PITCH_SURFACE_Y}
                patchPosition={SOIL_PATCH}
                onPitchBusyChange={setGroundsmanBusy}
                onPouringChange={props.onPouringChange}
              />
            </Suspense>
          </AssetErrorBoundary>
        )}
      </ClientCanvas>
    </div>
  );
}
