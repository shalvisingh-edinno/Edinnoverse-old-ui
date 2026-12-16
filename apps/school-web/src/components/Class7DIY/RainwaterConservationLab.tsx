'use client';

// ════════════════════════════════════════════════════════════════════════
//  Smart Rainwater Conservation System - Interactive Wiring Lab
//  Rain Sensor Module + Servo Motor drag-and-drop wiring lab.
//  Circuit:
//    Sensor VCC -> 5V   |  Sensor GND -> GND1  |  Sensor A0 -> A0
//    Servo VCC  -> 5V   |  Servo GND  -> GND2  |  Servo SIG -> D8
// ════════════════════════════════════════════════════════════════════════

import { useMemo } from 'react';

import WiringLabShell, {
  BOARD_W,
  FLOOR_Y,
  WiringConnectionLines,
  WiringLabStage,
  WiringPinMarker,
  WiringTerminal,
  computePins,
  useArduinoGeom,
  usePinWiringHandlers,
  type Vec3,
} from '@/features/diy/shared/assembly';
import * as THREE from 'three';
import { useDiyGltf } from '@/features/diy/shared/models';

const TOTAL_CONNECTIONS = 6;

const CORRECT_CONNECTIONS: Record<string, string> = {
  'rain-vcc': '5V',
  'rain-gnd': 'GND1',
  'rain-ao': 'A0',
  'servo-vcc': '5V',
  'servo-gnd': 'GND2',
  'servo-signal': 'D8',
};

const TERM_META: Record<string, { label: string; color: string }> = {
  'rain-vcc': { label: 'Sensor VCC', color: '#ff5252' },
  'rain-gnd': { label: 'Sensor GND', color: '#546e7a' },
  'rain-ao': { label: 'Sensor A0', color: '#ab47bc' },
  'servo-vcc': { label: 'Servo VCC', color: '#ff7043' },
  'servo-gnd': { label: 'Servo GND', color: '#90a4ae' },
  'servo-signal': { label: 'Servo SIG', color: '#69f0ae' },
};

const PIN_META: Record<string, { label: string; color: string }> = {
  '5V': { label: '5V', color: '#ff5252' },
  GND1: { label: 'GND', color: '#546e7a' },
  GND2: { label: 'GND', color: '#90a4ae' },
  A0: { label: 'A0', color: '#ab47bc' },
  D8: { label: 'D8', color: '#69f0ae' },
};

const WIRE_COLOR: Record<string, string> = {
  'rain-vcc': '#ff5252',
  'rain-gnd': '#546e7a',
  'rain-ao': '#ab47bc',
  'servo-vcc': '#ff7043',
  'servo-gnd': '#90a4ae',
  'servo-signal': '#69f0ae',
};

const RAIN_TERMINAL_IDS = ['rain-vcc', 'rain-gnd', 'rain-ao'] as const;
const RAIN_PIN_FALLBACK: Vec3[] = [
  [0.55, 0.02, -0.22],
  [0.55, 0.02, 0.0],
  [0.55, 0.02, 0.22],
];

const RAIN_MODEL = '/models/common/rain-drop-sensor-module.glb';
const SERVO_MODEL = '/models/common/Servo Motor MG90.glb';

const PIN_LAYOUT = {
  D8: { side: 'left' as const, z: 0.36 },
  '5V': { side: 'right' as const, z: 0.4 },
  GND1: { side: 'right' as const, z: 0.37 },
  GND2: { side: 'right' as const, z: 0.34 },
  A0: { side: 'right' as const, z: 0.24 },
};

const TERM_LABEL_OFFSET: Record<string, Vec3> = {
  'rain-vcc': [0.75, 0.85, -0.12],
  'rain-gnd': [0.85, 0.55, 0],
  'rain-ao': [0.75, 0.85, 0.12],
  'servo-signal': [-0.75, 0.9, 0],
  'servo-vcc': [-0.85, 0.55, 0],
  'servo-gnd': [-0.75, 0.25, 0],
};

function clusterPinTipsAlongZ(tips: THREE.Vector3[], count: number): THREE.Vector3[] {
  if (tips.length < count) return [];
  const zMin = Math.min(...tips.map((p) => p.z));
  const zMax = Math.max(...tips.map((p) => p.z));
  const pins: THREE.Vector3[] = [];
  for (let i = 0; i < count; i++) {
    const targetZ = zMin + ((zMax - zMin) * (i + 0.5)) / count;
    const nearby = tips
      .slice()
      .sort((a, b) => Math.abs(a.z - targetZ) - Math.abs(b.z - targetZ))
      .slice(0, Math.max(6, Math.floor(tips.length / (count * 2))));
    const cx = nearby.reduce((sum, p) => sum + p.x, 0) / nearby.length;
    const cy = nearby.reduce((sum, p) => sum + p.y, 0) / nearby.length;
    const cz = nearby.reduce((sum, p) => sum + p.z, 0) / nearby.length;
    pins.push(new THREE.Vector3(cx, cy, cz));
  }
  return pins;
}

