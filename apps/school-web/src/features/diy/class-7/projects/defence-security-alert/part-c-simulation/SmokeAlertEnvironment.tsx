'use client';

import { Suspense, useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Html, OrbitControls, Text } from '@react-three/drei';
import * as THREE from 'three';
import { ClientCanvas } from '@/components/three/ClientCanvas';
import { DiyModelsLoadingCover } from '@/features/diy/shared/DiyModelsLoadingCover';
import {
  SceneReadySignal,
  useSimulationSceneGate,
} from '@/features/diy/shared/simulation/useSimulationSceneGate';
import { DeployLedOutput } from '@/features/diy/shared/virtual-deployment-arena/hardware/DeployLedOutput';
import {
  ACTOR_SURFACE_Y,
  COURTYARD_Y,
  CourtyardPatrolWalker,
  ESCAPE_RUN_URL,
  ESCAPE_SLOW_RUN_URL,
  EscapeRunner,
  OfficerActor,
  PatrolSquad,
  RoomGuards,
  VikramActor,
} from './SmokeAlertActors';
import { ENV_MODELS, useFittedGltf } from '@/features/diy/shared/simulation/environment/gltfFit';
import { DoorwaySmoke, RoomFireSmoke } from './SmokeAlertSmoke';
import type { CameraPresetId, LightingMode, RoomAirStatus, SmokePhase } from './smokeAlertTypes';
import {
  CAMERA_PRESETS,
  ROOM_FOCUS_PRESETS,
  ROOM_FRONT_Z,
  ROOM_INTERIOR_HEIGHT,
} from './smokeAlertTypes';
import { useDiyGltf } from '@/features/diy/shared/models';
import { DiyContactShadows } from '@/features/diy/shared/simulation/DiyContactShadows';

const APARTMENT_URL = '/models/defence-security-alert/cyberpunk-apartment.glb';
const DETECTOR_URL = '/models/defence-security-alert/smoke_detector_a5.glb';
const TANK_URL = '/models/defence-security-alert/japanese_type_95_ha-go.glb';

/**
 * Detector hangs at the centre of the ceiling — where a real one goes, since
 * smoke pools at the highest mid-point of the room — and is cabled back to the
 * Arduino bench against the wall.
 */
const DETECTOR_POSITION: [number, number, number] = [0, ROOM_INTERIOR_HEIGHT, -2.8];
const SENSOR_BENCH_POSITION: [number, number, number] = [1.35, 0.55, -1.45];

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

/** Scale a large environment GLB to scene size and sit it on the ground. */
function useGroundedBaseModel(url: string, targetHeight: number, maxFootprint: number, hideBarrier = false) {
  const { scene } = useDiyGltf(url);
  return useMemo(() => {
    const clone = scene.clone(true);
    clone.scale.setScalar(1);
    clone.position.set(0, 0, 0);
    clone.rotation.set(0, 0, 0);
    clone.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(clone);
    const size = box.getSize(new THREE.Vector3());
    const height = Math.max(size.y, 0.001);
    const footprint = Math.max(size.x, size.z, 0.001);
    const scale = Math.min(targetHeight / height, maxFootprint / footprint);
    clone.scale.setScalar(scale);
    clone.updateMatrixWorld(true);
    const fitted = new THREE.Box3().setFromObject(clone);
    const center = fitted.getCenter(new THREE.Vector3());
    clone.position.x -= center.x;
    clone.position.z -= center.z;
    clone.position.y -= fitted.min.y;
    clone.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      if (!hideBarrier) return;
      const materialName = (Array.isArray(mesh.material) ? mesh.material : [mesh.material])
        .map((material) => material?.name ?? '')
        .join(' ');
      if (/x_marker/i.test(mesh.name) || /x_marker/i.test(materialName)) mesh.visible = false;
    });
    return clone;
  }, [scene, targetHeight, maxFootprint, hideBarrier]);
}

/**
 * Type 95 Ha-Go parked on the courtyard flank, facing the ammunition room.
 *
 * Placement dodges everything already occupying the forecourt: the apron spans
 * x ±5.6, the soldiers' idle posts sit around x ±4.6–5.2 at z 3.2–5.0, and the
 * base GLB parks its own vehicles from x ≈ 7.3 outward. x ≈ −8.4 at z ≈ 2.4 is
 * clear of all three.
 */
function CourtyardTank() {
  const tank = useGroundedBaseModel(TANK_URL, 2.2, 4.8);
  return (
    <group position={[-8.4, COURTYARD_Y, 2.4]} rotation={[0, Math.PI * 0.62, 0]}>
      <primitive object={tank} />
    </group>
  );
}

/**
 * Coastal dust / grit terrain, matching the aerospace launch-complex ground.
 *
 * military_base.glb only carries ground under its own footprint, so the FOB
 * used to sit on nothing once the camera pulled back. This lays the same sandy
 * range floor the aircraft sim uses underneath and well past the base.
 */
