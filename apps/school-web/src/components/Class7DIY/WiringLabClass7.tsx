
'use client';

// â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
//  Wiring Lab - Class 7: Smart Soil Display System
//  Self-contained, drop-in component.
//
//  GLB assets: /models/soil-dryness-detection/ (LMS files API + common catalog)
//
//  Circuit - 9 connections:
//    Sensor VCC  -> Arduino 5V
//    Sensor GND  -> Arduino GND
//    Sensor AO   -> Arduino A0
//    LED anode   -> Arduino D7
//    LED cathode -> Arduino GND
//    OLED VCC    -> Arduino 5V
//    OLED GND    -> Arduino GND
//    OLED SDA    -> Arduino A4
//    OLED SCL    -> Arduino A5
// â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•

import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Grid, Html, Line } from '@react-three/drei';

import WiringLabShell, {
  computeArduinoPinLabelOffsets,
  computeOLEDLabelOffsets,
  computeOLEDTerminals,
  useOLED,
  useWiringLabSession,
} from '@/features/diy/shared/assembly';
import { buildSoilCircuitLayout } from '@/features/diy/class-7/projects/soil-dryness-detection/circuit/soilCircuitLayout';
import { SOIL_PART_MODELS } from '@/features/diy/class-7/projects/soil-dryness-detection/soilDrynessAssets';
import {
  buildSnapshotFromSession,
  saveAssemblySnapshot,
} from '@/features/diy/shared/assembly/assemblySnapshot';
import * as THREE from 'three';
import { useDiyGltf } from '@/features/diy/shared/models';
import { DiyContactShadows } from '@/features/diy/shared/simulation/DiyContactShadows';

// â”€â”€ Types â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

type Vec3 = [number, number, number];

// â”€â”€ Constants â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

const FLOOR_Y = -0.14;
const BOARD_W = 5.2;

// Arduino-side connections (terminal -> Arduino pin)
const CORRECT_CONNECTIONS: Record<string, string> = {
  'sensor-vcc':  '5V',
  'sensor-gnd':  'GND1',
  'sensor-aout': 'A0',
  'led-anode':   'D7',
  'led-cathode': 'GND2',
  'oled-vcc':    '5V2',
  'oled-gnd':    'GND3',
  'oled-sda':    'A4',
  'oled-scl':    'A5',
};

// Probe<->Module connections (probe terminal -> module probe-side terminal)
// MD: "Sensor other two pins will be connected with the probe two pins (one-one each)"
const PROBE_CONNECTIONS: Record<string, string> = {
  'probe-a': 'module-probe-a',
  'probe-b': 'module-probe-b',
};

const TERM_META: Record<string, { label: string; color: string }> = {
  'sensor-vcc':      { label: 'Sensor VCC',    color: '#ff5252' },
  'sensor-gnd':      { label: 'Sensor GND',    color: '#90a4ae' },
  'sensor-aout':     { label: 'Sensor AO',     color: '#40c4ff' },
  'led-anode':       { label: 'LED +',         color: '#ffd740' },
  'led-cathode':     { label: 'LED -',         color: '#90a4ae' },
  'oled-vcc':        { label: 'OLED VCC',      color: '#ff5252' },
  'oled-gnd':        { label: 'OLED GND',      color: '#90a4ae' },
  'oled-sda':        { label: 'OLED SDA',      color: '#ce93d8' },
  'oled-scl':        { label: 'OLED SCL',      color: '#80cbc4' },
  'probe-a':        { label: 'Probe Pin A',   color: '#ff5252' },
  'probe-b':        { label: 'Probe Pin B',   color: '#90a4ae' },
  'module-probe-a': { label: 'Module Screw A', color: '#ff5252' },
  'module-probe-b': { label: 'Module Screw B', color: '#90a4ae' },
};

const PIN_META: Record<string, { label: string; color: string }> = {
  '5V':   { label: '5V',  color: '#ff5252' },
  'GND1': { label: 'GND', color: '#90a4ae' },
  'A0':   { label: 'A0',  color: '#40c4ff' },
  'D7':   { label: 'D7',  color: '#ffd740' },
  'GND2': { label: 'GND', color: '#90a4ae' },
  '5V2':  { label: '5V',  color: '#ff5252' },
  'GND3': { label: 'GND', color: '#90a4ae' },
  'A4':   { label: 'A4',  color: '#ce93d8' },
  'A5':   { label: 'A5',  color: '#80cbc4' },
};

