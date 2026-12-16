
'use client';

// ============================================================================
//  Wiring Lab - Class 7: Launch Countdown Simulation
//  Domain: Aerospace Tech
//
//  GLB assets:
//    /models/common/arduino-uno.glb
//    /models/common/7 Segment Display.glb  (used as 4-digit TM1637-style display)
//    /models/common/Servo Motor MG90.glb
//    /models/common/led.glb
//    /models/common/Buzzer.glb
//
//  Circuit - 11 connections (Circuit Assembly table):
//    Display CLK  -> D2      Display DIO -> D3
//    Display VCC  -> 5V      Display GND -> GND
//    LED Anode    -> D8      LED Cathode -> GND
//    Buzzer Data  -> D10     Buzzer GND  -> GND
//    Motor Signal -> D6      Motor VCC   -> 5V
//    Motor GND    -> GND
// ============================================================================

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html, Line } from '@react-three/drei';

import WiringLabShell, {
  AEROSPACE_ASSEMBLY_GRID,
  computeArduinoPinLabelOffsets,
  useWiringLabSession,
  WiringLabStage,
} from '@/features/diy/shared/assembly';
import { ensureProjectModels, resolveModelUrl } from '@/features/diy/shared/models';
import * as THREE from 'three';
import { useDiyGltf } from '@/features/diy/shared/models';

type Vec3 = [number, number, number];

const DISPLAY_MODEL_PATH = '/models/common/7 Segment Display.glb';
const ARDUINO_MODEL_PATH = '/models/common/arduino-uno.glb';
const SERVO_MODEL_PATH = '/models/common/Servo Motor MG90.glb';
const LED_MODEL_PATH = '/models/common/led.glb';
const BUZZER_MODEL_PATH = '/models/common/Buzzer.glb';

const FLOOR_Y = -0.14;
const BOARD_W = 5.2;

// â”€â”€ Connection map â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

const CORRECT_CONNECTIONS: Record<string, string> = {
  'disp-clk':    'D2',
  'disp-dio':    'D3',
  'disp-vcc':    '5V2',
  'disp-gnd':    'GND1',
  'led-anode':   'D8',
  'led-cathode': 'GND2',
  'buzz-pos':    'D10',
  'buzz-neg':    'GND3',
  'motor-signal':'D6',
  'motor-vcc':   '5V',
  'motor-gnd':   'GND4',
};

const TERM_META: Record<string, { label: string; color: string }> = {
  'disp-clk':    { label: 'Display CLK',  color: '#ef5350' },
  'disp-dio':    { label: 'Display DIO',  color: '#ff7043' },
  'disp-vcc':    { label: 'Display VCC',  color: '#ff5252' },
  'disp-gnd':    { label: 'Display GND',  color: '#90a4ae' },
  'led-anode':   { label: 'LED Long+',    color: '#ffd740' },
  'led-cathode': { label: 'LED Short-',   color: '#607d8b' },
  'buzz-pos':    { label: 'Buzzer Data',  color: '#ff9800' },
  'buzz-neg':    { label: 'Buzzer GND',   color: '#78909c' },
  'motor-signal':{ label: 'Motor Signal', color: '#69f0ae' },
  'motor-vcc':   { label: 'Motor VCC',    color: '#ff5252' },
  'motor-gnd':   { label: 'Motor GND',    color: '#b0bec5' },
};

const PIN_META: Record<string, { label: string; color: string }> = {
  'D2':   { label: 'D2',  color: '#ef5350' },
  'D3':   { label: 'D3',  color: '#ff7043' },
  'D6':   { label: 'D6',  color: '#69f0ae' },
  'D8':   { label: 'D8',  color: '#ffd740' },
  'D10':  { label: 'D10', color: '#ff9800' },
  '5V':   { label: '5V',  color: '#ff5252' },
  '5V2':  { label: '5V',  color: '#ff5252' },
  'GND1': { label: 'GND', color: '#90a4ae' },
  'GND2': { label: 'GND', color: '#607d8b' },
  'GND3': { label: 'GND', color: '#78909c' },
  'GND4': { label: 'GND', color: '#b0bec5' },
};

