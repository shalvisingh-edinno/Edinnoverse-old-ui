'use client';

import { Suspense, useEffect, useMemo, useRef } from 'react';
import { Html, OrbitControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { IntrusionSky } from '@/features/diy/class-6/projects/intrusion-alert-system/part-c-simulation/IntrusionSky';
import {
  ClassroomGateDoor,
  SchoolStudentActor,
} from '@/features/diy/class-7/projects/secure-access-it/part-c-simulation/SchoolAccessActors';
import { SECURE_ACCESS_MODELS } from '@/features/diy/class-7/projects/secure-access-it/part-c-simulation/secureAccessAssets';
import { RoadsideScenery, type SceneryPlacement } from '@/features/diy/shared/simulation/environment';
import { DeployLedOutput } from '@/features/diy/shared/virtual-deployment-arena/hardware/DeployLedOutput';
import { useDiyCharacter, useDiyGltf } from '@/features/diy/shared/models';
import type { OledMode } from './employeeLoginRuntime';

const ROOM_URL = '/models/intrusion-alert-system/fnaf_sb_east_arcade_security_room.glb?v=cdn-s3-1';
const CARD_MACHINE_URL = '/models/smart-employee-login/sci-fi-card-machine.glb';
const ACCESS_CARD_URL = '/models/smart-employee-login/access-card.glb';
const ARDUINO_URL = '/models/common/arduino-uno.glb';
const OLED_URL = '/models/common/OLED display.glb';
const RFID_MODULE_URL = '/models/common/rfid-reader.glb';
/**
 * Walk clips stay on their own skeletons. Each entering-code clip is the
 * matching person, so the scan gesture can drive those same bones.
 */
const EMPLOYEE_CHARACTERS = [
  {
    walk: '/models/smart-employee-login/employee-b-walk.glb?v=6',
    scan: '/models/smart-employee-login/employee-b-scan.glb?v=6',
  },
  {
    walk: '/models/smart-employee-login/employee-a-walk.glb?v=6',
    scan: '/models/smart-employee-login/employee-a-scan.glb?v=6',
  },
] as const;

/**
 * Front security-booth doorway of the fitted arcade room (the metal frame).
 * Measured from `SecurityDoorFrame`: the +Z leaf faces the hall.
 * Wooden gate fills the opening; the scanner sits on the wall to the
 * employee's left, the same side the password keypad uses.
 */
const DOOR = {
  x: 1.03,
  z: 2.57,
  floorY: 0.18,
  width: 1.16,
  height: 2.06,
} as const;
/** Small wall reader just past the right jamb, outside the gate. */
const SCAN = { x: 1.95, z: 2.69, innerZ: 2.45 } as const;
/** Chest-height RFID reader — about the size of a real wall scanner. */
const SCANNER_HEIGHT = 0.38;

const SECURITY_TREES = {
  stylized: [
    { position: [-14, 0, 18], rotationY: 0.3, size: 5.8 },
    { position: [15, 0, 16], rotationY: -0.5, size: 6.0 },
    { position: [-16, 0, 6], rotationY: 1.0, size: 5.5 },
    { position: [16, 0, 4], rotationY: 0.6, size: 5.7 },
    { position: [-15, 0, -8], rotationY: -0.2, size: 5.6 },
    { position: [15.5, 0, -10], rotationY: 1.2, size: 5.9 },
  ] as const satisfies readonly SceneryPlacement[],
  monstera: [
    { position: [-13, 0, 22], rotationY: 0.5, size: 3.6 },
    { position: [14, 0, 21], rotationY: -0.8, size: 3.8 },
    { position: [-14, 0, -14], rotationY: 1.1, size: 3.5 },
    { position: [14.5, 0, -16], rotationY: 0.2, size: 3.7 },
  ] as const satisfies readonly SceneryPlacement[],
  mango: [
    { position: [-17, 0, 12], rotationY: 0.9, size: 6.8 },
    { position: [17.5, 0, 10], rotationY: -1.1, size: 7.0 },
    { position: [-17, 0, -4], rotationY: 0.4, size: 6.5 },
    { position: [17, 0, -6], rotationY: 1.4, size: 6.7 },
  ] as const satisfies readonly SceneryPlacement[],
  animate: [
    { position: [-14.5, 0, 24], rotationY: 0.35, size: 5.0 },
    { position: [15, 0, 24], rotationY: -0.45, size: 5.2 },
    { position: [-12, 0, -18], rotationY: 0.9, size: 4.8 },
    { position: [12.5, 0, -18], rotationY: -0.7, size: 5.0 },
  ] as const satisfies readonly SceneryPlacement[],
} as const;

const SECURITY_BUILDINGS = [
  { position: [-22, 0, 14], rotationY: Math.PI / 2, size: 14 },
  { position: [-23, 0, 0], rotationY: Math.PI / 2 + 0.06, size: 12 },
  { position: [-22.5, 0, -14], rotationY: Math.PI / 2 - 0.04, size: 15 },
  { position: [22, 0, 12], rotationY: -Math.PI / 2, size: 14 },
  { position: [23, 0, -2], rotationY: -Math.PI / 2 + 0.08, size: 13 },
  { position: [22.5, 0, -16], rotationY: -Math.PI / 2, size: 16 },
] as const satisfies readonly SceneryPlacement[];

export const SPOT = {
  wait: [3.2, 6.2] as [number, number],
  desk: [SCAN.x, SCAN.z + 0.58] as [number, number],
  /** Just outside the opening, centered on the doorway. */
  doorOut: [DOOR.x, DOOR.z + 0.85] as [number, number],
  /** Just inside the opening, centered on the doorway. */
  doorIn: [DOOR.x, DOOR.z - 0.75] as [number, number],
  inside: [DOOR.x, DOOR.z - 1.8] as [number, number],
  logout: [SCAN.x, SCAN.innerZ - 0.58] as [number, number],
  away: [4.6, 6.8] as [number, number],
};

export type WalkPath = { id: number; points: [number, number][] };

export type LoginView = 'login' | 'entrance' | 'overview' | 'inside';

function createGrassAlbedoTexture() {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);
  ctx.fillStyle = '#2f4a28';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 900; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 4 + Math.random() * 16;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(62, 110, 48, 0.55)' : 'rgba(40, 72, 34, 0.5)';
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.7, 0, 0, Math.PI * 2);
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