function createRangeTerrainTexture() {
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
  // Fine grit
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

/** Soft edge so the terrain disc fades out instead of ending on a hard rim. */
function createTerrainEdgeAlpha() {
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

function RangeGround({ alert }: { alert: boolean }) {
  const terrainMap = useMemo(() => createRangeTerrainTexture(), []);
  const edgeAlpha = useMemo(() => createTerrainEdgeAlpha(), []);

  useEffect(() => {
    return () => {
      terrainMap.dispose();
      edgeAlpha.dispose();
    };
  }, [terrainMap, edgeAlpha]);

  return (
    <mesh
      name="fob-range-ground"
      rotation={[-Math.PI / 2, 0, 0]}
      // Just under the courtyard so it never z-fights the base's own slab.
      position={[0, COURTYARD_Y - 0.06, -4]}
      // Must reach well past the base's 48-unit footprint: at the overview
      // distance a 52-wide disc put its own rim in frame and the FOB read as
      // a floating island. The alpha edge fades this into the fog instead.
      scale={[130, 140, 1]}
      receiveShadow
    >
      <circleGeometry args={[1, 80]} />
      <meshStandardMaterial
        map={terrainMap}
        alphaMap={edgeAlpha}
        color={alert ? '#8a7a62' : '#c4b89a'}
        roughness={0.96}
        metalness={0.02}
        transparent
        depthWrite={false}
      />
    </mesh>
  );
}

/**
 * Treeline well outside the perimeter wall. Kept past x/z ±26 so nothing
 * overlaps the base footprint (48 units), the tank or the escape lane, and
 * inside the range floor so no tree stands on empty sky.
 */
const TREE_SPOTS: { x: number; z: number; size: number; kind: 'stylized' | 'mango' }[] = [
  { x: -34, z: 16, size: 9.5, kind: 'stylized' },
  { x: -30, z: 30, size: 8.2, kind: 'mango' },
  { x: -38, z: -6, size: 10.5, kind: 'mango' },
  { x: -27, z: -22, size: 8.8, kind: 'stylized' },
  { x: 33, z: 18, size: 9.8, kind: 'mango' },
  { x: 29, z: 32, size: 8.4, kind: 'stylized' },
  { x: 39, z: -4, size: 10.2, kind: 'stylized' },
  { x: 26, z: -24, size: 8.6, kind: 'mango' },
  { x: -12, z: 36, size: 9.0, kind: 'mango' },
  { x: 14, z: 38, size: 9.4, kind: 'stylized' },
  { x: -6, z: -34, size: 8.9, kind: 'stylized' },
  { x: 9, z: -36, size: 9.6, kind: 'mango' },
];

function RangeTree({ url, position, size, rotationY }: {
  url: string;
  position: [number, number, number];
  size: number;
  rotationY: number;
}) {
  const tree = useFittedGltf(url, size, { castShadow: true, receiveShadow: true });
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <primitive object={tree} />
    </group>
  );
}

function RangeTrees() {
  return (
    <group name="fob-treeline">
      {TREE_SPOTS.map((spot, i) => (
        <RangeTree
          key={`tree-${i}`}
          url={spot.kind === 'mango' ? ENV_MODELS.mangoTree : ENV_MODELS.stylizedTree}
          position={[spot.x, COURTYARD_Y, spot.z]}
          size={spot.size}
          rotationY={i * 0.9}
        />
      ))}
    </group>
  );
}

/**
 * Sky sun, same shared GLB the aerospace and hospital sims use. Unlit and
 * fog-exempt so it reads as a distant light source rather than a ball parked
 * in the scene, and it never casts or receives shadows.
 */
function SkySun({
  size = 9,
  position = [-42, 34, -62],
}: {
  size?: number;
  position?: [number, number, number];
}) {
  const { scene } = useDiyGltf(ENV_MODELS.sun);
  const sun = useMemo(() => {
    const clone = scene.clone(true);
    clone.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      mesh.frustumCulled = false;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      const flat = mats.map((mat) => {
        const std = mat as THREE.MeshStandardMaterial | undefined;
        if (std?.map) std.map.colorSpace = THREE.SRGBColorSpace;
        return new THREE.MeshBasicMaterial({
          map: std?.map ?? undefined,
          color: '#ffe066',
          toneMapped: false,
          depthWrite: false,
          fog: false,
        });
      });
      mesh.material = flat.length === 1 ? flat[0] : flat;
    });
    const box = new THREE.Box3().setFromObject(clone);
    const extent = box.getSize(new THREE.Vector3());
    clone.scale.setScalar(size / Math.max(extent.x, extent.y, extent.z, 0.01));
    const fitted = new THREE.Box3().setFromObject(clone);
    clone.position.sub(fitted.getCenter(new THREE.Vector3()));
    return clone;
  }, [scene, size]);

  return (
    <group position={position}>
      <primitive object={sun} />
    </group>
  );
}

function MilitaryBaseBackdrop({
  position = [0, 0, 0] as [number, number, number],
  rotationY = 0,
  footprint = 48,
  hideBarrier = false,
}: {
  position?: [number, number, number];
  rotationY?: number;
  footprint?: number;
  hideBarrier?: boolean;
}) {
  // Large warehouse base — fit into the FOB courtyard scale.
  const base = useGroundedBaseModel('/models/defence-security-alert/military_base.glb', 14, footprint, hideBarrier);
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <primitive object={base} />
    </group>
  );
}

/** Named parts of cyberpunk-apartment.glb used for fitting + the wall cutaway. */
const ROOM_FLOOR_MESH = 'Floor_GEO_wall_texture_0';
/** Underside of the ceiling slab — the reference for interior height. */
const ROOM_CEILING_SLAB = 'Celling_GEO2_Light_white_0';
/**
 * The +Z wall. This is the only part ever hidden: the room cameras all look in
 * horizontally through the doorway line, so dropping the front wall is enough
 * to see inside and the authored roof can stay on from every angle.
 */
const ROOM_FRONT_WALL = 'wall_GEO2_Wall_paint_0';
/**
 * Only the model's actual neon strips, which already ship emissive white.
 * `Light_off` (black, the unpowered ceiling panels) and `Light_white` (the
 * ceiling slab and bed canopy) are broad surfaces — tinting those made the
 * room read as flat yellow sheets instead of the authored cyberpunk interior.
 */
const ROOM_LAMP_MATERIALS = new Set(['Light_ne', 'wall_light_pink']);

type RoomFit = {
  object: THREE.Object3D;
  /** Interior span along X (metres) */
  width: number;
  lamps: THREE.MeshStandardMaterial[];
  /** The GLB's own +Z wall, dropped only while the entrance is in use. */
  frontWall: THREE.Object3D | null;
};