const WIRE_COLOR: Record<string, string> = {
  'disp-clk':    '#ef5350',
  'disp-dio':    '#ff7043',
  'disp-vcc':    '#e53935',
  'disp-gnd':    '#546e7a',
  'led-anode':   '#fdd835',
  'led-cathode': '#455a64',
  'buzz-pos':    '#ef6c00',
  'buzz-neg':    '#546e7a',
  'motor-signal':'#00e676',
  'motor-vcc':   '#e53935',
  'motor-gnd':   '#546e7a',
};

// â”€â”€ GLTF helpers â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

function useScaledGLTF(url: string, targetSize: number) {
  const { scene } = useDiyGltf(url);
  return useMemo(() => {
    const clone = scene.clone(true);
    const box = new THREE.Box3().setFromObject(clone);
    clone.scale.setScalar(targetSize / Math.max(...box.getSize(new THREE.Vector3()).toArray()));
    const b2 = new THREE.Box3().setFromObject(clone);
    clone.position.sub(b2.getCenter(new THREE.Vector3()));
    clone.position.y += b2.getSize(new THREE.Vector3()).y / 2;
    clone.traverse((c) => { const m = c as THREE.Mesh; if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
    return clone;
  }, [scene, targetSize]);
}

interface BoardGeom { object: THREE.Object3D; box: THREE.Box3; top: number; }

function useArduinoGeom(targetWidth: number): BoardGeom {
  const { scene } = useDiyGltf(resolveModelUrl(ARDUINO_MODEL_PATH));
  return useMemo(() => {
    const clone = scene.clone(true);
    const box = new THREE.Box3().setFromObject(clone);
    clone.scale.setScalar(targetWidth / (box.max.x - box.min.x));
    const b2 = new THREE.Box3().setFromObject(clone);
    clone.position.x -= (b2.max.x + b2.min.x) / 2;
    clone.position.z -= (b2.max.z + b2.min.z) / 2;
    clone.position.y -= b2.min.y;
    clone.traverse((c) => {
      const m = c as THREE.Mesh;
      if (!m.isMesh) return;
      m.castShadow = true; m.receiveShadow = true;
      // Keep original GLB materials - no override
    });
    clone.updateMatrixWorld(true);
    const fb = new THREE.Box3().setFromObject(clone);
    return { object: clone, box: fb, top: fb.max.y };
  }, [scene, targetWidth]);
}

// Arduino pin layout - only pins used by this circuit
function computePins(box: THREE.Box3, top: number): Record<string, Vec3> {
  const inset = 0.18;
  const zAt = (f: number) => box.min.z + (box.max.z - box.min.z) * f;
  return {
    // Power rail
    '5V':   [box.max.x - inset, top, zAt(0.41)],
    '5V2':  [box.max.x - inset, top, zAt(0.44)],
    'GND1': [box.max.x - inset, top, zAt(0.38)],
    'GND4': [box.max.x - inset, top, zAt(0.34)],
    // Digital header
    'D2':   [box.min.x + inset, top, zAt(0.14)],
    'D3':   [box.min.x + inset, top, zAt(0.17)],
    'D6':   [box.min.x + inset, top, zAt(0.27)],
    'D8':   [box.min.x + inset, top, zAt(0.36)],
    'D10':  [box.min.x + inset, top, zAt(0.43)],
    'GND2': [box.min.x + inset, top, zAt(0.56)],
    'GND3': [box.min.x + inset, top, zAt(0.59)],
  };
}

// â”€â”€ 7-Segment Display â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

function extractDisplayPinPositions(object: THREE.Object3D, localBox: THREE.Box3): Vec3[] {
  const size = localBox.getSize(new THREE.Vector3());
  const edgeThreshold = size.x * 0.22;
  const maxPinVolume = size.x * size.y * size.z * 0.08;
  const left: THREE.Vector3[] = [];

  object.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh) return;

    const meshBox = new THREE.Box3().setFromObject(mesh);
    const meshSize = meshBox.getSize(new THREE.Vector3());
    const volume = meshSize.x * meshSize.y * meshSize.z;
    if (volume > maxPinVolume) return;

    const center = meshBox.getCenter(new THREE.Vector3());
    const distLeft = Math.abs(center.x - localBox.min.x);
    if (distLeft <= edgeThreshold) left.push(center);
  });

  left.sort((a, b) => b.y - a.y);
  return left.slice(0, 4).map((p) => [p.x, p.y, p.z] as Vec3);
}

