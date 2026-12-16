'use client';

import { lazy, Suspense, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { DiyModelsLoadingCover } from '@/features/diy/shared/DiyModelsLoadingCover';
import { useDiyGltf } from '@/features/diy/shared/models';
import { ENV_MODELS } from '@/features/diy/shared/simulation/environment/gltfFit';
import { DiyCanvas } from '@/features/diy/shared/simulation/DiyCanvas';
import { DiyContactShadows } from '@/features/diy/shared/simulation/DiyContactShadows';
import {
  getDiyAnisotropy,
  getDiyShadowMapSize,
  getDiyShadowsEnabled,
} from '@/features/diy/shared/simulation/devicePerformanceTier';
import {
  SceneReadySignal,
  useSimulationSceneGate,
} from '@/features/diy/shared/simulation/useSimulationSceneGate';
import { useSimulationAssetWaves } from '@/features/diy/shared/simulation/useSimulationAssetWaves';
import {
  HospitalWardInterior,
  HospitalWardInteriorLights,
  HospitalReceptionStation,
} from './HospitalWardInterior';
import { HospitalExteriorFleet } from './HospitalExteriorFleet';
import { HospitalExteriorScenery } from './HospitalExteriorScenery';
import { HospitalExteriorCommonEnvironment } from './HospitalExteriorCommonEnvironment';
import {
  preloadHospitalInteriorAssets,
  releaseHospitalInteriorAssets,
  warmupHospitalSimulationAssets,
} from './preloadHospitalSimulationAssets';

const HospitalMainGateGuard = lazy(() =>
  import('./HospitalMainGateGuard').then((mod) => ({ default: mod.HospitalMainGateGuard })),
);

/** Original Sketchfab hospital (not the meshopt re-export). */
const HOSPITAL_URL = '/models/temperature-monitor/hospital.glb?v=front-yaw-p90';
const SUN_URL = ENV_MODELS.sun;
/** Fit so the HOSPITAL-lettered facade reads clearly head-on. */
const HOSPITAL_WIDTH = 20;
/**
 * Extra yaw on top of Sketchfab’s baked transforms.
 * Do NOT reset model.rotation — that broke orientation before.
 * +π/2: previous −π/2 was wrong; this faces the HOSPITAL facade to the camera.
 */
const HOSPITAL_YAW = Math.PI / 2;
/** World Z of the HOSPITAL entrance facade (camera looks from +Z toward −Z). */
const HOSPITAL_FRONT_Z = -1.0;
/** Lift building so the base sits on top of the plaza tiles. */
const HOSPITAL_Y_LIFT = 0.18;
const TILE = 0.95;
/** Tile pad covering the full hospital footprint + front entrance plaza. */
const TILE_X_MIN = -11;
const TILE_X_MAX = 11;
const TILE_Z_MIN = -15;
const TILE_Z_MAX = 5;

export type HospitalCameraMode = 'exterior' | 'interior';

/**
 * Default front view on load — matches the campus framing:
 * hospital centered, side buildings visible, plaza + lawn in front.
 */
const EXTERIOR_CAMERA = {
  position: [0, 6.0, 24] as [number, number, number],
  target: [0, 3.4, -1.5] as [number, number, number],
  fov: 36,
};

/** Inside the ward — looking toward beds / nurses. */
const INTERIOR_CAMERA = {
  position: [0.2, 1.85, HOSPITAL_FRONT_Z - 0.6] as [number, number, number],
  target: [0, 1.35, -6.5] as [number, number, number],
  fov: 58,
};

/** Sun sits behind + above the hospital relative to the default exterior camera. */
function computeSkySunPosition(): [number, number, number] {
  const cam = new THREE.Vector3(...EXTERIOR_CAMERA.position);
  const target = new THREE.Vector3(...EXTERIOR_CAMERA.target);
  const view = target.clone().sub(cam).normalize();
  const right = new THREE.Vector3().crossVectors(view, new THREE.Vector3(0, 1, 0)).normalize();

  const pos = target
    .clone()
    .addScaledVector(view, 56)
    .add(new THREE.Vector3(0, 20, 0))
    .addScaledVector(right, 2);

  return [pos.x, pos.y, pos.z];
}

const SKY_SUN_POS = computeSkySunPosition();
const SKY_SUN_DIAMETER = 3.8;

function useScaledModel(url: string, targetWidth: number) {
  const { scene } = useDiyGltf(url);
  return useMemo(() => {
    const clone = scene.clone(true);
    clone.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      mats.forEach((mat) => {
        if (!mat) return;
        const std = mat as THREE.MeshStandardMaterial;
        if ('metalness' in std) {
          std.metalness = Math.min(std.metalness ?? 0, 0.35);
          std.roughness = Math.max(std.roughness ?? 0.5, 0.45);
          std.envMapIntensity = 1.1;
          std.needsUpdate = true;
        }
      });
    });
    const box = new THREE.Box3().setFromObject(clone);
    clone.scale.setScalar(targetWidth / Math.max(box.max.x - box.min.x, 0.01));
    const b2 = new THREE.Box3().setFromObject(clone);
    clone.position.x -= (b2.max.x + b2.min.x) / 2;
    clone.position.y -= b2.min.y;
    return clone;
  }, [scene, targetWidth]);
}