const WIRE_COLOR: Record<string, string> = {
  'sensor-vcc':       '#e53935',
  'sensor-gnd':       '#424242',
  'sensor-aout':      '#2196f3',
  'led-anode':        '#fdd835',
  'led-cathode':      '#424242',
  'oled-vcc':         '#e53935',
  'oled-gnd':         '#424242',
  'oled-sda':         '#ab47bc',
  'oled-scl':         '#26a69a',
  'probe-a':          '#e53935',
  'probe-b':          '#424242',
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
  const { scene } = useDiyGltf(SOIL_PART_MODELS.arduino);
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

function computePins(box: THREE.Box3, top: number): Record<string, Vec3> {
  const inset = 0.18;
  // zAt maps 0->front(min.z) to 1->back(max.z)
  // Arduino UNO GLB: POWER/ANALOG header is toward back (high z fractions)
  // Digital header is toward front (low z fractions)
  // Matching real UNO layout from reference circuit diagram:
  const zAt = (f: number) => box.min.z + (box.max.z - box.min.z) * f;
  return {
    // Left edge - POWER + ANALOG IN header
    '5V':   [box.max.x - inset, top, zAt(0.41)],
    'GND1': [box.max.x - inset, top, zAt(0.37)], //sensor->arduino
    'A0':   [box.max.x - inset, top, zAt(0.24)],
    'A4':   [box.max.x - inset, top, zAt(0.10)],
    'A5':   [box.max.x - inset, top, zAt(0.07)],
    // Right edge - DIGITAL header
    'D7':   [box.min.x + inset, top, zAt(0.31)], //led->arduino
    'GND2': [box.min.x + inset, top, zAt(0.56)], //led->arduino
    // Right edge - additional 5V/GND for OLED (sharing power rail)
    '5V2':  [box.max.x - inset, top, zAt(0.41)],
    'GND3': [box.max.x - inset, top, zAt(0.34)], //oled->arduino
  };
}

// â”€â”€ Sensor Probe â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

const SENSOR_LAY_ROT: Vec3 = [-Math.PI / 2, 0, 0];

function useSensorProbe(target = 2.2) {
  const { scene } = useDiyGltf(SOIL_PART_MODELS.sensorProbe);
  return useMemo(() => {
    const clone = scene.clone(true);
    const box = new THREE.Box3().setFromObject(clone);
    const size = box.getSize(new THREE.Vector3());
    clone.scale.setScalar(target / Math.max(size.x, size.y, size.z));
    const b2 = new THREE.Box3().setFromObject(clone);
    clone.position.sub(b2.getCenter(new THREE.Vector3()));
    clone.position.y += b2.getSize(new THREE.Vector3()).y / 2;
    clone.traverse((m) => {
      const mm = m as THREE.Mesh;
      if (mm.isMesh) { mm.castShadow = true; mm.receiveShadow = true; }
    });
    const localBox = new THREE.Box3().setFromObject(clone);
    return { object: clone, localBox };
  }, [scene, target]);
}

// â”€â”€ Sensor Module â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

const SENSOR_ARDUINO_IDS = ['sensor-vcc', 'sensor-gnd', 'sensor-aout'] as const;
const SENSOR_PROBE_IDS = ['module-probe-a', 'module-probe-b'] as const;
// Measured from Soil Moisture sensor module.glb at lab scale (target 1.8).
// 4-pin row on -X (sensor VCC/GND/AO); 2-pin row on +X (module probe A/B).
const SENSOR_PIN_Y_INSET = 0.005;
const SENSOR_4PIN_X_INSET = 0.097;
const SENSOR_4PIN_Z_RATIOS = [-0.529, -0.176, 0.176] as const;
const MODULE_2PIN_X_INSET = 0.097;
const MODULE_2PIN_Z_RATIOS = [-0.176, 0.176] as const;

function is90DegreePinMesh(mesh: THREE.Mesh): boolean {
  let parent: THREE.Object3D | null = mesh.parent;
  while (parent) {
    if (parent.name?.includes('90degree pin')) return true;
    parent = parent.parent;
  }
  return false;
}

function extractSensorModulePinPositions(
  object: THREE.Object3D,
  localBox: THREE.Box3,
): { arduino: Vec3[]; probe: Vec3[] } {
  const size = localBox.getSize(new THREE.Vector3());
  const bodyVolume = size.x * size.y * size.z;
  const centerX = (localBox.max.x + localBox.min.x) / 2;
  const sensorTips: THREE.Vector3[] = [];
  const moduleTips: THREE.Vector3[] = [];

  object.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh) return;

    const meshBox = new THREE.Box3().setFromObject(mesh);
    const meshSize = meshBox.getSize(new THREE.Vector3());
    const volume = meshSize.x * meshSize.y * meshSize.z;

    if (!is90DegreePinMesh(mesh) || volume <= bodyVolume * 0.0008) return;

    const tipX = (meshBox.min.x + meshBox.max.x) / 2;
    const tip = new THREE.Vector3(
      tipX,
      localBox.min.y + SENSOR_PIN_Y_INSET,
      (meshBox.min.z + meshBox.max.z) / 2,
    );

    if (tipX < centerX - size.x * 0.25) {
      sensorTips.push(tip);
    } else if (tipX > centerX + size.x * 0.25) {
      moduleTips.push(tip);
    }
  });

  const dedupe = (points: THREE.Vector3[], eps: number): THREE.Vector3[] => {
    const out: THREE.Vector3[] = [];
    points.forEach((p) => {
      if (!out.some((q) => Math.abs(q.x - p.x) < eps && Math.abs(q.z - p.z) < eps)) out.push(p);
    });
    return out;
  };

  const sensorSorted = dedupe(sensorTips, size.z * 0.08).sort((a, b) => a.z - b.z);
  let arduino: Vec3[] = [];

  if (sensorSorted.length >= 3) {
    const pick = sensorSorted.length >= 4 ? sensorSorted.slice(0, 3) : sensorSorted;
    arduino = pick.map((p) => [p.x, p.y, p.z] as Vec3);
  } else if (sensorSorted.length === 2) {
    const midZ = (sensorSorted[0].z + sensorSorted[1].z) / 2;
    arduino = [
      [sensorSorted[0].x, sensorSorted[0].y, sensorSorted[0].z],
      [sensorSorted[0].x, sensorSorted[0].y, midZ],
      [sensorSorted[1].x, sensorSorted[1].y, sensorSorted[1].z],
    ];
  }

  const probe = dedupe(moduleTips, size.z * 0.08)
    .sort((a, b) => a.z - b.z)
    .slice(0, 2)
    .map((p) => [p.x, p.y, p.z] as Vec3);

  return { arduino, probe };
}

