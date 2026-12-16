'use client';

import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, type ReactNode } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Text } from '@react-three/drei';
import * as THREE from 'three';
import { ClientCanvas } from '@/components/three/ClientCanvas';
import { DiyModelsLoadingCover } from '@/features/diy/shared/DiyModelsLoadingCover';
import {
  SceneReadySignal,
  useSimulationSceneGate,
} from '@/features/diy/shared/simulation/useSimulationSceneGate';
import { useSimulationAssetWaves } from '@/features/diy/shared/simulation/useSimulationAssetWaves';
import { DeployLedOutput } from '@/features/diy/shared/virtual-deployment-arena/hardware/DeployLedOutput';
import { StaggeredMount } from '@/features/diy/shared/simulation/StaggeredMount';
import {
  GroundLitter,
  ResidentActor,
  courtyardBystanderPieces,
  type ResidentLivePos,
  type ResidentState,
} from './DustbinActors';
import { ENV_MODELS, fitGltfClone } from '@/features/diy/shared/simulation/environment/gltfFit';
import { BrightNightStars } from '@/features/diy/shared/simulation/environment/BrightNightStars';
import {
  preloadDustbinRestAssets,
  releaseDustbinRestAssets,
  warmupDustbinSimulationAssets,
} from './preloadDustbinSimulationAssets';
import type { AreaCleanliness, CameraPresetId, DustbinPhase, LightingMode } from './dustbinTypes';
import {
  CAMERA_PRESETS,
  DUSTBIN_ORIGIN,
} from './dustbinTypes';
import { useDiyGltf } from '@/features/diy/shared/models';

const FLOOR_Y = 0;
const CLOSED_BIN_URL = '/models/automatic-dustbin/dirty_dustbin.glb';
const OPEN_BIN_URL = '/models/automatic-dustbin/plastic_trash_bin.glb';
const SUN_URL = ENV_MODELS.sun;
const MOON_URL = ENV_MODELS.moon;
const DAY_SKY = '#6ec0ea';
const NIGHT_SKY = '#0c1424';
const NIGHT_FOG = '#1a2740';

function computeSkySunPosition(): [number, number, number] {
  const cam = new THREE.Vector3(...CAMERA_PRESETS.basement_wide.position);
  const target = new THREE.Vector3(...CAMERA_PRESETS.basement_wide.target);
  const view = target.clone().sub(cam);
  view.y = 0;
  view.normalize();
  const right = new THREE.Vector3().crossVectors(view, new THREE.Vector3(0, 1, 0)).normalize();
  const pos = target
    .clone()
    .addScaledVector(view, 48)
    .add(new THREE.Vector3(0, 14, 0))
    .addScaledVector(right, 2);
  return [pos.x, pos.y, pos.z];
}

const SKY_SUN_POS = computeSkySunPosition();
const SKY_SUN_DIAMETER = 2.2;
const SKY_MOON_POS: [number, number, number] = [SKY_SUN_POS[0] - 10, SKY_SUN_POS[1] + 6, SKY_SUN_POS[2] - 8];
const SKY_MOON_SIZE = 2.6;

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

function useGroundedModel(url: string, targetHeight: number) {
  const { scene } = useDiyGltf(url);
  return useMemo(() => {
    const clone = scene.clone(true);
    const box = new THREE.Box3().setFromObject(clone);
    const size = box.getSize(new THREE.Vector3());
    const height = Math.max(size.y, 0.001);
    clone.scale.setScalar(targetHeight / height);
    clone.updateMatrixWorld(true);
    const fitted = new THREE.Box3().setFromObject(clone);
    const center = fitted.getCenter(new THREE.Vector3());
    clone.position.x -= center.x;
    clone.position.z -= center.z;
    clone.position.y -= fitted.min.y;
    clone.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (mesh.isMesh) {
        mesh.castShadow = true;
        mesh.receiveShadow = true;
      }
    });
    return clone;
  }, [scene, targetHeight]);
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
  }, [preset]);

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

function OpenEveningSky({ bright }: { bright: boolean }) {
  return (
    <group>
      <pointLight position={[8, 7.5, -12]} intensity={(!bright) ? 0.9 : 0} color="#ffd8a8" distance={50} decay={1.4} />
      <directionalLight position={[-10, 14, -8]} intensity={bright ? 1.1 : 0} color="#fff5e0" />
    </group>
  );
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
        color: '#fff176',
        transparent: true,
        opacity: 0.25,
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
      <pointLight color="#fff8e1" intensity={visible ? 2.6 : 0} distance={140} decay={1.2} />
    </group>
  );
}

