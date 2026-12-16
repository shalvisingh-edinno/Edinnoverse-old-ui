'use client';

/** Class 10 — Smart Car Wiper System: 13 connections from the circuit table. */

import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import WiringLabShell, {
  BOARD_W,
  FLOOR_Y,
  OLED_MODEL_URL,
  RAIN_SENSOR_MODEL_URL,
  SERVO_MODEL_URL,
  WiringLabStage,
  WiringPinMarker,
  WiringTerminal,
  WiringWire,
  computeArduinoPinLabelOffsets,
  computeOLEDLabelOffsets,
  computeOLEDTerminals,
  computePins,
  computeServoLabelOffsets,
  computeServoTerminals,
  useArduinoGeom,
  useOLED,
  usePinWiringHandlers,
  useRainSensor,
  useServoMotor,
  useWiringLabSession,
  type PinLayoutEntry,
  type Vec3,
} from '@/features/diy/shared/assembly';
import { useDiyGltf } from '@/features/diy/shared/models';
import {
  loadWiperAssembly,
  saveWiperAssembly,
  WIPER_ASSEMBLY_SESSION_KEY,
} from '@/features/diy/class-10/projects/smart-car-wiper/labProgress';

const TOTAL = 13;

const LEFT_SERVO_IDS = ['left-signal', 'left-vcc', 'left-gnd'] as const;
const RIGHT_SERVO_IDS = ['right-signal', 'right-vcc', 'right-gnd'] as const;

type RainHeader = {
  /** Header pin tips in the module's own frame, ordered VCC, GND, AO. */
  pins: [Vec3, Vec3, Vec3];
  /** True when the header is on the +X face and the module must turn to face the Uno. */
  headerOnMaxX: boolean;
};

/**
 * Finds the four header pins (AO, DO, GND, VCC) on the rain module.
 * The face whose low vertices split into the most separate pins along Z is the header.
 */
function findRainHeader(object: THREE.Object3D, localBox: THREE.Box3): RainHeader | null {
  const size = localBox.getSize(new THREE.Vector3());
  object.updateMatrixWorld(true);
  const toLocal = object.matrixWorld.clone().invert().premultiply(object.matrix);
  const points: THREE.Vector3[] = [];
  const v = new THREE.Vector3();
  object.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh || !mesh.geometry) return;
    const attr = mesh.geometry.getAttribute('position');
    if (!attr) return;
    for (let i = 0; i < attr.count; i++) {
      v.fromBufferAttribute(attr as THREE.BufferAttribute, i)
        .applyMatrix4(mesh.matrixWorld)
        .applyMatrix4(toLocal);
      points.push(v.clone());
    }
  });

  const band = size.x * 0.08;
  const maxY = localBox.min.y + size.y * 0.6;
  const gap = size.z * 0.025;

  function clusters(face: 'minX' | 'maxX'): THREE.Vector3[] {
    const edge = face === 'minX' ? localBox.min.x : localBox.max.x;
    const near = points
      .filter((p) => Math.abs(p.x - edge) <= band && p.y <= maxY)
      .sort((a, b) => a.z - b.z);
    const groups: THREE.Vector3[][] = [];
    for (const p of near) {
      const last = groups[groups.length - 1];
      if (last && p.z - last[last.length - 1]!.z <= gap) last.push(p);
      else groups.push([p]);
    }
    return groups
      .filter((g) => g.length >= 3)
      .map((g) => {
        const tipX = face === 'minX' ? Math.min(...g.map((p) => p.x)) : Math.max(...g.map((p) => p.x));
        const y = g.reduce((s, p) => s + p.y, 0) / g.length;
        const z = g.reduce((s, p) => s + p.z, 0) / g.length;
        return new THREE.Vector3(tipX, y, z);
      });
  }

  const minGroups = clusters('minX');
  const maxGroups = clusters('maxX');
  const score = (n: number) => (n === 4 ? 100 : n >= 3 ? 50 - Math.abs(n - 4) : n);
  const useMax = score(maxGroups.length) > score(minGroups.length);
  const tips = useMax ? maxGroups : minGroups;
  if (tips.length < 3) return null;

  const four =
    tips.length === 4
      ? tips
      : [...tips]
          .sort((a, b) => a.z - b.z)
          .filter((_, i, arr) => arr.length <= 4 || i % Math.ceil(arr.length / 4) === 0)
          .slice(0, 4);
  if (four.length < 4) return null;

  const silk = useMax ? four : [...four].reverse();
  const [ao, , gnd, vcc] = silk;
  const asVec = (p: THREE.Vector3): Vec3 => [p.x, p.y, p.z];
  return { pins: [asVec(vcc!), asVec(gnd!), asVec(ao!)], headerOnMaxX: useMax };
}

const RAIN_IDS = ['rain-vcc', 'rain-gnd', 'rain-ao'] as const;