/**
 * Fit cyberpunk-apartment.glb to the courtyard: scale by measured interior
 * height (floor top → ceiling underside), park its front doorway on
 * `ROOM_FRONT_Z`, and sit the floor on the walkable deck so soldiers stand in it.
 */
function useApartmentRoom(floorY: number, alert: boolean, openFront: boolean): RoomFit {
  const { scene } = useDiyGltf(APARTMENT_URL);

  const fit = useMemo(() => {
    const clone = scene.clone(true);
    clone.position.set(0, 0, 0);
    clone.rotation.set(0, 0, 0);
    clone.scale.setScalar(1);
    clone.updateMatrixWorld(true);

    const meshByName = (name: string) => (clone.getObjectByName(name) as THREE.Mesh | null) ?? null;
    const floorMesh = meshByName(ROOM_FLOOR_MESH);
    const ceilingMesh = meshByName(ROOM_CEILING_SLAB);
    const frontWall = meshByName(ROOM_FRONT_WALL);

    const fullBox = new THREE.Box3().setFromObject(clone);
    const rawFloor = floorMesh ? new THREE.Box3().setFromObject(floorMesh) : fullBox;
    const rawCeiling = ceilingMesh ? new THREE.Box3().setFromObject(ceilingMesh) : null;
    const rawInterior = Math.max(
      (rawCeiling ? rawCeiling.min.y : fullBox.max.y) - rawFloor.max.y,
      1e-4,
    );

    clone.scale.setScalar(ROOM_INTERIOR_HEIGHT / rawInterior);
    clone.updateMatrixWorld(true);

    const floorBox = floorMesh
      ? new THREE.Box3().setFromObject(floorMesh)
      : new THREE.Box3().setFromObject(clone);
    const floorCenter = floorBox.getCenter(new THREE.Vector3());
    clone.position.x -= floorCenter.x;
    clone.position.z += ROOM_FRONT_Z - floorBox.max.z;
    clone.position.y += floorY - floorBox.max.y;

    // Materials are shared with the cached GLTF — clone before touching them.
    const lamps: THREE.MeshStandardMaterial[] = [];
    clone.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = true;
      mesh.receiveShadow = true;

      const own = (source: THREE.Material) => {
        if (!source?.clone) return source;
        const mat = source.clone() as THREE.MeshStandardMaterial;
        if (ROOM_LAMP_MATERIALS.has(mat.name) && mat.emissive) {
          mat.toneMapped = false;
          lamps.push(mat);
        }
        mat.needsUpdate = true;
        return mat;
      };
      if (Array.isArray(mesh.material)) {
        mesh.material = mesh.material.map(own);
      } else if (mesh.material) {
        mesh.material = own(mesh.material);
      }
    });

    const size = floorBox.getSize(new THREE.Vector3());
    return { object: clone, width: size.x, lamps, frontWall };
  }, [scene, floorY]);

  useEffect(() => {
    const color = new THREE.Color(alert ? '#fca5a5' : '#fde68a');
    for (const lamp of fit.lamps) {
      lamp.emissive.copy(color);
      // Uniform-only change; needsUpdate here recompiled the room's shaders.
      lamp.emissiveIntensity = alert ? 1.15 : 0.85;
    }
  }, [fit, alert]);

  // The procedural facade would z-fight the authored wall, so only one of the
  // two is ever on screen.
  useEffect(() => {
    if (fit.frontWall) fit.frontWall.visible = !openFront;
  }, [fit, openFront]);

  return fit;
}

/**
 * Concrete front facade with sliding blast doors. The GLB's own front wall is
 * hidden for the cutaway, so this rebuilds a real entrance on the doorway line.
 */