function useSensorModule(target = 1.8) {
  const { scene } = useDiyGltf(SOIL_PART_MODELS.sensorModule);
  return useMemo(() => {
    const clone = scene.clone(true);
    const box = new THREE.Box3().setFromObject(clone);
    const size = box.getSize(new THREE.Vector3());
    clone.scale.setScalar(target / Math.max(size.x, size.y, size.z));
    const b2 = new THREE.Box3().setFromObject(clone);
    clone.position.sub(b2.getCenter(new THREE.Vector3()));
    clone.position.y += b2.getSize(new THREE.Vector3()).y / 2;
    clone.traverse((m) => {
      const mm = m as THREE.Mesh;
      if (mm.isMesh) { mm.castShadow = true; mm.receiveShadow = true; }
    });
    const localBox = new THREE.Box3().setFromObject(clone);
    const pinPositions = extractSensorModulePinPositions(clone, localBox);
    return { object: clone, localBox, pinPositions };
  }, [scene, target]);
}

// 4-pin side (-X): sensor VCC/GND/AO; 2-pin side (+X): module probe A/B.
function computeSensorTerminals(
  localBox: THREE.Box3,
  position: Vec3,
  pinPositions?: { arduino: Vec3[]; probe: Vec3[] },
): Record<string, Vec3> {
  const toWorld = (local: Vec3): Vec3 => [
    position[0] + local[0],
    position[1] + local[1],
    position[2] + local[2],
  ];

  const terms: Record<string, Vec3> = {};

  if (pinPositions && pinPositions.arduino.length >= 3) {
    SENSOR_ARDUINO_IDS.forEach((id, i) => { terms[id] = toWorld(pinPositions.arduino[i]); });
  } else {
    const halfZ = (localBox.max.z - localBox.min.z) / 2;
    const pinX = localBox.min.x + SENSOR_4PIN_X_INSET;
    const pinY = localBox.min.y + SENSOR_PIN_Y_INSET;
    SENSOR_ARDUINO_IDS.forEach((id, i) => {
      terms[id] = toWorld([pinX, pinY, halfZ * SENSOR_4PIN_Z_RATIOS[i]]);
    });
  }

  if (pinPositions && pinPositions.probe.length >= 2) {
    SENSOR_PROBE_IDS.forEach((id, i) => { terms[id] = toWorld(pinPositions.probe[i]); });
  } else {
    const halfZ = (localBox.max.z - localBox.min.z) / 2;
    const pinX = localBox.max.x - MODULE_2PIN_X_INSET;
    const pinY = localBox.min.y + SENSOR_PIN_Y_INSET;
    SENSOR_PROBE_IDS.forEach((id, i) => {
      terms[id] = toWorld([pinX, pinY, halfZ * MODULE_2PIN_Z_RATIOS[i]]);
    });
  }

  return terms;
}

