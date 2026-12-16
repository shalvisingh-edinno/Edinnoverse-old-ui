
'use client';

// Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â
//  Wiring Lab - Class 7: Password Authentication System
//  Domain: Information Technology & AI
//
//  GLB assets:
//    /models/common/arduino-uno.glb
//    /models/common/4x4 keypad ).glb
//    /models/common/OLED display.glb
//    /models/common/Buzzer.glb
//
//  Circuit - 12 connections:
//    LCD VCC -> 5V    LCD GND -> GND
//    LCD SDA -> A4    LCD SCL -> A5
//    Keypad R1 -> D9  Keypad R2 -> D8
//    Keypad R3 -> D7  Keypad R4 -> D6
//    Keypad C1 -> D5  Keypad C2 -> D4
//    Keypad C3 -> D3  Keypad C4 -> D2
// â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•

import { useMemo, useRef, useState } from 'react';
import { Html, Line } from '@react-three/drei';

import WiringLabShell, {
  OLED_MODEL_URL,
  computeArduinoPinLabelOffsets,
  computeOLEDLabelOffsets,
  computeOLEDTerminals,
  useOLED,
  useWiringLabSession,
  WiringLabStage,
} from '@/features/diy/shared/assembly';
import * as THREE from 'three';
import { useDiyGltf } from '@/features/diy/shared/models';

type Vec3 = [number, number, number];

const FLOOR_Y = -0.14;
const BOARD_W = 5.2;

// Ã¢â€â‚¬Ã¢â€â‚¬ Connection map Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬

const CORRECT_CONNECTIONS: Record<string, string> = {
  'oled-vcc': '5V',
  'oled-gnd': 'GND1',
  'oled-sda': 'A4',
  'oled-scl': 'A5',
  'key-r1': 'D9',
  'key-r2': 'D8',
  'key-r3': 'D7',
  'key-r4': 'D6',
  'key-c1': 'D5',
  'key-c2': 'D4',
  'key-c3': 'D3',
  'key-c4': 'D2',
};

const TERM_META: Record<string, { label: string; color: string }> = {
  'oled-vcc': { label: 'LCD VCC', color: '#ff5252' },
  'oled-gnd': { label: 'LCD GND', color: '#90a4ae' },
  'oled-sda': { label: 'LCD SDA', color: '#69f0ae' },
  'oled-scl': { label: 'LCD SCL', color: '#40c4ff' },
  'key-r1': { label: 'Keypad R1', color: '#ef5350' },
  'key-r2': { label: 'Keypad R2', color: '#ff7043' },
  'key-r3': { label: 'Keypad R3', color: '#ffa726' },
  'key-r4': { label: 'Keypad R4', color: '#ffee58' },
  'key-c1': { label: 'Keypad C1', color: '#66bb6a' },
  'key-c2': { label: 'Keypad C2', color: '#26c6da' },
  'key-c3': { label: 'Keypad C3', color: '#ab47bc' },
  'key-c4': { label: 'Keypad C4', color: '#7e57c2' },
};

const PIN_META: Record<string, { label: string; color: string }> = {
  '5V': { label: '5V', color: '#ff5252' },
  'GND1': { label: 'GND', color: '#90a4ae' },
  'A4': { label: 'A4', color: '#69f0ae' },
  'A5': { label: 'A5', color: '#40c4ff' },
  'D9': { label: 'D9', color: '#ef5350' },
  'D8': { label: 'D8', color: '#ff7043' },
  'D7': { label: 'D7', color: '#ffa726' },
  'D6': { label: 'D6', color: '#ffee58' },
  'D5': { label: 'D5', color: '#66bb6a' },
  'D4': { label: 'D4', color: '#26c6da' },
  'D3': { label: 'D3', color: '#ab47bc' },
  'D2': { label: 'D2', color: '#7e57c2' },
};

const WIRE_COLOR: Record<string, string> = {
  'oled-vcc': '#e53935',
  'oled-gnd': '#546e7a',
  'oled-sda': '#00e676',
  'oled-scl': '#00b0ff',
  'key-r1': '#ef5350',
  'key-r2': '#ff7043',
  'key-r3': '#ffa726',
  'key-r4': '#ffee58',
  'key-c1': '#66bb6a',
  'key-c2': '#26c6da',
  'key-c3': '#ab47bc',
  'key-c4': '#7e57c2',
};