function NightMoon({ visible }: { visible: boolean }) {
  const { scene } = useDiyGltf(MOON_URL);
  const moon = useMemo(() => {
    const root = fitGltfClone(scene, SKY_MOON_SIZE, {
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
      mesh.material = next.length === 1 ? next[0]! : next;
    });
    return root;
  }, [scene]);

  return (
    <group position={SKY_MOON_POS}>
      <primitive object={moon} visible={visible} />
      <pointLight color="#e8eeff" intensity={visible ? 2.6 : 0} distance={220} decay={1.05} />
    </group>
  );
}

function DustbinSky({ isDay }: { isDay: boolean }) {
  return (
    <>
      <SkySun visible={isDay} />
      <NightMoon visible={!isDay} />
    </>
  );
}

const STREET_LAMPS: { position: [number, number, number]; rotationY: number }[] = [
  { position: [-7.6, 0, 8], rotationY: 0 },
  { position: [-7.6, 0, 2], rotationY: 0 },
  { position: [-7.6, 0, -4], rotationY: 0 },
  { position: [4.8, 0, 8], rotationY: Math.PI },
  { position: [5.5, 0, 1], rotationY: Math.PI },
  { position: [6.2, 0, -5], rotationY: Math.PI },
];

function StreetLampModel({
  position,
  rotationY = 0,
}: {
  position: [number, number, number];
  rotationY?: number;
}) {
  // Match previous procedural lamp height (~3.6m).
  const lamp = useGroundedModel('/models/common/environment/street-light.glb', 3.8);
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <primitive object={lamp} />
    </group>
  );
}

/**
 * Lamp spotlights, mounted with the scene shell rather than with the lamp
 * models. The models load late, and six lights arriving with them changed the
 * light count and recompiled every shader right after the cover dropped.
 *
 * No shadows: every shadow-casting light re-renders the whole scene into its
 * shadow map each frame, even at intensity 0 — six lamps were six extra
 * full-scene passes for a faint 1.6-intensity pool of light.
 */
function StreetLampLights({ on }: { on: boolean }) {
  return (
    <>
      {STREET_LAMPS.map(({ position, rotationY }) => (
        <group key={position.join(',')} position={position} rotation={[0, rotationY, 0]}>
          <spotLight
            position={[0.35, 3.5, 0]}
            angle={0.55}
            penumbra={0.5}
            intensity={on ? 8 : 0}
            distance={22}
            color="#fef9c3"
          />
        </group>
      ))}
    </>
  );
}

/** Same mottled lawn as the other outdoor simulations. */
function createGrassAlbedoTexture() {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);

  ctx.fillStyle = '#2f4a28';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 2200; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 4 + Math.random() * 18;
    const tone = Math.random();
    ctx.fillStyle =
      tone < 0.35
        ? 'rgba(62, 110, 48, 0.55)'
        : tone < 0.7
          ? 'rgba(40, 72, 34, 0.5)'
          : tone < 0.88
            ? 'rgba(88, 120, 52, 0.35)'
            : 'rgba(70, 92, 40, 0.4)';
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * (0.6 + Math.random() * 0.5), Math.random() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 9000; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const len = 2 + Math.random() * 5;
    const ang = -0.35 + Math.random() * 0.7;
    const bright = Math.random();
    ctx.strokeStyle =
      bright < 0.5
        ? 'rgba(70, 120, 55, 0.35)'
        : bright < 0.85
          ? 'rgba(30, 55, 28, 0.4)'
          : 'rgba(110, 145, 70, 0.28)';
    ctx.lineWidth = 0.8 + Math.random() * 1.1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.sin(ang) * len, y - Math.cos(ang) * len);
    ctx.stroke();
  }
  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(22, 22);
  map.anisotropy = 8;
  map.colorSpace = THREE.SRGBColorSpace;
  map.needsUpdate = true;
  return map;
}

