
'use client';

// â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
//  Wiring Lab - Class 7: Automatic Dustbin (Smart Infra & Automation)
//  Self-contained, drop-in component.
//
//  GLB assets (relative to /public):
//    /models/common/arduino-uno.glb
//    /models/common/Ultrasonic Sensor.glb
//    /models/common/Servo Motor MG90.glb
//
//  Circuit - 11 connections (DIY Project - Assembly details.md):
//    Sensor VCC  -> Arduino 5V
//    Sensor GND  -> Arduino GND
//    Sensor Trig -> Arduino D9
//    Sensor Echo -> Arduino D10
//    Motor VCC   -> Arduino 5V
//    Motor GND   -> Arduino GND
//    Motor Signal-> Arduino D6
//    LED Long Leg   -> Arduino D7
//    LED Short Leg  -> Arduino GND
//    Buzzer Positive -> Arduino D8
//    Buzzer Negative -> Arduino GND
// â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•

import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html, Line } from '@react-three/drei';

import * as THREE from 'three';
import WiringLabShell, {
  ULTRASONIC_MODEL_URL,
  computeArduinoPinLabelOffsets,
  computeBuzzerTerminalsSideMount,
  computeUltrasonicLabelOffsets,
  computeUltrasonicTerminals,
  useBuzzer,
  useUltrasonicSensor,
  useWiringLabSession,
  WiringLabStage,
} from '@/features/diy/shared/assembly';
import { useDiyGltf } from '@/features/diy/shared/models';

// â”€â”€ Types â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

type Vec3 = [number, number, number];

// â”€â”€ Constants â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

const FLOOR_Y = -0.14;
const BOARD_W = 5.2;

// Terminal -> Arduino pin mappings (per MD)
const CORRECT_CONNECTIONS: Record<string, string> = {
  'sensor-vcc':    '5V',
  'sensor-gnd':    'GND1',
  'sensor-trig':   'D9',
  'sensor-echo':   'D10',
  'motor-vcc':     '5V2',
  'motor-gnd':     'GND2',
  'motor-signal':  'D6',
  'led-anode':     'D7',
  'led-cathode':   'GND3',
  'buzz-pos':      'D8',
  'buzz-neg':      'GND4',
};

const TERM_META: Record<string, { label: string; color: string }> = {
  'sensor-vcc':   { label: 'Sensor VCC',    color: '#ff5252' },
  'sensor-gnd':   { label: 'Sensor GND',    color: '#90a4ae' },
  'sensor-trig':  { label: 'Sensor TRIG',   color: '#ffd740' },
  'sensor-echo':  { label: 'Sensor ECHO',   color: '#40c4ff' },
  'motor-signal': { label: 'Motor Signal',  color: '#69f0ae' },
  'motor-vcc':    { label: 'Motor VCC',     color: '#ff5252' },
  'motor-gnd':    { label: 'Motor GND',     color: '#b0bec5' },
  'led-anode':    { label: 'LED +',         color: '#ffd740' },
  'led-cathode':  { label: 'LED -',         color: '#607d8b' },
  'buzz-pos':     { label: 'Buzzer (+)',    color: '#ff9800' },
  'buzz-neg':     { label: 'Buzzer (-)',    color: '#78909c' },
};

const PIN_META: Record<string, { label: string; color: string }> = {
  '5V':   { label: '5V',  color: '#ff5252' },
  'GND1': { label: 'GND', color: '#90a4ae' },
  'D9':   { label: 'D9',  color: '#ffd740' },
  'D10':  { label: 'D10', color: '#40c4ff' },
  '5V2':  { label: '5V',  color: '#ff5252' },
  'GND2': { label: 'GND', color: '#90a4ae' },
  'D6':   { label: 'D6',  color: '#69f0ae' },
  'D7':   { label: 'D7',  color: '#ffd740' },
  'GND3': { label: 'GND', color: '#607d8b' },
  'D8':   { label: 'D8',  color: '#ff9800' },
  'GND4': { label: 'GND', color: '#78909c' },
};