/**
 * Original hospital GLB — keep Sketchfab transforms + original materials (no soft/blur look).
 * HOSPITAL text + cross + glass entrance face the default camera (+Z).
 */
function HospitalBuilding() {
  const { scene } = useDiyGltf(HOSPITAL_URL);
  const maxAnisotropy = useThree((s) => s.gl.capabilities.getMaxAnisotropy());
  const anisotropy = getDiyAnisotropy(maxAnisotropy);
  const hospital = useMemo(() => {
    const model = scene.clone(true);
    // Preserve Sketchfab orientation (often includes X = -π/2). Never zero it out.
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
      // Keep original material colors / metalness / roughness — only sharpen textures.
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      mats.forEach((mat) => {
        if (!mat) return;
        const std = mat as THREE.MeshStandardMaterial;
        const maps = [
          std.map,
          std.normalMap,
          std.roughnessMap,
          std.metalnessMap,
          std.aoMap,
          std.emissiveMap,
        ];
        maps.forEach((tex) => {
          if (!tex) return;
          tex.anisotropy = anisotropy;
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
  }, [scene, anisotropy]);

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
      {/* Not inside a hidden group: projectObject() skips hidden subtrees before
          collecting lights, which changed numPointLights on Inside View. */}
      <pointLight color="#fff8e1" intensity={visible ? 2.8 : 0} distance={120} decay={1.2} />
    </group>
  );
}

/** Small circuit table — front-right corner of the ward (out of the aisle). */
const CIRCUIT_TABLE_POS: [number, number, number] = [2.05, 0.02, -2.55];
const CIRCUIT_TABLE_ROT_Y = Math.PI;
const TABLE_H = 0.52;
const TABLE_W = 0.78;
const TABLE_D = 0.52;
const TABLE_TOP_Y = TABLE_H;

function AlertLed({ lit }: { lit: boolean }) {
  const led = useScaledModel('/models/common/led.glb', 0.2);
  const ref = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (!ref.current) return;
    const pulse = lit ? 2.4 + Math.sin(clock.getElapsedTime() * 12) * 0.7 : 0.12;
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
    <group ref={ref} position={[0.22, TABLE_TOP_Y + 0.02, 0.08]}>
      <primitive object={led} />
    </group>
  );
}

function AlertBuzzer({ active }: { active: boolean }) {
  const buzzer = useScaledModel('/models/common/Buzzer.glb', 0.12);
  const ref = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (!ref.current) return;
    const pulse = active ? 1.1 + Math.sin(clock.getElapsedTime() * 18) * 0.55 : 0.08;
    ref.current.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      const mat = mesh.material as THREE.MeshStandardMaterial;
      if (!mat?.emissive) return;
      mat.emissive.set(active ? '#fbbf24' : '#222222');
      mat.emissiveIntensity = pulse;
    });
  });

  return (
    <group ref={ref} position={[0.22, TABLE_TOP_Y + 0.015, -0.1]}>
      <primitive object={buzzer} />
    </group>
  );
}

/**
 * LED + buzzer glow lights for the circuit table. The table only mounts in
 * Inside View, so its lights live here, always mounted at the same transform —
 * mounting them changed numPointLights and recompiled every shader.
 */