function extractRainPinPositions(object: THREE.Object3D, localBox: THREE.Box3): Vec3[] {
  const size = localBox.getSize(new THREE.Vector3());
  const tips: THREE.Vector3[] = [];
  const pinFaceMinX = localBox.max.x - size.x * 0.2;
  const maxTipY = localBox.min.y + size.y * 0.35;
  const v = new THREE.Vector3();
  object.updateMatrixWorld(true);
  object.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh || !mesh.geometry) return;
    const attr = mesh.geometry.getAttribute('position');
    if (!attr) return;
    for (let i = 0; i < attr.count; i++) {
      v.fromBufferAttribute(attr as THREE.BufferAttribute, i);
      v.applyMatrix4(mesh.matrixWorld);
      if (v.x >= pinFaceMinX && v.y <= maxTipY) tips.push(v.clone());
    }
  });
  const pins = clusterPinTipsAlongZ(tips, 3);
  return pins.length >= 3 ? pins.slice(0, 3).map((p) => [p.x, p.y, p.z] as Vec3) : [];
}

function useRainSensor(target = 2.1) {
  const { scene } = useDiyGltf(RAIN_MODEL);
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
      if (mm.isMesh) {
        mm.castShadow = true;
        mm.receiveShadow = true;
      }
    });
    const localBox = new THREE.Box3().setFromObject(clone);
    return { object: clone, localBox, pinPositions: extractRainPinPositions(clone, localBox) };
  }, [scene, target]);
}

function computeRainTerminals(
  localBox: THREE.Box3,
  position: Vec3,
  pinPositions?: Vec3[],
): Record<string, Vec3> {
  const toWorld = (local: Vec3): Vec3 => [
    position[0] + local[0],
    position[1] + local[1],
    position[2] + local[2],
  ];
  if (pinPositions && pinPositions.length >= 3) {
    const terms: Record<string, Vec3> = {};
    RAIN_TERMINAL_IDS.forEach((id, i) => {
      terms[id] = toWorld(pinPositions[i]);
    });
    return terms;
  }
  const terms: Record<string, Vec3> = {};
  RAIN_TERMINAL_IDS.forEach((id, i) => {
    terms[id] = toWorld(RAIN_PIN_FALLBACK[i]);
  });
  void localBox;
  return terms;
}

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
    if (Math.abs(center.x - centerX) < size.x * 0.2) return;
    candidates.push(center);
  });
  if (candidates.length < 3) return [];
  candidates.sort((a, b) => b.y - a.y);
  return candidates.slice(0, 3).map((p) => [p.x, p.y, p.z] as Vec3);
}

function useServoMotor(target = 2.0) {
  const { scene } = useDiyGltf(SERVO_MODEL);
  return useMemo(() => {
    const clone = scene.clone(true);
    const box = new THREE.Box3().setFromObject(clone);
    clone.scale.setScalar(target / Math.max(...box.getSize(new THREE.Vector3()).toArray()));
    const b2 = new THREE.Box3().setFromObject(clone);
    clone.position.sub(b2.getCenter(new THREE.Vector3()));
    clone.position.y += b2.getSize(new THREE.Vector3()).y / 2;
    clone.traverse((m) => {
      const mm = m as THREE.Mesh;
      if (mm.isMesh) {
        mm.castShadow = true;
        mm.receiveShadow = true;
      }
    });
    const localBox = new THREE.Box3().setFromObject(clone);
    return { object: clone, localBox, pinPositions: extractServoPinPositions(clone, localBox) };
  }, [scene, target]);
}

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
  const ids = ['servo-signal', 'servo-vcc', 'servo-gnd'] as const;
  if (pinPositions?.length === 3) {
    const terms: Record<string, Vec3> = {};
    ids.forEach((id, i) => {
      terms[id] = toWorld(pinPositions[i]);
    });
    return terms;
  }
  const h = localBox.max.y - localBox.min.y;
  const step = h * 0.18;
  const px = localBox.min.x - 0.08;
  const pz = (localBox.max.z + localBox.min.z) / 2;
  const topY = localBox.min.y + h * 0.72;
  return {
    'servo-signal': toWorld([px, topY, pz]),
    'servo-vcc': toWorld([px, topY - step, pz]),
    'servo-gnd': toWorld([px, topY - step * 2, pz]),
  };
}