function createGrassEdgeAlpha() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);
  const g = ctx.createRadialGradient(size / 2, size / 2, size * 0.42, size / 2, size / 2, size / 2);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.62, '#ffffff');
  g.addColorStop(0.86, '#555555');
  g.addColorStop(1, '#000000');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const map = new THREE.CanvasTexture(canvas);
  map.needsUpdate = true;
  return map;
}

function LawnGround() {
  const grassMap = useMemo(() => createGrassAlbedoTexture(), []);
  const edgeAlpha = useMemo(() => createGrassEdgeAlpha(), []);

  useEffect(
    () => () => {
      grassMap.dispose();
      edgeAlpha.dispose();
    },
    [grassMap, edgeAlpha],
  );

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, FLOOR_Y - 0.03, 0]} receiveShadow>
        <circleGeometry args={[80, 80]} />
        <meshStandardMaterial map={grassMap} roughness={0.95} metalness={0.02} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, FLOOR_Y - 0.04, 0]} scale={[160, 160, 1]} receiveShadow>
        <circleGeometry args={[1, 80]} />
        <meshStandardMaterial
          map={grassMap}
          alphaMap={edgeAlpha}
          roughness={0.97}
          metalness={0.01}
          transparent
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

type BuildingSpot = { position: [number, number, number]; rotationY: number; size: number };

/**
 * Front facade toward the road. Each GLB is turned 90° the other way from the
 * 180° yaw so the wooden front faces the street. West and east still look at each other.
 */
const MODERN_BUILDINGS: BuildingSpot[] = [
  { position: [-14.5, 0, 18], rotationY: 0.04, size: 11 },
  { position: [-15, 0, -6], rotationY: -0.05, size: 12 },
  { position: [-14.2, 0, -30], rotationY: 0.02, size: 11 },
  { position: [12.5, 0, 20], rotationY: Math.PI - 0.04, size: 12 },
  { position: [13, 0, -16], rotationY: Math.PI + 0.05, size: 13 },
];

const OLD_BUILDINGS: BuildingSpot[] = [
  { position: [-14.8, 0, 6], rotationY: -0.06, size: 12 },
  { position: [-14.4, 0, -18], rotationY: 0.03, size: 11 },
  { position: [12.8, 0, 8], rotationY: Math.PI + 0.08, size: 12 },
  { position: [13.2, 0, -28], rotationY: Math.PI - 0.03, size: 11 },
];

const ABANDONED_BUILDINGS: BuildingSpot[] = [
  { position: [-15.2, 0, -42], rotationY: 0.04, size: 13 },
  { position: [-14.6, 0, 30], rotationY: -0.02, size: 11 },
  { position: [13.4, 0, -4], rotationY: Math.PI, size: 12 },
  { position: [12.6, 0, 32], rotationY: Math.PI - 0.05, size: 11 },
];

function BuildingRow({
  url,
  spots,
  extraYaw = 0,
}: {
  url: string;
  spots: readonly BuildingSpot[];
  /** Gray abandoned blocks are authored 90° off the wooden ones. */
  extraYaw?: number;
}) {
  const { scene } = useDiyGltf(url);
  const clones = useMemo(
    () => spots.map((spot) => fitGltfClone(scene, spot.size, { castShadow: true, receiveShadow: true })),
    [scene, spots],
  );

  return (
    <group>
      {clones.map((obj, i) => {
        const spot = spots[i]!;
        return (
          <group key={`${url}-${i}`} position={spot.position} rotation={[0, spot.rotationY + Math.PI / 2 + extraYaw, 0]}>
            <primitive object={obj} />
          </group>
        );
      })}
    </group>
  );
}

function StreetBuildings() {
  return (
    <group>
      <BuildingRow url={ENV_MODELS.building06} spots={MODERN_BUILDINGS} />
      <BuildingRow url={ENV_MODELS.oldBuilding} spots={OLD_BUILDINGS} />
      <BuildingRow url={ENV_MODELS.abandonedBuilding} spots={ABANDONED_BUILDINGS} extraYaw={-Math.PI / 2} />
    </group>
  );
}

function LowTree({
  position,
  scale = 1,
  variant = 'single',
}: {
  position: [number, number, number];
  scale?: number;
  variant?: 'single' | 'grove';
}) {
  const url = variant === 'grove' ? '/models/common/environment/low_poly_trees_free.glb' : '/models/common/environment/tree.glb';
  // Keep a similar visual height to the old cone trees (~1.8–2.2).
  const targetHeight = variant === 'grove' ? 2.6 * scale : 2.1 * scale;
  const tree = useGroundedModel(url, targetHeight);
  return (
    <group position={position}>
      <primitive object={tree} />
    </group>
  );
}