function computeSensorLabelOffsets(): Record<string, Vec3> {
  return {
    'sensor-vcc':     [-0.45, 0.35, -0.20],
    'sensor-gnd':     [-0.50, 0.55,  0.00],
    'sensor-aout':    [-0.45, 0.35,  0.12],
    'module-probe-a': [ 0.45, 0.35, -0.08],
    'module-probe-b': [ 0.45, 0.55,  0.08],
  };
}

// â”€â”€ Wire â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

function Wire({ from, to, color, sag = 0.6, radius = 0.035 }: {
  from: Vec3; to: Vec3; color: string; sag?: number; radius?: number;
}) {
  const mid: Vec3 = [
    (from[0] + to[0]) / 2,
    Math.max(from[1], to[1]) + sag,
    (from[2] + to[2]) / 2,
  ];
  const points = [
    new THREE.Vector3(...from),
    new THREE.Vector3(...mid),
    new THREE.Vector3(...to),
  ];
  const curve = new THREE.QuadraticBezierCurve3(...(points as [THREE.Vector3, THREE.Vector3, THREE.Vector3]));
  const pts = curve.getPoints(32);
  return (
    <Line points={pts} color={color} lineWidth={3} />
  );
}

// â”€â”€ LED â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

function LEDGrounded({ position, lit }: { position: Vec3; lit: boolean }) {
  const ref = useRef<THREE.PointLight>(null);
  useFrame(({ clock }) => {
    if (ref.current && lit) {
      ref.current.intensity = 1.2 + Math.sin(clock.getElapsedTime() * 4) * 0.3;
    }
  });
  const led = useScaledGLTF(SOIL_PART_MODELS.led, 0.8);
  return (
    <group position={position}>
      <primitive object={led} />
      <pointLight ref={ref} color="#ff6600" intensity={lit ? 1.2 : 0} distance={3} />
      {lit && (
        <mesh>
          <sphereGeometry args={[0.18, 16, 16]} />
          <meshStandardMaterial color="#ff6600" emissive="#ff6600" emissiveIntensity={2.5} toneMapped={false} transparent opacity={0.6} />
        </mesh>
      )}
    </group>
  );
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
        <sphereGeometry args={[0.13, 14, 14]} />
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
            padding: '3px 8px',
            borderRadius: '8px',
            fontSize: '11px',
            fontWeight: 800,
            whiteSpace: 'nowrap',
            cursor: 'pointer',
            boxShadow: active ? `0 0 12px ${color}` : 'none',
            transition: 'all 0.15s',
            transform: htmlCenter === false ? 'translateX(-50%)' : undefined,
          }}
        >
          {connected ? ` ${label}` : label}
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
  const off: Vec3 = labelOffset ?? [0, 0.85, 0];
  return (
    <group position={position}>
      <mesh ref={ref}>
        <cylinderGeometry args={[active ? 0.15 : 0.11, active ? 0.15 : 0.11, 0.07, 16]} />
        <meshStandardMaterial
          color={bg} emissive={bg}
          emissiveIntensity={active ? 1.6 : dim ? 0.12 : 0.6}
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
            padding: '4px 10px',
            borderRadius: '8px',
            fontSize: '12px',
            fontWeight: 800,
            whiteSpace: 'nowrap',
            cursor: onClick ? 'pointer' : 'default',
            boxShadow: active ? `0 0 14px ${color}` : 'none',
            transition: 'all 0.15s',
          }}
        >
          {connected ? ` ${label}` : label}
        </button>
      </Html>
    </group>
  );
}