const WIRE_COLOR: Record<string, string> = {
  'sensor-vcc':   '#e53935',
  'sensor-gnd':   '#424242',
  'sensor-trig':  '#fdd835',
  'sensor-echo':  '#2196f3',
  'motor-signal': '#00e676',
  'motor-vcc':    '#e53935',
  'motor-gnd':    '#546e7a',
  'led-anode':    '#fdd835',
  'led-cathode':  '#455a64',
  'buzz-pos':     '#ef6c00',
  'buzz-neg':     '#546e7a',
};

// â”€â”€ GLTF helpers â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

function useScaledGLTF(url: string, targetSize: number) {
  const { scene } = useDiyGltf(url);
  return useMemo(() => {
    const clone = scene.clone(true);
    const box = new THREE.Box3().setFromObject(clone);
    const size = box.getSize(new THREE.Vector3());
    clone.scale.setScalar(targetSize / Math.max(size.x, size.y, size.z));
    const box2 = new THREE.Box3().setFromObject(clone);
    const center = box2.getCenter(new THREE.Vector3());
    clone.position.sub(center);
    clone.position.y += box2.getSize(new THREE.Vector3()).y / 2;
    clone.traverse((c) => {
      const m = c as THREE.Mesh;
      if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; }
    });
    return clone;
  }, [scene, targetSize]);
}

interface BoardGeom { object: THREE.Object3D; box: THREE.Box3; top: number; }

function useArduinoGeom(targetWidth: number): BoardGeom {
  const { scene } = useDiyGltf('/models/common/arduino-uno.glb');
  return useMemo(() => {
    const clone = scene.clone(true);
    const box = new THREE.Box3().setFromObject(clone);
    clone.scale.setScalar(targetWidth / (box.max.x - box.min.x));
    const box2 = new THREE.Box3().setFromObject(clone);
    clone.position.x -= (box2.max.x + box2.min.x) / 2;
    clone.position.z -= (box2.max.z + box2.min.z) / 2;
    clone.position.y -= box2.min.y;
    clone.traverse((c) => {
      const m = c as THREE.Mesh;
      if (!m.isMesh) return;
      m.castShadow = true;
      m.receiveShadow = true;
      // Keep original GLB materials - no override
    });
    clone.updateMatrixWorld(true);
    const finalBox = new THREE.Box3().setFromObject(clone);
    return { object: clone, box: finalBox, top: finalBox.max.y };
  }, [scene, targetWidth]);
}