function GroundPlant({
  position,
  modelUrl,
  targetHeight,
}: {
  position: [number, number, number];
  modelUrl: string;
  targetHeight: number;
}) {
  const plant = useGroundedModel(modelUrl, targetHeight);
  return (
    <group position={position}>
      <primitive object={plant} />
    </group>
  );
}

/** Road mesh runs into the fog so the street reads as endless. */
const ROAD_LENGTH = 200;
/** Parking marks stay in the play area; the extra road is only the faded distance. */
const PLAY_LENGTH = 70;
/** Total road+sidewalk width from the GLB (was 9 for bare asphalt only) */
const ROAD_WIDTH = 11;

/**
 * Replaces the flat asphalt plane with road_straight.glb.
 * Tiles segments along Z so the street runs the full scene without squash/stretch.
 * Sketchfab road is already Y-up / flat — do not re-rotate.
 */
function AsphaltRoad() {
  const { scene } = useDiyGltf('/models/automatic-dustbin/road_straight.glb');
  const segments = useMemo(() => {
    const proto = scene.clone(true);
    proto.position.set(0, 0, 0);
    proto.rotation.set(0, 0, 0);
    proto.scale.set(1, 1, 1);
    proto.updateMatrixWorld(true);

    const box = new THREE.Box3().setFromObject(proto);
    const size = box.getSize(new THREE.Vector3());
    // Keep native aspect: width → ROAD_WIDTH, length follows proportionally
    const sx = ROAD_WIDTH / size.x;
    const sy = 0.04 / size.y;
    const segLen = size.z * sx;
    const count = Math.max(1, Math.ceil(ROAD_LENGTH / segLen));

    const pieces: THREE.Object3D[] = [];
    const startZ = -((count - 1) * segLen) / 2;
    for (let i = 0; i < count; i++) {
      const clone = proto.clone(true);
      clone.scale.set(sx, sy, sx);
      clone.updateMatrixWorld(true);
      const fitted = new THREE.Box3().setFromObject(clone);
      const center = fitted.getCenter(new THREE.Vector3());
      clone.position.x -= center.x;
      clone.position.z -= center.z;
      clone.position.y -= fitted.min.y;
      clone.position.z += startZ + i * segLen;
      clone.traverse((child) => {
        const mesh = child as THREE.Mesh;
        if (mesh.isMesh) {
          mesh.castShadow = true;
          mesh.receiveShadow = true;
        }
      });
      pieces.push(clone);
    }
    return pieces;
  }, [scene]);

  return (
    <group position={[-2, FLOOR_Y, 0]}>
      {segments.map((seg, i) => (
        <primitive key={i} object={seg} />
      ))}
    </group>
  );
}

/** Open-air parking + waste corner — no walls or ceiling */
function OpenResidencyCourtyard() {
  const parkingLines = useMemo(() => {
    const lines: { x: number; z: number; rot: number; len: number }[] = [];
    const halfLen = PLAY_LENGTH / 2 - 0.5;
    for (let z = -halfLen + 2; z <= halfLen - 2; z += 4.4) {
      lines.push({ x: -3.2, z, rot: 0, len: 5.5 });
      lines.push({ x: -0.8, z, rot: 0, len: 5.5 });
    }
    return lines;
  }, []);

  return (
    <group>
      <LawnGround />

      {/* road_straight.glb in place of the flat asphalt plane (same spot & size) */}
      <AsphaltRoad />

      {/* Concrete waste corner pad */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[4.2, FLOOR_Y + 0.005, -8]}>
        <planeGeometry args={[3.2, 3]} />
        <meshStandardMaterial color="#78716c" roughness={0.9} />
      </mesh>

      {parkingLines.map((line, i) => (
        <mesh key={i} rotation={[-Math.PI / 2, 0, line.rot]} position={[line.x, FLOOR_Y + 0.012, line.z]}>
          <planeGeometry args={[0.07, line.len]} />
          <meshStandardMaterial color="#fbbf24" emissive="#f59e0b" emissiveIntensity={0.1} />
        </mesh>
      ))}

      <StreetBuildings />

      {/* Open sign post */}
      <group position={[5.8, 0, -6.2]}>
        <mesh position={[0, 1.5, 0]} castShadow>
          <cylinderGeometry args={[0.05, 0.06, 3, 8]} />
          <meshStandardMaterial color="#44403c" />
        </mesh>
        <mesh position={[0, 2.85, 0]}>
          <boxGeometry args={[2.2, 0.55, 0.06]} />
          <meshStandardMaterial color="#fef3c7" emissive="#fbbf24" emissiveIntensity={0.2} />
        </mesh>
        <Text position={[0, 2.9, 0.05]} fontSize={0.11} color="#92400e" anchorX="center" maxWidth={2}>
          COMMON DUSTBIN AREA
        </Text>
        <Text position={[0, 2.7, 0.05]} fontSize={0.065} color="#78716c" anchorX="center">
          LOTUS RESIDENCY
        </Text>
      </group>
    </group>
  );
}