const RAIN_LABEL_OFFSETS: Record<string, Vec3> = {
  'rain-vcc': [0.35, 1.15, 0.3],
  'rain-gnd': [0.45, 0.85, 0],
  'rain-ao': [0.35, 0.55, -0.3],
};

/**
 * Same Uno holes as the other Class 10 labs.
 * inset 0.26 is the header hole center. Markers are seated with y - 0.2.
 * One 5V hole (4 wires). Two GND holes (2 wires each).
 * A shared hole turns green only when every wire on it is connected.
 */
const PIN_LAYOUT: Record<string, PinLayoutEntry> = {
  '5V': { side: 'right', z: 0.4, inset: 0.26 },
  GND1: { side: 'right', z: 0.372, inset: 0.26 },
  GND2: { side: 'right', z: 0.344, inset: 0.26 },
  A0: { side: 'right', z: 0.23, inset: 0.26 },
  A4: { side: 'right', z: 0.11, inset: 0.26 },
  A5: { side: 'right', z: 0.08, inset: 0.26 },
  D9: { side: 'left', z: 0.39, inset: 0.26 },
  D10: { side: 'left', z: 0.42, inset: 0.26 },
};

const CORRECT_CONNECTIONS: Record<string, string> = {
  'rain-vcc': '5V',
  'rain-gnd': 'GND1',
  'rain-ao': 'A0',
  'oled-vcc': '5V',
  'oled-gnd': 'GND1',
  'oled-sda': 'A4',
  'oled-scl': 'A5',
  'left-vcc': '5V',
  'left-gnd': 'GND2',
  'left-signal': 'D9',
  'right-vcc': '5V',
  'right-gnd': 'GND2',
  'right-signal': 'D10',
};

const TERM_META: Record<string, { label: string; color: string }> = {
  'rain-vcc': { label: 'Rain VCC', color: '#ff5252' },
  'rain-gnd': { label: 'Rain GND', color: '#90a4ae' },
  'rain-ao': { label: 'Rain A0', color: '#38bdf8' },
  'oled-vcc': { label: 'OLED VCC', color: '#ff8a65' },
  'oled-gnd': { label: 'OLED GND', color: '#78909c' },
  'oled-sda': { label: 'OLED SDA', color: '#ce93d8' },
  'oled-scl': { label: 'OLED SCL', color: '#80cbc4' },
  'left-vcc': { label: 'Left VCC', color: '#ff7043' },
  'left-gnd': { label: 'Left GND', color: '#b0bec5' },
  'left-signal': { label: 'Left SIG', color: '#69f0ae' },
  'right-vcc': { label: 'Right VCC', color: '#fb923c' },
  'right-gnd': { label: 'Right GND', color: '#94a3b8' },
  'right-signal': { label: 'Right SIG', color: '#4ade80' },
};

const PIN_META: Record<string, { label: string; color: string }> = {
  '5V': { label: '5V', color: '#ff5252' },
  GND1: { label: 'GND', color: '#90a4ae' },
  GND2: { label: 'GND', color: '#78909c' },
  A0: { label: 'A0', color: '#38bdf8' },
  A4: { label: 'A4', color: '#ce93d8' },
  A5: { label: 'A5', color: '#80cbc4' },
  D9: { label: 'D9', color: '#69f0ae' },
  D10: { label: 'D10', color: '#4ade80' },
};

const WIRE_COLOR: Record<string, string> = {
  'rain-vcc': '#e53935',
  'rain-gnd': '#546e7a',
  'rain-ao': '#29b6f6',
  'oled-vcc': '#ff7043',
  'oled-gnd': '#546e7a',
  'oled-sda': '#ce93d8',
  'oled-scl': '#26a69a',
  'left-vcc': '#ff7043',
  'left-gnd': '#546e7a',
  'left-signal': '#00e676',
  'right-vcc': '#fb923c',
  'right-gnd': '#546e7a',
  'right-signal': '#4ade80',
};