function BlastDoorFacade({ doorOpen, width }: { doorOpen: boolean; width: number }) {
  const leftLeaf = useRef<THREE.Mesh>(null);
  const rightLeaf = useRef<THREE.Mesh>(null);

  const doorWidth = Math.min(3.1, Math.max(2.2, width * 0.36));
  const doorHeight = Math.min(2.55, ROOM_INTERIOR_HEIGHT - 0.35);
  const panelWidth = Math.max((width - doorWidth) / 2, 0.2);
  const lintelHeight = ROOM_INTERIOR_HEIGHT - doorHeight;
  const leafWidth = doorWidth / 2;
  const slide = leafWidth * 0.94;

  useFrame((_, delta) => {
    const target = doorOpen ? slide : 0;
    if (leftLeaf.current) {
      leftLeaf.current.position.x = THREE.MathUtils.lerp(
        leftLeaf.current.position.x,
        -leafWidth / 2 - target,
        delta * 3.2,
      );
    }
    if (rightLeaf.current) {
      rightLeaf.current.position.x = THREE.MathUtils.lerp(
        rightLeaf.current.position.x,
        leafWidth / 2 + target,
        delta * 3.2,
      );
    }
  });

  return (
    <group position={[0, 0, ROOM_FRONT_Z]}>
      {[-1, 1].map((side) => (
        <mesh
          key={side}
          position={[side * (doorWidth + panelWidth) / 2, ROOM_INTERIOR_HEIGHT / 2, 0]}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[panelWidth, ROOM_INTERIOR_HEIGHT, 0.24]} />
          <meshStandardMaterial color="#3f3f46" roughness={0.88} metalness={0.12} />
        </mesh>
      ))}

      <mesh position={[0, doorHeight + lintelHeight / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[doorWidth, lintelHeight, 0.24]} />
        <meshStandardMaterial color="#3f3f46" roughness={0.88} metalness={0.12} />
      </mesh>

      {/* Door frame */}
      <mesh position={[0, doorHeight + 0.06, 0.14]}>
        <boxGeometry args={[doorWidth + 0.14, 0.12, 0.1]} />
        <meshStandardMaterial color="#facc15" roughness={0.6} metalness={0.35} />
      </mesh>

      <mesh ref={leftLeaf} position={[-leafWidth / 2, doorHeight / 2, 0.02]} castShadow>
        <boxGeometry args={[leafWidth, doorHeight, 0.14]} />
        <meshStandardMaterial color="#52525b" roughness={0.52} metalness={0.72} />
      </mesh>
      <mesh ref={rightLeaf} position={[leafWidth / 2, doorHeight / 2, 0.02]} castShadow>
        <boxGeometry args={[leafWidth, doorHeight, 0.14]} />
        <meshStandardMaterial color="#52525b" roughness={0.52} metalness={0.72} />
      </mesh>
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

function AlertBeacon({ active }: { active: boolean }) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame((state) => {
    if (!ref.current || !active) return;
    ref.current.rotation.y = state.clock.elapsedTime * 4;
    const mat = ref.current.material as THREE.MeshStandardMaterial;
    mat.emissiveIntensity = 0.6 + Math.sin(state.clock.elapsedTime * 10) * 0.4;
  });
  // No `return null`: dropping a light changes numPointLights, which is part of
  // every material's shader program cache key — the whole scene recompiles.
  return (
    <group position={[0, ROOM_INTERIOR_HEIGHT + 0.62, ROOM_FRONT_Z + 0.1]}>
      <mesh ref={ref} visible={active}>
        <cylinderGeometry args={[0.14, 0.14, 0.2, 12]} />
        <meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={0.8} />
      </mesh>
      <pointLight intensity={active ? 2.5 : 0} distance={8} color="#ef4444" />
    </group>
  );
}

function ExteriorAlertStrip({ ledOn, buzzerActive }: { ledOn: boolean; buzzerActive: boolean }) {
  const stripRef = useRef<THREE.Mesh>(null);
  useFrame((state) => {
    if (!stripRef.current) return;
    const mat = stripRef.current.material as THREE.MeshStandardMaterial;
    const pulse = buzzerActive ? 0.5 + Math.sin(state.clock.elapsedTime * 18) * 0.35 : 0;
    mat.emissiveIntensity = ledOn ? 1.1 + pulse : 0.08;
  });
  return (
    <group position={[0, 2.68, ROOM_FRONT_Z + 0.18]}>
      <mesh ref={stripRef}>
        <boxGeometry args={[0.45, 0.1, 0.06]} />
        <meshStandardMaterial color="#7f1d1d" emissive="#ef4444" emissiveIntensity={ledOn ? 1.1 : 0.08} />
      </mesh>
      <pointLight position={[0, 0, 0.15]} intensity={ledOn ? 1.4 : 0} distance={3} color="#ef4444" />
    </group>
  );
}

/**
 * Ceiling smoke detector (`smoke_detector_a5.glb`), mounted above the sensor
 * bench so the alarm hardware and the circuit that drives it read as one
 * installation.
 *
 * The model ships a dedicated `matLED` material for its indicator, so the
 * blink drives that material directly rather than adding a fake lamp on top.
 */
function CeilingSmokeDetector({
  alarming,
  position,
}: {
  alarming: boolean;
  position: [number, number, number];
}) {
  const { scene } = useDiyGltf(DETECTOR_URL);
  const lampRef = useRef<THREE.PointLight>(null);

  const { object, leds } = useMemo(() => {
    const clone = scene.clone(true);
    clone.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(clone);
    const size = box.getSize(new THREE.Vector3());
    // Real A5-style detectors are ~14 cm across.
    clone.scale.setScalar(0.14 / Math.max(size.x, size.z, 1e-4));
    clone.updateMatrixWorld(true);

    const fitted = new THREE.Box3().setFromObject(clone);
    const center = fitted.getCenter(new THREE.Vector3());
    clone.position.x -= center.x;
    clone.position.z -= center.z;
    // Hang it from its top face so it sits flush against the ceiling.
    clone.position.y -= fitted.max.y;

    const found: THREE.MeshStandardMaterial[] = [];
    clone.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = true;
      const own = (source: THREE.Material) => {
        if (!source?.clone) return source;
        const mat = source.clone() as THREE.MeshStandardMaterial;
        if (mat.name === 'matLED') {
          mat.toneMapped = false;
          found.push(mat);
        }
        mat.needsUpdate = true;
        return mat;
      };
      if (Array.isArray(mesh.material)) {
        mesh.material = mesh.material.map(own);
      } else if (mesh.material) {
        mesh.material = own(mesh.material);
      }
    });

    return { object: clone, leds: found };
  }, [scene]);

  useFrame((state) => {
    // ~2 Hz square blink, the cadence a real detector uses in alarm.
    const on = alarming && Math.sin(state.clock.elapsedTime * 12) > 0;
    for (const led of leds) {
      led.emissive.set(on ? '#ff2d2d' : '#220000');
      led.emissiveIntensity = on ? 2.4 : 0;
      led.color.set(on ? '#ff5555' : '#3f1111');
    }
    if (lampRef.current) lampRef.current.intensity = on ? 2.2 : 0;
  });

  return (
    <group position={position}>
      <primitive object={object} />
      <pointLight ref={lampRef} position={[0, -0.12, 0]} color="#ff2d2d" distance={3.4} decay={2} intensity={0} />
    </group>
  );
}

/**
 * Wiring from the ceiling detector back to the Arduino bench, routed the way a
 * real install runs it: conduit clipped along the ceiling to the wall above the
 * bench, then a vertical drop into a junction box.
 */
