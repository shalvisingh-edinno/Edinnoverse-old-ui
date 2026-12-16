'use client';

import '@/features/diy/class-9/projects/defense-protection-system/defenseModelRouting';
import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState, type MutableRefObject } from 'react';
import { Html, OrbitControls, useAnimations } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { clone as skeletonClone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { DiyModelsLoadingCover } from '@/features/diy/shared/DiyModelsLoadingCover';
import { DiyCanvas } from '@/features/diy/shared/simulation/DiyCanvas';
import { MissionCompleteButton } from '@/features/diy/shared/simulation/MissionCompleteButton';
import { resolveModelUrl, useDiyGltf } from '@/features/diy/shared/models';
import { ENV_MODELS, fitGltfClone } from '@/features/diy/shared/simulation/environment/gltfFit';
import { SimulationCameraHint } from '@/features/diy/shared/simulation/SimulationFullscreenControls';
import { playSimulationToolClick } from '@/features/diy/shared/simulation/playSimulationToolClick';
import { defenseProgramReady } from '../part-b-block-programming/blocks';
import { SmokeAlertCompound } from '@/features/diy/class-7/projects/defence-security-alert/part-c-simulation/SmokeAlertEnvironment';
import { ACTOR_SURFACE_Y } from '@/features/diy/class-7/projects/defence-security-alert/part-c-simulation/SmokeAlertActors';
import { ROOM_FRONT_Z } from '@/features/diy/class-7/projects/defence-security-alert/part-c-simulation/smokeAlertTypes';
import {
  BOARD_W,
  FLOOR_Y,
  LED_MODEL_URL,
  computeBuzzerTerminalsSideMount,
  computeLaserTerminals,
  computeOLEDTerminals,
  computePins,
  useArduinoGeom,
  useBuzzer,
  useLaserDiodeSensor,
  useOLED,
  type Vec3,
} from '@/features/diy/shared/assembly';
import { useAssemblyGltf } from '@/features/diy/shared/assembly/three/assemblyGltf';
import { RealisticIntruderCharacter } from '@/features/diy/class-6/projects/intrusion-alert-system/part-c-simulation/RealisticIntruderCharacter';
import { useDiyCharacter } from '@/features/diy/shared/models/useDiyCharacter';
import {
  armEvent,
  beginCalibration,
  beginDemo,
  canContinue,
  canDispatch,
  canEndShift,
  chooseAction,
  continueWatch,
  createMission,
  dispatchPatrol,
  endShift,
  finishCalibration,
  finishDemo,
  markBreachContinueReady,
  missionScore,
  patrolArrived,
  sectionLabel,
  startMission,
  tickAlert,
  type Cause,
  type Mission,
  type SectionId,
  type SectionVisual,
} from './defenseMission';

type ViewId = 'control' | 'perimeter' | 'device' | 'patrol' | 'room';

const FENCE_R = 40;
/** Car ring inside the lasers and outside the base, tents, and trees. */
const DRIVE_R = 31;
const SECTION_ARC = Math.PI / 2;
const GATE_ANGLE = Math.PI / 2;
const SECTIONS: { id: SectionId; index: number }[] = [
  { id: 'S1', index: 0 },
  { id: 'S2', index: 1 },
  { id: 'S3', index: 2 },
  { id: 'S4', index: 3 },
];
/** Just outside the front gate, on the road, nose pointing in. */
const PATROL_HOME = { x: 1.15, z: FENCE_R + 6 };
/** Caprice nose is +X. This yaw points it south, through the gate. */
const PATROL_NOSE_IN = Math.PI / 2;
function sectionStart(index: number) {
  return index * SECTION_ARC;
}

function sectionMid(index: number) {
  return sectionStart(index) + SECTION_ARC / 2;
}

function onCircle(angle: number, radius = FENCE_R) {
  return { x: Math.cos(angle) * radius, z: Math.sin(angle) * radius };
}

function sectionPoint(index: number, radius = FENCE_R) {
  return onCircle(sectionMid(index), radius);
}

const ROAD_X = 1.15;

/** Shortest arc on the clear ring from the north gate to a sector. */
function ringArc(from: number, to: number): [number, number][] {
  const delta = Math.atan2(Math.sin(to - from), Math.cos(to - from));
  const steps = Math.max(6, Math.round(Math.abs(delta) / 0.28));
  const points: [number, number][] = [];
  for (let i = 1; i <= steps; i++) {
    const angle = from + (delta * i) / steps;
    points.push([Math.cos(angle) * DRIVE_R, Math.sin(angle) * DRIVE_R]);
  }
  return points;
}

/** Drive in on the gate road, then around the open ring. No tents or buildings on this path. */
function patrolRoute(index: number): [number, number][] {
  const gate: [number, number] = [PATROL_HOME.x, PATROL_HOME.z];
  const north: [number, number] = [ROAD_X, DRIVE_R];
  return roundDrive([gate, north, ...ringArc(GATE_ANGLE, sectionMid(index))], 2.2);
}

function workerRoute(_index: number, door: [number, number], beam: [number, number]): [number, number][] {
  return [door, beam];
}

function roundDrive(points: [number, number][], radius = 3.2): [number, number][] {
  if (points.length < 3) return points;
  const out: [number, number][] = [points[0]!];
  for (let i = 1; i < points.length - 1; i++) {
    const prev = points[i - 1]!;
    const cur = points[i]!;
    const next = points[i + 1]!;
    const inX = cur[0] - prev[0];
    const inZ = cur[1] - prev[1];
    const outX = next[0] - cur[0];
    const outZ = next[1] - cur[1];
    const inLen = Math.hypot(inX, inZ) || 1;
    const outLen = Math.hypot(outX, outZ) || 1;
    const r = Math.min(radius, inLen * 0.45, outLen * 0.45);
    const a: [number, number] = [cur[0] - (inX / inLen) * r, cur[1] - (inZ / inLen) * r];
    const b: [number, number] = [cur[0] + (outX / outLen) * r, cur[1] + (outZ / outLen) * r];
    out.push(a);
    const steps = 5;
    for (let s = 1; s < steps; s++) {
      const t = s / steps;
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
    out.push(b);
  }
  out.push(points[points.length - 1]!);
  return out;
}
const PATROL_URL = '/models/laser-protection-system/highway-patrol.glb?v=patrol-2';
const DOG_URL = '/models/laser-protection-system/dog.glb?v=dog-2';
const CABIN_URL = '/models/laser-protection-system/computer-cabin.glb?v=cabin-2';
const PICK_URL = '/models/crop-ripeness-analyzer/picking-up-object.fbx';
const WALK_URL = '/models/automated-waste-segregation/walking.glb';
const WORKER_WALK_SPEED = 1.15;
const ROAD_URL = '/models/automatic-dustbin/road_straight.glb';
const ROAD_WIDTH = 4.8;
/** Assembly board, small enough to sit on the outer face of a white laser pole. */
const POLE_CIRCUIT_SCALE = 0.016;
const POLE_CIRCUIT_OFFSET: [number, number, number] = [0.12, 0.86, 0];
const POLE_CIRCUIT_ROTATION: [number, number, number] = [0, 0, -Math.PI / 2];
/** Door and interior of the smoke-alert ammunition room, facing the front gate. */
const HOUSE_INSIDE: [number, number] = [0.15, -1.6];
const HOUSE_DOOR: [number, number] = [0.15, ROOM_FRONT_Z + 2.2];

type World = {
  patrolX: number;
  patrolZ: number;
  patrolYaw: number;
  patrolTravel: number;
  intruderX: number;
  intruderZ: number;
  intruderYaw: number;
  showIntruder: boolean;
  cableCut: boolean;
  roomDoor: boolean;
  intruderHold: boolean;
  showWorker: boolean;
  workerX: number;
  workerZ: number;
  workerYaw: number;
  workerHands: boolean;
  showDog: boolean;
  dogX: number;
  dogZ: number;
  dogYaw: number;
  causeCleared: boolean;
  showBranch: boolean;
  branchAngle: number;
  branchLeave: boolean;
  fleeing: boolean;
  showPatrol: boolean;
  patrolLights: boolean;
};

function beep(on: boolean) {
  if (!on || typeof window === 'undefined') return;
  try {
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.value = 880;
    osc.connect(gain);
    gain.connect(ctx.destination);
    const now = ctx.currentTime;
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.start(now);
    osc.stop(now + 0.16);
    window.setTimeout(() => void ctx.close(), 260);
  } catch {
    /* ignore */
  }
}

const TENT_URL = '/models/laser-protection-system';

/** Tents sit beside the base, inside the patrol ring and off the gate road. */
function CampTents() {
  return (
    <group>
      <Fitted url={`${TENT_URL}/military-tent.glb?v=tent-2`} size={6.4} position={[25.4, 0, 5.4]} rotation={[0, 0.4, 0]} />
      <Fitted url={`${TENT_URL}/celtic-tent.glb?v=tent-2`} size={5.8} position={[-25.4, 0, 5.4]} rotation={[0, -0.5, 0]} />
      <Fitted url={`${TENT_URL}/tent-camp.glb?v=tent-2`} size={5.2} position={[-23.8, 0, -7.7]} rotation={[0, 0.8, 0]} />
      <Fitted url={`${TENT_URL}/tent-small.glb?v=tent-2`} size={4} position={[23.8, 0, -7.7]} rotation={[0, -0.6, 0]} />
      <Fitted url={`${TENT_URL}/camp-tent.glb?v=tent-2`} size={4.4} position={[-6.9, 0, -25.6]} rotation={[0, Math.PI, 0]} />
    </group>
  );
}

const PERIMETER_TREES = [ENV_MODELS.mangoTree, ENV_MODELS.palmTree, ENV_MODELS.stylizedTree, ENV_MODELS.realTree, ENV_MODELS.monsteraTree];

/** Trees just inside the laser ring, clear of the gate and each patrol stop. */
function PerimeterTrees() {
  const spots = Array.from({ length: 18 }, (_, i) => {
    const angle = (i / 18) * Math.PI * 2 + 0.2;
    const gap = (target: number) => Math.abs(Math.atan2(Math.sin(angle - target), Math.cos(angle - target)));
    if (gap(GATE_ANGLE) < 0.55) return null;
    if ([0, 1, 2, 3].some((index) => gap(sectionMid(index)) < 0.38)) return null;
    const radius = FENCE_R - 2.8 + (i % 3) * 0.35;
    const point = onCircle(angle, radius);
    return {
      url: PERIMETER_TREES[i % PERIMETER_TREES.length]!,
      position: [point.x, 0, point.z] as [number, number, number],
      rotation: [0, -angle, 0] as [number, number, number],
      size: 3.4 + (i % 4) * 0.35,
    };
  }).filter((spot) => spot != null);

  return (
    <group>
      {spots.map((spot) => (
        <Fitted key={`${spot.url}-${spot.position[0].toFixed(1)}`} url={spot.url} size={spot.size} position={spot.position} rotation={spot.rotation} />
      ))}
    </group>
  );
}

function Fitted({
  url,
  size,
  position,
  rotation,
}: {
  url: string;
  size: number;
  position: [number, number, number];
  rotation?: [number, number, number];
}) {
  const { scene } = useDiyGltf(resolveModelUrl(url));
  const model = useMemo(
    () => fitGltfClone(scene, size, { castShadow: true, receiveShadow: true }),
    [scene, size],
  );
  return (
    <group position={position} rotation={rotation}>
      <primitive object={model} />
    </group>
  );
}

/** Highway patrol cruiser. Nose is +X. The four 16-inch wheels spin with distance travelled. */
function PatrolCruiser({ world }: { world: World }) {
  const { scene } = useDiyGltf(resolveModelUrl(PATROL_URL));
  const rig = useMemo(() => {
    const root = fitGltfClone(scene, 4.4, { castShadow: true, receiveShadow: true });
    const wheels: { mesh: THREE.Object3D; sign: number }[] = [];
    root.traverse((node) => {
      if (!/16in\.smd/i.test(node.name)) return;
      node.updateWorldMatrix(true, true);
      const sign = node.matrixWorld.determinant() < 0 ? -1 : 1;
      for (const child of node.children) {
        const mesh = child as THREE.Mesh;
        if (!mesh.isMesh) continue;
        wheels.push({ mesh, sign });
      }
    });
    return { root, wheels };
  }, [scene]);
  const seen = useRef(world.patrolTravel);

  useFrame(() => {
    const delta = world.patrolTravel - seen.current;
    seen.current = world.patrolTravel;
    if (Math.abs(delta) < 0.0001) return;
    const spin = delta / 0.27;
    for (const wheel of rig.wheels) wheel.mesh.rotation.z += wheel.sign * spin;
  });

  return <primitive object={rig.root} />;
}

/** Roof bar. Red and blue swap while the cruiser is answering a dispatch. */
function PatrolLights({ active }: { active: boolean }) {
  const redMat = useRef<THREE.MeshBasicMaterial>(null);
  const blueMat = useRef<THREE.MeshBasicMaterial>(null);
  const redLamp = useRef<THREE.PointLight>(null);
  const blueLamp = useRef<THREE.PointLight>(null);
  useFrame(({ clock }) => {
    const redOn = active && Math.floor(clock.elapsedTime * 7) % 2 === 0;
    const blueOn = active && !redOn;
    if (redMat.current) redMat.current.opacity = redOn ? 1 : 0.18;
    if (blueMat.current) blueMat.current.opacity = blueOn ? 1 : 0.18;
    if (redLamp.current) redLamp.current.intensity = redOn ? 18 : 0;
    if (blueLamp.current) blueLamp.current.intensity = blueOn ? 18 : 0;
  });
  return (
    <group position={[0.15, 1.34, 0]}>
      <mesh position={[0, 0.02, 0]}>
        <boxGeometry args={[0.34, 0.06, 0.46]} />
        <meshStandardMaterial color="#111827" />
      </mesh>
      <mesh position={[0, 0.06, -0.12]}>
        <boxGeometry args={[0.22, 0.08, 0.16]} />
        <meshBasicMaterial ref={redMat} color="#ef4444" transparent opacity={0.18} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0.06, 0.12]}>
        <boxGeometry args={[0.22, 0.08, 0.16]} />
        <meshBasicMaterial ref={blueMat} color="#3b82f6" transparent opacity={0.18} toneMapped={false} />
      </mesh>
      <pointLight ref={redLamp} position={[0, 0.3, -0.2]} color="#ef4444" distance={16} decay={2} intensity={0} />
      <pointLight ref={blueLamp} position={[0, 0.3, 0.2]} color="#3b82f6" distance={16} decay={2} intensity={0} />
    </group>
  );
}