function Scene({
  onStatus,
  placedComponents,
}: {
  onStatus: (msg: string, ok: boolean) => void;
  placedComponents: Set<string>;
}) {
  const board = useArduinoGeom(BOARD_W);
  const rain = useRainSensor(2.1);
  const servo = useServoMotor(2.0);
  const pins = useMemo(() => computePins(board.box, board.top, PIN_LAYOUT), [board]);

  const rainPlaced = placedComponents.has('rain-sensor');
  const servoPlaced = placedComponents.has('servo-motor');
  const midZ = (board.box.min.z + board.box.max.z) * 0.5;
  const rainPos: Vec3 = [board.box.max.x + 1.6, FLOOR_Y + 0.9, midZ];
  const servoPos: Vec3 = [board.box.min.x - 2.0, FLOOR_Y + 0.9, midZ];

  const terms = useMemo(
    () => ({
      ...(rainPlaced ? computeRainTerminals(rain.localBox, rainPos, rain.pinPositions) : {}),
      ...(servoPlaced ? computeServoTerminals(servo.localBox, servoPos, servo.pinPositions) : {}),
    }),
    [
      rainPlaced,
      servoPlaced,
      rain.localBox,
      rain.pinPositions,
      servo.localBox,
      servo.pinPositions,
      rainPos,
      servoPos,
    ],
  );

  const { handlePin, handleTerminal, selected, connections, usedPins } = usePinWiringHandlers(
    {
      correctConnections: CORRECT_CONNECTIONS,
      termMeta: TERM_META,
      pinMeta: PIN_META,
      totalConnections: TOTAL_CONNECTIONS,
    },
    onStatus,
  );

  const visiblePinIds = new Set([
    ...(rainPlaced ? ['5V', 'GND1', 'A0'] : []),
    ...(servoPlaced ? ['5V', 'GND2', 'D8'] : []),
  ]);

  return (
    <group>
      <WiringLabStage />
      <primitive object={board.object} />

      {rainPlaced && (
        <group position={rainPos}>
          <primitive object={rain.object} />
        </group>
      )}
      {servoPlaced && (
        <group position={servoPos}>
          <primitive object={servo.object} />
        </group>
      )}

      {Object.entries(pins)
        .filter(([id]) => visiblePinIds.has(id))
        .map(([id, pos]) => (
          <WiringPinMarker
            key={id}
            position={pos}
            label={PIN_META[id].label}
            color={PIN_META[id].color}
            connected={usedPins.has(id)}
            onClick={() => handlePin(id)}
          />
        ))}

      {Object.entries(terms).map(([k, p]) => (
        <WiringTerminal
          key={k}
          position={p}
          label={TERM_META[k].label}
          color={TERM_META[k].color}
          active={selected === k}
          connected={!!connections[k]}
          labelOffset={TERM_LABEL_OFFSET[k]}
          onClick={() => handleTerminal(k)}
        />
      ))}

      <WiringConnectionLines
        connections={connections}
        terms={terms}
        pins={pins}
        wireColors={WIRE_COLOR}
      />
    </group>
  );
}

useDiyGltf.preload('/models/common/arduino-uno.glb');
useDiyGltf.preload(RAIN_MODEL);
useDiyGltf.preload(SERVO_MODEL);

const COMPONENT_DEFS = [
  { id: 'rain-sensor', label: 'Rain Drop Sensor', modelUrl: RAIN_MODEL },
  { id: 'servo-motor', label: 'Servo Motor', modelUrl: SERVO_MODEL },
];

const CIRCUIT_LEGEND_LINES = [
  [
    { color: '#ff5252', text: 'Sensor VCC→5V' },
    { color: '#546e7a', text: 'Sensor GND→GND' },
  ],
  [{ color: '#ab47bc', text: 'Sensor A0→A0' }],
  [
    { color: '#ff7043', text: 'Servo VCC→5V' },
    { color: '#90a4ae', text: 'Servo GND→GND' },
  ],
  [{ color: '#69f0ae', text: 'Servo SIG→D8' }],
];

export interface RainwaterConservationLabProps {
  onComplete?: () => void;
}

export default function RainwaterConservationLab({ onComplete }: RainwaterConservationLabProps) {
  return (
    <WiringLabShell
      sessionKey="class7-smart-rainwater"
      componentDefs={COMPONENT_DEFS}
      totalConnections={TOTAL_CONNECTIONS}
      completeToken={`${TOTAL_CONNECTIONS}/${TOTAL_CONNECTIONS}`}
      circuitLegendLines={CIRCUIT_LEGEND_LINES}
      circuitSpec={{
        correctConnections: CORRECT_CONNECTIONS,
        requiredComponentIds: COMPONENT_DEFS.map((c) => c.id),
      }}
      onComplete={onComplete}
      renderScene={({ onStatus, placedComponents }) => (
        <Scene onStatus={onStatus} placedComponents={placedComponents} />
      )}
    />
  );
}