function createGrassEdgeAlpha() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);
  const fade = ctx.createRadialGradient(size / 2, size / 2, size * 0.22, size / 2, size / 2, size / 2);
  fade.addColorStop(0, '#ffffff');
  fade.addColorStop(0.42, '#ffffff');
  fade.addColorStop(0.68, '#c8c8c8');
  fade.addColorStop(0.86, '#4a4a4a');
  fade.addColorStop(1, '#000000');
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, size, size);
  const map = new THREE.CanvasTexture(canvas);
  map.needsUpdate = true;
  return map;
}

function CampusGround() {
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
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.03, 4]} receiveShadow>
      <circleGeometry args={[72, 96]} />
      <meshStandardMaterial
        map={grassMap}
        alphaMap={edgeAlpha}
        color="#ffffff"
        roughness={0.95}
        metalness={0.02}
        transparent
        depthWrite={false}
      />
    </mesh>
  );
}

function fitUpright(source: THREE.Object3D, target: number, yaw = 0) {
  const root = source.clone(true);
  root.position.set(0, 0, 0);
  root.rotation.set(0, yaw, 0);
  root.scale.set(1, 1, 1);
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  const size = box.getSize(new THREE.Vector3());
  root.scale.setScalar(target / Math.max(size.x, size.y, size.z, 0.01));
  root.updateMatrixWorld(true);
  const fitted = new THREE.Box3().setFromObject(root);
  root.position.x -= (fitted.max.x + fitted.min.x) / 2;
  root.position.z -= (fitted.max.z + fitted.min.z) / 2;
  root.position.y -= fitted.min.y;
  return root;
}