function useSevenSeg(target = 2.0) {
  const url = resolveModelUrl(DISPLAY_MODEL_PATH);
  const { scene } = useDiyGltf(url);
  return useMemo(() => {
    const clone = scene.clone(true);
    const box = new THREE.Box3().setFromObject(clone);
    clone.scale.setScalar(target / Math.max(...box.getSize(new THREE.Vector3()).toArray()));
    const b2 = new THREE.Box3().setFromObject(clone);
    clone.position.sub(b2.getCenter(new THREE.Vector3()));
    clone.position.y += b2.getSize(new THREE.Vector3()).y / 2;
    clone.traverse((m) => { const mm = m as THREE.Mesh; if (mm.isMesh) { mm.castShadow = true; mm.receiveShadow = true; } });
    const localBox = new THREE.Box3().setFromObject(clone);
    const pinPositions = extractDisplayPinPositions(clone, localBox);
    return { object: clone, localBox, pinPositions };
  }, [scene, target]);
}

/** TM1637-style 4-pin header: CLK, DIO, VCC, GND — circles sit on pin tips */
function computeDisplayTerminals(
  localBox: THREE.Box3,
  position: Vec3,
  pinPositions?: Vec3[],
): Record<string, Vec3> {
  const toWorld = (local: Vec3): Vec3 => [
    position[0] + local[0],
    position[1] + local[1],
    position[2] + local[2],
  ];

  const ids = ['disp-clk', 'disp-dio', 'disp-vcc', 'disp-gnd'] as const;
  // Pull slightly outside the left face so the glow circle sits on the pin tip, not inside the mesh
  const tipPull = 0.1;

  if (pinPositions?.length === 4) {
    const terms: Record<string, Vec3> = {};
    ids.forEach((id, i) => {
      const [x, y, z] = pinPositions[i];
      terms[id] = toWorld([x - tipPull, y, z]);
    });
    return terms;
  }

  const h = localBox.max.y - localBox.min.y;
  const step = h / 5;
  const pinX = localBox.min.x - tipPull;
  const pinZ = (localBox.max.z + localBox.min.z) / 2;
  const topY = localBox.max.y - step * 0.6;

  const terms: Record<string, Vec3> = {};
  ids.forEach((id, i) => { terms[id] = toWorld([pinX, topY - step * i, pinZ]); });
  return terms;
}

// â”€â”€ Servo Motor â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

function extractServoPinPositions(object: THREE.Object3D, localBox: THREE.Box3): Vec3[] {
  const size = localBox.getSize(new THREE.Vector3());
  const bodyVolume = size.x * size.y * size.z;
  const candidates: THREE.Vector3[] = [];

  object.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh) return;

    const meshBox = new THREE.Box3().setFromObject(mesh);
    const meshSize = meshBox.getSize(new THREE.Vector3());
    const volume = meshSize.x * meshSize.y * meshSize.z;
    if (volume > bodyVolume * 0.06) return;

    const center = meshBox.getCenter(new THREE.Vector3());
    const centerX = (localBox.max.x + localBox.min.x) / 2;
    const distFromCenterX = Math.abs(center.x - centerX);
    if (distFromCenterX < size.x * 0.2) return;

    candidates.push(center);
  });

  if (candidates.length < 3) return [];

  candidates.sort((a, b) => b.y - a.y);

  const pickVerticalColumn = (points: THREE.Vector3[]): THREE.Vector3[] => {
    if (points.length === 3) return points;

    let best: THREE.Vector3[] = [];
    for (let i = 0; i < points.length; i++) {
      const anchor = points[i];
      const column = points.filter((p) => Math.abs(p.x - anchor.x) < size.x * 0.12);
      if (column.length >= 3 && column.length > best.length) {
        best = column;
      }
    }

    if (best.length >= 3) {
      return best.sort((a, b) => b.y - a.y).slice(0, 3);
    }

    return points.slice(0, 3);
  };

  return pickVerticalColumn(candidates).map((p) => [p.x, p.y, p.z] as Vec3);
}