function HospitalCircuitLights({
  active,
  ledOn,
  buzzerOn,
}: {
  active: boolean;
  ledOn: boolean;
  buzzerOn: boolean;
}) {
  return (
    <group position={CIRCUIT_TABLE_POS} rotation={[0, CIRCUIT_TABLE_ROT_Y, 0]}>
      <pointLight
        position={[0.22, TABLE_TOP_Y + 0.02, 0.08]}
        color="#ff1744"
        intensity={active && ledOn ? 3.2 : 0}
        distance={2.8}
        decay={2}
      />
      <pointLight
        position={[0.22, TABLE_TOP_Y + 0.015, -0.1]}
        color="#fbbf24"
        intensity={active && buzzerOn ? 1.6 : 0}
        distance={1.8}
        decay={2}
      />
    </group>
  );
}

function HospitalCircuitTable({
  buzzerOn,
  ledOn,
}: {
  buzzerOn: boolean;
  ledOn: boolean;
}) {
  const arduino = useScaledModel('/models/common/arduino-uno.glb', 0.4);
  const dht = useScaledModel('/models/common/DHT  Sensor.glb', 0.13);
  const lcd = useScaledModel('/models/common/16x2 LCD display.glb', 0.3);

  const legPositions: [number, number][] = [
    [-TABLE_W / 2 + 0.05, -TABLE_D / 2 + 0.05],
    [TABLE_W / 2 - 0.05, -TABLE_D / 2 + 0.05],
    [-TABLE_W / 2 + 0.05, TABLE_D / 2 - 0.05],
    [TABLE_W / 2 - 0.05, TABLE_D / 2 - 0.05],
  ];

  return (
    <group position={CIRCUIT_TABLE_POS} rotation={[0, CIRCUIT_TABLE_ROT_Y, 0]}>
      {legPositions.map(([lx, lz], i) => (
        <mesh key={`leg-${i}`} position={[lx, TABLE_H / 2, lz]} castShadow receiveShadow>
          <boxGeometry args={[0.04, TABLE_H, 0.04]} />
          <meshStandardMaterial color="#64748b" metalness={0.35} roughness={0.55} />
        </mesh>
      ))}

      <mesh position={[0, TABLE_TOP_Y - 0.02, 0]} castShadow receiveShadow>
        <boxGeometry args={[TABLE_W, 0.04, TABLE_D]} />
        <meshStandardMaterial color="#e2e8f0" metalness={0.15} roughness={0.7} />
      </mesh>

      <group position={[-0.16, TABLE_TOP_Y, 0.01]}>
        <primitive object={arduino} />
      </group>
      <group position={[0.08, TABLE_TOP_Y + 0.015, 0.08]}>
        <primitive object={dht} />
      </group>
      <AlertLed lit={ledOn} />
      <AlertBuzzer active={buzzerOn} />
      <group position={[-0.02, TABLE_TOP_Y + 0.03, -0.08]} rotation={[0, Math.PI / 2, 0]}>
        <primitive object={lcd} />
      </group>
    </group>
  );
}

/**
 * One draw call per tile shade instead of one per tile. The pad is ~480 tiles,
 * and with the shadow pass that was close to a thousand draw calls a frame for
 * a flat checkerboard. Instancing renders it identically.
 */
function TileField({
  tiles,
  color,
}: {
  tiles: readonly { x: number; z: number }[];
  color: string;
}) {
  const ref = useRef<THREE.InstancedMesh>(null);

  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const matrix = new THREE.Matrix4();
    const quaternion = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0));
    const scale = new THREE.Vector3(1, 1, 1);
    const position = new THREE.Vector3();

    tiles.forEach((tile, i) => {
      position.set(tile.x, 0.02, tile.z);
      matrix.compose(position, quaternion, scale);
      mesh.setMatrixAt(i, matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [tiles]);

  return (
    <instancedMesh
      ref={ref}
      args={[undefined as never, undefined as never, tiles.length]}
      receiveShadow
    >
      <planeGeometry args={[TILE - 0.05, TILE - 0.05]} />
      <meshStandardMaterial color={color} roughness={0.6} metalness={0} />
    </instancedMesh>
  );
}

/** Full tile pad under the hospital + flat lawn like auto-headlight ground. */
function GroundTiles() {
  const { lightTiles, darkTiles } = useMemo(() => {
    const light: { x: number; z: number }[] = [];
    const dark: { x: number; z: number }[] = [];
    for (let xi = TILE_X_MIN; xi <= TILE_X_MAX; xi += 1) {
      for (let zi = TILE_Z_MIN; zi <= TILE_Z_MAX; zi += 1) {
        ((xi + zi) & 1 ? dark : light).push({ x: xi * TILE, z: zi * TILE });
      }
    }
    return { lightTiles: light, darkTiles: dark };
  }, []);

  const padW = (TILE_X_MAX - TILE_X_MIN + 1) * TILE;
  const padD = (TILE_Z_MAX - TILE_Z_MIN + 1) * TILE;
  const padCx = ((TILE_X_MIN + TILE_X_MAX) / 2) * TILE;
  const padCz = ((TILE_Z_MIN + TILE_Z_MAX) / 2) * TILE;

  return (
    <group>
      {/* Same park ground as automatic car headlight */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.08, -15]} receiveShadow>
        <planeGeometry args={[140, 180]} />
        <meshStandardMaterial color="#2f4a32" roughness={0.96} />
      </mesh>

      {/* Raised slab under the full hospital footprint */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[padCx, 0.005, padCz]} receiveShadow>
        <planeGeometry args={[padW + 0.15, padD + 0.15]} />
        <meshStandardMaterial color="#94a3b8" roughness={0.9} />
      </mesh>

      {/* Checker tiles covering complete hospital + front plaza */}
      <TileField tiles={lightTiles} color="#f8fafc" />
      <TileField tiles={darkTiles} color="#e2e8f0" />
    </group>
  );
}