/** Same mottled lawn as the other outdoor simulations. */
/** Same sandy soil used by the outdoor range simulations. */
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
  map.anisotropy = 8;
  map.colorSpace = THREE.SRGBColorSpace;
  map.needsUpdate = true;
  return map;
}

/** Opaque through the compound, then a short falloff so the disc does not read as endless. */
function createSoilEdgeAlpha() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);
  const g = ctx.createRadialGradient(size / 2, size / 2, size * 0.42, size / 2, size / 2, size * 0.5);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.55, '#ffffff');
  g.addColorStop(1, '#000000');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const map = new THREE.CanvasTexture(canvas);
  map.needsUpdate = true;
  return map;
}

function SoilGround() {
  const soilMap = useMemo(() => createSoilTerrainTexture(), []);
  const edgeAlpha = useMemo(() => createSoilEdgeAlpha(), []);
  useEffect(() => {
    return () => {
      soilMap.dispose();
      edgeAlpha.dispose();
    };
  }, [soilMap, edgeAlpha]);

  const core = FENCE_R + 2;
  const fade = FENCE_R + 10;

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.03, 0]} receiveShadow>
        <circleGeometry args={[core, 80]} />
        <meshStandardMaterial map={soilMap} color="#c4b89a" roughness={0.96} metalness={0.02} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.04, 0]} scale={[fade, fade, 1]}>
        <circleGeometry args={[1, 80]} />
        <meshStandardMaterial
          map={soilMap}
          alphaMap={edgeAlpha}
          color="#c4b89a"
          roughness={0.96}
          metalness={0.02}
          transparent
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

function RoadRun({
  length,
  position,
  rotationY = 0,
}: {
  length: number;
  position: [number, number, number];
  rotationY?: number;
}) {
  const { scene } = useDiyGltf(resolveModelUrl(ROAD_URL));
  const segments = useMemo(() => {
    const proto = scene.clone(true);
    proto.position.set(0, 0, 0);
    proto.rotation.set(0, 0, 0);
    proto.scale.set(1, 1, 1);
    proto.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(proto);
    const size = box.getSize(new THREE.Vector3());
    const sx = ROAD_WIDTH / size.x;
    const sy = 0.04 / size.y;
    const segLen = size.z * sx;
    const count = Math.max(1, Math.ceil(length / segLen));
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
        if (!mesh.isMesh) return;
        mesh.castShadow = false;
        mesh.receiveShadow = true;
      });
      pieces.push(clone);
    }
    return pieces;
  }, [scene, length]);

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {segments.map((segment, index) => (
        <primitive key={index} object={segment} />
      ))}
    </group>
  );
}

const LDR_MODEL_URL = '/models/common/LDR sensor.glb';

const CIRCUIT_CONNECTIONS: Record<string, string> = {
  'laser-vcc': '5V',
  'laser-gnd': 'GND1',
  'laser-sig': 'D2',
  'oled-vcc': '5V2',
  'oled-gnd': 'GND2',
  'oled-sda': 'A4',
  'oled-scl': 'A5',
  'led-anode': 'D7',
  'led-cathode': 'GND3',
  'buzz-pos': 'D8',
  'buzz-neg': 'GND4',
  'ldr-do': 'D9',
  'ldr-vcc': '5V3',
  'ldr-gnd': 'GND5',
};

const CIRCUIT_WIRE: Record<string, string> = {
  'laser-vcc': '#e53935',
  'laser-gnd': '#546e7a',
  'laser-sig': '#ff1744',
  'oled-vcc': '#e53935',
  'oled-gnd': '#546e7a',
  'oled-sda': '#ce93d8',
  'oled-scl': '#26a69a',
  'led-anode': '#fdd835',
  'led-cathode': '#546e7a',
  'buzz-pos': '#ff7043',
  'buzz-neg': '#546e7a',
  'ldr-do': '#c6ff00',
  'ldr-vcc': '#e53935',
  'ldr-gnd': '#546e7a',
};

const CIRCUIT_PINS = {
  '5V': { side: 'right' as const, z: 0.46 },
  GND1: { side: 'right' as const, z: 0.4 },
  '5V2': { side: 'right' as const, z: 0.5 },
  GND2: { side: 'right' as const, z: 0.34 },
  GND3: { side: 'left' as const, z: 0.16 },
  GND4: { side: 'left' as const, z: 0.08 },
  '5V3': { side: 'right' as const, z: 0.56 },
  GND5: { side: 'right' as const, z: 0.28 },
  A4: { side: 'right' as const, z: 0.12 },
  A5: { side: 'right' as const, z: 0.08 },
  D2: { side: 'left' as const, z: 0.48 },
  D7: { side: 'left' as const, z: 0.38 },
  D8: { side: 'left' as const, z: 0.32 },
  D9: { side: 'left' as const, z: 0.24 },
};

function devicePoleAngle() {
  return sectionStart(0) + (SECTION_ARC * 3) / 7;
}

function poleCircuitWorld(angle: number) {
  const pole = onCircle(angle);
  const offset = new THREE.Vector3(...POLE_CIRCUIT_OFFSET).applyAxisAngle(new THREE.Vector3(0, 1, 0), -angle);
  return new THREE.Vector3(pole.x + offset.x, offset.y, pole.z + offset.z);
}

function nearArduinoSlots(boardBox: THREE.Box3, floorY: number) {
  const zAt = (f: number) => boardBox.min.z + (boardBox.max.z - boardBox.min.z) * f;
  const rightX = boardBox.max.x + 1.7;
  const leftX = boardBox.min.x - 1.7;
  return {
    laser: [leftX, floorY, zAt(0.62)] as Vec3,
    ldr: [rightX + 0.15, floorY, zAt(0.58)] as Vec3,
    oled: [rightX, floorY, zAt(0.12)] as Vec3,
    led: [leftX, floorY, zAt(0.28)] as Vec3,
    buzzer: [leftX - 0.15, floorY, zAt(0.02)] as Vec3,
  };
}