function DetectorCircuit({
  alarming,
  from,
  to,
}: {
  alarming: boolean;
  /** Detector position (centre of ceiling) */
  from: [number, number, number];
  /** Bench position — the drop lands just above it */
  to: [number, number, number];
}) {
  const statusRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (!statusRef.current) return;
    const mat = statusRef.current.material as THREE.MeshStandardMaterial;
    const on = alarming && Math.sin(state.clock.elapsedTime * 12) > 0;
    mat.emissive.set(on ? '#ff2d2d' : '#14532d');
    mat.emissiveIntensity = on ? 1.8 : 0.5;
  });

  // Ceiling run: detector → directly above the bench.
  const runY = from[1] - 0.05;
  const span = Math.hypot(to[0] - from[0], to[2] - from[2]);
  const yaw = Math.atan2(to[0] - from[0], to[2] - from[2]);

  const boxY = to[1] + 0.55;
  const dropHeight = Math.max(runY - boxY, 0.05);

  return (
    <group>
      {/* Conduit clipped along the ceiling */}
      <mesh
        position={[(from[0] + to[0]) / 2, runY, (from[2] + to[2]) / 2]}
        rotation={[Math.PI / 2, 0, -yaw]}
        castShadow
      >
        <cylinderGeometry args={[0.035, 0.035, span, 10]} />
        <meshStandardMaterial color="#f0b429" metalness={0.35} roughness={0.5} />
      </mesh>

      {/* Vertical drop into the junction box */}
      <mesh position={[to[0], boxY + dropHeight / 2, to[2]]} castShadow>
        <cylinderGeometry args={[0.032, 0.032, dropHeight, 10]} />
        <meshStandardMaterial color="#f0b429" metalness={0.35} roughness={0.5} />
      </mesh>

      {/* Junction box above the bench */}
      <group position={[to[0], boxY, to[2]]}>
        <mesh castShadow>
          <boxGeometry args={[0.26, 0.32, 0.14]} />
          <meshStandardMaterial color="#f8fafc" metalness={0.15} roughness={0.7} />
        </mesh>
        <mesh ref={statusRef} position={[0, 0.06, 0.08]}>
          <sphereGeometry args={[0.032, 12, 12]} />
          <meshStandardMaterial color="#166534" emissive="#14532d" emissiveIntensity={0.5} toneMapped={false} />
        </mesh>
      </group>

      {/* Short red lead from the box down to the Arduino */}
      <mesh position={[to[0], to[1] + 0.28, to[2] + 0.05]} castShadow>
        <cylinderGeometry args={[0.01, 0.01, 0.5, 6]} />
        <meshStandardMaterial color="#dc2626" metalness={0.3} roughness={0.6} />
      </mesh>
    </group>
  );
}

function InteriorSensorStation({
  ledOn,
  buzzerActive,
  sensorReading,
}: {
  ledOn: boolean;
  buzzerActive: boolean;
  sensorReading: number;
}) {
  const arduino = useScaledClone('/models/common/arduino-uno.glb', 0.42);
  const mq2 = useScaledClone('/models/common/MQ2 sensor (Smoke sensor).glb', 0.26);
  const buzzer = useScaledClone('/models/common/Buzzer.glb', 0.24);
  const buzzRef = useRef<THREE.Group>(null);
  const sirenRef = useRef<THREE.PointLight>(null);

  useFrame((state) => {
    const pulse = Math.sin(state.clock.elapsedTime * 22);
    if (buzzRef.current) {
      buzzRef.current.scale.setScalar(buzzerActive ? 1 + pulse * 0.07 : 1);
    }
    // Sounding is otherwise invisible on a still frame, so the buzzer throws a
    // pulsing amber wash while it is active.
    if (sirenRef.current) {
      sirenRef.current.intensity = buzzerActive ? 1.6 + (pulse + 1) * 1.2 : 0;
    }
  });

  return (
    <group position={[1.35, 0.55, -1.45]} rotation={[0, -0.55, 0]}>
      <mesh position={[0, -0.28, 0]} castShadow>
        <boxGeometry args={[0.55, 0.06, 0.35]} />
        <meshStandardMaterial color="#57534e" metalness={0.35} />
      </mesh>
      <group position={[-0.05, 0, 0]} rotation={[0, 0, Math.PI / 2]} scale={0.55}>
        <primitive object={arduino} />
      </group>
      <group position={[0.12, 0.06, 0.05]}>
        <primitive object={mq2} />
      </group>
      <group position={[-0.14, 0.08, 0.06]}>
        <DeployLedOutput state={ledOn ? 'on' : 'off'} scale={0.42} />
        <pointLight position={[0, 0.04, 0]} intensity={ledOn ? 1.8 : 0} distance={1.2} color="#ef4444" />
      </group>
      <group ref={buzzRef} position={[0.2, 0.02, 0.08]}>
        <primitive object={buzzer} />
        <pointLight ref={sirenRef} position={[0, 0.08, 0]} intensity={0} distance={2.2} color="#fbbf24" />
      </group>
      <Text position={[0, 0.22, 0]} fontSize={0.045} color="#a3e635" anchorX="center">
        SMOKE ALERT UNIT
      </Text>
      {buzzerActive && (
        <Text position={[0.2, 0.16, 0.08]} fontSize={0.038} color="#fbbf24" anchorX="center">
          ♪ ALARM SOUNDING
        </Text>
      )}
      <Html center position={[0.12, 0.14, 0.08]} transform distanceFactor={0.9}>
        <div className="rounded border border-lime-600/50 bg-stone-950/90 px-1.5 py-0.5 font-mono text-[8px] font-bold text-lime-300">
          A0={sensorReading}
        </div>
      </Html>
    </group>
  );
}