type FrontGate = {
  x: number;
  z: number;
  floorY: number;
  width: number;
  height: number;
  scanX: number;
  scanZ: number;
  innerZ: number;
};

function frontSecurityGate(root: THREE.Object3D): FrontGate | null {
  const found: { mesh: THREE.Mesh | null } = { mesh: null };
  root.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.isMesh && /SecurityDoorFrame/i.test(mesh.name)) found.mesh = mesh;
  });
  const doorFrame = found.mesh;
  if (!doorFrame) return null;
  const position = doorFrame.geometry.getAttribute('position');
  if (!position) return null;
  doorFrame.updateWorldMatrix(true, true);
  const points: THREE.Vector3[] = [];
  const vertex = new THREE.Vector3();
  for (let i = 0; i < position.count; i += 1) {
    vertex.fromBufferAttribute(position as THREE.BufferAttribute, i);
    points.push(vertex.clone().applyMatrix4(doorFrame.matrixWorld));
  }
  const depths = points.map((point) => point.z);
  const split = (Math.min(...depths) + Math.max(...depths)) / 2;
  const front = points.filter((point) => point.z >= split);
  if (front.length < 8) return null;
  const box = new THREE.Box3().setFromPoints(front);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  return {
    x: center.x,
    z: center.z,
    floorY: box.min.y,
    width: size.x * 0.9,
    height: size.y * 0.96,
    scanX: box.max.x + 0.28,
    scanZ: box.max.z + 0.05,
    innerZ: box.min.z - 0.05,
  };
}

function useLabRoom() {
  const { scene } = useDiyGltf(ROOM_URL);
  return useMemo(() => {
    const root = scene.clone(true);
    root.scale.set(1, 1, 1);
    root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(root);
    root.scale.setScalar(20 / Math.max(box.getSize(new THREE.Vector3()).z, 0.01));
    root.updateMatrixWorld(true);
    const fitted = new THREE.Box3().setFromObject(root);
    const center = fitted.getCenter(new THREE.Vector3());
    root.position.x -= center.x;
    root.position.z -= center.z;
    root.position.y -= fitted.min.y;
    root.updateMatrixWorld(true);
    const measured = frontSecurityGate(root);
    const gate: FrontGate = measured ?? {
      x: DOOR.x,
      z: DOOR.z,
      floorY: DOOR.floorY,
      width: DOOR.width,
      height: DOOR.height,
      scanX: SCAN.x,
      scanZ: SCAN.z,
      innerZ: SCAN.innerZ,
    };
    return { root, gate };
  }, [scene]);
}

function LabBuilding({ room }: { room: THREE.Object3D }) {
  return <primitive object={room} />;
}

function LabGate({ open, gate }: { open: boolean; gate: FrontGate }) {
  return (
    <ClassroomGateDoor
      position={[gate.x, gate.floorY, gate.z]}
      rotationY={0}
      open={open}
      width={gate.width}
      height={gate.height}
    />
  );
}

function Wire({ from, to, color }: { from: [number, number, number]; to: [number, number, number]; color: string }) {
  const start = new THREE.Vector3(...from);
  const end = new THREE.Vector3(...to);
  const length = start.distanceTo(end) || 0.001;
  const mid = start.clone().add(end).multiplyScalar(0.5);
  const direction = end.clone().sub(start).normalize();
  const quaternion = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction);
  return (
    <mesh position={mid} quaternion={quaternion}>
      <cylinderGeometry args={[0.003, 0.003, length, 6]} />
      <meshStandardMaterial color={color} roughness={0.4} metalness={0.15} />
    </mesh>
  );
}