function CourtyardFoliage() {
  return (
    <group>
      {/* Fill empty grass — palms, deciduous trees, rhododendron bushes */}
      <GroundPlant position={[-15, 0, 14]} modelUrl="/models/common/environment/palm_tree_02_lowpoly.glb" targetHeight={4.5} />
      <GroundPlant position={[14.2, 0, 17]} modelUrl="/models/common/environment/palm_tree_02_lowpoly.glb" targetHeight={3.6} />

      <GroundPlant position={[-14, 0, -14]} modelUrl="/models/common/environment/tree_3d_model_001.glb" targetHeight={2.9} />
      <GroundPlant position={[-11, 0, 18]} modelUrl="/models/common/environment/tree_3d_model_001.glb" targetHeight={3.4} />
      <GroundPlant position={[-16, 0, 10]} modelUrl="/models/common/environment/tree_3d_model_001.glb" targetHeight={3.1} />
    </group>
  );
}

function DrivingCars() {
  return (
    <>
      <DrivingCar
        laneX={-3.4}
        startZ={-18}
        speed={4.2}
        direction={1}
        modelUrl="/models/automatic-dustbin/1965_ford_mustang_coupe_289.glb"
      />
      <DrivingCar
        laneX={-3.4}
        startZ={8}
        speed={3.6}
        direction={1}
        modelUrl="/models/automatic-dustbin/1967_ford_mustang_shelby_cobra_gt500.glb"
      />
      <DrivingCar
        laneX={-0.6}
        startZ={20}
        speed={4.8}
        direction={-1}
        modelUrl="/models/automatic-dustbin/1965_ford_mustang_shelby_gt350.glb"
      />
      <DrivingCar
        laneX={-0.6}
        startZ={-5}
        speed={3.9}
        direction={-1}
        modelUrl="/models/automatic-dustbin/1965_ford_mustang_coupe_289.glb"
      />
    </>
  );
}

function DrivingCar({
  laneX,
  startZ,
  speed,
  direction = 1,
  modelUrl,
}: {
  laneX: number;
  startZ: number;
  speed: number;
  /** +1 toward +Z, −1 toward −Z */
  direction?: 1 | -1;
  modelUrl: string;
}) {
  const group = useRef<THREE.Group>(null);
  const z = useRef(startZ);
  const car = useScaledClone(modelUrl, 2.45);
  const half = ROAD_LENGTH / 2 - 3;

  useFrame((_, delta) => {
    if (!group.current) return;
    z.current += speed * direction * delta;
    if (direction > 0 && z.current > half) z.current = -half;
    if (direction < 0 && z.current < -half) z.current = half;
    group.current.position.z = z.current;
  });

  return (
    <group
      ref={group}
      position={[laneX, 0, startZ]}
      rotation={[0, direction > 0 ? 0 : Math.PI, 0]}
    >
      <primitive object={car} />
    </group>
  );
}