function useServoMotor(target = 2.0) {
  const { scene } = useDiyGltf(resolveModelUrl(SERVO_MODEL_PATH));
  return useMemo(() => {
    const clone = scene.clone(true);
    const box = new THREE.Box3().setFromObject(clone);
    clone.scale.setScalar(target / Math.max(...box.getSize(new THREE.Vector3()).toArray()));
    const b2 = new THREE.Box3().setFromObject(clone);
    clone.position.sub(b2.getCenter(new THREE.Vector3()));
    clone.position.y += b2.getSize(new THREE.Vector3()).y / 2;
    clone.traverse((m) => { const mm = m as THREE.Mesh; if (mm.isMesh) { mm.castShadow = true; mm.receiveShadow = true; } });
    const localBox = new THREE.Box3().setFromObject(clone);
    const pinPositions = extractServoPinPositions(clone, localBox);
    return { object: clone, localBox, pinPositions };
  }, [scene, target]);
}

// Servo 3-pin header: yellow/red/orange pins on the side face, stacked vertically.
function computeServoTerminals(
  localBox: THREE.Box3,
  position: Vec3,
  pinPositions?: Vec3[],
): Record<string, Vec3> {
  const toWorld = (local: Vec3): Vec3 => [
    position[0] + local[0],
    position[1] + local[1],
    position[2] + local[2],
  ];

  const ids = ['motor-signal', 'motor-vcc', 'motor-gnd'] as const;

  if (pinPositions?.length === 3) {
    const terms: Record<string, Vec3> = {};
    ids.forEach((id, i) => { terms[id] = toWorld(pinPositions[i]); });
    return terms;
  }

  const h = localBox.max.y - localBox.min.y;
  const step = h * 0.18;
  const px = localBox.min.x - 0.08;
  const pz = (localBox.max.z + localBox.min.z) / 2;
  const topY = localBox.min.y + h * 0.72;

  return {
    'motor-signal': toWorld([px, topY, pz]),
    'motor-vcc':    toWorld([px, topY - step, pz]),
    'motor-gnd':    toWorld([px, topY - step * 2, pz]),
  };
}

// â”€â”€ Buzzer â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

function useBuzzer(target = 1.2) {
  const { scene } = useDiyGltf(resolveModelUrl(BUZZER_MODEL_PATH));
  return useMemo(() => {
    const clone = scene.clone(true);
    const box = new THREE.Box3().setFromObject(clone);
    clone.scale.setScalar(target / Math.max(...box.getSize(new THREE.Vector3()).toArray()));
    const b2 = new THREE.Box3().setFromObject(clone);
    clone.position.sub(b2.getCenter(new THREE.Vector3()));
    clone.position.y += b2.getSize(new THREE.Vector3()).y / 2;
    clone.traverse((m) => { const mm = m as THREE.Mesh; if (mm.isMesh) { mm.castShadow = true; mm.receiveShadow = true; } });
    const localBox = new THREE.Box3().setFromObject(clone);
    return { object: clone, localBox };
  }, [scene, target]);
}

// Buzzer 3-pin header on RIGHT face (max.x)
function computeBuzzerTerminals(localBox: THREE.Box3, position: Vec3): Record<string, Vec3> {
  const pinX  = position[0] + localBox.max.x + 0.08;
  const pinY  = position[1] + (localBox.max.y - localBox.min.y) * 0.50;
  const depth = localBox.max.z - localBox.min.z;
  const step  = depth * 0.20;
  const cz    = position[2] + (localBox.max.z + localBox.min.z) / 2;
  return {
    'buzz-pos': [pinX, pinY, cz - step] as Vec3,
    'buzz-neg': [pinX, pinY, cz + step] as Vec3,
  };
}