function ScanScreen({ oled }: { oled: OledMode }) {
  const lines =
    oled === 'granted'
      ? ['ACCESS', 'GRANTED']
      : oled === 'denied'
        ? ['ACCESS', 'DENIED']
        : oled === 'login'
          ? ['WELCOME', 'LOGIN SUCCESS']
          : oled === 'logout'
            ? ['GOODBYE', 'LOGOUT SUCCESS']
            : ['SMART EMPLOYEE', 'Scan RFID'];
  const color = oled === 'granted' ? '#4ade80' : oled === 'denied' ? '#f87171' : '#e2e8f0';
  return (
    <Html position={[0, 0.008, 0.012]} center transform distanceFactor={0.22} sprite={false}>
      <div style={{ width: 72, color, textAlign: 'center', fontFamily: 'ui-monospace, monospace' }}>
        <div style={{ fontSize: 7, color: '#7dd3fc' }}>{lines[0]}</div>
        <div style={{ fontSize: 8, fontWeight: 800 }}>{lines[1]}</div>
      </div>
    </Html>
  );
}

function AccessBuzzer({ active }: { active: boolean }) {
  const { scene } = useDiyGltf(SECURE_ACCESS_MODELS.buzzer);
  const model = useMemo(() => fitUpright(scene, 0.028, 0), [scene]);
  const ref = useRef<THREE.Group>(null);
  useFrame((state) => {
    if (!ref.current) return;
    const pulse = active ? 1 + Math.sin(state.clock.elapsedTime * 24) * 0.22 : 1;
    ref.current.scale.setScalar(pulse);
  });
  return (
    <group ref={ref} position={[0.055, 0.05, 0.016]}>
      <primitive object={model} />
    </group>
  );
}

function ScanCircuit({
  oled,
  ledOn,
  buzzerOn,
}: {
  oled: OledMode;
  ledOn: boolean;
  buzzerOn: boolean;
}) {
  const board = useDiyGltf(ARDUINO_URL);
  const display = useDiyGltf(OLED_URL);
  const reader = useDiyGltf(RFID_MODULE_URL);
  const arduino = useMemo(() => fitUpright(board.scene, 0.07, Math.PI / 2), [board.scene]);
  const screen = useMemo(() => fitUpright(display.scene, 0.04, 0), [display.scene]);
  const module = useMemo(() => fitUpright(reader.scene, 0.035, 0), [reader.scene]);
  return (
    <group>
      <mesh position={[0, 0.06, -0.006]}>
        <boxGeometry args={[0.16, 0.14, 0.008]} />
        <meshStandardMaterial color="#166534" roughness={0.72} metalness={0.04} />
      </mesh>
      <group position={[-0.04, 0, 0.01]}>
        <primitive object={arduino} />
      </group>
      <group position={[0.04, 0.08, 0.012]}>
        <primitive object={screen} />
        <ScanScreen oled={oled} />
      </group>
      <group position={[0.04, 0.01, 0.012]}>
        <primitive object={module} />
      </group>
      <DeployLedOutput position={[0.0, 0.045, 0.016]} state={ledOn ? 'on' : 'off'} scale={0.12} />
      <AccessBuzzer active={buzzerOn} />
      <Wire from={[-0.015, 0.04, 0.016]} to={[0.025, 0.07, 0.016]} color="#38bdf8" />
      <Wire from={[-0.01, 0.03, 0.016]} to={[0.025, 0.02, 0.016]} color="#f59e0b" />
      <Wire from={[0.0, 0.025, 0.016]} to={[0.012, 0.045, 0.02]} color="#ef4444" />
    </group>
  );
}

function MachineScreen({ oled }: { oled: OledMode }) {
  if (oled !== 'granted' && oled !== 'denied') return null;
  const granted = oled === 'granted';
  return (
    <Html position={[0, 0.04, 0.1]} center transform distanceFactor={0.45} sprite={false}>
      <div
        style={{
          width: 92,
          padding: '4px 6px',
          borderRadius: 4,
          background: '#020617',
          border: `1px solid ${granted ? '#4ade80' : '#f87171'}`,
          color: granted ? '#4ade80' : '#f87171',
          textAlign: 'center',
          fontFamily: 'ui-monospace, monospace',
          fontSize: 9,
          fontWeight: 800,
          letterSpacing: 0.4,
        }}
      >
        ACCESS
        <br />
        {granted ? 'GRANTED' : 'DENIED'}
      </div>
    </Html>
  );
}