function useLdrSensor(target = 1.05) {
  const { scene } = useAssemblyGltf(LDR_MODEL_URL);
  return useMemo(() => {
    const clone = scene.clone(true);
    clone.rotation.x = Math.PI / 2;
    clone.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(clone);
    const size = box.getSize(new THREE.Vector3());
    clone.scale.setScalar(target / Math.max(size.x, size.y, size.z, 0.001));
    clone.updateMatrixWorld(true);
    const fitted = new THREE.Box3().setFromObject(clone);
    clone.position.sub(fitted.getCenter(new THREE.Vector3()));
    clone.position.y += fitted.getSize(new THREE.Vector3()).y / 2;
    clone.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
    });
    return { object: clone, localBox: new THREE.Box3().setFromObject(clone) };
  }, [scene, target]);
}

function computeLdrTerminals(localBox: THREE.Box3, position: Vec3): Record<string, Vec3> {
  const pinX = position[0] + localBox.min.x - 0.06;
  const pinY = position[1] + Math.max(localBox.max.y * 0.45, 0.2);
  const centerZ = position[2] + (localBox.min.z + localBox.max.z) / 2;
  const step = Math.max(0.14, (localBox.max.z - localBox.min.z) * 0.28);
  return {
    'ldr-vcc': [pinX, pinY, centerZ - step],
    'ldr-gnd': [pinX, pinY, centerZ],
    'ldr-do': [pinX, pinY, centerZ + step],
  };
}

function makeCircuitWire(from: Vec3, to: Vec3, color: string) {
  const dx = to[0] - from[0];
  const dz = to[2] - from[2];
  const horizontal = Math.hypot(dx, dz);
  const arc = Math.min(0.9 + horizontal * 0.38, 3.4);
  const midX = (from[0] + to[0]) / 2;
  const midZ = (from[2] + to[2]) / 2;
  const radial = Math.hypot(midX, midZ) || 1;
  const outward = Math.min(0.55, horizontal * 0.12);
  const curve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(from[0], from[1], from[2]),
    new THREE.Vector3(
      midX + (midX / radial) * outward,
      Math.max(from[1], to[1]) + arc,
      midZ + (midZ / radial) * outward,
    ),
    new THREE.Vector3(to[0], to[1], to[2]),
  );
  return new THREE.Mesh(
    new THREE.TubeGeometry(curve, 16, 0.05, 5, false),
    new THREE.MeshStandardMaterial({ color, roughness: 0.42, metalness: 0.04 }),
  );
}

function fitLedModule(scene: THREE.Object3D, target: number) {
  const clone = scene.clone(true);
  const box = new THREE.Box3().setFromObject(clone);
  const size = box.getSize(new THREE.Vector3());
  clone.scale.setScalar(target / Math.max(size.x, size.y, size.z, 0.001));
  clone.updateMatrixWorld(true);
  const fitted = new THREE.Box3().setFromObject(clone);
  const center = fitted.getCenter(new THREE.Vector3());
  clone.position.sub(center);
  clone.position.y += fitted.getSize(new THREE.Vector3()).y / 2;
  clone.userData.isPoleLed = true;
  clone.traverse((child) => {
    child.userData.isPoleLed = true;
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh || !mesh.material) return;
    const source = mesh.material as THREE.MeshStandardMaterial;
    if (!source.emissive) return;
    const material = source.clone();
    material.emissive = new THREE.Color('#555555');
    material.emissiveIntensity = 0.12;
    mesh.material = material;
  });
  return clone;
}

/** One wired assembly, instanced onto every white laser pole. */
function usePoleCircuitTemplate() {
  const board = useArduinoGeom(BOARD_W);
  const laser = useLaserDiodeSensor(1.15);
  const ldr = useLdrSensor(1.05);
  const oled = useOLED(1.6);
  const buzzer = useBuzzer(1.15);
  const led = useAssemblyGltf(LED_MODEL_URL);
  return useMemo(() => {
    const slots = nearArduinoSlots(board.box, FLOOR_Y);
    const pins = computePins(board.box, board.top, CIRCUIT_PINS);
    const terms: Record<string, Vec3> = {
      ...computeLaserTerminals(laser.localBox, slots.laser),
      ...computeLdrTerminals(ldr.localBox, slots.ldr),
      ...computeOLEDTerminals(oled.localBox, slots.oled, oled.pinPositions),
      'led-anode': [slots.led[0] - 0.14, FLOOR_Y + 0.45, slots.led[2]],
      'led-cathode': [slots.led[0] + 0.14, FLOOR_Y + 0.45, slots.led[2]],
      ...computeBuzzerTerminalsSideMount(buzzer.localBox, slots.buzzer),
    };
    const root = new THREE.Group();
    const plinth = new THREE.Mesh(
      new THREE.BoxGeometry(9.4, 0.08, 4.6),
      new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.86 }),
    );
    plinth.position.set(0, FLOOR_Y - 0.06, 0.15);
    root.add(plinth);
    root.add(board.object.clone(true));
    for (const [object, slot] of [
      [laser.object, slots.laser],
      [ldr.object, slots.ldr],
      [oled.object, slots.oled],
    ] as const) {
      const pivot = new THREE.Group();
      pivot.position.set(slot[0], slot[1], slot[2]);
      pivot.add(object.clone(true));
      root.add(pivot);
    }
    const ledModule = fitLedModule(led.scene, 0.8);
    ledModule.position.set(slots.led[0], slots.led[1], slots.led[2]);
    root.add(ledModule);
    const buzzerModule = buzzer.object.clone(true);
    buzzerModule.position.set(slots.buzzer[0], slots.buzzer[1], slots.buzzer[2]);
    root.add(buzzerModule);
    for (const [termId, pinId] of Object.entries(CIRCUIT_CONNECTIONS)) {
      const from = terms[termId];
      const to = pins[pinId];
      if (!from || !to) continue;
      root.add(makeCircuitWire(from, to, CIRCUIT_WIRE[termId] ?? '#94a3b8'));
    }
    return root;
  }, [board, laser.object, laser.localBox, ldr.object, ldr.localBox, oled.object, oled.localBox, oled.pinPositions, buzzer.object, buzzer.localBox, led.scene]);
}

type CircuitPost = { x: number; z: number; angle: number };

type BakedPart = {
  geometry: THREE.BufferGeometry;
  material: THREE.Material;
  led: boolean;
};

function sliceGeometryGroup(source: THREE.BufferGeometry, start: number, count: number) {
  const geometry = source.clone();
  const index = source.getIndex();
  if (index) {
    const sliced = index.array.slice(start, start + count);
    geometry.setIndex(new THREE.BufferAttribute(sliced, 1));
  }
  geometry.clearGroups();
  return geometry;
}

function bakeCircuit(root: THREE.Object3D): BakedPart[] {
  root.updateMatrixWorld(true);
  const parts: BakedPart[] = [];
  root.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh) return;
    const led = Boolean(mesh.userData.isPoleLed);
    const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    const groups = mesh.geometry.groups;
    if (materials.length <= 1 || groups.length === 0) {
      const geometry = mesh.geometry.clone();
      geometry.applyMatrix4(mesh.matrixWorld);
      geometry.clearGroups();
      parts.push({ geometry, material: materials[0]!, led });
      return;
    }
    groups.forEach((group) => {
      const geometry = sliceGeometryGroup(mesh.geometry, group.start, group.count);
      geometry.applyMatrix4(mesh.matrixWorld);
      parts.push({ geometry, material: materials[group.materialIndex ?? 0] ?? materials[0]!, led });
    });
  });
  return parts;
}

function poleMatrix(post: CircuitPost, target: THREE.Matrix4, pole: THREE.Matrix4, local: THREE.Matrix4) {
  pole.compose(
    new THREE.Vector3(post.x, 0, post.z),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -post.angle, 0)),
    new THREE.Vector3(1, 1, 1),
  );
  target.multiplyMatrices(pole, local);
}