// â”€â”€ Wire â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

function Wire({ from, to, color, sag = 0.5 }: { from: Vec3; to: Vec3; color: string; sag?: number }) {
  const mid: Vec3 = [(from[0] + to[0]) / 2, Math.max(from[1], to[1]) + sag, (from[2] + to[2]) / 2];
  const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(...from), new THREE.Vector3(...mid), new THREE.Vector3(...to));
  return <Line points={curve.getPoints(32)} color={color} lineWidth={3} />;
}

// â”€â”€ LED â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

function LEDGrounded({ position, lit }: { position: Vec3; lit: boolean }) {
  const ref = useRef<THREE.PointLight>(null);
  useFrame(({ clock }) => {
    if (ref.current && lit) ref.current.intensity = 1.2 + Math.sin(clock.getElapsedTime() * 4) * 0.3;
  });
  const led = useScaledGLTF(resolveModelUrl(LED_MODEL_PATH), 0.8);
  return (
    <group position={position}>
      <primitive object={led} />
      <pointLight ref={ref} color="#00bfff" intensity={lit ? 1.2 : 0} distance={3} />
      {lit && (
        <mesh>
          <sphereGeometry args={[0.18, 16, 16]} />
          <meshStandardMaterial color="#00bfff" emissive="#00bfff" emissiveIntensity={2.5} toneMapped={false} transparent opacity={0.6} />
        </mesh>
      )}
    </group>
  );
}

// â”€â”€ Terminal â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

function Terminal({ position, label, color, active, connected, labelOffset, onClick }: {
  position: Vec3; label: string; color: string;
  active?: boolean; connected?: boolean; labelOffset?: Vec3; onClick?: () => void;
}) {
  const ref = useRef<THREE.Mesh>(null);
  
  const off: Vec3 = labelOffset ?? [0, 1.1, 0];
  const glow = connected ? '#4caf50' : color;
  return (
    <group position={position}>
      {/* Always draw on top of component meshes so the origin circle stays visible */}
      <mesh ref={ref} renderOrder={20} onClick={(e) => { e.stopPropagation(); onClick?.(); }}>
        <sphereGeometry args={[0.06, 14, 14]} />
        <meshStandardMaterial
          color={glow}
          emissive={glow}
          emissiveIntensity={active ? 3.2 : 2.2}
          toneMapped={false}
          depthTest={false}
          depthWrite={false}
        />
      </mesh>
      <Line
        points={[[0, 0, 0], off]}
        color={glow}
        lineWidth={1.5}
        dashed
        dashSize={0.09}
        gapSize={0.07}
        transparent
        opacity={0.85}
        depthTest={false}
        renderOrder={19}
      />
      <Html center distanceFactor={6} position={off} zIndexRange={[20, 40]}>
        <button onClick={(e) => { e.stopPropagation(); onClick?.(); }} style={{
          background: active ? color : connected ? '#1b5e20' : 'rgba(0,0,0,0.82)',
          border: `2px solid ${connected ? '#4caf50' : color}`,
          color: active ? '#000' : '#fff', padding: '3px 8px', borderRadius: '8px',
          fontSize: '11px', fontWeight: 800, whiteSpace: 'nowrap', cursor: 'pointer',
          boxShadow: active ? `0 0 12px ${color}` : 'none', transition: 'all 0.15s',
        }}>
          {connected ? ` ${label}` : label}
        </button>
      </Html>
    </group>
  );
}

// â”€â”€ PinMarker â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