// GLTF helpers

interface BoardGeom { object: THREE.Object3D; box: THREE.Box3; top: number; }

function useArduinoGeom(targetWidth: number): BoardGeom {
  const { scene } = useDiyGltf('/models/common/arduino-uno.glb');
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

// Arduino pin positions - digital D2-D10 on digital header, 5V/GND/A4/A5 on power/analog
function computePins(box: THREE.Box3, top: number): Record<string, Vec3> {
  const inset = 0.18;
  const zAt = (f: number) => box.min.z + (box.max.z - box.min.z) * f;
  return {
    // Power + analog (LCD I2C)
    '5V': [box.max.x - inset, top, zAt(0.41)],
    'GND1': [box.max.x - inset, top, zAt(0.37)],
    'A4': [box.max.x - inset, top, zAt(0.10)],
    'A5': [box.max.x - inset, top, zAt(0.07)],
    // Digital header â€” Keypad C4..R1
    'D2': [box.min.x + inset, top, zAt(0.11)],
    'D3': [box.min.x + inset, top, zAt(0.14)],
    'D4': [box.min.x + inset, top, zAt(0.17)],
    'D5': [box.min.x + inset, top, zAt(0.20)],
    'D6': [box.min.x + inset, top, zAt(0.24)],
    'D7': [box.min.x + inset, top, zAt(0.27)],
    'D8': [box.min.x + inset, top, zAt(0.31)],
    'D9': [box.min.x + inset, top, zAt(0.36)],
  };
}

// Ã¢â€â‚¬Ã¢â€â‚¬ Keypad Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬

const KEYPAD_TERMINAL_IDS = [
  'key-r1', 'key-r2', 'key-r3', 'key-r4',
  'key-c1', 'key-c2', 'key-c3', 'key-c4',
] as const;

function extractKeypadPinPositions(object: THREE.Object3D, localBox: THREE.Box3): Vec3[] {
  const size = localBox.getSize(new THREE.Vector3());
  const bodyVolume = size.x * size.y * size.z;
  const candidates: THREE.Vector3[] = [];

  object.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh) return;

    const meshBox = new THREE.Box3().setFromObject(mesh);
    const meshSize = meshBox.getSize(new THREE.Vector3());
    const volume = meshSize.x * meshSize.y * meshSize.z;
    if (volume > bodyVolume * 0.04) return;

    const center = meshBox.getCenter(new THREE.Vector3());
    const distFromBottom = center.y - localBox.min.y;
    if (distFromBottom < -size.y * 0.08 || distFromBottom > size.y * 0.35) return;

    candidates.push(center);
  });

  if (candidates.length < 8) return [];

  const anchorY = candidates.reduce((sum, p) => sum + p.y, 0) / candidates.length;
  const ribbonPins = candidates
    .filter((p) => Math.abs(p.y - anchorY) < size.y * 0.12)
    .sort((a, b) => a.x - b.x);

  const pins = (ribbonPins.length >= 8 ? ribbonPins : candidates.sort((a, b) => a.x - b.x)).slice(0, 8);
  return pins.map((p) => [p.x, p.y, p.z] as Vec3);
}

function useKeypad(target = 2.4) {
  const { scene } = useDiyGltf('/models/common/4x4 keypad ).glb');
  return useMemo(() => {
    const clone = scene.clone(true);
    const box = new THREE.Box3().setFromObject(clone);
    clone.scale.setScalar(target / Math.max(...box.getSize(new THREE.Vector3()).toArray()));
    const b2 = new THREE.Box3().setFromObject(clone);
    clone.position.sub(b2.getCenter(new THREE.Vector3()));
    clone.position.y += b2.getSize(new THREE.Vector3()).y / 2;
    clone.traverse((m) => { const mm = m as THREE.Mesh; if (mm.isMesh) { mm.castShadow = true; mm.receiveShadow = true; } });
    const localBox = new THREE.Box3().setFromObject(clone);
    const pinPositions = extractKeypadPinPositions(clone, localBox);
    return { object: clone, localBox, pinPositions };
  }, [scene, target]);
}