function BunkerInterior({
  doorOpen,
  smokeIntensity,
  wireHeat,
  airStatus,
  sensorReading,
  threshold,
  ledOn,
  buzzerActive,
  alert,
  interiorView,
}: {
  doorOpen: boolean;
  smokeIntensity: number;
  wireHeat: number;
  airStatus: RoomAirStatus;
  sensorReading: number;
  threshold: number;
  ledOn: boolean;
  buzzerActive: boolean;
  alert: boolean;
  interiorView: boolean;
}) {
  const lightOn = doorOpen || interiorView || smokeIntensity > 0.05 || airStatus !== 'clear';
  // The detector blinks whenever the MQ2 has tripped the alarm outputs, or the
  // room is visibly smoke-filled during the preview.
  const alarming = ledOn || buzzerActive || airStatus === 'smoke' || smokeIntensity > 0.05;
  return (
    <group>
      {/* Interactive props only — walls / furniture come from the apartment GLB */}
      <Suspense fallback={null}>
        <CeilingSmokeDetector alarming={alarming} position={DETECTOR_POSITION} />
      </Suspense>
      <DetectorCircuit alarming={alarming} from={DETECTOR_POSITION} to={SENSOR_BENCH_POSITION} />
      <InteriorSensorStation ledOn={ledOn} buzzerActive={buzzerActive} sensorReading={sensorReading} />
      <Suspense fallback={null}>
        <RoomFireSmoke intensity={smokeIntensity} heat={wireHeat} />
      </Suspense>
      <pointLight
        position={[0, 2.7, -2.2]}
        intensity={airStatus === 'smoke' ? 2.2 : lightOn ? 1.6 : interiorView ? 1.2 : 0.55}
        distance={9}
        color={airStatus === 'smoke' ? '#fdba74' : '#fef9c3'}
      />
      {/* Keep the deep end of the room readable, not a black box */}
      <pointLight position={[-1.2, 2.5, -5.4]} intensity={1.0} distance={9} color="#fde68a" />
      <pointLight position={[-0.5, 2.1, -3.4]} intensity={interiorView ? 1.1 : 0} distance={7} color="#fef9c3" />
    </group>
  );
}

function AmmunitionBunker({
  alert,
  doorOpen,
  smokeIntensity,
  wireHeat,
  airStatus,
  sensorReading,
  threshold,
  ledOn,
  buzzerActive,
  interiorView,
  roomFocus,
}: {
  alert: boolean;
  doorOpen: boolean;
  smokeIntensity: number;
  wireHeat: number;
  airStatus: RoomAirStatus;
  sensorReading: number;
  threshold: number;
  ledOn: boolean;
  buzzerActive: boolean;
  interiorView: boolean;
  roomFocus: boolean;
}) {
  // Only the front wall opens up. The authored roof stays on from every angle
  // so the building always reads as the real cyberpunk-apartment model.
  const openFront = roomFocus || doorOpen || smokeIntensity > 0.03;
  const room = useApartmentRoom(0, alert, openFront);

  return (
    // Floor of the room sits on the walkable deck so soldiers stand inside it.
    <group position={[0, ACTOR_SURFACE_Y, 0]}>
      <Suspense fallback={null}>
        <primitive object={room.object} />
      </Suspense>
      {/* Hidden rather than unmounted so opening the front doesn't remount it. */}
      <group visible={openFront}>
        <BlastDoorFacade doorOpen={doorOpen} width={room.width} />
      </group>

      <BunkerInterior
        doorOpen={doorOpen}
        smokeIntensity={smokeIntensity}
        wireHeat={wireHeat}
        airStatus={airStatus}
        sensorReading={sensorReading}
        threshold={threshold}
        ledOn={ledOn}
        buzzerActive={buzzerActive}
        alert={alert}
        // Every room-focused camera is looking in, not just the interior one,
        // so they all get the interior fill light and the status readout.
        interiorView={interiorView || roomFocus}
      />
      <ExteriorAlertStrip ledOn={ledOn} buzzerActive={buzzerActive} />
      <Suspense fallback={null}>
        <DoorwaySmoke intensity={smokeIntensity} z={ROOM_FRONT_Z} doorOpen={doorOpen} />
      </Suspense>

      {/* Signage board on the facade above the blast doors */}
      <mesh position={[0, ROOM_INTERIOR_HEIGHT + 0.26, ROOM_FRONT_Z + 0.14]}>
        <boxGeometry args={[2.9, 0.46, 0.08]} />
        <meshStandardMaterial color="#b45309" emissive="#92400e" emissiveIntensity={alert ? 0.5 : 0.2} />
      </mesh>
      <Text
        position={[0, ROOM_INTERIOR_HEIGHT + 0.33, ROOM_FRONT_Z + 0.2]}
        fontSize={0.13}
        color="#fef3c7"
        anchorX="center"
        maxWidth={2.7}
      >
        EQUIPMENT & AMMUNITION
      </Text>
      <Text
        position={[0, ROOM_INTERIOR_HEIGHT + 0.14, ROOM_FRONT_Z + 0.2]}
        fontSize={0.08}
        color="#fde68a"
        anchorX="center"
      >
        AUTHORIZED ENTRY ONLY
      </Text>
      <AlertBeacon active={alert} />
    </group>
  );
}

/**
 * Concrete forecourt joining the raised bunker deck to the courtyard.
 *
 * This is a solid slab, not a flat disc: it spans COURTYARD_Y → ACTOR_SURFACE_Y
 * so the 26 cm step reads as a deliberate plinth instead of a sheet of ground
 * hovering in mid-air. Its footprint is deliberately tight — the base parks
 * Gypsy jeeps from x≈7.3 outward at z≈4.6–5.2, and the old radius-7 disc
 * reached them and sliced their lower bodies off. The front edge also stops
 * short of the weapon crates that start at z≈5.43.
 */
const APRON_HALF_WIDTH = 5.6;
const APRON_BACK_Z = ROOM_FRONT_Z;
const APRON_FRONT_Z = 5.2;