function PinMarker({ position, label, color, active, dim, connected, labelOffset, onClick }: {
  position: Vec3; label: string; color: string;
  active?: boolean; dim?: boolean; connected?: boolean; labelOffset?: Vec3; onClick?: () => void;
}) {
  const ref = useRef<THREE.Mesh>(null);
  
  const bg = connected ? '#4caf50' : color;
  const off: Vec3 = labelOffset ?? [0, 1.4, 0];
  return (
    <group position={position}>
      <mesh ref={ref}>
        <cylinderGeometry args={[active ? 0.07 : 0.045, active ? 0.07 : 0.045, 0.06, 12]} />
        <meshStandardMaterial color={bg} emissive={bg} emissiveIntensity={active ? 2.0 : dim ? 0.2 : 0.8} toneMapped={false} transparent opacity={dim ? 0.4 : 1} />
      </mesh>
      <Line points={[[0,0,0], off]} color={bg} lineWidth={1.2} dashed dashSize={0.07} gapSize={0.05} transparent opacity={dim ? 0.35 : 0.75} />
      <Html center distanceFactor={6} position={off} zIndexRange={[20, 40]}>
        <button onClick={(e) => { e.stopPropagation(); onClick?.(); }} style={{
          background: active ? color : connected ? '#1b5e20' : 'rgba(0,0,0,0.88)',
          border: `1.5px solid ${bg}`, color: active ? '#000' : '#fff',
          padding: '2px 6px', borderRadius: '6px', fontSize: '10px', fontWeight: 800,
          whiteSpace: 'nowrap', cursor: onClick ? 'pointer' : 'default',
          lineHeight: '1.3',
          boxShadow: active ? `0 0 14px ${color}` : 'none', transition: 'all 0.15s',
        }}>
          {connected ? ` ${label}` : label}
        </button>
      </Html>
    </group>
  );
}

// â”€â”€ Stage â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

function Stage() {
  return (
    <WiringLabStage
      ambientIntensity={0.9}
      cellColor={AEROSPACE_ASSEMBLY_GRID.cellColor}
      sectionColor={AEROSPACE_ASSEMBLY_GRID.sectionColor}
      environmentPreset="night"
      environmentIntensity={0.55}
    />
  );
}

// â”€â”€ Scene â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