export interface PatientRoomViewer3DProps {
  buzzerOn: boolean;
  ledOn?: boolean;
  temperature: number;
  heatFactor: number;
  cameraMode?: HospitalCameraMode;
}

function lerpHex(from: string, to: string, t: number): string {
  return new THREE.Color(from).lerp(new THREE.Color(to), t).getStyle();
}

/** Interior warms to a soft yellow as the ward heats up; exterior stays unchanged. */
function WardHeatAtmosphere({
  heatFactor,
  interior,
}: {
  heatFactor: number;
  interior: boolean;
}) {
  const warm = interior ? Math.min(1, Math.max(0, heatFactor)) : 0;

  const background = interior
    ? lerpHex('#c8d4e0', '#f0e0b0', warm * 0.75)
    : '#ebe2b4';
  const ambientColor = interior ? lerpHex('#f8fafc', '#fff4cc', warm * 0.7) : '#fff8e1';
  const ambientIntensity = interior ? 0.52 + warm * 0.22 : 0.72;
  const hemiSky = interior ? lerpHex('#f0f9ff', '#ffe9a8', warm * 0.8) : '#ffe9b0';
  const hemiGround = interior ? lerpHex('#94a3b8', '#d4b878', warm * 0.45) : '#4a6b42';
  const hemiIntensity = interior ? 0.38 + warm * 0.28 : 0.52;

  return (
    <>
      <color attach="background" args={[background]} />
      {/* Fog stays attached (scene.fog is in every shader key); inside, it is
          pushed past the camera far plane so it has no visible effect. */}
      <fog
        attach="fog"
        args={['#ebe2b4', 48, 160]}
        near={interior ? 1000 : 48}
        far={interior ? 1001 : 160}
      />
      <ambientLight intensity={ambientIntensity} color={ambientColor} />
      <hemisphereLight color={hemiSky} groundColor={hemiGround} intensity={hemiIntensity} />
    </>
  );
}

function CameraRig({ mode }: { mode: HospitalCameraMode }) {
  const controlsRef = useRef<{
    target: THREE.Vector3;
    update: () => void;
    minDistance: number;
    maxDistance: number;
    minPolarAngle: number;
    maxPolarAngle: number;
  } | null>(null);
  const { camera } = useThree();
  const exterior = mode === 'exterior';

  useLayoutEffect(() => {
    const preset = exterior ? EXTERIOR_CAMERA : INTERIOR_CAMERA;
    camera.position.set(...preset.position);
    if ('fov' in camera) {
      (camera as THREE.PerspectiveCamera).fov = preset.fov;
      camera.updateProjectionMatrix();
    }
    camera.lookAt(...preset.target);
    const controls = controlsRef.current;
    if (!controls) return;
    controls.target.set(...preset.target);
    if (exterior) {
      controls.minDistance = 8;
      controls.maxDistance = 36;
      controls.minPolarAngle = 0.12;
      controls.maxPolarAngle = Math.PI / 2.08;
    } else {
      controls.minDistance = 0.6;
      controls.maxDistance = 12;
      controls.minPolarAngle = 0.2;
      controls.maxPolarAngle = Math.PI / 2.05;
    }
    controls.update();
  }, [camera, exterior]);

  useFrame(() => {
    controlsRef.current?.update();
  });

  return (
    <OrbitControls
      ref={controlsRef as never}
      makeDefault
      enablePan
      enableZoom
      enableDamping
      dampingFactor={0.06}
      zoomSpeed={1.15}
      panSpeed={0.9}
    />
  );
}