function CardMachine({
  gate,
  oled,
  ledOn,
  buzzerOn,
}: {
  gate: FrontGate;
  oled: OledMode;
  ledOn: boolean;
  buzzerOn: boolean;
}) {
  const { scene } = useDiyGltf(CARD_MACHINE_URL);
  const outside = useMemo(() => fitUpright(scene, SCANNER_HEIGHT, Math.PI), [scene]);
  const inside = useMemo(() => fitUpright(scene, SCANNER_HEIGHT, 0), [scene]);
  const mountY = gate.floorY + 0.95;
  const circuitY = gate.floorY + 1.02;
  const circuitX = gate.scanX + 0.22;
  return (
    <>
      <group position={[gate.scanX, mountY, gate.scanZ]}>
        <primitive object={outside} />
        <MachineScreen oled={oled} />
      </group>
      <group position={[gate.scanX, mountY, gate.innerZ]}>
        <primitive object={inside} />
        <MachineScreen oled={oled} />
      </group>
      <group position={[circuitX, circuitY, gate.scanZ]} rotation={[0, 0, 0]}>
        <ScanCircuit oled={oled} ledOn={ledOn} buzzerOn={buzzerOn} />
      </group>
      <group position={[circuitX, circuitY, gate.innerZ]} rotation={[0, Math.PI, 0]}>
        <ScanCircuit oled={oled} ledOn={ledOn} buzzerOn={buzzerOn} />
      </group>
    </>
  );
}

const FINGER_BONE = /thumb|index|middle|ring|pinky|finger|end$/;

function findRightHandBone(root: THREE.Object3D): THREE.Object3D | null {
  const found: { hand: THREE.Object3D | null; forearm: THREE.Object3D | null } = {
    hand: null,
    forearm: null,
  };
  root.traverse((child) => {
    if (found.hand) return;
    const name = child.name.toLowerCase().replace(/mixamorig/g, '').replace(/[^a-z0-9]/g, '');
    if (!name || FINGER_BONE.test(name)) return;
    if (/righthand|handright|handr\d*$|rhand|bip\d*rhand/.test(name) && !/lefthand|lhand/.test(name)) {
      found.hand = child;
      return;
    }
    if (!found.forearm && /rightforearm|forearmr|rforearm|lowerarmr|rightlowerarm/.test(name)) {
      found.forearm = child;
    }
  });
  if (found.hand) return found.hand;
  const wristParent = found.forearm;
  if (!wristParent) return null;
  const wrist = wristParent.children.find((child) => (child as THREE.Bone).isBone);
  return wrist ?? wristParent;
}

function fitAccessCard(source: THREE.Object3D) {
  const root = source.clone(true);
  root.position.set(0, 0, 0);
  root.rotation.set(0, 0, 0);
  root.scale.set(1, 1, 1);
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  const size = box.getSize(new THREE.Vector3());
  root.scale.setScalar(0.09 / Math.max(size.x, size.y, size.z, 0.01));
  root.updateMatrixWorld(true);
  const fitted = new THREE.Box3().setFromObject(root);
  root.position.sub(fitted.getCenter(new THREE.Vector3()));
  root.rotation.set(0.9, 0.2, 1.15);
  return root;
}