function CircuitInstances({
  geometry,
  material,
  posts,
}: {
  geometry: THREE.BufferGeometry;
  material: THREE.Material;
  posts: readonly CircuitPost[];
}) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const matrix = new THREE.Matrix4();
    const pole = new THREE.Matrix4();
    const local = new THREE.Matrix4().compose(
      new THREE.Vector3(...POLE_CIRCUIT_OFFSET),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(...POLE_CIRCUIT_ROTATION)),
      new THREE.Vector3(POLE_CIRCUIT_SCALE, POLE_CIRCUIT_SCALE, POLE_CIRCUIT_SCALE),
    );
    posts.forEach((post, index) => {
      poleMatrix(post, matrix, pole, local);
      mesh.setMatrixAt(index, matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [posts]);
  return (
    <instancedMesh ref={ref} args={[geometry, undefined, posts.length]} material={material} frustumCulled={false} />
  );
}

function SectionLedInstances({
  geometry,
  source,
  posts,
  lit,
}: {
  geometry: THREE.BufferGeometry;
  source: THREE.Material;
  posts: readonly CircuitPost[];
  lit: boolean;
}) {
  const material = useMemo(() => {
    const next = source.clone();
    const standard = next as THREE.MeshStandardMaterial;
    if (standard.emissive) {
      standard.emissive = new THREE.Color(lit ? '#ffc107' : '#555555');
      standard.emissiveIntensity = lit ? 1.5 : 0.12;
    }
    return next;
  }, [source, lit]);
  useEffect(() => () => material.dispose(), [material]);
  return <CircuitInstances geometry={geometry} material={material} posts={posts} />;
}

/** One assembly, drawn once per mesh and repeated on every laser pole. */
function PoleCircuitField({ litBySection }: { litBySection: readonly boolean[] }) {
  const template = usePoleCircuitTemplate();
  const parts = useMemo(() => bakeCircuit(template), [template]);
  useEffect(
    () => () => {
      parts.forEach((part) => part.geometry.dispose());
    },
    [parts],
  );
  const postsBySection = useMemo(
    () =>
      SECTIONS.map((section) => {
        const start = sectionStart(section.index);
        return Array.from({ length: 7 }, (_, step) => {
          const angle = start + (SECTION_ARC * step) / 7;
          const point = onCircle(angle);
          return { x: point.x, z: point.z, angle };
        });
      }),
    [],
  );
  const posts = useMemo(() => postsBySection.flat(), [postsBySection]);

  return (
    <group>
      {parts.map((part) =>
        part.led
          ? SECTIONS.map((section) => (
              <SectionLedInstances
                key={`${part.geometry.uuid}-${section.id}`}
                geometry={part.geometry}
                source={part.material}
                posts={postsBySection[section.index] ?? []}
                lit={Boolean(litBySection[section.index])}
              />
            ))
          : <CircuitInstances key={part.geometry.uuid} geometry={part.geometry} material={part.material} posts={posts} />,
      )}
    </group>
  );
}

function FenceArc({
  index,
  broken,
  beam,
  miss,
}: {
  index: number;
  broken: boolean;
  beam: boolean;
  miss: boolean;
}) {
  const postAngles = useMemo(() => {
    const start = sectionStart(index);
    return Array.from({ length: 7 }, (_, i) => start + (SECTION_ARC * i) / 7);
  }, [index]);
  const angles = useMemo(() => [...postAngles, sectionStart(index) + SECTION_ARC], [postAngles, index]);

  return (
    <group>
      {postAngles.map((angle) => {
        const p = onCircle(angle);
        const emitterOn = beam && !miss;
        return (
          <group key={angle} position={[p.x, 0, p.z]} rotation={[0, -angle, 0]}>
            <mesh position={[0, 1.15, 0]} castShadow>
              <boxGeometry args={[0.22, 2.15, 0.22]} />
              <meshStandardMaterial color="#d6d3d1" roughness={0.72} />
            </mesh>
            <mesh position={[0.16, 1.12, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.045, 0.045, 0.16, 10]} />
              <meshStandardMaterial color="#1c1917" metalness={0.4} roughness={0.35} />
            </mesh>
            <mesh position={[0.26, 1.12, 0]}>
              <sphereGeometry args={[0.035, 10, 10]} />
              <meshBasicMaterial color={emitterOn ? '#ff1a1a' : '#44403c'} toneMapped={false} />
            </mesh>
          </group>
        );
      })}
      {angles.slice(0, -1).map((angle, i) => {
        const next = angles[i + 1]!;
        const mid = (angle + next) / 2;
        const gateGap = Math.abs(Math.atan2(Math.sin(mid - GATE_ANGLE), Math.cos(mid - GATE_ANGLE))) < 0.34;
        if (gateGap || (broken && (i === 3 || i === 4))) return null;
        const p1 = onCircle(angle);
        const p2 = onCircle(next);
        const len = Math.hypot(p2.x - p1.x, p2.z - p1.z);
        const yaw = Math.atan2(p2.x - p1.x, p2.z - p1.z);
        const lit = beam && !miss;
        const beamLen = miss ? len * 0.58 : len * 0.92;
        return (
          <group key={angle} position={[(p1.x + p2.x) / 2, 0, (p1.z + p2.z) / 2]} rotation={[0, yaw, 0]}>
            {[0.72, 1.12, 1.52].map((y) => (
              <group key={y} position={[0, miss ? y + 0.42 : y, 0]}>
                <mesh rotation={[Math.PI / 2, 0, 0]}>
                  <cylinderGeometry args={[0.012, 0.012, beamLen, 8]} />
                  <meshBasicMaterial color={lit ? '#ff1f1f' : miss ? '#7f1d1d' : '#334155'} toneMapped={false} />
                </mesh>
                {lit ? (
                  <mesh rotation={[Math.PI / 2, 0, 0]}>
                    <cylinderGeometry args={[0.045, 0.045, beamLen, 8]} />
                    <meshBasicMaterial color="#ff2a2a" transparent opacity={0.28} depthWrite={false} toneMapped={false} />
                  </mesh>
                ) : null}
              </group>
            ))}
          </group>
        );
      })}
    </group>
  );
}

function SectorGlow({ index }: { index: number }) {
  const material = useRef<THREE.MeshBasicMaterial>(null);
  const shape = useMemo(() => {
    const start = sectionStart(index);
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.absarc(0, 0, FENCE_R - 0.2, -start, -(start + SECTION_ARC), true);
    s.lineTo(0, 0);
    return s;
  }, [index]);
  useFrame(({ clock }) => {
    const mat = material.current;
    if (!mat) return;
    const on = Math.floor(clock.elapsedTime * 3.4) % 2 === 0;
    mat.opacity = on ? 0.62 : 0.1;
  });
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.06, 0]}>
      <shapeGeometry args={[shape]} />
      <meshBasicMaterial ref={material} color="#ef4444" transparent opacity={0.62} depthWrite={false} side={THREE.DoubleSide} toneMapped={false} />
    </mesh>
  );
}

function FallenTree({
  angle,
  leaving,
  onFell,
  onLeft,
}: {
  angle: number;
  leaving: boolean;
  onFell: () => void;
  onLeft: () => void;
}) {
  const pivot = useRef<THREE.Group>(null);
  const root = useRef<THREE.Group>(null);
  const fall = useRef(0);
  const reported = useRef(false);
  const slide = useRef(0);
  const leftSent = useRef(false);
  const fellRef = useRef(onFell);
  const leftRef = useRef(onLeft);
  fellRef.current = onFell;
  leftRef.current = onLeft;
  useFrame((_, dt) => {
    if (!reported.current) {
      fall.current = Math.min(1, fall.current + dt / 1.15);
      const eased = fall.current * fall.current * (3 - 2 * fall.current);
      pivot.current?.rotation.set(eased * 1.28, 0, 0);
      if (fall.current >= 1) {
        reported.current = true;
        fellRef.current();
      }
    }
    if (leaving) {
      slide.current = Math.min(1, slide.current + dt / 1.5);
      const out = slide.current * 11;
      root.current?.position.set(
        Math.cos(angle) * (FENCE_R - 1.1 + out),
        0,
        Math.sin(angle) * (FENCE_R - 1.1 + out),
      );
      if (slide.current >= 1 && !leftSent.current) {
        leftSent.current = true;
        leftRef.current();
      }
    }
  });
  const p = onCircle(angle, FENCE_R - 1.1);
  return (
    <group ref={root} position={[p.x, 0, p.z]} rotation={[0, -angle, 0]}>
      <group ref={pivot}>
        <Fitted url={ENV_MODELS.realTree} size={5.4} position={[0, 0, 0.4]} />
      </group>
    </group>
  );
}

/** Keep the leg cycle, drop the clip's forward slide so the path controls travel. */
function dogInPlace(clip: THREE.AnimationClip) {
  return new THREE.AnimationClip(
    clip.name,
    clip.duration,
    clip.tracks
      .filter((track) => {
        if (!/\.position$/i.test(track.name)) return true;
        return !/spine\.004|rootjoint|rig-root/i.test(track.name);
      })
      .map((track) => track.clone()),
  );
}

function PatrolDog({ world }: { world: World }) {
  const gltf = useDiyGltf(resolveModelUrl(DOG_URL));
  const dog = useMemo(() => {
    const root = skeletonClone(gltf.scene);
    root.position.set(0, 0, 0);
    root.rotation.set(0, 0, 0);
    root.scale.set(1, 1, 1);
    root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(root);
    const size = box.getSize(new THREE.Vector3());
    root.scale.setScalar(1.2 / Math.max(size.x, size.y, size.z, 0.01));
    root.updateMatrixWorld(true);
    const fitted = new THREE.Box3().setFromObject(root);
    const center = fitted.getCenter(new THREE.Vector3());
    root.position.x -= center.x;
    root.position.z -= center.z;
    root.position.y -= fitted.min.y;
    return root;
  }, [gltf.scene]);
  const clips = useMemo(() => {
    const map = new Map<string, THREE.AnimationClip>();
    for (const clip of gltf.animations) map.set(clip.name.toLowerCase(), dogInPlace(clip));
    return map;
  }, [gltf.animations]);
  const mixer = useMemo(() => new THREE.AnimationMixer(dog), [dog]);
  const group = useRef<THREE.Group>(null);
  const gait = world.fleeing ? 'run' : 'walk';
  useEffect(() => {
    const clip = clips.get(gait) ?? clips.get('walk');
    if (!clip) return;
    mixer.stopAllAction();
    const action = mixer.clipAction(clip);
    action.reset().setLoop(THREE.LoopRepeat, Infinity).fadeIn(0.12).play();
    return () => {
      action.fadeOut(0.1);
    };
  }, [clips, gait, mixer]);
  useFrame((_, dt) => {
    mixer.update(dt);
    const node = group.current;
    if (!node) return;
    node.visible = world.showDog && !world.causeCleared;
    node.position.set(world.dogX, 0, world.dogZ);
    node.rotation.y = world.dogYaw + Math.PI;
  });
  return (
    <group ref={group}>
      <primitive object={dog} />
    </group>
  );
}

function fitPerson(source: THREE.Object3D, height: number) {
  const root = skeletonClone(source);
  root.position.set(0, 0, 0);
  root.rotation.set(0, 0, 0);
  root.scale.set(1, 1, 1);
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  const size = box.getSize(new THREE.Vector3());
  root.scale.setScalar(height / Math.max(size.y, 0.01));
  root.updateMatrixWorld(true);
  const fitted = new THREE.Box3().setFromObject(root);
  const center = fitted.getCenter(new THREE.Vector3());
  root.position.x -= center.x;
  root.position.z -= center.z;
  root.position.y -= fitted.min.y;
  return root;
}

/** Drop hip root motion so the parent moves the body and the feet stay in a walk. */
function inPlaceClip(clip: THREE.AnimationClip) {
  return new THREE.AnimationClip(
    clip.name,
    clip.duration,
    clip.tracks
      .filter((track) => {
        if (!/\.position$/i.test(track.name)) return true;
        return !/(hips|hip|root|armature|pelvis)/i.test(track.name);
      })
      .map((track) => track.clone()),
  );
}

const HIPS_TO_Y_UP = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2);

/** Play the walk clip on the pick-up worker so both actions share one outfit. */
function clipsOnPickBody(animations: THREE.AnimationClip[]) {
  const key = new THREE.Quaternion();
  return animations.map((clip) => {
    const tracks = clip.tracks
      .filter((track) => !track.name.toLowerCase().endsWith('.position'))
      .map((track) => {
        if (!/hips/i.test(track.name) || !track.name.toLowerCase().endsWith('.quaternion')) return track.clone();
        const next = track.clone();
        const values = next.values;
        for (let i = 0; i < values.length; i += 4) {
          key.set(values[i]!, values[i + 1]!, values[i + 2]!, values[i + 3]!);
          key.premultiply(HIPS_TO_Y_UP);
          values[i] = key.x;
          values[i + 1] = key.y;
          values[i + 2] = key.z;
          values[i + 3] = key.w;
        }
        return next;
      });
    return new THREE.AnimationClip(clip.name, clip.duration, tracks);
  });
}