// â”€â”€ Stage (lights, grid, shadows) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

function Stage() {
  return (
    <>
      <ambientLight intensity={1.1} />
      <directionalLight position={[5, 9, 5]} intensity={1.5} castShadow shadow-mapSize={[2048, 2048]} />
      <directionalLight position={[-5, 5, 3]} intensity={0.7} />
      <Grid
        args={[40, 40]}
        position={[0, FLOOR_Y, 0]}
        cellSize={0.6}
        cellThickness={0.4}
        cellColor="#1a2e1a"
        sectionSize={3}
        sectionThickness={0.8}
        sectionColor="#243824"
        fadeDistance={26}
        infiniteGrid
      />
      <DiyContactShadows position={[0, FLOOR_Y + 0.01, 0]} opacity={0.5} scale={20} blur={2} />
      <hemisphereLight args={['#e2e8f0', '#334155', 0.55]} />
    </>
  );
}

// â”€â”€ Scene â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

const COMPONENT_TERMINALS: Record<string, string[]> = {
  'sensor-module': ['sensor-vcc', 'sensor-gnd', 'sensor-aout', 'module-probe-a', 'module-probe-b'],
  'sensor-probe':  ['probe-a', 'probe-b'],
  'led':           ['led-anode', 'led-cathode'],
  'oled':          ['oled-gnd', 'oled-vcc', 'oled-scl', 'oled-sda'],
};