function EmployeeWalker({
  employeeIndex,
  travel,
  hold,
  visible,
  faceX,
  faceZ,
  floorY,
  handRaised,
  pushTick,
  onArrive,
}: {
  employeeIndex: number;
  travel: WalkPath | null;
  hold: [number, number];
  visible: boolean;
  faceX: number;
  faceZ: number;
  floorY: number;
  handRaised: boolean;
  pushTick: number;
  onArrive: () => void;
}) {
  const cardSource = useDiyGltf(ACCESS_CARD_URL);
  const card = useMemo(() => fitAccessCard(cardSource.scene), [cardSource.scene]);
  const root = useRef<THREE.Group>(null);
  const cardGroup = useRef<THREE.Group>(null);
  const handRef = useRef<THREE.Object3D | null>(null);
  const handPos = useRef(new THREE.Vector3());
  const handQuat = useRef(new THREE.Quaternion());
  const gripOffset = useRef(new THREE.Vector3(0.03, 0.045, 0.02));
  const gripWorld = useRef(new THREE.Vector3());
  const walkPos = useRef({ x: hold[0], z: hold[1] });
  const progress = useRef(1);
  const segment = useRef(0);
  const done = useRef(true);
  useEffect(() => {
    handRef.current = null;
    walkPos.current = { x: hold[0], z: hold[1] };
  }, [employeeIndex, hold[0], hold[1]]);

  useEffect(() => {
    segment.current = 0;
    progress.current = travel ? 0 : 1;
    done.current = !travel;
    const start = travel?.points[0];
    if (start) walkPos.current = { x: start[0], z: start[1] };
  }, [travel?.id]);

  useFrame((_, delta) => {
    const points = travel?.points;
    if (points && points.length >= 2 && !done.current) {
      const index = Math.min(segment.current, points.length - 2);
      const from = points[index] ?? hold;
      const to = points[index + 1] ?? from;
      const dx = to[0] - from[0];
      const dz = to[1] - from[1];
      const length = Math.hypot(dx, dz) || 0.01;
      progress.current = Math.min(1, progress.current + (1.7 * Math.min(delta, 0.05)) / length);
      const t = progress.current;
      walkPos.current = { x: from[0] + dx * t, z: from[1] + dz * t };
      if (t >= 1) {
        if (index >= points.length - 2) {
          if (!done.current) {
            done.current = true;
            onArrive();
          }
        } else {
          segment.current = index + 1;
          progress.current = 0;
        }
      }
    } else {
      walkPos.current = { x: hold[0], z: hold[1] };
    }

    const held = cardGroup.current;
    const node = root.current;
    if (!held || !node || !visible) return;
    if (!handRef.current) handRef.current = findRightHandBone(node);
    node.updateWorldMatrix(true, true);
    const hand = handRef.current;
    if (hand) {
      hand.getWorldPosition(handPos.current);
      hand.getWorldQuaternion(handQuat.current);
      held.position.copy(handPos.current).add(gripWorld.current.copy(gripOffset.current).applyQuaternion(handQuat.current));
      held.quaternion.copy(handQuat.current);
      return;
    }
    handPos.current.set(walkPos.current.x + 0.16, 1.05, walkPos.current.z + 0.2);
    held.position.copy(handPos.current);
  });

  if (!visible) return null;

  return (
    <group ref={root}>
      <SchoolStudentActor
        key={employeeIndex}
        variant={employeeIndex % 2 === 0 ? 'girl' : 'boy'}
        walkUrl={EMPLOYEE_CHARACTERS[employeeIndex % EMPLOYEE_CHARACTERS.length].walk}
        pushUrl={EMPLOYEE_CHARACTERS[employeeIndex % EMPLOYEE_CHARACTERS.length].scan}
        anim={handRaised ? 'push' : travel ? 'walk' : 'idle'}
        pushStart={2.2}
        footsteps={false}
        x={walkPos.current.x}
        z={walkPos.current.z}
        faceX={faceX}
        faceZ={faceZ}
        floorY={floorY}
        pushTick={pushTick}
        walkPosRef={walkPos}
      />
      <group ref={cardGroup}>
        <primitive object={card} />
      </group>
    </group>
  );
}