export function PatientRoomViewer3D({
  buzzerOn,
  ledOn = false,
  heatFactor,
  cameraMode = 'exterior',
}: PatientRoomViewer3DProps) {
  const interior = cameraMode === 'interior';
  const { sceneReady, firstWaveReady, markSceneReady, markFirstWaveReady, coverVisible } =
    useSimulationSceneGate();
  /**
   * Session-constant, deliberately not tied to `interior`. The Canvas `shadows`
   * prop drives gl.shadowMap.enabled, which is part of every material's shader
   * program cache key — toggling it mid-session recompiles the whole scene and
   * freezes the tab on the first Inside View click. Low-tier devices still get
   * shadows off entirely, just decided once.
   */
  const shadowsOn = getDiyShadowsEnabled();
  const shadowMap = getDiyShadowMapSize();

  useSimulationAssetWaves(
    warmupHospitalSimulationAssets,
    preloadHospitalInteriorAssets,
    firstWaveReady,
    releaseHospitalInteriorAssets,
  );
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
        dpr={[1, 1.5]}
        shadows={shadowsOn}
        gl={{
          antialias: getDiyShadowsEnabled(),
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.15,
        }}
      >
        <WardHeatAtmosphere heatFactor={heatFactor} interior={interior} />
        {/*
          Everything below keeps its *shape* constant across the Inside View
          toggle, and varies only intensity. numDirLights and numDirLightShadows
          are both part of every material's shader program cache key, so
          previously switching to the interior unmounted two lights and flipped
          castShadow at once — recompiling every shader in the scene and freezing
          the tab. castShadow is now session-constant (already false on the low
          tier via getDiyShadowsEnabled).
        */}
        <directionalLight
          position={SKY_SUN_POS}
          intensity={interior ? 0.75 : 1.25}
          color={interior ? '#ffffff' : '#fff8e1'}
          castShadow={getDiyShadowsEnabled()}
          shadow-mapSize={[shadowMap, shadowMap]}
          shadow-bias={-0.0002}
        />
        <directionalLight
          position={[-10, 10, 6]}
          intensity={interior ? 0 : 0.4}
          color="#ffe9a8"
        />
        <directionalLight
          position={[8, 6, -4]}
          intensity={interior ? 0 : 0.28}
          color="#fffde7"
        />
        <pointLight position={[0, 3.2, -3]} intensity={(!interior) ? 0.35 : 0} distance={18} decay={2} color="#fff8e1" />
        <HospitalWardInteriorLights heatFactor={heatFactor} active={interior} />
        <HospitalCircuitLights active={interior} ledOn={ledOn} buzzerOn={buzzerOn} />

        <Suspense fallback={null}>
          <GroundTiles />
          <HospitalBuilding />
          {getDiyShadowsEnabled() ? (
            <DiyContactShadows
              position={[0, 0.02, 0]}
              opacity={0.18}
              scale={28}
              blur={1.2}
              far={10}
            />
          ) : null}
          <SceneReadySignal onReady={markSceneReady} />
        </Suspense>
        {sceneReady && (
          <Suspense fallback={null}>
            <SkySun visible={cameraMode === 'exterior'} />
            <group visible={cameraMode === 'exterior'}>
              <HospitalExteriorFleet />
            </group>
            <SceneReadySignal onReady={markFirstWaveReady} />
          </Suspense>
        )}
        {firstWaveReady && (
          <Suspense fallback={null}>
            <group visible={cameraMode === 'exterior'}>
              <HospitalExteriorScenery />
              <HospitalExteriorCommonEnvironment />
              <HospitalMainGateGuard />
            </group>
            {cameraMode === 'interior' ? (
              <>
                <HospitalWardInterior />
                <HospitalReceptionStation />
                <HospitalCircuitTable buzzerOn={buzzerOn} ledOn={ledOn} />
              </>
            ) : null}
          </Suspense>
        )}

        <CameraRig mode={cameraMode} />
      </DiyCanvas>
    </div>
  );
}
