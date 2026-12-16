'use client';

/** Class 10 — Smart Pulse Rate Monitoring System: 14 connections from the circuit table. */

import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import WiringLabShell, {
  BOARD_W,
  FLOOR_Y,
  IR_SENSOR_MODEL_URL,
  LED_MODEL_URL,
  LedModelSuspense,
  OLED_MODEL_URL,
  WiringLabStage,
  WiringPinMarker,
  WiringTerminal,
  WiringWire,
  computeArduinoPinLabelOffsets,
  computeIRSensorTerminals,
  computeOLEDLabelOffsets,
  computeOLEDTerminals,
  computePins,
  useArduinoGeom,
  useBuzzer,
  useIRSensor,
  useOLED,
  usePinWiringHandlers,
  useWiringLabSession,
  type PinLayoutEntry,
  type Vec3,
} from '@/features/diy/shared/assembly';
import { useDiyGltf } from '@/features/diy/shared/models';
import {
  PULSE_ASSEMBLY_SESSION_KEY,
  loadPulseAssembly,
  savePulseAssembly,
} from '@/features/diy/class-10/projects/smart-pulse-rate-monitoring/labProgress';

const TOTAL = 14;
const BUZZER_MODEL_URL = '/models/common/Buzzer.glb';

const IR_IDS = ['ir-vcc', 'ir-gnd', 'ir-out'] as const;
const PULSE_IDS = ['pulse-signal', 'pulse-vcc', 'pulse-gnd'] as const;
const OLED_IDS = ['oled-vcc', 'oled-gnd', 'oled-sda', 'oled-scl'] as const;
const LED_IDS = ['led-anode', 'led-cathode'] as const;
const BUZZER_IDS = ['buzz-pos', 'buzz-neg'] as const;

/**
 * Hole centers measured from the header sockets in arduino-uno.glb.
 * Digital holes sit 0.212 in from the left edge, power/analog holes 0.16 in from the right edge.
 * GND1 is the GND next to 5V, GND2 the GND next to Vin, GND3 the GND after D13 on the digital header.
 * Markers are seated with y − 0.2.
 * One 5V hole (3 wires). GND1 takes the IR and pulse sensors, GND2 the OLED,
 * GND3 the LED and buzzer beside it. A shared hole turns green only when every wire on it is connected.
 */
const DIGITAL_INSET = 0.212;
const POWER_INSET = 0.16;

const PIN_LAYOUT: Record<string, PinLayoutEntry> = {
  '5V': { side: 'right', z: 0.4058, inset: POWER_INSET },
  GND1: { side: 'right', z: 0.3721, inset: POWER_INSET },
  GND2: { side: 'right', z: 0.3383, inset: POWER_INSET },
  A0: { side: 'right', z: 0.2484, inset: POWER_INSET },
  A4: { side: 'right', z: 0.1135, inset: POWER_INSET },
  A5: { side: 'right', z: 0.0798, inset: POWER_INSET },
  D2: { side: 'left', z: 0.1286, inset: DIGITAL_INSET },
  D8: { side: 'left', z: 0.3511, inset: DIGITAL_INSET },
  D9: { side: 'left', z: 0.3848, inset: DIGITAL_INSET },
  GND3: { side: 'left', z: 0.5535, inset: DIGITAL_INSET },
};

const CORRECT_CONNECTIONS: Record<string, string> = {
  'ir-vcc': '5V',
  'ir-gnd': 'GND1',
  'ir-out': 'D2',
  'pulse-vcc': '5V',
  'pulse-gnd': 'GND1',
  'pulse-signal': 'A0',
  'oled-vcc': '5V',
  'oled-gnd': 'GND2',
  'oled-sda': 'A4',
  'oled-scl': 'A5',
  'led-anode': 'D8',
  'led-cathode': 'GND3',
  'buzz-pos': 'D9',
  'buzz-neg': 'GND3',
};