function Scene({ onStatus, placedComponents }: {
  onStatus: (msg: string, ok: boolean) => void;
  placedComponents: Set<string>;
}) {
  const board   = useArduinoGeom(BOARD_W);
  const pins    = useMemo(() => computePins(board.box, board.top), [board]);
  const sevenSeg = useSevenSeg(2.0);
  const servo   = useServoMotor(2.0);
  const buzzer  = useBuzzer(1.2);

  const frontZ = board.box.max.z + 1.4;
  const powerX = board.box.max.x + 1.8;   // 5V, GND1, GND4 (power header)
  const digitalX = board.box.min.x - 1.8; // D2-D11, GND2, GND3 (digital header)

  // Place each component beside the Arduino edge where its pins live
  const segPos:    Vec3 = [digitalX,       FLOOR_Y, board.box.max.z + 0.8]; // D2, D3 (+ 5V2, GND1)
  const buzzerPos: Vec3 = [digitalX - 0.4, FLOOR_Y, 0];                    // D10, GND3
  const ledPos:    Vec3 = [digitalX - 1.4, FLOOR_Y, board.box.min.z - 0.4]; // D8, GND2
  const servoPos:  Vec3 = [powerX,         FLOOR_Y, board.box.min.z - 0.4]; // 5V, GND4, D6

  const segPlaced    = placedComponents.has('seven-seg');
  const servoPlaced  = placedComponents.has('servo');
  const buzzerPlaced = placedComponents.has('buzzer');
  const ledPlaced    = placedComponents.has('led');

  const ledAnode:   Vec3 = [ledPos[0] - 0.14, FLOOR_Y + 0.45, ledPos[2]];
  const ledCathode: Vec3 = [ledPos[0] + 0.14, FLOOR_Y + 0.45, ledPos[2]];

  const TERM_LABEL_OFFSET: Record<string, Vec3> = {
    'disp-clk': [-0.9, 1.2, 0.0],
    'disp-dio': [-0.9, 0.9, 0.0],
    'disp-vcc': [-0.9, 0.6, 0.0],
    'disp-gnd': [-0.9, 0.3, 0.0],
    'led-anode':    [-0.7, 1.1, 0.0],
    'led-cathode':  [ 0.7, 1.1, 0.0],
    'buzz-pos':     [0.6, 0.5, 0],
    'buzz-neg':     [0.4, 0.3, 0],
    'motor-signal': [0.7, 0.6,  0.0],
    'motor-vcc':    [0.7, 0.3,  0.0],
    'motor-gnd':    [0.7, 0.0,  0.0],
  };

  const terms = useMemo<Record<string, Vec3>>(() => ({
    ...(segPlaced    ? computeDisplayTerminals(sevenSeg.localBox, segPos, sevenSeg.pinPositions)  : {}),
    ...(servoPlaced  ? computeServoTerminals(servo.localBox, servoPos, servo.pinPositions)      : {}),
    ...(buzzerPlaced ? computeBuzzerTerminals(buzzer.localBox, buzzerPos)   : {}),
    ...(ledPlaced    ? { 'led-anode': ledAnode, 'led-cathode': ledCathode } : {}),
  }), [
    sevenSeg.localBox, sevenSeg.pinPositions, servo.localBox, servo.pinPositions, buzzer.localBox,
    segPos[0], segPos[2], servoPos[0], servoPos[2],
    buzzerPos[0], buzzerPos[2], ledPos[0], ledPos[2],
    segPlaced, servoPlaced, buzzerPlaced, ledPlaced,
  ]);

  const { selected, setSelected, connections, setConnections } = useWiringLabSession();

  const done       = Object.keys(connections).length;
  const totalTerms = (segPlaced ? 4 : 0) + (servoPlaced ? 3 : 0) + (buzzerPlaced ? 2 : 0) + (ledPlaced ? 2 : 0);

  const handlePin = (pinId: string) => {
    if (!selected) { onStatus('Click a glowing terminal on a component first.', false); return; }
    if (CORRECT_CONNECTIONS[selected] === pinId) {
      const next = { ...connections, [selected]: pinId };
      setConnections(next);
      onStatus(`${TERM_META[selected].label} -> ${PIN_META[pinId].label} connected! (${Object.keys(next).length}/${totalTerms})`, true);
      setSelected(null);
    } else {
      onStatus(`${TERM_META[selected].label} does not connect to ${PIN_META[pinId].label}. Try another pin.`, false);
    }
  };

  const handleTerminal = (termId: string) => {
    if (connections[termId]) { onStatus(`${TERM_META[termId].label} is already connected.`, true); return; }
    setSelected(termId);
    onStatus(`${TERM_META[termId].label} selected - now click the correct Arduino pin.`, true);
  };

  const usedPins = new Set(Object.values(connections));

  const visiblePinIds = new Set([
    ...(segPlaced    ? ['D2', 'D3', '5V2', 'GND1'] : []),
    ...(ledPlaced    ? ['D8', 'GND2']              : []),
    ...(buzzerPlaced ? ['D10', 'GND3']             : []),
    ...(servoPlaced  ? ['D6', '5V', 'GND4']        : []),
  ]);
  const visiblePinKey = Array.from(visiblePinIds).sort().join(',');
  const pinLabelOffsets = useMemo(
    () => computeArduinoPinLabelOffsets(pins, visiblePinIds),
    [pins, visiblePinKey],
  );

  return (
    <group>
      <Stage />
      <primitive object={board.object} />

      {segPlaced    && <group position={segPos}><primitive object={sevenSeg.object} /></group>}
      {servoPlaced  && <group position={servoPos}><primitive object={servo.object} /></group>}
      {buzzerPlaced && <group position={buzzerPos}><primitive object={buzzer.object} /></group>}
      {ledPlaced    && <LEDGrounded position={ledPos} lit={done === 11} />}

      {Object.entries(pins)
        .filter(([id]) => visiblePinIds.has(id))
        .map(([id, pos]) => (
          <PinMarker key={id} position={pos as Vec3}
            label={PIN_META[id].label} color={PIN_META[id].color}
            active={false}
            connected={usedPins.has(id)}
            dim={false}
            labelOffset={pinLabelOffsets[id]}
            onClick={() => handlePin(id)} />
        ))}

      {Object.entries(terms).map(([k, p]) => (
        <Terminal key={k} position={p}
          label={TERM_META[k].label} color={TERM_META[k].color}
          active={selected === k} connected={!!connections[k]}
          labelOffset={TERM_LABEL_OFFSET[k]}
          onClick={() => handleTerminal(k)} />
      ))}

      {Object.entries(connections).map(([termId, pinId]) => {
        const from = terms[termId];
        const to = pins[pinId] as Vec3 | undefined;
        if (!from || !to) return null;
        const isMotorWire = termId.startsWith('motor-');
        return <Wire key={termId} from={from} to={to} color={WIRE_COLOR[termId]} sag={isMotorWire ? 2.5 : 0.5} />;
      })}
    </group>
  );
}