function Scene({ onStatus, placedComponents }: {
  onStatus: (msg: string, ok: boolean) => void;
  placedComponents: Set<string>;
}) {
  const board = useArduinoGeom(BOARD_W);
  const pins = useMemo(() => computePins(board.box, board.top), [board]);

  const sensorProbe  = useSensorProbe(2.2);
  const sensorModule = useSensorModule(1.8);
  const oled         = useOLED(1.6, SOIL_PART_MODELS.oled);

  const boardDepth = board.box.max.z - board.box.min.z;
  const pinZ = (f: number) => board.box.min.z + boardDepth * f;
  const powerX = board.box.max.x + 1.8;   // 5V, GND1, A0, A4, A5, 5V2, GND3 (power/analog header on max.x)
  const digitalX = board.box.min.x - 1.8; // D7, GND2 (digital header on min.x)

  // Place each component beside the Arduino edge where its pins live
  const sensorPinZ = pinZ(0.34); // avg of 5V/GND1/A0 pin row (z fractions 0.41, 0.37, 0.24)
  const PROBE_MODULE_GAP = 0.5;
  const modulePos: Vec3 = [powerX, FLOOR_Y, sensorPinZ + 0.4];             // 5V, GND1, A0
  const probePos: Vec3 = [                                                  // probe <-> module (+X face)
    powerX + sensorModule.localBox.max.x + PROBE_MODULE_GAP - sensorProbe.localBox.min.x,
    FLOOR_Y,
    sensorPinZ - 0.7,
  ];
  const oledPos:   Vec3 = [powerX, FLOOR_Y, board.box.min.z - 0.5];       // 5V2, GND3, A4, A5 (front analog row)
  const ledPos:    Vec3 = [digitalX, FLOOR_Y, pinZ(0.43)];                // D7, GND2 (z fractions 0.31, 0.56)

  const probePlaced  = placedComponents.has('sensor-probe');
  const modulePlaced = placedComponents.has('sensor-module');
  const ledPlaced    = placedComponents.has('led');
  const oledPlaced   = placedComponents.has('oled');

  const terms = useMemo<Record<string, Vec3>>(() => ({
    ...(modulePlaced ? computeSensorTerminals(sensorModule.localBox, modulePos, sensorModule.pinPositions) : {}),
    ...(probePlaced ? {
      // Probe top-edge: 2 pins facing the module
      'probe-a': [probePos[0] - 0.18, probePos[1] + sensorProbe.localBox.max.y + 0.10, probePos[2]] as Vec3,
      'probe-b': [probePos[0] + 0.18, probePos[1] + sensorProbe.localBox.max.y + 0.10, probePos[2]] as Vec3,
    } : {}),
    ...(ledPlaced ? {
      'led-anode':   [ledPos[0] - 0.28, FLOOR_Y + 0.5, ledPos[2]] as Vec3,
      'led-cathode': [ledPos[0] + 0.28, FLOOR_Y + 0.5, ledPos[2]] as Vec3,
    } : {}),
    ...(oledPlaced ? computeOLEDTerminals(oled.localBox, oledPos, oled.pinPositions) : {}),
  }), [
    sensorModule.localBox, sensorModule.pinPositions, sensorProbe.localBox, oled.localBox, oled.pinPositions,
    modulePos[0], modulePos[2], probePos[0], probePos[1], probePos[2],
    ledPos[0], ledPos[2], oledPos[0], oledPos[2],
    modulePlaced, probePlaced, ledPlaced, oledPlaced,
  ]);

  const {
    selected, setSelected, connections, setConnections, probeConnections, setProbeConnections,
  } = useWiringLabSession();
  const prevPlacedRef = useRef(placedComponents);

  useEffect(() => {
    const prev = prevPlacedRef.current;
    prevPlacedRef.current = placedComponents;
    const removed = Array.from(prev).filter((id) => !placedComponents.has(id));
    if (removed.length === 0) return;

    const cleared = new Set(removed.flatMap((id) => COMPONENT_TERMINALS[id] ?? []));
    setConnections((conn) => {
      const next = { ...conn };
      Object.keys(next).forEach((k) => { if (cleared.has(k)) delete next[k]; });
      return next;
    });
    setProbeConnections((conn) => {
      const next = { ...conn };
      Object.keys(next).forEach((k) => {
        if (cleared.has(k) || cleared.has(next[k])) delete next[k];
      });
      return next;
    });
    setSelected((s) => (s && cleared.has(s) ? null : s));
  }, [placedComponents]);

  const done       = Object.keys(connections).length + Object.keys(probeConnections).length;
  const totalTerms = (modulePlaced ? 3 : 0) + (probePlaced ? 2 : 0) + (ledPlaced ? 2 : 0) + (oledPlaced ? 4 : 0);
  const probeValues = new Set(Object.values(probeConnections));
  const isTermConnected = (termId: string) =>
    !!connections[termId] || !!probeConnections[termId] || probeValues.has(termId);

  const handlePin = (pinId: string) => {
    if (!selected) {
      onStatus('Click a glowing terminal on a component first.', false);
      return;
    }
    if (CORRECT_CONNECTIONS[selected] === pinId) {
      const next = { ...connections, [selected]: pinId };
      setConnections(next);
      onStatus(
        `${TERM_META[selected].label} -> ${PIN_META[pinId].label} connected! (${Object.keys(next).length + Object.keys(probeConnections).length}/${totalTerms})`,
        true,
      );
      if (
        Object.keys(next).length + Object.keys(probeConnections).length === totalTerms - 2
        && Object.keys(probeConnections).length < 2
      ) {
        setTimeout(() => {
          onStatus(
            'Arduino wiring done! Last step: click Probe Pin A -> Module Screw A, then Pin B -> Screw B.',
            true,
          );
        }, 1200);
      }
      setSelected(null);
    } else {
      onStatus(
        `${TERM_META[selected].label} does not connect to ${PIN_META[pinId].label}. Try another pin.`,
        false,
      );
    }
  };

  const handleTerminal = (termId: string) => {
    // Probe terminals connect to module probe-side terminals (not Arduino pins)
    if (termId === 'probe-a' || termId === 'probe-b') {
      if (probeConnections[termId]) {
        onStatus(`${TERM_META[termId].label} is already connected.`, true);
        return;
      }
      setSelected(termId);
      onStatus(`${TERM_META[termId].label} selected - now click the matching screw terminal on the Sensor Module.`, true);
      return;
    }
    // Module probe-side screw terminals connect to probe terminals
    if (termId === 'module-probe-a' || termId === 'module-probe-b') {
      if (!selected || (selected !== 'probe-a' && selected !== 'probe-b')) {
        onStatus('Select a Probe pin first, then click the matching screw terminal on the module.', false);
        return;
      }
      const expectedModule = PROBE_CONNECTIONS[selected];
      if (expectedModule === termId) {
        const next = { ...probeConnections, [selected]: termId };
        setProbeConnections(next);
        onStatus(`${TERM_META[selected].label} -> ${TERM_META[termId].label} connected! (${Object.keys(connections).length + Object.keys(next).length}/${totalTerms})`, true);
        setSelected(null);
      } else {
        onStatus(`Wrong connection. Match Pin A -> Screw A, Pin B -> Screw B.`, false);
      }
      return;
    }
    if (connections[termId]) {
      onStatus(`${TERM_META[termId].label} is already connected.`, true);
      return;
    }
    setSelected(termId);
    onStatus(`${TERM_META[termId].label} selected - now click the correct Arduino pin.`, true);
  };

  const usedPins = new Set(Object.values(connections));

  const visiblePinIds = new Set([
    ...(modulePlaced ? ['5V', 'GND1', 'A0'] : []),
    ...(ledPlaced    ? ['D7', 'GND2']       : []),
    ...(oledPlaced   ? ['5V2', 'GND3', 'A4', 'A5'] : []),
  ]);
  const visiblePinKey = Array.from(visiblePinIds).sort().join(',');
  const pinLabelOffsets = useMemo(
    () => computeArduinoPinLabelOffsets(pins, visiblePinIds),
    [pins, visiblePinKey],
  );

  const TERM_LABEL_OFFSET: Record<string, Vec3> = {
    ...computeSensorLabelOffsets(),
    ...computeOLEDLabelOffsets(),
    'probe-a':          [-0.3, 0.6,  0.0],
    'probe-b':          [ 0.3, 0.6,  0.0],
    'led-anode':        [-0.5, 0.7,  0.0],
    'led-cathode':      [ 0.5, 0.7,  0.0],
  };

  const layoutSnapshot = useMemo(
    () =>
      buildSoilCircuitLayout({
        placedComponents,
        connections,
        probeConnections,
        terms,
        pins,
        componentPositions: {
          probe: probePlaced ? probePos : undefined,
          module: modulePlaced ? modulePos : undefined,
          led: ledPlaced ? [ledPos[0], FLOOR_Y + 0.45, ledPos[2]] as Vec3 : undefined,
          oled: oledPlaced ? oledPos : undefined,
        },
      }),
    [
      placedComponents,
      connections,
      probeConnections,
      terms,
      pins,
      probePlaced,
      modulePlaced,
      ledPlaced,
      oledPlaced,
      probePos,
      modulePos,
      ledPos,
      oledPos,
    ],
  );

  useEffect(() => {
    if (placedComponents.size === 0) return;
    saveAssemblySnapshot(
      'class7-agri-soil',
      buildSnapshotFromSession(
        'class7-agri-soil',
        'soil-dryness-detection',
        Array.from(placedComponents),
        connections,
        probeConnections,
        layoutSnapshot,
        done === 11,
      ),
    );
  }, [layoutSnapshot, connections, probeConnections, placedComponents, done]);

  return (
    <group>
      <Stage />
      <primitive object={board.object} />

      {probePlaced && (
        <group position={probePos} rotation={SENSOR_LAY_ROT}>
          <primitive object={sensorProbe.object} />
        </group>
      )}

      {modulePlaced && (
        <group position={modulePos}>
          <primitive object={sensorModule.object} />
        </group>
      )}

      {ledPlaced && (
        <Suspense fallback={null}>
          <LEDGrounded position={[ledPos[0], FLOOR_Y + 0.45, ledPos[2]]} lit={done === 11} />
        </Suspense>
      )}

      {oledPlaced && (
        <group position={oledPos}>
          <primitive object={oled.object} />
        </group>
      )}

      {Object.entries(pins)
        .filter(([k]) => visiblePinIds.has(k))
        .map(([k, p]) => (
          <PinMarker
            key={k}
            position={p}
            label={PIN_META[k].label}
            color={PIN_META[k].color}
            active={false}
            dim={false}
            connected={usedPins.has(k)}
            labelOffset={pinLabelOffsets[k]}
            onClick={() => handlePin(k)}
          />
        ))}

      {Object.entries(terms).map(([k, p]) => (
        <Terminal
          key={k}
          position={p}
          label={TERM_META[k].label}
          color={TERM_META[k].color}
          active={selected === k}
          connected={isTermConnected(k)}
          labelOffset={TERM_LABEL_OFFSET[k]}
          htmlCenter={k.startsWith('sensor-') || k.startsWith('module-probe-') || k.startsWith('oled-') ? false : undefined}
          onClick={() => handleTerminal(k)}
        />
      ))}

      {Object.entries(connections).map(([termId, pinId]) => (
        <Wire
          key={termId}
          from={terms[termId]}
          to={pins[pinId]}
          color={WIRE_COLOR[termId]}
          sag={0.5}
        />
      ))}

      {Object.entries(probeConnections).map(([probeTermId, moduleTermId]) => (
        <Wire
          key={probeTermId}
          from={terms[probeTermId]}
          to={terms[moduleTermId]}
          color={WIRE_COLOR[probeTermId]}
          sag={0.3}
        />
      ))}
    </group>
  );
}