function SmartDustbin({
  lidOpen,
  ledOn,
  buzzerActive,
}: {
  lidOpen: boolean;
  ledOn: boolean;
  buzzerActive: boolean;
}) {
  const buzzRef = useRef<THREE.Group>(null);
  const closedBin = useGroundedModel(CLOSED_BIN_URL, 1.15);
  const openBin = useGroundedModel(OPEN_BIN_URL, 1.15);
  const arduino = useScaledClone('/models/common/arduino-uno.glb', 0.38);
  const ultrasonic = useScaledClone('/models/common/Ultrasonic Sensor.glb', 0.32);
  const servo = useScaledClone('/models/common/Servo Motor MG90.glb', 0.28);
  const buzzer = useScaledClone('/models/common/Buzzer.glb', 0.14);

  useFrame((state) => {
    if (buzzRef.current) {
      buzzRef.current.scale.setScalar(buzzerActive ? 1 + Math.sin(state.clock.elapsedTime * 22) * 0.08 : 1);
    }
  });

  return (
    <group position={DUSTBIN_ORIGIN}>
      <group rotation={[0, Math.PI, 0]}>
        <primitive object={lidOpen ? openBin : closedBin} />
      </group>

      <group position={[-0.35, 1.02, -0.38]} rotation={[0, 0.4, 0]}>
        <primitive object={servo} />
      </group>
      <group position={[0, 0.92, 0.44]} rotation={[0.15, 0, 0]}>
        <primitive object={ultrasonic} />
      </group>
      <group position={[0.52, 0.72, 0.15]} rotation={[0, -0.7, 0]}>
        <mesh position={[0, -0.2, 0]} castShadow>
          <boxGeometry args={[0.42, 0.05, 0.28]} />
          <meshStandardMaterial color="#44403c" />
        </mesh>
        <group position={[-0.05, 0, 0]} rotation={[0, 0, Math.PI / 2]} scale={0.48}>
          <primitive object={arduino} />
        </group>
        <group position={[-0.12, 0.06, 0.04]}>
          <DeployLedOutput state={ledOn ? 'on' : 'off'} scale={0.38} />
          <pointLight position={[0, 0.04, 0]} intensity={ledOn ? 1.6 : 0} distance={1.2} color="#22c55e" />
        </group>
        <group ref={buzzRef} position={[0.1, 0.02, 0.06]}>
          <primitive object={buzzer} />
        </group>
      </group>
      <mesh position={[0, 1.25, 0.15]} visible={lidOpen}>
        <sphereGeometry args={[0.05, 8, 8]} />
        <meshStandardMaterial color="#22c55e" emissive="#22c55e" emissiveIntensity={1.4} />
      </mesh>
    </group>
  );
}

function CourtyardScene({
  lidOpen,
  ledOn,
  buzzerActive,
}: {
  lidOpen: boolean;
  ledOn: boolean;
  buzzerActive: boolean;
}) {
  return (
    <>
      <OpenResidencyCourtyard />
      <SmartDustbin lidOpen={lidOpen} ledOn={ledOn} buzzerActive={buzzerActive} />
      <pointLight position={[DUSTBIN_ORIGIN[0], 2.2, DUSTBIN_ORIGIN[2]]} intensity={lidOpen ? 1.8 : 0} color="#86efac" distance={5} decay={1.6} />
    </>
  );
}

function CourtyardActors({
  groundGarbage,
  resident,
  phase,
  livePos,
}: {
  groundGarbage: boolean;
  resident: ResidentState;
  phase: DustbinPhase;
  livePos?: { current: ResidentLivePos };
}) {
  return (
    <>
      <GroundLitter visible={groundGarbage && !resident.pickingUp} />
      <ResidentActor resident={resident} phase={phase} livePos={livePos} />
    </>
  );
}

/**
 * Lamps / cars / crowd — not required to dismiss the loading cover, so they
 * wait for the first wave and then mount one piece at a time (see StaggeredMount).
 */
const COURTYARD_DECOR_PIECES: ReactNode[] = [
  <>
    {STREET_LAMPS.map(({ position, rotationY }) => (
      <StreetLampModel key={position.join(',')} position={position} rotationY={rotationY} />
    ))}
  </>,
  <>
    <LowTree position={[-12.5, 0, 16]} scale={1} variant="single" />
    <LowTree position={[13.2, 0, 16]} scale={0.95} variant="single" />
    <LowTree position={[-12.8, 0, -14]} scale={1.05} variant="grove" />
    <LowTree position={[13.0, 0, -15]} scale={0.9} variant="grove" />
  </>,
  <CourtyardFoliage key="foliage" />,
  <DrivingCars key="cars" />,
  ...courtyardBystanderPieces(),
];