function WalkWorker({ active }: { active: boolean }) {
  const body = useDiyCharacter(resolveModelUrl(PICK_URL));
  const walk = useDiyGltf(resolveModelUrl(WALK_URL));
  const person = useMemo(() => fitPerson(body, 1.72), [body]);
  const clips = useMemo(() => clipsOnPickBody(walk.animations), [walk.animations]);
  const ref = useRef<THREE.Group>(null);
  const { actions, names } = useAnimations(clips, ref);
  useEffect(() => {
    if (!active) return;
    const clip =
      Object.entries(actions).find(([name]) => /walk/i.test(name) && !/run|idle/i.test(name))?.[1] ??
      actions[names[0] ?? ''];
    if (!clip) return;
    clip.reset().setLoop(THREE.LoopRepeat, Infinity).fadeIn(0.15).play();
    clip.timeScale = 0.9;
    return () => {
      clip.fadeOut(0.1);
    };
  }, [active, actions, names]);
  if (!active) return null;
  return (
    <group ref={ref}>
      <primitive object={person} />
    </group>
  );
}

function HandWorker({ active }: { active: boolean }) {
  const fbx = useDiyCharacter(resolveModelUrl(PICK_URL));
  const person = useMemo(() => fitPerson(fbx, 1.72), [fbx]);
  const clips = useMemo(() => (fbx.animations ?? []).map(inPlaceClip), [fbx]);
  const ref = useRef<THREE.Group>(null);
  const { actions, names } = useAnimations(clips, ref);
  useEffect(() => {
    if (!active) return;
    const clip = actions[names[0] ?? ''];
    if (!clip) return;
    clip.reset().setLoop(THREE.LoopRepeat, Infinity).fadeIn(0.12).play();
    return () => {
      clip.fadeOut(0.1);
    };
  }, [active, actions, names]);
  if (!active) return null;
  return (
    <group ref={ref}>
      <primitive object={person} />
    </group>
  );
}

function Station({
  protection,
  sections,
  revealed,
  activeId,
  world,
  revealRoom,
  onBranchFell,
  onBranchLeft,
}: {
  protection: boolean;
  sections: Record<SectionId, SectionVisual>;
  revealed: Cause | null;
  activeId: SectionId | null;
  world: World;
  revealRoom: boolean;
  onBranchFell: () => void;
  onBranchLeft: () => void;
}) {
  const patrol = useRef<THREE.Group>(null);
  const intruder = useRef<THREE.Group>(null);
  const worker = useRef<THREE.Group>(null);

  useFrame(() => {
    if (patrol.current) {
      patrol.current.visible = world.showPatrol;
      patrol.current.position.set(world.patrolX, 0, world.patrolZ);
      patrol.current.rotation.y = world.patrolYaw;
    }
    if (intruder.current) {
      const onDeck = world.intruderZ < 5.6;
      intruder.current.position.set(world.intruderX, onDeck ? ACTOR_SURFACE_Y : 0, world.intruderZ);
      intruder.current.rotation.y = world.intruderYaw;
    }
    if (worker.current) {
      worker.current.visible = world.showWorker;
      worker.current.position.set(world.workerX, 0, world.workerZ);
      worker.current.rotation.y = world.workerYaw;
    }
  });

  return (
    <group>
      <SoilGround />
      <RoadRun length={46} position={[0, 0.02, 44]} />

      <SmokeAlertCompound doorOpen={world.roomDoor} roomFocus={revealRoom} />
      <Suspense fallback={null}>
        <CampTents />
        <PerimeterTrees />
      </Suspense>
      <group position={[0, 0, FENCE_R]} >
        {[-2.7, 2.7].map((x) => (
          <mesh key={x} position={[x, 1.25, 0]} castShadow>
            <boxGeometry args={[0.22, 2.5, 0.22]} />
            <meshStandardMaterial color="#f5f5f4" />
          </mesh>
        ))}
        <mesh position={[0, 2.35, 0]}>
          <boxGeometry args={[5.6, 0.08, 0.08]} />
          <meshStandardMaterial color="#e7e5e4" />
        </mesh>
      </group>

      <Suspense fallback={null}>
        <PoleCircuitField
          litBySection={SECTIONS.map((section) => {
            const state = sections[section.id];
            return protection && (state === 'interrupted' || state === 'breached');
          })}
        />
      </Suspense>

      {SECTIONS.map((section) => {
        const state = sections[section.id];
        const alarm = state === 'interrupted' || state === 'breached';
        const mid = sectionMid(section.index);
        const label = onCircle(mid, FENCE_R + 0.2);
        const beamOn = protection && (state === 'secure' || state === 'calibrating' || alarm);
        return (
          <group key={section.id}>
            {protection && alarm ? <SectorGlow index={section.index} /> : null}
            <FenceArc index={section.index} broken={false} beam={beamOn} miss={false} />
            <Html position={[label.x, 2.85, label.z]} center distanceFactor={22}>
              <div
                style={{
                  background: 'rgba(2,6,23,0.82)',
                  color: state === 'secure' ? '#86efac' : state === 'breached' || state === 'interrupted' ? '#fecaca' : '#fdba74',
                  border: '1px solid rgba(255,255,255,0.2)',
                  borderRadius: 8,
                  padding: '2px 8px',
                  fontSize: 12,
                  fontWeight: 800,
                  whiteSpace: 'nowrap',
                }}
              >
                {section.id} · {sectionLabel(state)}
              </div>
            </Html>
          </group>
        );
      })}

      <group ref={patrol}>
        <PatrolCruiser world={world} />
        <PatrolLights active={world.patrolLights} />
      </group>
      <group ref={intruder} visible={world.showIntruder}>
        <RealisticIntruderCharacter active={world.showIntruder} alarmActive={world.fleeing} hold={world.intruderHold} floorY={0} />
      </group>
      <group ref={worker}>
        <WalkWorker active={world.showWorker && !world.workerHands} />
        <HandWorker active={world.showWorker && world.workerHands} />
      </group>
      {(world.showBranch || revealed === 'branch') && !world.causeCleared ? (
        <FallenTree angle={world.branchAngle || sectionMid(SECTIONS.find((section) => section.id === activeId)?.index ?? 0)} leaving={world.branchLeave} onFell={onBranchFell} onLeft={onBranchLeft} />
      ) : null}
      <PatrolDog world={world} />
      <Html position={[HOUSE_INSIDE[0], 5.2, HOUSE_INSIDE[1]]} center distanceFactor={18}>
        <div style={{ background: 'rgba(2,6,23,0.82)', color: '#e2e8f0', borderRadius: 8, padding: '2px 8px', fontSize: 12, fontWeight: 800 }}>
          Communication room
        </div>
      </Html>
      <Fitted
        url={CABIN_URL}
        size={2.3}
        position={[0, ACTOR_SURFACE_Y, -2.7]}
        rotation={[0, 0, 0]}
      />
      <mesh position={[HOUSE_INSIDE[0] - 1.2, 1.35, HOUSE_INSIDE[1]]} rotation={[0, 0, world.cableCut ? 0.9 : 0.08]}>
        <cylinderGeometry args={[0.035, 0.035, 0.9, 8]} />
        <meshStandardMaterial color={world.cableCut ? '#ef4444' : '#334155'} />
      </mesh>
    </group>
  );
}

type OrbitApi = {
  target: THREE.Vector3;
  update: () => void;
  minDistance: number;
  maxDistance: number;
  minPolarAngle: number;
  maxPolarAngle: number;
};

type CamPreset = {
  position: [number, number, number];
  target: [number, number, number];
  fov: number;
  minDistance: number;
  maxDistance: number;
};

function cameraPreset(view: ViewId, focus: { x: number; z: number }, demo: boolean): CamPreset {
  if (demo) {
    return {
      position: [3.4, 3.8, FENCE_R + 6],
      target: [0.2, 1.2, FENCE_R - 12],
      fov: 46,
      minDistance: 3,
      maxDistance: 19,
    };
  }
  if (view === 'perimeter') {
    return { position: [14, 9, 18], target: [0, 1.2, 3], fov: 46, minDistance: 4, maxDistance: 22 };
  }
  if (view === 'device') {
    const angle = devicePoleAngle();
    const pole = onCircle(angle);
    const target = poleCircuitWorld(angle);
    const eye = new THREE.Vector3(0.38, 0.22, 0.2).applyAxisAngle(new THREE.Vector3(0, 1, 0), -angle);
    return {
      position: [pole.x + eye.x, target.y + eye.y, pole.z + eye.z],
      target: [target.x, target.y, target.z],
      fov: 20,
      minDistance: 0.12,
      maxDistance: 1.8,
    };
  }
  if (view === 'patrol') {
    const target: [number, number, number] = [focus.x, 1.3, focus.z];
    const position: [number, number, number] = [focus.x * 0.58, 6.2, focus.z * 0.58];
    const reach = Math.hypot(position[0] - target[0], position[1] - target[1], position[2] - target[2]);
    return {
      position,
      target,
      fov: 42,
      minDistance: 4,
      maxDistance: Math.max(14, reach + 0.6),
    };
  }
  if (view === 'room') {
    return { position: [0.85, 1.8, 0.2], target: [0, 1.15, -2.7], fov: 42, minDistance: 1.4, maxDistance: 7 };
  }
  // Closer full view of the compound and the gate road.
  return { position: [5, 3.4, 24], target: [0.2, 1.2, 14], fov: 46, minDistance: 3, maxDistance: 12 };
}

function applyCameraPreset(camera: THREE.Camera, controls: OrbitApi | null, preset: CamPreset) {
  camera.position.set(...preset.position);
  if (camera instanceof THREE.PerspectiveCamera) {
    camera.fov = preset.fov;
    camera.updateProjectionMatrix();
  }
  camera.lookAt(...preset.target);
  if (!controls) return;
  controls.minPolarAngle = 0.12;
  controls.maxPolarAngle = Math.PI / 2 - 0.02;
  controls.minDistance = preset.minDistance;
  controls.maxDistance = preset.maxDistance;
  controls.target.set(...preset.target);
  if (controls.target.y < 0.4) controls.target.y = 0.4;
  controls.update();
}