function CameraRig({ view, gate }: { view: LoginView; gate: FrontGate }) {
  const { camera } = useThree();
  const locked = view === 'inside';
  const preset =
    view === 'login'
      ? {
          position: [gate.scanX + 0.15, gate.floorY + 1.37, gate.scanZ + 2.15] as [number, number, number],
          target: [gate.scanX, gate.floorY + 0.87, gate.scanZ] as [number, number, number],
        }
      : view === 'entrance'
        ? {
            position: [gate.x + 2.2, gate.floorY + 1.57, gate.z + 3.7] as [number, number, number],
            target: [gate.x, gate.floorY + 0.97, gate.z] as [number, number, number],
          }
        : view === 'inside'
          ? {
              position: [gate.x - 0.2, gate.floorY + 1.55, gate.z - 2.1] as [number, number, number],
              target: [gate.x, gate.floorY + 1.15, gate.z + 0.2] as [number, number, number],
            }
          : {
              position: [gate.x + 11, gate.floorY + 7.8, gate.z + 13] as [number, number, number],
              target: [gate.x, gate.floorY + 1.0, gate.z] as [number, number, number],
            };
  return (
    <OrbitControls
      key={view}
      ref={(node) => {
        if (!node) return;
        const controls = node as unknown as { target: THREE.Vector3; update: () => void };
        camera.position.set(...preset.position);
        controls.target.set(...preset.target);
        controls.update();
      }}
      enablePan={false}
      enableRotate={!locked}
      enableZoom={!locked}
      maxPolarAngle={Math.PI / 2.05}
      minDistance={locked ? 0.2 : 2}
      maxDistance={view === 'overview' ? 48 : locked ? 8 : 18}
    />
  );
}

export function EmployeeLoginScene({
  view,
  oled,
  ledOn,
  buzzerOn,
  employeeIndex,
  travel,
  hold,
  employeeVisible,
  gateOpen,
  handRaised,
  pushTick,
  scanSide,
  onArrive,
}: {
  view: LoginView;
  oled: OledMode;
  ledOn: boolean;
  buzzerOn: boolean;
  employeeIndex: number;
  travel: WalkPath | null;
  hold: [number, number];
  employeeVisible: boolean;
  gateOpen: boolean;
  handRaised: boolean;
  pushTick: number;
  scanSide: 'out' | 'in';
  onArrive: () => void;
}) {
  const { root, gate } = useLabRoom();
  const faceZ = scanSide === 'in' ? gate.innerZ : gate.scanZ;
  return (
    <>
      <color attach="background" args={['#6ec0ea']} />
      <fog attach="fog" args={['#8ec8ee', 22, 58]} />
      <ambientLight intensity={0.85} />
      <directionalLight position={[12, 18, 8]} intensity={1.35} castShadow />
      <IntrusionSky showSun showMoon={false} />
      <CampusGround />
      <RoadsideScenery trees={SECURITY_TREES} buildings={SECURITY_BUILDINGS} />
      <Suspense fallback={null}>
        <LabBuilding room={root} />
        <LabGate open={gateOpen} gate={gate} />
        <CardMachine gate={gate} oled={oled} ledOn={ledOn} buzzerOn={buzzerOn} />
        <EmployeeWalker
          key={employeeIndex}
          employeeIndex={employeeIndex}
          travel={travel}
          hold={hold}
          visible={employeeVisible}
          faceX={gate.scanX}
          faceZ={faceZ}
          floorY={gate.floorY}
          handRaised={handRaised}
          pushTick={pushTick}
          onArrive={onArrive}
        />
      </Suspense>
      <CameraRig view={view} gate={gate} />
    </>
  );
}

useDiyGltf.preload(CARD_MACHINE_URL);
useDiyGltf.preload(ACCESS_CARD_URL);
useDiyGltf.preload(ARDUINO_URL);
useDiyGltf.preload(OLED_URL);
useDiyGltf.preload(RFID_MODULE_URL);
useDiyGltf.preload(SECURE_ACCESS_MODELS.classroomDoor);
useDiyGltf.preload(ROOM_URL);
for (const character of EMPLOYEE_CHARACTERS) {
  useDiyCharacter.preload(character.walk);
  useDiyCharacter.preload(character.scan);
}