// Keypad ribbon: 8 pins along the bottom edge; R1-R4 then C1-C4 left->right.
function computeKeypadTerminals(
  localBox: THREE.Box3,
  position: Vec3,
  pinPositions?: Vec3[],
): Record<string, Vec3> {
  const toWorld = (local: Vec3): Vec3 => [
    position[0] + local[0],
    position[1] + local[1],
    position[2] + local[2],
  ];

  if (pinPositions && pinPositions.length >= 8) {
    const terms: Record<string, Vec3> = {};
    KEYPAD_TERMINAL_IDS.forEach((id, i) => { terms[id] = toWorld(pinPositions[i]); });
    return terms;
  }

  const w = localBox.max.x - localBox.min.x;
  const step = w / 8;
  const pinY = localBox.min.y + 0.02;
  const pinZ = (localBox.max.z + localBox.min.z) / 2;
  const x0 = localBox.min.x + step * 0.5;

  const terms: Record<string, Vec3> = {};
  KEYPAD_TERMINAL_IDS.forEach((id, i) => {
    terms[id] = toWorld([x0 + step * i, pinY, pinZ]);
  });
  return terms;
}

const KEYPAD_LABEL_Z: Record<string, number> = {
  'key-r1': 110, 'key-r2': 111, 'key-r3': 112, 'key-r4': 113,
  'key-c1': 114, 'key-c2': 115, 'key-c3': 116, 'key-c4': 117,
};

// Each label gets a unique [x, y, z] offset - zigzag high/mid/low with no shared heights.
function computeKeypadLabelOffsets(): Record<string, Vec3> {
  return {
    'key-r1': [-0.12, 1.40, -0.34],
    'key-r2': [-0.18, 1.10, -0.16],
    'key-r3': [-0.12, 0.65, -0.34],
    'key-r4': [-0.04, 1.25, -0.08],
    'key-c1': [0.04, 1.40, 0.08],
    'key-c2': [0.12, 1.10, 0.18],
    'key-c3': [0.18, 0.70, 0.30],
    'key-c4': [0.22, 1.28, 0.40],
  };
}

// Ã¢â€â‚¬Ã¢â€â‚¬ Wire Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬

function Wire({ from, to, color, sag = 0.5 }: { from: Vec3; to: Vec3; color: string; sag?: number }) {
  const mid: Vec3 = [(from[0] + to[0]) / 2, Math.max(from[1], to[1]) + sag, (from[2] + to[2]) / 2];
  const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(...from), new THREE.Vector3(...mid), new THREE.Vector3(...to));
  return <Line points={curve.getPoints(32)} color={color} lineWidth={3} />;
}


// Ã¢â€â‚¬Ã¢â€â‚¬ Terminal Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬

function Terminal({ position, label, color, active, connected, labelOffset, htmlCenter, htmlZIndex, onClick }: {
  position: Vec3; label: string; color: string;
  active?: boolean; connected?: boolean; labelOffset?: Vec3;
  htmlCenter?: boolean; htmlZIndex?: number; onClick?: () => void;
}) {
  const ref = useRef<THREE.Mesh>(null);
  
  const off: Vec3 = labelOffset ?? [0, 1.1, 0];
  return (
    <group position={position}>
      <mesh ref={ref} onClick={(e) => { e.stopPropagation(); onClick?.(); }}>
        <sphereGeometry args={[0.038, 10, 10]} />
        <meshStandardMaterial color={connected ? '#4caf50' : color} emissive={connected ? '#4caf50' : color} emissiveIntensity={active ? 3.0 : 1.2} toneMapped={false} />
      </mesh>
      <Line points={[[0, 0, 0], off]} color={connected ? '#4caf50' : color} lineWidth={1.5} dashed dashSize={0.09} gapSize={0.07} transparent opacity={0.85} />
      <Html center={htmlCenter ?? true} distanceFactor={6} position={off} zIndexRange={[20, 50]}>
        <button onClick={(e) => { e.stopPropagation(); onClick?.(); }} style={{
          background: active ? color : connected ? '#1b5e20' : 'rgba(0,0,0,0.82)',
          border: `2px solid ${connected ? '#4caf50' : color}`,
          color: active ? '#000' : '#fff', padding: '3px 8px', borderRadius: '8px',
          fontSize: '11px', fontWeight: 800, whiteSpace: 'nowrap', cursor: 'pointer',
          boxShadow: active ? `0 0 12px ${color}` : 'none', transition: 'all 0.15s',
          position: 'relative', zIndex: htmlZIndex,
          transform: htmlCenter === false ? 'translateX(-50%)' : undefined,
        }}>
          {connected ? ` ${label}` : label}
        </button>
      </Html>
    </group>
  );
}