function CameraRig({
  view,
  focus,
  snap,
  demo,
}: {
  view: ViewId;
  focus: { x: number; z: number };
  snap: number;
  demo: boolean;
}) {
  const controlsRef = useRef<OrbitApi | null>(null);
  const { camera } = useThree();
  const preset = useMemo(
    () => cameraPreset(view, focus, demo),
    [view, focus.x, focus.z, snap, demo],
  );
  const presetKey = `${view}:${demo ? 'demo' : 'live'}:${snap}:${focus.x.toFixed(2)}:${focus.z.toFixed(2)}`;

  useLayoutEffect(() => {
    applyCameraPreset(camera, controlsRef.current, preset);
  }, [camera, preset]);

  return (
    <OrbitControls
      key={presetKey}
      ref={(node) => {
        controlsRef.current = node as unknown as OrbitApi | null;
      }}
      makeDefault
      enablePan
      enableZoom
      enableRotate
      enableDamping
      dampingFactor={0.08}
      target={preset.target}
      minDistance={preset.minDistance}
      maxDistance={preset.maxDistance}
      minPolarAngle={0.12}
      maxPolarAngle={Math.PI / 2 - 0.02}
    />
  );
}

function ToolButton({
  label,
  hint,
  disabled,
  onClick,
  tone = 'neutral',
}: {
  label: string;
  hint?: string;
  disabled?: boolean;
  onClick: () => void;
  tone?: 'neutral' | 'go' | 'warn' | 'danger';
}) {
  const color = tone === 'go' ? '#86efac' : tone === 'warn' ? '#fdba74' : tone === 'danger' ? '#fecaca' : '#e2e8f0';
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => {
        playSimulationToolClick();
        onClick();
      }}
      className="rounded-xl px-2.5 py-2 text-left text-[11px] font-bold disabled:cursor-not-allowed disabled:opacity-40"
      style={{ background: 'rgba(15,23,42,0.72)', color, border: '1px solid rgba(255,255,255,0.08)' }}
    >
      {label}
      {hint ? <span className="mt-0.5 block text-[9px] font-semibold opacity-70">{hint}</span> : null}
    </button>
  );
}

function PatrolFollow({ active, world }: { active: boolean; world: World }) {
  const { camera, controls } = useThree();
  useFrame(() => {
    if (!active) return;
    const yaw = world.patrolYaw;
    const aheadX = Math.cos(yaw);
    const aheadZ = -Math.sin(yaw);
    const lookX = world.patrolX + aheadX * 4;
    const lookZ = world.patrolZ + aheadZ * 4;
    camera.position.set(world.patrolX - aheadX * 10, 3.6, world.patrolZ - aheadZ * 10);
    const orbit = controls as OrbitApi | null;
    orbit?.target.set(lookX, 1.1, lookZ);
    camera.lookAt(lookX, 1.1, lookZ);
  });
  return null;
}