const TERM_META: Record<string, { label: string; color: string }> = {
  'ir-vcc': { label: 'IR VCC', color: '#ff5252' },
  'ir-gnd': { label: 'IR GND', color: '#90a4ae' },
  'ir-out': { label: 'IR OUT', color: '#ab47bc' },
  'pulse-vcc': { label: 'Pulse VCC', color: '#ff7043' },
  'pulse-gnd': { label: 'Pulse GND', color: '#94a3b8' },
  'pulse-signal': { label: 'Pulse Signal', color: '#f43f5e' },
  'oled-vcc': { label: 'OLED VCC', color: '#ff8a65' },
  'oled-gnd': { label: 'OLED GND', color: '#78909c' },
  'oled-sda': { label: 'OLED SDA', color: '#ce93d8' },
  'oled-scl': { label: 'OLED SCL', color: '#80cbc4' },
  'led-anode': { label: 'LED Long+', color: '#ffd740' },
  'led-cathode': { label: 'LED Short−', color: '#90a4ae' },
  'buzz-pos': { label: 'Buzzer +', color: '#ff9800' },
  'buzz-neg': { label: 'Buzzer −', color: '#78909c' },
};

const PIN_META: Record<string, { label: string; color: string }> = {
  '5V': { label: '5V', color: '#ff5252' },
  GND1: { label: 'GND', color: '#90a4ae' },
  GND2: { label: 'GND', color: '#78909c' },
  GND3: { label: 'GND', color: '#94a3b8' },
  A0: { label: 'A0', color: '#f43f5e' },
  A4: { label: 'A4', color: '#ce93d8' },
  A5: { label: 'A5', color: '#80cbc4' },
  D2: { label: 'D2', color: '#ab47bc' },
  D8: { label: 'D8', color: '#ffd740' },
  D9: { label: 'D9', color: '#ff9800' },
};

const WIRE_COLOR: Record<string, string> = {
  'ir-vcc': '#e53935',
  'ir-gnd': '#546e7a',
  'ir-out': '#8e24aa',
  'pulse-vcc': '#ff7043',
  'pulse-gnd': '#546e7a',
  'pulse-signal': '#e11d48',
  'oled-vcc': '#ff8a65',
  'oled-gnd': '#546e7a',
  'oled-sda': '#ce93d8',
  'oled-scl': '#26a69a',
  'led-anode': '#fdd835',
  'led-cathode': '#546e7a',
  'buzz-pos': '#ef6c00',
  'buzz-neg': '#546e7a',
};

const IR_SIZE = 2.0;
const LED_SIZE = 1.0;
const BUZZER_SIZE = 1.0;
/** LED legs sit at x = ±0.08 per unit of LED height; both reach the floor. */
const LED_LEG_X = 0.08 * LED_SIZE;
const LED_TERMINAL_Y = 0.12;

interface RingSlot {
  position: Vec3;
  /** Turn about Y so the part's pins face the board. */
  yaw: number;
}

/**
 * Parts sit in a ring around the Uno, each beside the holes it uses:
 * the IR sensor past the D0 corner near D2, the OLED behind A4/A5, the pulse sensor level with A0,
 * and the LED and buzzer beside D8, D9 and the digital-header GND.
 * Pulse sensor and IR pins start on the part's +X face; yaw π turns the pulse sensor toward the board.
 */
function ringSlots(boardBox: { min: { x: number; z: number }; max: { x: number; z: number } }) {
  const span = boardBox.max.z - boardBox.min.z;
  const zAt = (fraction: number) => boardBox.min.z + span * fraction;
  const slot = (x: number, z: number, yaw = 0): RingSlot => ({ position: [x, FLOOR_Y, z], yaw });
  return {
    ir: slot(boardBox.min.x - 2.2, zAt(0.08)),
    oled: slot(boardBox.max.x - 0.6, boardBox.min.z - 1.3),
    pulse: slot(boardBox.max.x + 2.5, zAt(0.25), Math.PI),
    led: slot(boardBox.min.x - 2.2, zAt(0.33)),
    buzzer: slot(boardBox.min.x - 2.2, zAt(0.6)),
  };
}

/** Same turn three.js applies for `rotation.y = yaw`, then moved to the slot. */
function placeLocal(local: Record<string, Vec3>, { position, yaw }: RingSlot): Record<string, Vec3> {
  const cos = Math.cos(yaw);
  const sin = Math.sin(yaw);
  return Object.fromEntries(
    Object.entries(local).map(([id, [x, y, z]]) => [
      id,
      [position[0] + x * cos + z * sin, position[1] + y, position[2] - x * sin + z * cos] as Vec3,
    ]),
  );
}

/**
 * World-space label offsets. Labels lean away from the board so they never sit in the
 * Arduino pin-label columns, and stack by height (nearest pin lowest) so they stay apart
 * from the default camera as well as from above.
 */