// Ã¢â€â‚¬Ã¢â€â‚¬ PinMarker Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬

function PinMarker({ position, label, color, connected, labelOffset, onClick }: {
  position: Vec3; label: string; color: string;
  connected?: boolean; labelOffset?: Vec3; onClick?: () => void;
}) {
  const bg = connected ? '#4caf50' : color;
  const off: Vec3 = labelOffset ?? [0, 1.4, 0];
  return (
    <group position={position}>
      <mesh>
        <cylinderGeometry args={[0.045, 0.045, 0.06, 12]} />
        <meshStandardMaterial color={bg} emissive={bg} emissiveIntensity={connected ? 1.2 : 0.6} toneMapped={false} />
      </mesh>
      <Line points={[[0, 0, 0], off]} color={bg} lineWidth={1.2} dashed dashSize={0.07} gapSize={0.05} transparent opacity={0.75} />
      <Html center distanceFactor={6} position={off} zIndexRange={[20, 40]}>
        <button onClick={(e) => { e.stopPropagation(); onClick?.(); }} style={{
          background: connected ? '#1b5e20' : 'rgba(0,0,0,0.88)',
          border: `1.5px solid ${bg}`, color: '#fff',
          padding: '2px 6px', borderRadius: '6px', fontSize: '10px', fontWeight: 800,
          whiteSpace: 'nowrap', cursor: 'pointer', transition: 'all 0.15s',
          lineHeight: '1.3',
        }}>
          {connected ? ` ${label}` : label}
        </button>
      </Html>
    </group>
  );
}

// Ã¢â€â‚¬Ã¢â€â‚¬ Stage Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬

function Stage() {
  return <WiringLabStage />;
}

// Ã¢â€â‚¬Ã¢â€â‚¬ Scene Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬

function Scene({ onStatus, placedComponents, onRemoveComponent }: {
  onStatus: (msg: string, ok: boolean) => void;
  placedComponents: Set<string>;
  onRemoveComponent: (id: string) => void;
}) {
  const board = useArduinoGeom(BOARD_W);
  const pins = useMemo(() => computePins(board.box, board.top), [board]);
  const keypad = useKeypad(2.4);
  const oled = useOLED(1.6);

  const frontZ = board.box.max.z + 1.4;
  const powerX = board.box.max.x + 1.8;   // 5V, GND1, A4, A5
  const digitalX = board.box.min.x - 2.0; // D2-D9

  // Place each component beside the Arduino edge where its pins live
  const keypadPos: Vec3 = [digitalX, FLOOR_Y, frontZ];                 // D2-D9
  const oledPos: Vec3 = [powerX, FLOOR_Y, 0];                          // 5V, GND1, A4, A5

  const keypadPlaced = placedComponents.has('keypad');
  const oledPlaced = placedComponents.has('oled');

  const TERM_LABEL_OFFSET: Record<string, Vec3> = {
    ...computeKeypadLabelOffsets(),
    ...computeOLEDLabelOffsets(),
  };

  const terms = useMemo<Record<string, Vec3>>(() => ({
    ...(keypadPlaced ? computeKeypadTerminals(keypad.localBox, keypadPos, keypad.pinPositions) : {}),
    ...(oledPlaced ? computeOLEDTerminals(oled.localBox, oledPos, oled.pinPositions) : {}),
  }), [
    keypad.localBox, keypad.pinPositions, oled.localBox, oled.pinPositions,
    keypadPos[0], keypadPos[2], oledPos[0], oledPos[2],
    keypadPlaced, oledPlaced,
  ]);

  const { selected, setSelected, connections, setConnections } = useWiringLabSession();

  const totalTerms = (keypadPlaced ? 8 : 0) + (oledPlaced ? 4 : 0);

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

  const handleRemoveComponent = (compId: string) => {
    // Remove all connections tied to this component's terminals
    const prefixMap: Record<string, string[]> = {
      keypad: ['key-r1', 'key-r2', 'key-r3', 'key-r4', 'key-c1', 'key-c2', 'key-c3', 'key-c4'],
      oled: ['oled-vcc', 'oled-gnd', 'oled-sda', 'oled-scl'],
    };
    const toRemove = new Set(prefixMap[compId] ?? []);
    setConnections((prev) => {
      const next = { ...prev };
      toRemove.forEach((k) => delete next[k]);
      return next;
    });
    if (selected && toRemove.has(selected)) setSelected(null);
    onRemoveComponent(compId);
    onStatus(`Component removed. You can drag it back to re-place it.`, true);
  };

  const usedPins = new Set(Object.values(connections));

  const visiblePinIds = new Set([
    ...(keypadPlaced ? ['D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'D8', 'D9'] : []),
    ...(oledPlaced ? ['5V', 'GND1', 'A4', 'A5'] : []),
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

      {keypadPlaced && <group position={keypadPos}><primitive object={keypad.object} /></group>}
      {oledPlaced && <group position={oledPos}><primitive object={oled.object} /></group>}


      {Object.entries(pins)
        .filter(([id]) => visiblePinIds.has(id))
        .map(([id, pos]) => (
          <PinMarker key={id} position={pos as Vec3}
            label={PIN_META[id].label} color={PIN_META[id].color}
            connected={usedPins.has(id)}
            labelOffset={pinLabelOffsets[id]}
            onClick={() => handlePin(id)} />
        ))}

      {Object.entries(terms).map(([k, p]) => (
        <Terminal key={k} position={p}
          label={TERM_META[k].label} color={TERM_META[k].color}
          active={selected === k} connected={!!connections[k]}
          labelOffset={TERM_LABEL_OFFSET[k]}
          htmlCenter={k.startsWith('key-') || k.startsWith('oled-') ? false : undefined}
          htmlZIndex={KEYPAD_LABEL_Z[k]}
          onClick={() => handleTerminal(k)} />
      ))}

      {Object.entries(connections).map(([termId, pinId]) => {
        const from = terms[termId];
        const to = pins[pinId] as Vec3 | undefined;
        if (!from || !to) return null;
        return <Wire key={termId} from={from} to={to} color={WIRE_COLOR[termId]} />;
      })}
    </group>
  );
}

const COMPONENT_DEFS = [
  { id: 'keypad', label: '4x4 Keypad', modelUrl: '/models/common/4x4 keypad ).glb' },
  { id: 'oled', label: 'LCD I2C Display', modelUrl: OLED_MODEL_URL },
];

export interface WiringLabITProps { onComplete?: () => void; }

const CIRCUIT_LEGEND_LINES = [
    [
      { color: '#ff5252', text: 'LCD VCC->5V' },
      { color: '#90a4ae', text: 'LCD GND->GND' },
      { color: '#69f0ae', text: 'LCD SDA->A4' },
      { color: '#40c4ff', text: 'LCD SCL->A5' },
    ],
    [
      { color: '#ef5350', text: 'R1->D9' },
      { color: '#ff7043', text: 'R2->D8' },
      { color: '#ffa726', text: 'R3->D7' },
      { color: '#ffee58', text: 'R4->D6' },
      { color: '#66bb6a', text: 'C1->D5' },
      { color: '#26c6da', text: 'C2->D4' },
      { color: '#ab47bc', text: 'C3->D3' },
      { color: '#7e57c2', text: 'C4->D2' },
    ],
  ];

export default function WiringLabIT({ onComplete }: WiringLabITProps) {
  return (
    <WiringLabShell
      sessionKey="class7-it"
      componentDefs={COMPONENT_DEFS}
      totalConnections={12}
      completeToken="12/12"
      circuitLegendLines={CIRCUIT_LEGEND_LINES}
      circuitSpec={{
        correctConnections: CORRECT_CONNECTIONS,
        requiredComponentIds: COMPONENT_DEFS.map((component) => component.id),
      }}
      onComplete={onComplete}
      renderScene={({ onStatus, placedComponents, onRemoveComponent }) => (
        <Scene onStatus={onStatus} placedComponents={placedComponents} onRemoveComponent={onRemoveComponent} />
      )}
    />
  );
}