function BunkerApron() {
  const height = ACTOR_SURFACE_Y - COURTYARD_Y;
  const depth = APRON_FRONT_Z - APRON_BACK_Z;
  return (
    <mesh
      position={[0, COURTYARD_Y + height / 2, (APRON_BACK_Z + APRON_FRONT_Z) / 2]}
      receiveShadow
      castShadow
    >
      <boxGeometry args={[APRON_HALF_WIDTH * 2, height, depth]} />
      <meshStandardMaterial color="#78716c" roughness={0.92} />
    </mesh>
  );
}

function ForwardOperatingBase({
  lighting,
  doorOpen,
  smokeIntensity,
  wireHeat,
  airStatus,
  sensorReading,
  threshold,
  ledOn,
  buzzerActive,
  interiorView,
  roomFocus,
}: {
  lighting: LightingMode;
  doorOpen: boolean;
  smokeIntensity: number;
  wireHeat: number;
  airStatus: RoomAirStatus;
  sensorReading: number;
  threshold: number;
  ledOn: boolean;
  buzzerActive: boolean;
  interiorView: boolean;
  roomFocus: boolean;
}) {
  const alert = lighting === 'alert';
  return (
    <>
      {/* Range floor first — the base GLB only carries ground under itself */}
      <RangeGround alert={alert} />

      {/* military_base.glb replaces the old procedural FOB décor */}
      <MilitaryBaseBackdrop position={[0, 0, -2]} />

      <Suspense fallback={null}>
        <CourtyardTank />
        <RangeTrees />
        <SkySun />
      </Suspense>

      <BunkerApron />

      <AmmunitionBunker
        alert={alert}
        doorOpen={doorOpen}
        smokeIntensity={smokeIntensity}
        wireHeat={wireHeat}
        airStatus={airStatus}
        sensorReading={sensorReading}
        threshold={threshold}
        ledOn={ledOn}
        buzzerActive={buzzerActive}
        interiorView={interiorView}
        roomFocus={roomFocus}
      />

      {/* No image-based Environment here on purpose: the drei HDR presets are a
          multi-megabyte cross-origin fetch that the load gate waits on, which
          dwarfs the local GLBs. Analytic lights carry the scene instead. */}
      <hemisphereLight color="#e8eef5" groundColor="#8a8070" intensity={alert ? 1.0 : 1.15} />
      <ambientLight intensity={alert ? 0.72 : 0.68} color="#fff7e6" />
      <directionalLight
        position={[8, 12, 6]}
        intensity={alert ? 1.35 : 1.6}
        color="#fff1de"
        castShadow
        shadow-mapSize={[1024, 1024]}
      />
      <directionalLight position={[-6, 4, -4]} intensity={0.45} color="#bfdbfe" />
      {/* Second shadow-casting light doubled every shadow draw for very little
          visible gain, so this one only adds fill. */}
      <spotLight
        position={[0, 8, 4]}
        angle={0.55}
        penumbra={0.5}
        intensity={alert ? 1.8 : 1.25}
        color={alert ? '#fecaca' : '#fffbeb'}
      />
    </>
  );
}

/** Idle smoke-alert base for other labs: bunker, soldiers, and tank, no drill UI. */
export function SmokeAlertCompound({
  doorOpen = false,
  roomFocus = false,
}: {
  doorOpen?: boolean;
  roomFocus?: boolean;
}) {
  return (
    <group name="smoke-alert-compound">
      {/* 40-unit footprint sits inside the defence laser ring (radius 40). */}
      <MilitaryBaseBackdrop position={[0, 0, -2]} footprint={40} hideBarrier />
      <Suspense fallback={null}>
        <CourtyardTank />
        <SkySun size={3.2} position={[78, 52, -90]} />
      </Suspense>
      <BunkerApron />
      <AmmunitionBunker
        alert={false}
        doorOpen={doorOpen}
        smokeIntensity={0}
        wireHeat={0}
        airStatus="clear"
        sensorReading={80}
        threshold={300}
        ledOn={false}
        buzzerActive={false}
        interiorView={roomFocus}
        roomFocus={roomFocus}
      />
      <Suspense fallback={null}>
        <VikramActor phase="idle" doorOpen={false} />
        <OfficerActor phase="idle" doorOpen={false} />
        <PatrolSquad phase="idle" doorOpen={false} />
        <CourtyardPatrolWalker from={[-5, 6.8]} to={[5, 6.8]} />
      </Suspense>
    </group>
  );
}