// Arduino UNO pin layout - left edge = power/analog, right edge = digital
function computePins(box: THREE.Box3, top: number): Record<string, Vec3> {
  const inset = 0.18;
  const zAt = (f: number) => box.min.z + (box.max.z - box.min.z) * f;
  return {
    // Left edge - POWER header
    '5V':   [box.max.x - inset, top, zAt(0.41)], //sensor->arduino
    'GND1': [box.max.x - inset, top, zAt(0.37)], //sensor->arduino
    // Left edge - second 5V/GND for motor (power rail)
    '5V2':  [box.max.x - inset, top, zAt(0.41)],  //motor->arduino
    'GND2': [box.max.x - inset, top, zAt(0.34)],  //motor->arduino
    // Right edge - DIGITAL header (D6, D9, D10)
    'D6':   [box.min.x + inset, top, zAt(0.27)],  //motor->arduino
    'D7':   [box.min.x + inset, top, zAt(0.31)],  //led->arduino
    'D8':   [box.min.x + inset, top, zAt(0.35)],  //buzzer->arduino
    'D9':   [box.min.x + inset, top, zAt(0.39)],
    'D10':  [box.min.x + inset, top, zAt(0.43)],
    'GND3': [box.min.x + inset, top, zAt(0.56)],  //led cathode->arduino
    'GND4': [box.max.x - inset, top, zAt(0.32)],  //buzzer neg->arduino
  };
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
  const { scene } = useDiyGltf('/models/common/Servo Motor MG90.glb');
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

// â”€â”€ LED â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

function LEDGrounded({ position, lit }: { position: Vec3; lit: boolean }) {
  const ref = useRef<THREE.PointLight>(null);
  useFrame(({ clock }) => {
    if (ref.current && lit) ref.current.intensity = 1.2 + Math.sin(clock.getElapsedTime() * 4) * 0.3;
  });
  const led = useScaledGLTF('/models/common/led.glb', 0.8);
  return (
    <group position={position}>
      <primitive object={led} />
      <pointLight ref={ref} color="#ffeb3b" intensity={lit ? 1.2 : 0} distance={3} />
      {lit && (
        <mesh>
          <sphereGeometry args={[0.18, 16, 16]} />
          <meshStandardMaterial color="#ffeb3b" emissive="#ffeb3b" emissiveIntensity={2.5} toneMapped={false} transparent opacity={0.6} />
        </mesh>
      )}
    </group>
  );
}

// â”€â”€ Wire â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

function Wire({ from, to, color, sag }: {
  from: Vec3; to: Vec3; color: string; sag?: number;
}) {
  // Longer (cross-board) wires arc higher so they clear the board and never look "cut".
  const horizontal = Math.hypot(to[0] - from[0], to[2] - from[2]);
  const arc = sag ?? Math.min(0.7 + horizontal * 0.28, 2.6);
  const mid: Vec3 = [
    (from[0] + to[0]) / 2,
    Math.max(from[1], to[1]) + arc,
    (from[2] + to[2]) / 2,
  ];
  const points = [
    new THREE.Vector3(...from),
    new THREE.Vector3(...mid),
    new THREE.Vector3(...to),
  ];
  const curve = new THREE.QuadraticBezierCurve3(...(points as [THREE.Vector3, THREE.Vector3, THREE.Vector3]));
  const pts = curve.getPoints(48);
  return <Line points={pts} color={color} lineWidth={3} />;
}

// â”€â”€ Terminal (component pin click target) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

function Terminal({ position, label, color, active, connected, labelOffset, htmlCenter, onClick }: {
  position: Vec3; label: string; color: string;
  active?: boolean; connected?: boolean; labelOffset?: Vec3;
  htmlCenter?: boolean; onClick?: () => void;
}) {
  const ref = useRef<THREE.Mesh>(null);
  
  const off: Vec3 = labelOffset ?? [0, 1.1, 0];
  return (
    <group position={position}>
      <mesh ref={ref} onClick={(e) => { e.stopPropagation(); onClick?.(); }}>
        <sphereGeometry args={[0.055, 12, 12]} />
        <meshStandardMaterial
          color={connected ? '#4caf50' : color}
          emissive={connected ? '#4caf50' : color}
          emissiveIntensity={active ? 1.8 : 0.7}
          toneMapped={false}
        />
      </mesh>
      <Line
        points={[[0, 0, 0], off]}
        color={connected ? '#4caf50' : color}
        lineWidth={1.5}
        dashed
        dashSize={0.09}
        gapSize={0.07}
        transparent
        opacity={0.85}
        depthTest={false}
        renderOrder={10}
      />
      <Html center={htmlCenter ?? true} distanceFactor={6} position={off} zIndexRange={[20, 50]}>
        <button
          onClick={(e) => { e.stopPropagation(); onClick?.(); }}
          style={{
            background: active ? color : connected ? '#1b5e20' : 'rgba(0,0,0,0.82)',
            border: `2px solid ${connected ? '#4caf50' : color}`,
            color: active ? '#000' : '#fff',
            padding: '3px 8px', borderRadius: '8px',
            fontSize: '11px', fontWeight: 800,
            whiteSpace: 'nowrap', cursor: 'pointer',
            boxShadow: active ? `0 0 12px ${color}` : 'none',
            transition: 'all 0.15s',
            transform: htmlCenter === false ? 'translateX(-50%)' : undefined,
          }}
        >
          {connected ? `${label}` : label}
        </button>
      </Html>
    </group>
  );
}

// â”€â”€ PinMarker (Arduino pin click target) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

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
        <meshStandardMaterial
          color={bg} emissive={bg}
          emissiveIntensity={active ? 2.0 : dim ? 0.2 : 0.8}
          toneMapped={false} transparent opacity={dim ? 0.4 : 1}
        />
      </mesh>
      <Line points={[[0,0,0], off]} color={bg} lineWidth={1.5} dashed dashSize={0.09} gapSize={0.07} transparent opacity={dim ? 0.35 : 0.85} />
      <Html center distanceFactor={6} position={off} zIndexRange={[20, 40]}>
        <button
          onClick={(e) => { e.stopPropagation(); onClick?.(); }}
          style={{
            background: active ? color : connected ? '#1b5e20' : 'rgba(0,0,0,0.82)',
            border: `2px solid ${bg}`,
            color: active ? '#000' : '#fff',
            padding: '4px 10px', borderRadius: '8px',
            fontSize: '12px', fontWeight: 800,
            whiteSpace: 'nowrap',
            cursor: onClick ? 'pointer' : 'default',
            boxShadow: active ? `0 0 14px ${color}` : 'none',
            transition: 'all 0.15s',
          }}
        >
          {connected ? `${label}` : label}
        </button>
      </Html>
    </group>
  );
}