export function DefenseArena({
  accent,
  onMissionComplete,
}: {
  accent: string;
  onMissionComplete?: () => void;
}) {
  const world = useRef<World>({
    patrolX: PATROL_HOME.x,
    patrolZ: PATROL_HOME.z,
    patrolYaw: PATROL_NOSE_IN,
    patrolTravel: 0,
    showPatrol: false,
    intruderX: 0.35,
    intruderZ: FENCE_R + 1.6,
    intruderYaw: Math.PI,
    showIntruder: false,
    cableCut: false,
    roomDoor: false,
    intruderHold: false,
    showWorker: false,
    workerX: 0,
    workerZ: 0,
    workerYaw: 0,
    workerHands: false,
    showDog: false,
    dogX: 0,
    dogZ: 0,
    dogYaw: 0,
    causeCleared: false,
    showBranch: false,
    branchAngle: sectionMid(0),
    branchLeave: false,
    fleeing: false,
    patrolLights: false,
  }).current;
  const pathRef = useRef<{ points: [number, number][]; index: number } | null>(null);
  const intruderPathRef = useRef<{ points: [number, number][]; index: number } | null>(null);
  const workerPathRef = useRef<{ points: [number, number][]; index: number } | null>(null);
  const dogPathRef = useRef<{ points: [number, number][]; index: number } | null>(null);
  const arriveRef = useRef<() => void>(() => {});
  const intruderArriveRef = useRef<() => void>(() => {});
  const dogArriveRef = useRef<() => void>(() => {});
  const branchFellRef = useRef<() => void>(() => {});
  const branchLeftRef = useRef<() => void>(() => {});
  const incidentSlot = useRef(0);
  const crossed = useRef(false);
  const exitStarted = useRef(false);
  const patrolToken = useRef('');
  const breachToken = useRef('');
  const missionRef = useRef<Mission>(startMission(createMission()));

  const [programReady, setProgramReady] = useState(false);
  const [crewTick, setCrewTick] = useState(0);
  const bumpCrew = useRef(() => {});
  bumpCrew.current = () => setCrewTick((tick) => tick + 1);
  const [mission, setMission] = useState<Mission>(() => startMission(createMission()));
  const [view, setViewState] = useState<ViewId>('control');
  const [camSnap, setCamSnap] = useState(0);
  const [oops, setOops] = useState(false);
  const [incidentBusy, setIncidentBusy] = useState(false);
  const [watchIndex, setWatchIndex] = useState<number | null>(null);
  missionRef.current = mission;
  const setView = (next: ViewId) => {
    setViewState(next);
    setCamSnap((n) => n + 1);
  };

  useEffect(() => {
    useDiyGltf.preload(resolveModelUrl(DOG_URL));
    useDiyCharacter.preload(resolveModelUrl(PICK_URL));
    useDiyGltf.preload(resolveModelUrl(WALK_URL));
    const id = window.setInterval(() => setProgramReady(defenseProgramReady()), 700);
    setProgramReady(defenseProgramReady());
    return () => window.clearInterval(id);
  }, []);

  const alertOn =
    mission.phase === 'ALERT_ACTIVE' ||
    mission.phase === 'PATROL_DISPATCHED' ||
    (mission.phase === 'INVESTIGATING' && !mission.awaitingContinue);

  useEffect(() => {
    if (!alertOn) return;
    beep(true);
    const id = window.setInterval(() => beep(true), 700);
    return () => window.clearInterval(id);
  }, [alertOn, mission.activeId]);

  useEffect(() => {
    if (mission.phase !== 'ALERT_ACTIVE') return;
    const id = window.setInterval(() => {
      setMission((prev) => tickAlert(prev));
    }, 1000);
    return () => window.clearInterval(id);
  }, [mission.phase, mission.activeId, mission.stats.detected]);

  useEffect(() => {
    if (mission.phase !== 'CALIBRATING') return;
    const id = window.setTimeout(() => {
      setMission((prev) => finishCalibration(prev));
      setView('control');
    }, 1800);
    return () => window.clearTimeout(id);
  }, [mission.phase]);

  useEffect(() => {
    if (mission.phase !== 'ALERT_ACTIVE') return;
    world.showWorker = false;
    world.workerHands = false;
    workerPathRef.current = null;
    pathRef.current = null;
    world.patrolX = PATROL_HOME.x;
    world.patrolZ = PATROL_HOME.z;
    world.patrolYaw = PATROL_NOSE_IN;
    world.showPatrol = false;
    world.patrolLights = false;
  }, [mission.phase, mission.activeId, mission.stats.detected, world]);

  useEffect(() => {
    if (mission.phase !== 'PATROL_DISPATCHED' || !mission.activeId) return;
    const token = `${mission.activeId}:${mission.stats.responses}`;
    if (patrolToken.current === token) return;
    patrolToken.current = token;
    world.showPatrol = true;
    world.patrolLights = true;
    bumpCrew.current();
    const section = SECTIONS.find((item) => item.id === mission.activeId)!;
    pathRef.current = { points: patrolRoute(section.index), index: 0 };
    setView('patrol');
    arriveRef.current = () => {
      setMission((prev) => {
        const next = patrolArrived(prev);
        if (next.phase !== 'INVESTIGATING') return next;
        const response = sectionPoint(section.index, FENCE_R - 2.2);
        const dx = response.x - world.patrolX;
        const dz = response.z - world.patrolZ;
        const span = Math.hypot(dx, dz) || 1;
        const dirX = dx / span;
        const dirZ = dz / span;
        const door: [number, number] = [world.patrolX + dirX * 1.7, world.patrolZ + dirZ * 1.7];
        const stand: [number, number] = [door[0] + dirX * 1.2, door[1] + dirZ * 1.2];
        world.showWorker = true;
        world.workerHands = false;
        world.workerX = door[0];
        world.workerZ = door[1];
        world.workerYaw = Math.atan2(dirX, dirZ);
        exitStarted.current = false;
        workerPathRef.current = {
          points: workerRoute(section.index, door, stand),
          index: 0,
        };
        return next;
      });
      setView('patrol');
    };
  }, [mission.phase, mission.activeId, mission.stats.responses, world]);

  useEffect(() => {
    if (mission.phase !== 'BREACH') return;
    const token = `breach:${mission.activeId}:${mission.stats.breaches}`;
    if (breachToken.current === token) return;
    breachToken.current = token;
    setOops(true);
  }, [mission.phase, mission.activeId, mission.stats.breaches]);

  function parkPatrol() {
    pathRef.current = null;
    workerPathRef.current = null;
    dogPathRef.current = null;
    world.showWorker = false;
    world.workerHands = false;
    world.showDog = false;
    world.showBranch = false;
    world.branchLeave = false;
    world.fleeing = false;
    world.causeCleared = false;
    world.patrolX = PATROL_HOME.x;
    world.patrolZ = PATROL_HOME.z;
    world.patrolYaw = PATROL_NOSE_IN;
    world.showPatrol = false;
    world.patrolLights = false;
  }

  function crossBeam(section: SectionId, cause: Cause) {
    if (crossed.current || missionRef.current.phase !== 'MONITORING') return;
    crossed.current = true;
    setMission((prev) => armEvent(prev, section, cause) ?? prev);
    setView('patrol');
  }

  function finishClear() {
    world.causeCleared = true;
    world.showDog = false;
    world.showIntruder = false;
    world.showBranch = false;
    world.branchLeave = false;
    world.fleeing = false;
    intruderPathRef.current = null;
    dogPathRef.current = null;
    setMission((prev) => {
      let next = prev;
      if (next.phase !== 'INVESTIGATING') return next;
      if (next.cause === 'intruder' && !next.contained) next = chooseAction(next, 'secure') ?? next;
      const action: 'branch' | 'animal' | 'repair' =
        next.cause === 'branch' ? 'branch' : next.cause === 'animal' ? 'animal' : 'repair';
      next = chooseAction(next, action) ?? next;
      if (next.awaitingContinue) next = continueWatch(next) ?? next;
      return next;
    });
    parkPatrol();
    setIncidentBusy(false);
    setWatchIndex(null);
    setView('control');
  }

  function beginExit() {
    if (exitStarted.current) return;
    const current = missionRef.current;
    if (!current.activeId || !current.cause || current.phase !== 'INVESTIGATING') return;
    exitStarted.current = true;
    const section = SECTIONS.find((item) => item.id === current.activeId)!;
    const outside = sectionPoint(section.index, FENCE_R + 8);
    if (current.cause === 'animal') {
      world.fleeing = true;
      dogPathRef.current = { points: [[outside.x, outside.z]], index: 0 };
      dogArriveRef.current = () => finishClear();
      bumpCrew.current();
      return;
    }
    if (current.cause === 'intruder') {
      world.fleeing = true;
      world.intruderYaw = Math.atan2(outside.x - world.intruderX, outside.z - world.intruderZ);
      intruderPathRef.current = { points: [[outside.x, outside.z]], index: 0 };
      intruderArriveRef.current = () => finishClear();
      bumpCrew.current();
      return;
    }
    world.branchLeave = true;
    branchLeftRef.current = () => finishClear();
    bumpCrew.current();
  }

  function startIncident(cause: Cause) {
    if (missionRef.current.phase !== 'MONITORING' || incidentBusy) return;
    setIncidentBusy(true);
    const index = incidentSlot.current % SECTIONS.length;
    incidentSlot.current += 1;
    const section = SECTIONS[index]!;
    setWatchIndex(index);
    const outside = sectionPoint(index, FENCE_R + 5.5);
    const inside = sectionPoint(index, FENCE_R - 2.4);
    const yaw = Math.atan2(inside.x - outside.x, inside.z - outside.z);
    crossed.current = false;
    exitStarted.current = false;
    world.causeCleared = false;
    world.branchLeave = false;
    world.fleeing = false;
    world.showWorker = false;
    world.workerHands = false;
    world.cableCut = false;
    world.showIntruder = false;
    world.intruderHold = false;
    intruderPathRef.current = null;
    if (cause === 'branch') {
      world.showBranch = true;
      world.branchAngle = sectionMid(index);
      world.showDog = false;
      branchFellRef.current = () => crossBeam(section.id, 'branch');
    } else if (cause === 'animal') {
      world.showBranch = false;
      world.showDog = true;
      world.dogX = outside.x;
      world.dogZ = outside.z;
      world.dogYaw = yaw;
      dogPathRef.current = { points: [[inside.x, inside.z]], index: 0 };
      dogArriveRef.current = () => crossBeam(section.id, 'animal');
    } else {
      world.showBranch = false;
      world.showDog = false;
      world.showIntruder = true;
      world.intruderX = outside.x;
      world.intruderZ = outside.z;
      world.intruderYaw = yaw;
      intruderPathRef.current = { points: [[inside.x, inside.z]], index: 0 };
      intruderArriveRef.current = () => crossBeam(section.id, 'intruder');
    }
    bumpCrew.current();
    setView('patrol');
  }

  function dismissOops() {
    setOops(false);
    world.showIntruder = false;
    world.showDog = false;
    world.showBranch = false;
    world.causeCleared = true;
    intruderPathRef.current = null;
    dogPathRef.current = null;
    parkPatrol();
    setMission((prev) => continueWatch(markBreachContinueReady(prev)) ?? prev);
    setIncidentBusy(false);
    setWatchIndex(null);
    setView('control');
  }

  function onOff() {
    const next = beginDemo(missionRef.current);
    if (!next) return;
    world.cableCut = false;
    world.roomDoor = false;
    world.intruderHold = false;
    world.showIntruder = true;
    world.intruderX = 0.35;
    world.intruderZ = FENCE_R + 1.8;
    world.intruderYaw = Math.PI;
    intruderPathRef.current = {
      points: [
        [0.35, FENCE_R - 2.2],
        [0.2, 8],
        HOUSE_DOOR,
      ],
      index: 0,
    };
    intruderArriveRef.current = () => {
      world.roomDoor = true;
      bumpCrew.current();
      setView('perimeter');
      window.setTimeout(() => {
        if (!missionRef.current.demoPlaying) return;
        intruderPathRef.current = {
          points: [
            [0.15, ROOM_FRONT_Z - 0.35],
            HOUSE_INSIDE,
          ],
          index: 0,
        };
        intruderArriveRef.current = () => {
          world.cableCut = true;
          world.intruderHold = true;
          intruderPathRef.current = null;
          bumpCrew.current();
          setMission((prev) => finishDemo(prev));
        };
      }, 900);
    };
    setMission(next);
    setView('perimeter');
  }

  function onOn() {
    if (!programReady) return;
    const next = beginCalibration(missionRef.current);
    if (!next) return;
    world.showIntruder = false;
    world.cableCut = false;
    world.roomDoor = false;
    world.intruderHold = false;
    intruderPathRef.current = null;
    parkPatrol();
    setMission(next);
    setView('device');
  }

  function onDispatch() {
    setMission((prev) => dispatchPatrol(prev) ?? prev);
  }

  function onContinue() {
    setMission((prev) => {
      const next = continueWatch(prev);
      if (!next) return prev;
      world.showIntruder = false;
      world.cableCut = false;
      intruderPathRef.current = null;
      parkPatrol();
      queueMicrotask(() => setView('control'));
      return next;
    });
  }

  function onEnd() {
    setMission((prev) => {
      const next = endShift(prev);
      if (!next) return prev;
      pathRef.current = null;
      intruderPathRef.current = null;
      return next;
    });
  }

  function onRestart() {
    patrolToken.current = '';
    breachToken.current = '';
    pathRef.current = null;
    intruderPathRef.current = null;
    world.showIntruder = false;
    world.cableCut = false;
    world.roomDoor = false;
    world.intruderHold = false;
    parkPatrol();
    setMission(startMission(createMission()));
    setView('control');
  }

  const score = missionScore(mission.stats);
  void crewTick;
  const focusSection = SECTIONS.find((section) => section.id === mission.activeId);
  const focus = sectionPoint(watchIndex ?? focusSection?.index ?? 0);
  const status =
    mission.phase === 'MISSION_COMPLETE'
      ? 'Shift complete'
      : mission.demoPlaying
        ? 'Demonstration Mode'
        : mission.phase === 'ALERT_ACTIVE'
          ? `Alert ${mission.secondsLeft}s`
          : mission.phase.split('_').join(' ');

  return (
    <div className="relative flex h-full min-h-0 flex-1 flex-col overflow-hidden bg-[#07111a] text-white md:flex-row">
      <aside className="flex max-h-[42vh] w-full shrink-0 flex-col gap-1.5 overflow-y-auto border-b border-white/10 bg-slate-950/85 p-2 md:max-h-none md:w-56 md:border-b-0 md:border-r">
        <p className="m-0 px-1 text-[10px] font-black uppercase tracking-widest" style={{ color: accent }}>
          Simulation Tools
        </p>
        <ToolButton label="Control Centre View" hint="Look inside the smoke room" onClick={() => setView('room')} />
        <ToolButton label="Perimeter View" hint="All four fence sections" onClick={() => setView('perimeter')} />
        <ToolButton label="Device View" hint="Wired laser circuits on the beams" onClick={() => setView('device')} />

        <p className="m-0 mt-1 px-1 text-[9px] font-black uppercase tracking-widest text-sky-300">Protection</p>
        <ToolButton
          label="Laser Protection OFF"
          hint="Demonstration — no score"
          tone="danger"
          disabled={mission.phase !== 'PROTECTION_OFF' || mission.demoPlaying || mission.scoredStarted}
          onClick={onOff}
        />
        <ToolButton
          label="Laser Protection ON"
          hint={programReady ? 'Calibrate all four sections' : 'Finish the block program first'}
          tone="go"
          disabled={!programReady || mission.phase !== 'PROTECTION_OFF' || mission.demoPlaying}
          onClick={onOn}
        />
        <ToolButton
          label="Dispatch Patrol"
          hint={mission.phase === 'ALERT_ACTIVE' ? `${mission.secondsLeft}s left` : 'Available during an alarm'}
          tone="warn"
          disabled={!canDispatch(mission)}
          onClick={onDispatch}
        />

        <p className="m-0 mt-1 px-1 text-[9px] font-black uppercase tracking-widest text-emerald-300">Response</p>
        <ToolButton
          label="Remove Fallen Branch"
          hint="A branch falls across a laser"
          disabled={mission.phase !== 'MONITORING' || incidentBusy}
          onClick={() => startIncident('branch')}
        />
        <ToolButton
          label="Clear Animal Safely"
          hint="The dog crosses a laser"
          disabled={mission.phase !== 'MONITORING' || incidentBusy}
          onClick={() => startIncident('animal')}
        />
        <ToolButton
          label="Secure the Area"
          hint="An unauthorised person crosses a laser"
          disabled={mission.phase !== 'MONITORING' || incidentBusy}
          onClick={() => startIncident('intruder')}
        />
        <ToolButton label="Continue Security Watch" tone="go" disabled={!canContinue(mission)} onClick={onContinue} />
        <ToolButton label="End Security Shift" tone="warn" disabled={!canEndShift(mission)} onClick={onEnd} />

        <div className="mt-1 space-y-1 rounded-lg border border-white/10 bg-slate-900/80 p-2 text-[10px]">
          {SECTIONS.map((section) => {
            const state = mission.sections[section.id];
            const color = state === 'secure' ? '#86efac' : state === 'interrupted' ? '#fdba74' : state === 'breached' ? '#fecaca' : '#cbd5e1';
            return (
              <div key={section.id} className="flex justify-between gap-2 font-bold">
                <span>{section.id}</span>
                <span style={{ color }}>{sectionLabel(state)}</span>
              </div>
            );
          })}
          <p className="m-0 pt-1 font-semibold text-slate-300">Score {score}</p>
          {mission.phase === 'ALERT_ACTIVE' ? <p className="m-0 font-black text-amber-200">Countdown {mission.secondsLeft}s</p> : null}
          {mission.demoPlaying || mission.stats.demoDisruptions > 0 ? (
            <p className="m-0 font-semibold text-sky-200">Demonstration disruptions {mission.stats.demoDisruptions}</p>
          ) : null}
        </div>
        {!programReady ? (
          <p className="m-0 text-[10px] leading-snug text-amber-200">Finish the block program before Laser Protection ON.</p>
        ) : null}
      </aside>

      <div className="relative min-h-0 flex-1">
        <SimulationCameraHint />
        <div className="pointer-events-none absolute inset-x-0 top-3 z-20 flex justify-center px-3">
          <div className="flex max-w-3xl flex-col items-center gap-1">
            <div className="flex flex-wrap items-center justify-center gap-2 rounded-full border border-white/10 bg-slate-950/90 px-3 py-1 text-[10px] font-black uppercase tracking-wide text-slate-200">
              <span>Defence Protection</span>
              <span className="text-emerald-300">Score {score}</span>
              <span className="text-amber-200">{status}</span>
            </div>
            <div className="max-w-xl rounded-2xl border border-sky-400/30 bg-slate-950/90 px-4 py-2 text-center text-xs font-semibold text-slate-100">
              {mission.banner}
              <span className="mt-1 block text-[10px] font-semibold text-sky-200">{mission.edibot}</span>
            </div>
          </div>
        </div>
        <DiyCanvas
          shadows
          camera={{ position: [5, 3.4, 24], fov: 46, near: 0.1, far: 200 }}
          style={{ width: '100%', height: '100%', background: '#1a2744' }}
        >
          <color attach="background" args={['#8fb7d6']} />
          <hemisphereLight args={['#dbeafe', '#3f6212', 0.7]} />
          <ambientLight intensity={0.35} />
          <directionalLight position={[18, 24, 10]} intensity={1.05} castShadow />
          <Suspense fallback={null}>
            <Station
              protection={mission.protection}
              sections={mission.sections}
              revealed={mission.revealed ? mission.cause : null}
              activeId={mission.activeId}
              world={world}
              revealRoom={view === 'room'}
              onBranchFell={() => branchFellRef.current()}
              onBranchLeft={() => branchLeftRef.current()}
            />
          </Suspense>
          <PatrolDriver world={world} pathRef={pathRef} onArrive={() => arriveRef.current()} />
          <IntruderDriver world={world} pathRef={intruderPathRef} onArrive={() => intruderArriveRef.current()} />
          <CrewDriver
            world={world}
            pathRef={workerPathRef}
            read={(actor) => [actor.workerX, actor.workerZ]}
            write={(actor, x, z, yaw) => {
              actor.workerX = x;
              actor.workerZ = z;
              if (yaw != null) actor.workerYaw = yaw;
            }}
            speed={WORKER_WALK_SPEED}
            onArrive={() => {
              world.workerHands = true;
              bumpCrew.current();
              window.setTimeout(() => beginExit(), 1500);
            }}
          />
          <CrewDriver
            world={world}
            pathRef={dogPathRef}
            read={(actor) => [actor.dogX, actor.dogZ]}
            write={(actor, x, z, yaw) => {
              actor.dogX = x;
              actor.dogZ = z;
              if (yaw != null) actor.dogYaw = yaw;
            }}
            speed={world.fleeing ? 2.2 : 1.05}
            onArrive={() => dogArriveRef.current()}
          />
          <PatrolFollow active={view === 'patrol' && mission.phase === 'PATROL_DISPATCHED'} world={world} />
          <CameraRig view={view} focus={focus} snap={camSnap} demo={mission.demoPlaying} />
        </DiyCanvas>
        <DiyModelsLoadingCover visible={false} />
        {oops ? (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/78 p-4">
            <div className="w-full max-w-sm rounded-2xl border border-rose-400/40 bg-slate-950 px-5 py-4 text-center">
              <p className="m-0 text-base font-black text-white">Oops — not taken any action</p>
              <p className="mt-2 text-xs leading-relaxed text-slate-300">
                The beam stayed interrupted for 10 seconds and no patrol was dispatched.
              </p>
              <button
                type="button"
                onClick={dismissOops}
                className="mt-4 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-black text-slate-950"
              >
                Continue
              </button>
            </div>
          </div>
        ) : null}
        {mission.phase === 'MISSION_COMPLETE' ? (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/75 p-4">
            <div className="w-full max-w-sm rounded-2xl border border-emerald-400/40 bg-slate-950 px-5 py-4 text-sm">
              <p className="m-0 text-sm font-black uppercase tracking-wide text-emerald-300">Security shift result</p>
              <ul className="mt-3 space-y-1.5 text-xs font-semibold text-slate-200">
                <ResultRow label="Alerts Detected" value={mission.stats.detected} />
                <ResultRow label="Alerts Resolved" value={mission.stats.resolved} />
                <ResultRow label="Responses" value={mission.stats.responses} />
                <ResultRow label="Security Breaches" value={mission.stats.breaches} />
                <ResultRow label="Unauthorised Entries Prevented" value={mission.stats.prevented} />
                <ResultRow label="Equipment Disruptions" value={mission.stats.disruptions} />
                <ResultRow label="Demonstration Disruptions" value={mission.stats.demoDisruptions} />
                <ResultRow label="Incorrect Responses" value={mission.stats.incorrect} />
                <ResultRow label="Mission Score" value={score} />
              </ul>
              <button
                type="button"
                onClick={onRestart}
                className="mt-4 rounded-xl border border-white/15 px-4 py-2 text-xs font-black text-white"
              >
                Restart Mission
              </button>
            </div>
          </div>
        ) : null}
        {mission.phase === 'MISSION_COMPLETE' && onMissionComplete ? <MissionCompleteButton onClick={onMissionComplete} /> : null}
      </div>
    </div>
  );
}