// ── Preload (local 7-seg + LMS common catalog) ───────────────────────────

if (typeof window !== 'undefined') {
  void ensureProjectModels('launch-countdown-aerospace')
    .then(() => {
      useDiyGltf.preload(resolveModelUrl(ARDUINO_MODEL_PATH));
      useDiyGltf.preload(resolveModelUrl(DISPLAY_MODEL_PATH));
      useDiyGltf.preload(resolveModelUrl(SERVO_MODEL_PATH));
      useDiyGltf.preload(resolveModelUrl(LED_MODEL_PATH));
      useDiyGltf.preload(resolveModelUrl(BUZZER_MODEL_PATH));
    })
    .catch(() => undefined);
}

// ── Component tray ───────────────────────────────────────────────────────

const COMPONENT_DEFS = [
  { id: 'seven-seg', label: '4-digit 7-Segment Display', modelUrl: DISPLAY_MODEL_PATH },
  { id: 'servo',     label: 'Servo Motor',               modelUrl: SERVO_MODEL_PATH },
  { id: 'led',       label: 'LED',                       modelUrl: LED_MODEL_PATH },
  { id: 'buzzer',    label: 'Buzzer',                    modelUrl: BUZZER_MODEL_PATH },
];

// â”€â”€ Public component â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

export interface WiringLabAerospaceProps { onComplete?: () => void; }

const CIRCUIT_LEGEND_LINES = [
    [
      { color: '#ef5350', text: 'CLK->D2' },
      { color: '#ff7043', text: 'DIO->D3' },
      { color: '#ff5252', text: 'VCC->5V' },
      { color: '#90a4ae', text: 'GND->GND' },
    ],
    [
      { color: '#ffd740', text: 'LED+->D8' },
      { color: '#607d8b', text: 'LED-->GND' },
    ],
    [
      { color: '#ff9800', text: 'BUZ->D10' },
      { color: '#78909c', text: 'GND->GND' },
    ],
    [
      { color: '#69f0ae', text: 'Signal->D6' },
      { color: '#ff5252', text: 'VCC->5V' },
      { color: '#b0bec5', text: 'GND->GND' },
    ],
  ];

export default function WiringLabAerospace({ onComplete }: WiringLabAerospaceProps) {
  return (
    <WiringLabShell
      sessionKey="class7-aerospace"
      componentDefs={COMPONENT_DEFS}
      totalConnections={11}
      completeToken="11/11"
      circuitLegendLines={CIRCUIT_LEGEND_LINES}
      componentTerminalMap={{
        'seven-seg': ['disp-clk', 'disp-dio', 'disp-vcc', 'disp-gnd'],
        servo: ['motor-signal', 'motor-vcc', 'motor-gnd'],
        led: ['led-anode', 'led-cathode'],
        buzzer: ['buzz-pos', 'buzz-neg'],
      }}
      circuitSpec={{
        correctConnections: CORRECT_CONNECTIONS,
        requiredComponentIds: COMPONENT_DEFS.map((component) => component.id),
      }}
      initialStatusMsg="Drag all components from the tray onto the Arduino board, then wire them up."
      onComplete={onComplete}
      renderScene={({ onStatus, placedComponents }) => (
        <Scene onStatus={onStatus} placedComponents={placedComponents} />
      )}
    />
  );
}