// â”€â”€ Stage â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

function Stage() {
  return <WiringLabStage />;
}

// â”€â”€ Scene â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

function Scene({ onStatus, placedComponents }: {
  onStatus: (msg: string, ok: boolean) => void;
  placedComponents: Set<string>;
}) {
  const board        = useArduinoGeom(BOARD_W);
  const pins         = useMemo(() => computePins(board.box, board.top), [board]);
  const ultrasonic   = useUltrasonicSensor(1.8);
  const servo        = useServoMotor(2.0);
  const buzzer       = useBuzzer(1.2);

  const frontZ = board.box.max.z + 1.4;
  const backZ = board.box.min.z - 1.4;
  const powerX = board.box.min.x - 1.8;       // left tray x (digital pins D9/D10, D7, GND3)
  const powerRightX = board.box.max.x + 1.8;  // right tray x (power rail 5V/GND, GND4)
  const digitalX = board.box.min.x - 1.8;     // left tray x

  // Four distinct quadrants so components never overlap each other.
  const sensorPos: Vec3 = [powerX, FLOOR_Y, frontZ - 0.2];       // left-front
  const ledPos: Vec3 = [digitalX, FLOOR_Y, backZ + 0.2];        // left-back
  const buzzerPos: Vec3 = [powerRightX, FLOOR_Y, frontZ - 0.2];  // right-front
  const servoPos: Vec3 = [powerRightX, FLOOR_Y, backZ + 0.2];    // right-back

  const sensorPlaced = placedComponents.has('ultrasonic-sensor');
  const servoPlaced  = placedComponents.has('servo-motor');
  const ledPlaced    = placedComponents.has('led');
  const buzzerPlaced = placedComponents.has('buzzer');

  const ledAnode: Vec3 = [ledPos[0] - 0.14, FLOOR_Y + 0.45, ledPos[2]];
  const ledCathode: Vec3 = [ledPos[0] + 0.14, FLOOR_Y + 0.45, ledPos[2]];

  const TERM_LABEL_OFFSET: Record<string, Vec3> = {
    ...computeUltrasonicLabelOffsets(),
    'motor-signal': [0.7, 0.6,  0.0],
    'motor-vcc':    [0.7, 0.3,  0.0],
    'motor-gnd':    [0.7, 0.0,  0.0],
    'led-anode':    [-0.6, 1.1, 0.0],
    'led-cathode':  [0.6, 1.1, 0.0],
    'buzz-pos':     [0.85, 1.0, -0.3],
    'buzz-neg':     [0.85, 0.6, 0.3],
  };

  const terms = useMemo<Record<string, Vec3>>(() => ({
    ...(sensorPlaced ? computeUltrasonicTerminals(ultrasonic.localBox, sensorPos, ultrasonic.pinPositions) : {}),
    ...(servoPlaced  ? computeServoTerminals(servo.localBox, servoPos, servo.pinPositions) : {}),
    ...(buzzerPlaced ? computeBuzzerTerminalsSideMount(buzzer.localBox, buzzerPos) : {}),
    ...(ledPlaced ? { 'led-anode': ledAnode, 'led-cathode': ledCathode } : {}),
  }), [
    ultrasonic.localBox, ultrasonic.pinPositions, servo.localBox, servo.pinPositions, buzzer.localBox,
    sensorPos[0], sensorPos[2], servoPos[0], servoPos[2], buzzerPos[0], buzzerPos[2],
    ledPos[0], ledPos[2], sensorPlaced, servoPlaced, ledPlaced, buzzerPlaced,
  ]);

  const { selected, setSelected, connections, setConnections } = useWiringLabSession();
  const done       = Object.keys(connections).length;
  const totalTerms = (sensorPlaced ? 4 : 0) + (servoPlaced ? 3 : 0) + (ledPlaced ? 2 : 0) + (buzzerPlaced ? 2 : 0);

  const handlePin = (pinId: string) => {
    if (!selected) {
      onStatus('Click a glowing terminal on a component first.', false);
      return;
    }
    if (CORRECT_CONNECTIONS[selected] === pinId) {
      const next = { ...connections, [selected]: pinId };
      setConnections(next);
      onStatus(
        `${TERM_META[selected].label} -> ${PIN_META[pinId].label} connected! (${Object.keys(next).length}/${totalTerms})`,
        true,
      );
      setSelected(null);
    } else {
      onStatus(
        `${TERM_META[selected].label} does not connect to ${PIN_META[pinId].label}. Try another pin.`,
        false,
      );
    }
  };

  const handleTerminal = (termId: string) => {
    if (connections[termId]) {
      onStatus(`${TERM_META[termId].label} is already connected.`, true);
      return;
    }
    setSelected(termId);
    onStatus(`${TERM_META[termId].label} selected - now click the correct Arduino pin.`, true);
  };

  const usedPins = new Set(Object.values(connections));

  const visiblePinIds = new Set([
    ...(sensorPlaced ? ['5V', 'GND1', 'D9', 'D10'] : []),
    ...(servoPlaced  ? ['5V2', 'GND2', 'D6']        : []),
    ...(ledPlaced    ? ['D7', 'GND3']                : []),
    ...(buzzerPlaced ? ['D8', 'GND4']                : []),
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

      {sensorPlaced && (
        <group position={sensorPos}>
          <primitive object={ultrasonic.object} />
        </group>
      )}

      {servoPlaced && (
        <group position={servoPos}>
          <primitive object={servo.object} />
        </group>
      )}

      {buzzerPlaced && (
        <group position={buzzerPos}>
          <primitive object={buzzer.object} />
        </group>
      )}

      {ledPlaced && (
        <LEDGrounded position={[ledPos[0], FLOOR_Y + 0.45, ledPos[2]]} lit={done === totalTerms && totalTerms === 11} />
      )}

      {Object.entries(pins)
        .filter(([id]) => visiblePinIds.has(id))
        .map(([id, pos]) => (
          <PinMarker
            key={id}
            position={pos as Vec3}
            label={PIN_META[id].label}
            color={PIN_META[id].color}
            active={false}
            connected={usedPins.has(id)}
            dim={false}
            labelOffset={pinLabelOffsets[id]}
            onClick={() => handlePin(id)}
          />
        ))}

      {Object.entries(terms).map(([k, p]) => (
        <Terminal
          key={k}
          position={p}
          label={TERM_META[k].label}
          color={TERM_META[k].color}
          active={selected === k}
          connected={!!connections[k]}
          labelOffset={TERM_LABEL_OFFSET[k]}
          htmlCenter={k.startsWith('sensor-') ? false : undefined}
          onClick={() => handleTerminal(k)}
        />
      ))}

      {Object.entries(connections).map(([termId, pinId]) => {
        const from = terms[termId];
        const to = pins[pinId] as Vec3 | undefined;
        if (!from || !to) return null;
        return (
          <Wire
            key={termId}
            from={from}
            to={to}
            color={WIRE_COLOR[termId]}
            sag={termId.startsWith('motor-') ? 2.5 : undefined}
          />
        );
      })}
    </group>
  );
}

const COMPONENT_DEFS = [
  { id: 'ultrasonic-sensor', label: 'Ultrasonic Sensor', modelUrl: ULTRASONIC_MODEL_URL },
  { id: 'servo-motor', label: 'Servo Motor', modelUrl: '/models/common/Servo Motor MG90.glb' },
  { id: 'led', label: 'LED', modelUrl: '/models/common/led.glb' },
  { id: 'buzzer', label: 'Buzzer', modelUrl: '/models/common/Buzzer.glb' },
];

export interface WiringLabSmartInfraProps { onComplete?: () => void; }

const CIRCUIT_LEGEND_LINES = [
    [
      { color: '#ff5252', text: 'VCC->5V' },
      { color: '#90a4ae', text: 'GND->GND' },
      { color: '#ffd740', text: 'TRIG->D9' },
      { color: '#40c4ff', text: 'ECHO->D10' },
    ],
    [
      { color: '#ff5252', text: 'Motor VCC->5V' },
      { color: '#90a4ae', text: 'GND->GND' },
      { color: '#69f0ae', text: 'Signal->D6' },
    ],
    [
      { color: '#ffd740', text: 'LED+->D7' },
      { color: '#607d8b', text: 'LED-->GND' },
    ],
    [
      { color: '#ff9800', text: 'Buzzer+->D8' },
      { color: '#78909c', text: 'Buzzer-->GND' },
    ],
  ];

useDiyGltf.preload('/models/common/arduino-uno.glb');
useDiyGltf.preload(ULTRASONIC_MODEL_URL);
useDiyGltf.preload('/models/common/Servo Motor MG90.glb');
useDiyGltf.preload('/models/common/led.glb');
useDiyGltf.preload('/models/common/Buzzer.glb');

export default function WiringLabSmartInfra({ onComplete }: WiringLabSmartInfraProps) {
  return (
    <WiringLabShell
      sessionKey="class7-smart-infra"
      componentDefs={COMPONENT_DEFS}
      totalConnections={11}
      completeToken="11/11"
      placedWiringHint="Step 2: Wire all 11 connections - sensor, servo, LED (D7), and buzzer (D8)."
      circuitLegendLines={CIRCUIT_LEGEND_LINES}
      circuitSpec={{
        correctConnections: CORRECT_CONNECTIONS,
        requiredComponentIds: COMPONENT_DEFS.map((component) => component.id),
      }}
      componentTerminalMap={{
        'ultrasonic-sensor': ['sensor-vcc', 'sensor-gnd', 'sensor-trig', 'sensor-echo'],
        'servo-motor': ['motor-vcc', 'motor-gnd', 'motor-signal'],
        'led': ['led-anode', 'led-cathode'],
        'buzzer': ['buzz-pos', 'buzz-neg'],
      }}
      onComplete={onComplete}
      renderScene={({ onStatus, placedComponents }) => (
        <Scene onStatus={onStatus} placedComponents={placedComponents} />
      )}
    />
  );
}