function CourtyardDecor({ enabled }: { enabled: boolean }) {
  return <StaggeredMount enabled={enabled} pieces={COURTYARD_DECOR_PIECES} />;
}

function DustbinSceneShell({
  lighting,
  children,
}: {
  lighting: LightingMode;
  children: ReactNode;
}) {
  const isDay = lighting !== 'evening';
  const sky = isDay ? DAY_SKY : NIGHT_SKY;

  return (
    <>
      <color attach="background" args={[sky]} />
      <fog attach="fog" args={[isDay ? sky : NIGHT_FOG, isDay ? 28 : 32, isDay ? 72 : 96]} />
      <BrightNightStars count={4500} visible={!isDay} />

      <OpenEveningSky bright={isDay} />
      <Suspense fallback={null}>
        <DustbinSky isDay={isDay} />
      </Suspense>
      <hemisphereLight color={isDay ? '#fff8e1' : '#c5d4f0'} groundColor={isDay ? '#3d5c3d' : '#2a3848'} intensity={isDay ? 0.48 : 0.62} />
      <ambientLight intensity={isDay ? 0.5 : 0.52} color={isDay ? '#fff8e7' : '#d5e0f4'} />
      <directionalLight
        position={[8, 14, 6]}
        intensity={isDay ? 1.05 : 0.78}
        color={isDay ? '#fffde7' : '#eef3ff'}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-far={45}
        shadow-camera-left={-16}
        shadow-camera-right={16}
        shadow-camera-top={16}
        shadow-camera-bottom={-16}
      />
      <StreetLampLights on={!isDay} />
      {children}
    </>
  );
}

export interface DustbinSceneProps {
  distanceCm: number;
  threshold: number;
  lidOpen: boolean;
  ledOn: boolean;
  buzzerActive: boolean;
  phase: DustbinPhase;
  lighting: LightingMode;
  cleanliness: AreaCleanliness;
  groundGarbage: boolean;
  cameraPreset: CameraPresetId;
  resident: ResidentState;
  livePos?: { current: ResidentLivePos };
}

export function DustbinCanvas(props: DustbinSceneProps) {
  const {
    lidOpen,
    ledOn,
    buzzerActive,
    phase,
    lighting,
    groundGarbage,
    cameraPreset,
    resident,
    livePos,
  } = props;
  const { sceneReady, firstWaveReady, markSceneReady, markFirstWaveReady, coverVisible } =
    useSimulationSceneGate({
      firstWaveTimeoutMs: 12000,
    });

  useSimulationAssetWaves(
    warmupDustbinSimulationAssets,
    preloadDustbinRestAssets,
    firstWaveReady,
    releaseDustbinRestAssets,
  );

  return (
    <div className="relative h-full w-full min-h-[280px] overflow-hidden">
      <DiyModelsLoadingCover visible={coverVisible} />
      <ClientCanvas
        className="h-full w-full"
        shadows
        dpr={[1, 1.75]}
        camera={{ position: [0, 4.8, 11], fov: 52, near: 0.1, far: 280 }}
        gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 0.88 }}
      >
        <DustbinSceneShell lighting={lighting}>
          <Suspense fallback={null}>
            <CourtyardScene
              lidOpen={lidOpen}
              ledOn={ledOn}
              buzzerActive={buzzerActive}
            />
            <SceneReadySignal onReady={markSceneReady} />
          </Suspense>

          {sceneReady && (
            <Suspense fallback={null}>
              <CourtyardActors
                groundGarbage={groundGarbage}
                resident={resident}
                phase={phase}
                livePos={livePos}
              />
              <SceneReadySignal onReady={markFirstWaveReady} />
            </Suspense>
          )}

          {/* After the cover: behind it, each piece would extend the compile hold. */}
          <CourtyardDecor enabled={!coverVisible} />

          <CameraPresetRig preset={cameraPreset} />
          <OrbitControls
            makeDefault
            enablePan={false}
            minPolarAngle={Math.PI / 10}
            maxPolarAngle={Math.PI / 2.08}
            minDistance={1.2}
            maxDistance={20}
            target={[2, 1.2, -2]}
            enableDamping
            dampingFactor={0.06}
          />
        </DustbinSceneShell>
      </ClientCanvas>
    </div>
  );
}