function ResultRow({ label, value }: { label: string; value: number }) {
  return (
    <li className="flex justify-between gap-4">
      <span>{label}</span>
      <span className="tabular-nums text-white">{value}</span>
    </li>
  );
}

function CrewDriver({
  world,
  pathRef,
  read,
  write,
  speed,
  onArrive,
}: {
  world: World;
  pathRef: MutableRefObject<{ points: [number, number][]; index: number } | null>;
  read: (world: World) => [number, number];
  write: (world: World, x: number, z: number, yaw: number | null) => void;
  speed: number;
  onArrive: () => void;
}) {
  useFrame((_, dt) => {
    const path = pathRef.current;
    if (!path) return;
    const dest = path.points[path.index];
    if (!dest) {
      pathRef.current = null;
      onArrive();
      return;
    }
    const [x, z] = read(world);
    const dx = dest[0] - x;
    const dz = dest[1] - z;
    const dist = Math.hypot(dx, dz);
    const yaw = dist > 0.05 ? Math.atan2(dx, dz) : null;
    const step = speed * dt;
    if (dist <= step || dist < 0.08) {
      write(world, dest[0], dest[1], yaw);
      path.index += 1;
      if (path.index >= path.points.length) {
        pathRef.current = null;
        onArrive();
      }
    } else {
      write(world, x + (dx / dist) * step, z + (dz / dist) * step, yaw);
    }
  });
  return null;
}

function IntruderDriver({
  world,
  pathRef,
  onArrive,
}: {
  world: World;
  pathRef: MutableRefObject<{ points: [number, number][]; index: number } | null>;
  onArrive: () => void;
}) {
  useFrame((_, dt) => {
    const path = pathRef.current;
    if (!path || !world.showIntruder) return;
    const dest = path.points[path.index];
    if (!dest) {
      pathRef.current = null;
      onArrive();
      return;
    }
    const dx = dest[0] - world.intruderX;
    const dz = dest[1] - world.intruderZ;
    const dist = Math.hypot(dx, dz);
    if (dist > 0.05) world.intruderYaw = Math.atan2(dx, dz);
    const step = (world.fleeing ? 2.6 : WORKER_WALK_SPEED) * dt;
    if (dist <= step) {
      world.intruderX = dest[0];
      world.intruderZ = dest[1];
      path.index += 1;
      if (path.index >= path.points.length) {
        pathRef.current = null;
        onArrive();
      }
    } else {
      world.intruderX += (dx / dist) * step;
      world.intruderZ += (dz / dist) * step;
    }
  });
  return null;
}

function PatrolDriver({
  world,
  pathRef,
  onArrive,
}: {
  world: World;
  pathRef: MutableRefObject<{ points: [number, number][]; index: number } | null>;
  onArrive: () => void;
}) {
  const speed = useRef(0);
  useFrame((_, dt) => {
    const path = pathRef.current;
    if (!path) {
      speed.current = 0;
      return;
    }
    const dest = path.points[path.index];
    if (!dest) {
      pathRef.current = null;
      speed.current = 0;
      onArrive();
      return;
    }
    const dx = dest[0] - world.patrolX;
    const dz = dest[1] - world.patrolZ;
    const dist = Math.hypot(dx, dz);
    const look = dist < 4 && path.points[path.index + 1] ? path.points[path.index + 1]! : dest;
    const targetYaw = Math.atan2(-(look[1] - world.patrolZ), look[0] - world.patrolX);
    let turn = Math.atan2(Math.sin(targetYaw - world.patrolYaw), Math.cos(targetYaw - world.patrolYaw));
    const maxTurn = 3.1 * dt;
    if (Math.abs(turn) > maxTurn) turn = Math.sign(turn) * maxTurn;
    world.patrolYaw += turn;

    const last = path.index >= path.points.length - 1;
    const cap = last ? Math.min(14, 2.4 + dist * 2) : 14;
    speed.current = Math.min(cap, speed.current + 22 * dt);
    const step = Math.min(speed.current * dt, dist);
    if (dist <= step || dist < 0.06) {
      world.patrolX = dest[0];
      world.patrolZ = dest[1];
      world.patrolTravel += dist;
      path.index += 1;
      if (path.index >= path.points.length) {
        pathRef.current = null;
        speed.current = 0;
        onArrive();
      }
    } else {
      world.patrolX += (dx / dist) * step;
      world.patrolZ += (dz / dist) * step;
      world.patrolTravel += step;
    }
  });
  return null;
}