// â”€â”€ Preload â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

useDiyGltf.preload(SOIL_PART_MODELS.arduino);
useDiyGltf.preload(SOIL_PART_MODELS.led);
useDiyGltf.preload(SOIL_PART_MODELS.sensorProbe);
useDiyGltf.preload(SOIL_PART_MODELS.sensorModule);
useDiyGltf.preload(SOIL_PART_MODELS.oled);

// â”€â”€ COMPONENT_DEFS â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

const COMPONENT_DEFS = [
  { id: 'sensor-module', label: 'Sensor Module (PCB)', modelUrl: SOIL_PART_MODELS.sensorModule },
  { id: 'sensor-probe',  label: 'Sensor Probe',        modelUrl: SOIL_PART_MODELS.sensorProbe },
  { id: 'led',           label: 'LED',                 modelUrl: SOIL_PART_MODELS.led },
  { id: 'oled',          label: 'OLED Display',        modelUrl: SOIL_PART_MODELS.oled },
];

// â”€â”€ Public component â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

export interface WiringLabClass7Props { onComplete?: () => void; }

const CIRCUIT_LEGEND_LINES = [
    [
      { color: '#ff5252', text: 'VCC->5V' },
      { color: '#90a4ae', text: 'GND->GND' },
      { color: '#40c4ff', text: 'AO->A0' },
    ],
    [
      { color: '#ffd740', text: 'LED+->D7' },
      { color: '#90a4ae', text: 'LED-->GND' },
    ],
    [
      { color: '#ff5252', text: 'OLED VCC->5V' },
      { color: '#90a4ae', text: 'GND->GND' },
      { color: '#ce93d8', text: 'SDA->A4' },
      { color: '#80cbc4', text: 'SCL->A5' },
    ],
    [
      { color: '#ff5252', text: 'Probe A->Screw A' },
      { color: '#90a4ae', text: 'Probe B->Screw B' },
    ],
  ];

export default function WiringLabClass7({ onComplete }: WiringLabClass7Props) {
  return (
    <WiringLabShell
      sessionKey="class7-agri-soil"
      componentDefs={COMPONENT_DEFS}
      totalConnections={11}
      completeToken="11/11"
      circuitLegendLines={CIRCUIT_LEGEND_LINES}
      placedWiringHint="Step 2: Wire 9 connections to Arduino, then connect Probe Pin A -> Screw A and Pin B -> Screw B on the module (11 total)."
      circuitSpec={{
        correctConnections: CORRECT_CONNECTIONS,
        requiredComponentIds: COMPONENT_DEFS.map((component) => component.id),
        probeModuleConnections: PROBE_CONNECTIONS,
      }}
      onComplete={onComplete}
      renderScene={({ onStatus, placedComponents }) => (
        <Scene onStatus={onStatus} placedComponents={placedComponents} />
      )}
    />
  );
}