const TERM_LABEL_OFFSETS: Record<string, Vec3> = {
  'ir-vcc': [-0.6, 1.15, -0.4],
  'ir-gnd': [-0.75, 0.75, 0],
  'ir-out': [-0.6, 0.35, 0.4],
  'pulse-gnd': [0.35, 1.15, -0.45],
  'pulse-vcc': [0.55, 0.75, 0],
  'pulse-signal': [0.35, 0.35, 0.45],
  'led-anode': [-0.45, 1.4, -0.3],
  'led-cathode': [-0.45, 0.95, 0.3],
  'buzz-pos': [-0.55, 0.75, -0.4],
  'buzz-neg': [-0.55, 0.35, 0.4],
};

/** Pin tips of the pulse sensor's 3-pin header (yaw 0): Signal, VCC, GND from −Z to +Z. */
const PULSE_PIN_TIPS: readonly Vec3[] = [
  [0.76, 0.09, -0.16],
  [0.76, 0.09, 0],
  [0.76, 0.09, 0.16],
];
const PULSE_WIRE_COLORS = ['#7c3aed', '#dc2626', '#111827'] as const;

function heartShape(size: number) {
  const s = size / 2;
  const shape = new THREE.Shape();
  shape.moveTo(0, -s * 0.9);
  shape.bezierCurveTo(-s * 0.2, -s * 0.6, -s, -s * 0.2, -s, s * 0.25);
  shape.bezierCurveTo(-s, s * 0.75, -s * 0.35, s * 0.95, 0, s * 0.5);
  shape.bezierCurveTo(s * 0.35, s * 0.95, s, s * 0.75, s, s * 0.25);
  shape.bezierCurveTo(s, -s * 0.2, s * 0.2, -s * 0.6, 0, -s * 0.9);
  return shape;
}

/** Round fingertip sensor PCB with the heart and green LED on top, a 3-wire ribbon, and header pins on +X. */
function PulseSensorModel() {
  const heart = useMemo(() => heartShape(0.5), []);
  return (
    <group>
      <mesh position={[-0.45, 0.06, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.42, 0.42, 0.06, 40]} />
        <meshStandardMaterial color="#15803d" roughness={0.55} />
      </mesh>
      <mesh position={[-0.45, 0.092, 0]} rotation={[-Math.PI / 2, 0, -Math.PI / 2]}>
        <shapeGeometry args={[heart]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.6} />
      </mesh>
      <mesh position={[-0.45, 0.11, 0]}>
        <cylinderGeometry args={[0.07, 0.07, 0.05, 20]} />
        <meshStandardMaterial color="#4ade80" emissive="#22c55e" emissiveIntensity={0.9} />
      </mesh>
      <mesh position={[-0.45, 0.105, 0.13]}>
        <boxGeometry args={[0.08, 0.04, 0.06]} />
        <meshStandardMaterial color="#1f2937" roughness={0.4} />
      </mesh>
      {PULSE_PIN_TIPS.map(([, , z], i) => (
        <group key={z}>
          <mesh position={[0.21, 0.05, z]} castShadow>
            <boxGeometry args={[0.5, 0.035, 0.07]} />
            <meshStandardMaterial color={PULSE_WIRE_COLORS[i]} roughness={0.6} />
          </mesh>
          <mesh position={[0.69, 0.09, z]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.018, 0.018, 0.16, 8]} />
            <meshStandardMaterial color="#d4d4d8" metalness={0.8} roughness={0.25} />
          </mesh>
        </group>
      ))}
      <mesh position={[0.53, 0.08, 0]} castShadow>
        <boxGeometry args={[0.16, 0.16, 0.5]} />
        <meshStandardMaterial color="#111827" roughness={0.5} />
      </mesh>
    </group>
  );
}

function PulseSensorTrayPreview() {
  return (
    <svg viewBox="0 0 120 96" className="h-full w-full" aria-hidden>
      <circle cx="40" cy="48" r="28" fill="#15803d" stroke="#14532d" strokeWidth="2" />
      <path
        d="M40 62 C30 54 22 48 22 40 C22 33 28 30 33 30 C36 30 39 32 40 35 C41 32 44 30 47 30 C52 30 58 33 58 40 C58 48 50 54 40 62 Z"
        fill="#f8fafc"
      />
      <circle cx="40" cy="44" r="5" fill="#4ade80" />
      <rect x="66" y="38" width="24" height="4" fill="#7c3aed" />
      <rect x="66" y="46" width="24" height="4" fill="#dc2626" />
      <rect x="66" y="54" width="24" height="4" fill="#111827" />
      <rect x="90" y="34" width="10" height="28" rx="2" fill="#111827" />
      <rect x="100" y="39" width="10" height="2" fill="#d4d4d8" />
      <rect x="100" y="47" width="10" height="2" fill="#d4d4d8" />
      <rect x="100" y="55" width="10" height="2" fill="#d4d4d8" />
    </svg>
  );
}