function nearPinSlots(boardBox: { min: { x: number; z: number }; max: { x: number; z: number } }) {
  const span = boardBox.max.z - boardBox.min.z;
  const zAt = (fraction: number) => boardBox.min.z + span * fraction;
  const digitalX = boardBox.min.x - 1.45;
  const analogX = boardBox.max.x + 1.45;
  return {
    rain: [analogX + 0.55, FLOOR_Y, zAt(0.3)] as Vec3,
    oled: [analogX + 0.15, FLOOR_Y, zAt(0.06)] as Vec3,
    left: [digitalX, FLOOR_Y, zAt(0.38)] as Vec3,
    right: [digitalX - 1.35, FLOOR_Y, zAt(0.55)] as Vec3,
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
  const pins = useMemo(() => {
    const computed = computePins(board.box, board.top, PIN_LAYOUT);
    const seated: Record<string, Vec3> = {};
    for (const [id, pos] of Object.entries(computed)) {
      seated[id] = [pos[0], pos[1] - 0.2, pos[2]];
    }
    return seated;
  }, [board]);
  const rain = useRainSensor(1.55);
  const oled = useOLED(1.45);
  const leftServo = useServoMotor(1.35);
  const rightServo = useServoMotor(1.35);
  const slots = useMemo(() => nearPinSlots(board.box), [board.box]);

  const rainHeader = useMemo<RainHeader | null>(() => {
    const found = findRainHeader(rain.object, rain.localBox);
    if (found) return found;
    if (rain.pinPositions.length < 3) return null;
    return {
      pins: [rain.pinPositions[0]!, rain.pinPositions[1]!, rain.pinPositions[2]!],
      headerOnMaxX: rain.pinPositions[0]![0] > 0,
    };
  }, [rain.object, rain.localBox, rain.pinPositions]);
  const rainYaw = rainHeader?.headerOnMaxX ? Math.PI : 0;

  const rainPlaced = placedComponents.has('rain');
  const oledPlaced = placedComponents.has('oled');
  const leftPlaced = placedComponents.has('left-servo');
  const rightPlaced = placedComponents.has('right-servo');

  const terms = useMemo<Record<string, Vec3>>(() => {
    const rainTerms: Record<string, Vec3> = {};
    if (rainPlaced && rainHeader) {
      const flip = rainHeader.headerOnMaxX ? -1 : 1;
      RAIN_IDS.forEach((id, i) => {
        const [x, y, z] = rainHeader.pins[i]!;
        rainTerms[id] = [slots.rain[0] + x * flip, slots.rain[1] + y, slots.rain[2] + z * flip];
      });
    }
    return {
      ...rainTerms,
      ...(oledPlaced ? computeOLEDTerminals(oled.localBox, slots.oled, oled.pinPositions) : {}),
      ...(leftPlaced
        ? computeServoTerminals(leftServo.localBox, slots.left, leftServo.pinPositions, LEFT_SERVO_IDS)
        : {}),
      ...(rightPlaced
        ? computeServoTerminals(
            rightServo.localBox,
            slots.right,
            rightServo.pinPositions,
            RIGHT_SERVO_IDS,
          )
        : {}),
    };
  }, [
    rainHeader,
    oled.localBox,
    oled.pinPositions,
    leftServo.localBox,
    leftServo.pinPositions,
    rightServo.localBox,
    rightServo.pinPositions,
    slots,
    rainPlaced,
    oledPlaced,
    leftPlaced,
    rightPlaced,
  ]);

  const { handlePin, handleTerminal, selected, connections, completedPins } = usePinWiringHandlers(
    {
      correctConnections: CORRECT_CONNECTIONS,
      termMeta: TERM_META,
      pinMeta: PIN_META,
      totalConnections: TOTAL,
    },
    onStatus,
  );

  const visiblePinIds = new Set([
    ...(rainPlaced ? ['5V', 'GND1', 'A0'] : []),
    ...(oledPlaced ? ['5V', 'GND1', 'A4', 'A5'] : []),
    ...(leftPlaced ? ['5V', 'GND2', 'D9'] : []),
    ...(rightPlaced ? ['5V', 'GND2', 'D10'] : []),
  ]);

  const pinLabelOffsets = useMemo(
    () => computeArduinoPinLabelOffsets(pins, visiblePinIds),
    [pins, Array.from(visiblePinIds).sort().join(',')],
  );

  const termLabelOffsets: Record<string, Vec3> = {
    ...RAIN_LABEL_OFFSETS,
    ...computeOLEDLabelOffsets(),
    ...computeServoLabelOffsets(LEFT_SERVO_IDS),
    ...computeServoLabelOffsets(RIGHT_SERVO_IDS),
  };

  return (
    <group>
      <WiringLabStage cellColor="#16120e" sectionColor="#241c14" ambientIntensity={1.15} />
      <primitive object={board.object} />
      {rainPlaced ? (
        <group position={slots.rain} rotation={[0, rainYaw, 0]}>
          <primitive object={rain.object} />
        </group>
      ) : null}
      {oledPlaced ? (
        <group position={slots.oled}>
          <primitive object={oled.object} />
        </group>
      ) : null}
      {leftPlaced ? (
        <group position={slots.left}>
          <primitive object={leftServo.object} />
        </group>
      ) : null}
      {rightPlaced ? (
        <group position={slots.right}>
          <primitive object={rightServo.object} />
        </group>
      ) : null}

      {Object.entries(pins)
        .filter(([id]) => visiblePinIds.has(id))
        .map(([id, pos]) => (
          <WiringPinMarker
            key={id}
            position={pos}
            label={PIN_META[id]!.label}
            color={PIN_META[id]!.color}
            connected={completedPins.has(id)}
            labelOffset={pinLabelOffsets[id]}
            onClick={() => handlePin(id)}
          />
        ))}

      {Object.entries(terms).map(([k, p]) => (
        <WiringTerminal
          key={k}
          position={p}
          label={TERM_META[k]!.label}
          color={TERM_META[k]!.color}
          active={selected === k}
          connected={!!connections[k]}
          labelOffset={termLabelOffsets[k]}
          onClick={() => handleTerminal(k)}
        />
      ))}

      {Object.entries(connections).map(([termId, pinId]) => {
        const from = terms[termId];
        const to = pins[pinId];
        if (!from || !to) return null;
        return <WiringWire key={termId} from={from} to={to} color={WIRE_COLOR[termId] ?? '#94a3b8'} />;
      })}
    </group>
  );
}

const COMPONENT_DEFS = [
  { id: 'rain', label: 'Rain Sensor', modelUrl: RAIN_SENSOR_MODEL_URL },
  { id: 'oled', label: 'OLED Display', modelUrl: OLED_MODEL_URL },
  { id: 'left-servo', label: 'Left Wiper Servo', modelUrl: SERVO_MODEL_URL },
  { id: 'right-servo', label: 'Right Wiper Servo', modelUrl: SERVO_MODEL_URL },
];

useDiyGltf.preload(RAIN_SENSOR_MODEL_URL);
useDiyGltf.preload(OLED_MODEL_URL);
useDiyGltf.preload(SERVO_MODEL_URL);

function WiperAssemblyPersistence({
  onComplete,
}: {
  onComplete?: (options?: { navigate?: boolean }) => void;
}) {
  const { placedComponents, connections, probeConnections, completeFired, replaceSession, viewOnly } =
    useWiringLabSession();
  const restoredRef = useRef(false);

  useLayoutEffect(() => {
    if (restoredRef.current) return;
    restoredRef.current = true;
    if (viewOnly) return;
    const saved = loadWiperAssembly();
    if (!saved) return;
    if (saved.placedComponents.length === 0 && Object.keys(saved.connections).length === 0) return;
    replaceSession({
      placedComponents: saved.placedComponents,
      connections: saved.connections,
      probeConnections: saved.probeConnections ?? {},
      selected: null,
      completeFired: saved.assemblyComplete,
    });
    if (saved.assemblyComplete) onComplete?.({ navigate: false });
  }, [onComplete, replaceSession, viewOnly]);

  useLayoutEffect(() => {
    if (!restoredRef.current || viewOnly) return;
    if (placedComponents.size === 0 && Object.keys(connections).length === 0) return;
    saveWiperAssembly({
      placedComponents: Array.from(placedComponents),
      connections,
      probeConnections,
      assemblyComplete: completeFired,
    });
  }, [placedComponents, connections, probeConnections, completeFired, viewOnly]);

  return null;
}

export default function WiringLabSmartCarWiper({
  onComplete,
}: {
  onComplete?: (options?: { navigate?: boolean }) => void;
}) {
  return (
    <>
      <WiperAssemblyPersistence onComplete={onComplete} />
      <WiringLabShell
        sessionKey={WIPER_ASSEMBLY_SESSION_KEY}
        componentDefs={COMPONENT_DEFS}
        totalConnections={TOTAL}
        completeToken={TOTAL + '/' + TOTAL}
        circuitLegendLines={[
          [
            { color: '#e53935', text: 'Rain VCC→5V' },
            { color: '#29b6f6', text: 'A0→A0' },
            { color: '#546e7a', text: 'GND→GND' },
          ],
          [
            { color: '#ff7043', text: 'OLED VCC→5V' },
            { color: '#ce93d8', text: 'SDA→A4' },
            { color: '#26a69a', text: 'SCL→A5' },
          ],
          [
            { color: '#00e676', text: 'Left SIG→D9' },
            { color: '#4ade80', text: 'Right SIG→D10' },
            { color: '#ff7043', text: 'Servo VCC→5V' },
          ],
        ]}
        circuitSpec={{
          correctConnections: CORRECT_CONNECTIONS,
          requiredComponentIds: COMPONENT_DEFS.map((item) => item.id),
        }}
        componentTerminalMap={{
          rain: ['rain-vcc', 'rain-gnd', 'rain-ao'],
          oled: ['oled-vcc', 'oled-gnd', 'oled-sda', 'oled-scl'],
          'left-servo': ['left-vcc', 'left-gnd', 'left-signal'],
          'right-servo': ['right-vcc', 'right-gnd', 'right-signal'],
        }}
        onComplete={onComplete}
        renderScene={({ onStatus, placedComponents }) => (
          <Scene onStatus={onStatus} placedComponents={placedComponents} />
        )}
      />
    </>
  );
}