function SmokeScene({
  sensorReading,
  ledOn,
  buzzerActive,
  smokeIntensity,
  phase,
  lighting,
  cameraPreset,
  doorOpen,
  wireHeat,
  airStatus,
  threshold,
  sceneReady,
  onSceneReady,
  onFirstWaveReady,
}: {
  sensorReading: number;
  ledOn: boolean;
  buzzerActive: boolean;
  smokeIntensity: number;
  phase: SmokePhase;
  lighting: LightingMode;
  cameraPreset: CameraPresetId;
  doorOpen: boolean;
  wireHeat: number;
  airStatus: RoomAirStatus;
  threshold: number;
  sceneReady: boolean;
  onSceneReady: () => void;
  onFirstWaveReady: () => void;
}) {
  const alert = phase === 'alert' || lighting === 'alert';
  const interiorView = cameraPreset === 'room_interior';
  const roomFocus = ROOM_FOCUS_PRESETS.has(cameraPreset);
  /** Same threshold EscapeRunner uses to decide it is time to bolt. */
  const roomEvacuating = smokeIntensity > 0.05 && doorOpen;

  return (
    <>
      {/* Daylight range sky, matching the aerospace sim. Alert only warms it
          rather than dropping the scene to night, so the FOB stays readable. */}
      <color attach="background" args={[alert ? '#c98f6a' : '#87b8e0']} />
      <fog attach="fog" args={[alert ? '#d8a184' : '#a8c4d8', interiorView ? 40 : 60, interiorView ? 120 : 190]} />

      {/* Wave 1 — base + ammunition room geometry */}
      <Suspense fallback={null}>
        <ForwardOperatingBase
          lighting={lighting}
          doorOpen={doorOpen}
          smokeIntensity={smokeIntensity}
          wireHeat={wireHeat}
          airStatus={airStatus}
          sensorReading={sensorReading}
          threshold={threshold}
          ledOn={ledOn}
          buzzerActive={buzzerActive}
          interiorView={interiorView}
          roomFocus={roomFocus}
        />
        <SceneReadySignal onReady={onSceneReady} />
      </Suspense>

      {/* Wave 2 — soldiers, once the room they stand in exists */}
      {sceneReady && (
        <Suspense fallback={null}>
          {/* They only step inside once the room is safe to enter. While it is
              smoke-filled and being evacuated they hold at the door, so they
              stop crowding the room the two runners are trying to leave. */}
          <VikramActor phase={phase} doorOpen={doorOpen && !roomEvacuating} alert={alert} />
          <OfficerActor phase={phase} doorOpen={doorOpen && !roomEvacuating} alert={alert} />
          <PatrolSquad phase={phase} doorOpen={doorOpen && !roomEvacuating} alert={alert} />
          {/* Walks a beat across the forecourt, outside the room */}
          <CourtyardPatrolWalker from={[-5, 6.8]} to={[5, 6.8]} />

          {/* The room's occupants and the escaping pair are mutually exclusive:
              browsing the smoke room shows the stationed soldiers, and opening
              the door on a smoky room swaps them for the two runners bolting
              out. Swapping by mount keeps only one set in the scene at a time. */}
          {roomEvacuating ? (
            <>
              <EscapeRunner
                smokeIntensity={smokeIntensity}
                doorOpen={doorOpen}
                url={ESCAPE_RUN_URL}
                x={-1.45}
                startZ={-3.2}
                speed={3.2}
              />
              <EscapeRunner
                smokeIntensity={smokeIntensity}
                doorOpen={doorOpen}
                url={ESCAPE_SLOW_RUN_URL}
                x={-0.55}
                startZ={-3.9}
                speed={2.1}
                delay={0.35}
              />
            </>
          ) : (
            <>
              <RoomGuards alert={alert} />
              {/* Paces inside the ammunition room, clear of the sensor bench */}
              <CourtyardPatrolWalker
                from={[-1.7, -2.15]}
                to={[0.7, -2.15]}
                speed={0.6}
                label="Room Patrol"
              />
            </>
          )}
          <SceneReadySignal onReady={onFirstWaveReady} />
        </Suspense>
      )}

      <CameraPresetRig preset={cameraPreset} />
      {/* Deck-level so soldiers and the room get grounded contact shadows.
          Gated on the base being loaded: on its own it was a bare plate hanging
          in an empty sky, since everything it sits under is still suspended. */}
      {sceneReady && (
        <DiyContactShadows
          position={[0, ACTOR_SURFACE_Y + 0.02, 0]}
          opacity={0.4}
          scale={48}
          blur={2.8}
          far={24}
        />
      )}
{/* Free orbit: the old polar clamp and 6 m minimum locked the camera to a
          narrow band well outside the room, so interior angles were unreachable. */}
      <OrbitControls
        makeDefault
        minPolarAngle={0.05}
        // Stop just above the horizon: dropping below it showed the underside
        // of the terrain disc and the base floating in open sky.
        maxPolarAngle={Math.PI / 2 - 0.04}
        minDistance={0.6}
        // Far enough for the whole FOB in one shot; the range floor now reaches
        // 130 units, so the overview no longer exposes the rim of the ground.
        maxDistance={80}
        target={[0, 2.2, -1.5]}
        enableDamping
        dampingFactor={0.06}
      />
    </>
  );
}

export interface SmokeAlertSceneProps {
  sensorReading: number;
  ledOn: boolean;
  buzzerActive: boolean;
  smokeIntensity: number;
  phase: SmokePhase;
  lighting: LightingMode;
  cameraPreset: CameraPresetId;
  doorOpen: boolean;
  wireHeat: number;
  airStatus: RoomAirStatus;
  threshold: number;
}

export function SmokeAlertCanvas(props: SmokeAlertSceneProps) {
  const { sceneReady, firstWaveReady, markSceneReady, markFirstWaveReady, coverVisible } =
    useSimulationSceneGate();

  useEffect(() => {
    void import('./preloadDefenceSimulationAssets').then((m) => {
      m.warmupDefenceSimulationAssets();
    });
    return () => {
      void import('./preloadDefenceSimulationAssets').then((m) => {
        m.releaseDefenceRestAssets?.();
      });
    };
  }, []);

  useEffect(() => {
    if (!firstWaveReady) return;
    void import('./preloadDefenceSimulationAssets').then((m) => {
      m.preloadDefenceRestAssets();
    });
  }, [firstWaveReady]);

  return (
    <div className="relative h-full w-full min-h-[280px] overflow-hidden">
      <DiyModelsLoadingCover visible={coverVisible} accent="#a3e635" />
      <ClientCanvas
        className="h-full w-full"
        shadows
        dpr={[1, 1.75]}
        // Match the fob_wide preset so the scene opens already framed instead
        // of flying in from a wide shot.
        camera={{ position: [20, 18, 46], fov: 46, near: 0.15, far: 260 }}
      >
        <SmokeScene
          {...props}
          sceneReady={sceneReady}
          onSceneReady={markSceneReady}
          onFirstWaveReady={markFirstWaveReady}
        />
      </ClientCanvas>
    </div>
  );
}