/**
 * Buzzer.glb has right-angle header pins pointing out of its +X end, 60% of its height up.
 * The outer two pins (±23% of its depth) are + and −.
 */
function buzzerPinTips(localBox: THREE.Box3): Record<string, Vec3> {
  const height = localBox.max.y - localBox.min.y;
  const depth = localBox.max.z - localBox.min.z;
  const cz = (localBox.max.z + localBox.min.z) / 2;
  const x = localBox.max.x - 0.015;
  const y = localBox.min.y + height * 0.6;
  return {
    'buzz-pos': [x, y, cz - depth * 0.23],
    'buzz-neg': [x, y, cz + depth * 0.23],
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
  const ir = useIRSensor(IR_SIZE);
  const oled = useOLED(1.45);
  const buzzer = useBuzzer(BUZZER_SIZE);
  const slots = useMemo(() => ringSlots(board.box), [board.box]);

  const irPlaced = placedComponents.has('ir');
  const pulsePlaced = placedComponents.has('pulse');
  const oledPlaced = placedComponents.has('oled');
  const ledPlaced = placedComponents.has('led');
  const buzzerPlaced = placedComponents.has('buzzer');

  const terms = useMemo<Record<string, Vec3>>(
    () => ({
      ...(irPlaced ? placeLocal(computeIRSensorTerminals([0, 0, 0], ir.pinPositions, IR_IDS), slots.ir) : {}),
      ...(pulsePlaced
        ? placeLocal(
            Object.fromEntries(PULSE_IDS.map((id, i) => [id, PULSE_PIN_TIPS[i]!])),
            slots.pulse,
          )
        : {}),
      ...(oledPlaced
        ? placeLocal(computeOLEDTerminals(oled.localBox, [0, 0, 0], oled.pinPositions), slots.oled)
        : {}),
      ...(ledPlaced
        ? placeLocal(
            {
              'led-anode': [-LED_LEG_X, LED_TERMINAL_Y, 0],
              'led-cathode': [LED_LEG_X, LED_TERMINAL_Y, 0],
            },
            slots.led,
          )
        : {}),
      ...(buzzerPlaced ? placeLocal(buzzerPinTips(buzzer.localBox), slots.buzzer) : {}),
    }),
    [
      ir.pinPositions,
      oled.localBox,
      oled.pinPositions,
      buzzer.localBox,
      slots,
      irPlaced,
      pulsePlaced,
      oledPlaced,
      ledPlaced,
      buzzerPlaced,
    ],
  );

  const { handlePin, handleTerminal, selected, connections, completedPins, doneCount } =
    usePinWiringHandlers(
      {
        correctConnections: CORRECT_CONNECTIONS,
        termMeta: TERM_META,
        pinMeta: PIN_META,
        totalConnections: TOTAL,
      },
      onStatus,
    );

  const visiblePinIds = new Set([
    ...(irPlaced ? ['5V', 'GND1', 'D2'] : []),
    ...(pulsePlaced ? ['5V', 'GND1', 'A0'] : []),
    ...(oledPlaced ? ['5V', 'GND2', 'A4', 'A5'] : []),
    ...(ledPlaced ? ['D8', 'GND3'] : []),
    ...(buzzerPlaced ? ['D9', 'GND3'] : []),
  ]);

  const pinLabelOffsets = useMemo(() => {
    const offsets = computeArduinoPinLabelOffsets(pins, visiblePinIds);
    // Digital-header labels lean over the board: the IR, LED and buzzer labels fill the space outside it.
    for (const [id, [x, y, z]] of Object.entries(offsets)) {
      if (PIN_LAYOUT[id]?.side === 'left') offsets[id] = [-x, y, z];
    }
    return offsets;
  }, [pins, Array.from(visiblePinIds).sort().join(',')]);

  const termLabelOffsets: Record<string, Vec3> = {
    ...TERM_LABEL_OFFSETS,
    ...computeOLEDLabelOffsets(),
  };

  const slotProps = (slot: RingSlot) => ({ position: slot.position, rotation: [0, slot.yaw, 0] as Vec3 });

  return (
    <group>
      <WiringLabStage cellColor="#1a0b14" sectionColor="#3f1228" ambientIntensity={1.15} />
      <primitive object={board.object} />
      {irPlaced ? (
        <group {...slotProps(slots.ir)}>
          <primitive object={ir.object} />
        </group>
      ) : null}
      {pulsePlaced ? (
        <group {...slotProps(slots.pulse)}>
          <PulseSensorModel />
        </group>
      ) : null}
      {oledPlaced ? (
        <group {...slotProps(slots.oled)}>
          <primitive object={oled.object} />
        </group>
      ) : null}
      {ledPlaced ? (
        <LedModelSuspense position={slots.led.position} lit={doneCount === TOTAL} size={LED_SIZE} />
      ) : null}
      {buzzerPlaced ? (
        <group {...slotProps(slots.buzzer)}>
          <primitive object={buzzer.object} />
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
  { id: 'ir', label: 'IR Sensor', modelUrl: IR_SENSOR_MODEL_URL },
  { id: 'pulse', label: 'Pulse Sensor', modelUrl: '', preview: <PulseSensorTrayPreview /> },
  { id: 'oled', label: 'OLED Display', modelUrl: OLED_MODEL_URL },
  { id: 'led', label: 'LED', modelUrl: LED_MODEL_URL },
  { id: 'buzzer', label: 'Buzzer', modelUrl: BUZZER_MODEL_URL },
];
const COMPONENT_IDS = new Set(COMPONENT_DEFS.map((item) => item.id));

useDiyGltf.preload(IR_SENSOR_MODEL_URL);
useDiyGltf.preload(OLED_MODEL_URL);
useDiyGltf.preload(LED_MODEL_URL);
useDiyGltf.preload(BUZZER_MODEL_URL);

function PulseAssemblyPersistence({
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
    const saved = loadPulseAssembly();
    if (!saved) return;
    if (saved.placedComponents.length === 0 && Object.keys(saved.connections).length === 0) return;
    replaceSession({
      placedComponents: saved.placedComponents.filter((id) => COMPONENT_IDS.has(id)),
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
    savePulseAssembly({
      placedComponents: Array.from(placedComponents),
      connections,
      probeConnections,
      assemblyComplete: completeFired,
    });
  }, [placedComponents, connections, probeConnections, completeFired, viewOnly]);

  return null;
}

export default function WiringLabSmartPulseRate({
  onComplete,
}: {
  onComplete?: (options?: { navigate?: boolean }) => void;
}) {
  return (
    <>
      <PulseAssemblyPersistence onComplete={onComplete} />
      <WiringLabShell
        sessionKey={PULSE_ASSEMBLY_SESSION_KEY}
        componentDefs={COMPONENT_DEFS}
        totalConnections={TOTAL}
        completeToken={`${TOTAL}/${TOTAL}`}
        circuitLegendLines={[
          [
            { color: '#8e24aa', text: 'IR OUT→D2' },
            { color: '#e11d48', text: 'Pulse Signal→A0' },
            { color: '#e53935', text: 'IR/Pulse/OLED VCC→5V' },
          ],
          [
            { color: '#ce93d8', text: 'OLED SDA→A4' },
            { color: '#26a69a', text: 'OLED SCL→A5' },
          ],
          [
            { color: '#fdd835', text: 'LED Long→D8' },
            { color: '#ef6c00', text: 'Buzzer +→D9' },
            { color: '#546e7a', text: 'GND→GND' },
          ],
        ]}
        circuitSpec={{
          correctConnections: CORRECT_CONNECTIONS,
          requiredComponentIds: COMPONENT_DEFS.map((item) => item.id),
        }}
        componentTerminalMap={{
          ir: [...IR_IDS],
          pulse: [...PULSE_IDS],
          oled: [...OLED_IDS],
          led: [...LED_IDS],
          buzzer: [...BUZZER_IDS],
        }}
        onComplete={onComplete}
        renderScene={({ onStatus, placedComponents }) => (
          <Scene onStatus={onStatus} placedComponents={placedComponents} />
        )}
      />
    </>
  );
}
