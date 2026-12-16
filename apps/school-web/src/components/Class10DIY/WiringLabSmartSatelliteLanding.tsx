'use client';

/** Class 10 — Smart Satellite Landing Guidance: 22 connections from the circuit table. */

import { useLayoutEffect, useMemo, useRef } from 'react';
import WiringLabShell, {
  BOARD_W,
  FLOOR_Y,
  OLED_MODEL_URL,
  SERVO_MODEL_URL,
  ULTRASONIC_MODEL_URL,
  WiringLabStage,
  WiringPinMarker,
  WiringTerminal,
  WiringWire,
  computeArduinoPinLabelOffsets,
  computeBuzzerTerminalsSideMount,
  computeOLEDLabelOffsets,
  computeOLEDTerminals,
  computePins,
  computeServoLabelOffsets,
  computeUltrasonicLabelOffsets,
  computeServoConnectorTerminals,
  computeUltrasonicTerminals,
  useArduinoGeom,
  useBuzzer,
  useOLED,
  usePinWiringHandlers,
  useServoMotor,
  useUltrasonicSensor,
  useWiringLabSession,
  type PinLayoutEntry,
  type Vec3,
} from '@/features/diy/shared/assembly';
import { useDiyGltf } from '@/features/diy/shared/models';
import {
  loadSatelliteAssembly,
  saveSatelliteAssembly,
  SATELLITE_ASSEMBLY_SESSION_KEY,
} from '@/features/diy/class-10/projects/smart-satellite-landing/labProgress';

const TOTAL = 22;

const BUZZER_MODEL_URL = '/models/common/Buzzer.glb';

const SERVO_1_IDS = ['s1-signal', 's1-vcc', 's1-gnd'] as const;
const SERVO_2_IDS = ['s2-signal', 's2-vcc', 's2-gnd'] as const;
const SERVO_3_IDS = ['s3-signal', 's3-vcc', 's3-gnd'] as const;
const SERVO_4_IDS = ['s4-signal', 's4-vcc', 's4-gnd'] as const;

/**
 * Hole centers measured from the header sockets in arduino-uno.glb.
 * Digital holes sit 0.212 in from the left edge, power/analog holes 0.16 in from the right edge.
 * GND1 is the GND next to 5V, GND2 the GND next to Vin. Markers are seated with y − 0.2.
 * One 5V hole (6 wires). GND1 takes the sensor, OLED and buzzer; GND2 takes the four servos.
 * A shared hole turns green only when every wire on it is connected.
 */
const DIGITAL_INSET = 0.212;
const POWER_INSET = 0.16;

const PIN_LAYOUT: Record<string, PinLayoutEntry> = {
  '5V': { side: 'right', z: 0.4058, inset: POWER_INSET },
  GND1: { side: 'right', z: 0.3721, inset: POWER_INSET },
  GND2: { side: 'right', z: 0.3383, inset: POWER_INSET },
  A4: { side: 'right', z: 0.1135, inset: POWER_INSET },
  A5: { side: 'right', z: 0.0798, inset: POWER_INSET },
  D2: { side: 'left', z: 0.1286, inset: DIGITAL_INSET },
  D3: { side: 'left', z: 0.1623, inset: DIGITAL_INSET },
  D5: { side: 'left', z: 0.2298, inset: DIGITAL_INSET },
  D6: { side: 'left', z: 0.2635, inset: DIGITAL_INSET },
  D9: { side: 'left', z: 0.3848, inset: DIGITAL_INSET },
  D10: { side: 'left', z: 0.4186, inset: DIGITAL_INSET },
  D11: { side: 'left', z: 0.4524, inset: DIGITAL_INSET },
};

const CORRECT_CONNECTIONS: Record<string, string> = {
  'sensor-vcc': '5V',
  'sensor-gnd': 'GND1',
  'sensor-trig': 'D2',
  'sensor-echo': 'D3',
  'oled-vcc': '5V',
  'oled-gnd': 'GND1',
  'oled-sda': 'A4',
  'oled-scl': 'A5',
  'buzz-pos': 'D11',
  'buzz-neg': 'GND1',
  's1-vcc': '5V',
  's1-gnd': 'GND2',
  's1-signal': 'D5',
  's2-vcc': '5V',
  's2-gnd': 'GND2',
  's2-signal': 'D6',
  's3-vcc': '5V',
  's3-gnd': 'GND2',
  's3-signal': 'D9',
  's4-vcc': '5V',
  's4-gnd': 'GND2',
  's4-signal': 'D10',
};

const TERM_META: Record<string, { label: string; color: string }> = {
  'sensor-vcc': { label: 'Sensor VCC', color: '#ff5252' },
  'sensor-gnd': { label: 'Sensor GND', color: '#90a4ae' },
  'sensor-trig': { label: 'Sensor Trig', color: '#ab47bc' },
  'sensor-echo': { label: 'Sensor Echo', color: '#1e88e5' },
  'oled-vcc': { label: 'OLED VCC', color: '#ff8a65' },
  'oled-gnd': { label: 'OLED GND', color: '#78909c' },
  'oled-sda': { label: 'OLED SDA', color: '#ce93d8' },
  'oled-scl': { label: 'OLED SCL', color: '#80cbc4' },
  'buzz-pos': { label: 'Buzzer +', color: '#ff9800' },
  'buzz-neg': { label: 'Buzzer −', color: '#78909c' },
  's1-vcc': { label: 'Servo 1 VCC', color: '#ff7043' },
  's1-gnd': { label: 'Servo 1 GND', color: '#b0bec5' },
  's1-signal': { label: 'Servo 1 SIG', color: '#69f0ae' },
  's2-vcc': { label: 'Servo 2 VCC', color: '#fb923c' },
  's2-gnd': { label: 'Servo 2 GND', color: '#94a3b8' },
  's2-signal': { label: 'Servo 2 SIG', color: '#4ade80' },
  's3-vcc': { label: 'Servo 3 VCC', color: '#ff7043' },
  's3-gnd': { label: 'Servo 3 GND', color: '#b0bec5' },
  's3-signal': { label: 'Servo 3 SIG', color: '#22d3ee' },
  's4-vcc': { label: 'Servo 4 VCC', color: '#fb923c' },
  's4-gnd': { label: 'Servo 4 GND', color: '#94a3b8' },
  's4-signal': { label: 'Servo 4 SIG', color: '#a3e635' },
};

const PIN_META: Record<string, { label: string; color: string }> = {
  '5V': { label: '5V', color: '#ff5252' },
  GND1: { label: 'GND', color: '#90a4ae' },
  GND2: { label: 'GND', color: '#78909c' },
  A4: { label: 'A4', color: '#ce93d8' },
  A5: { label: 'A5', color: '#80cbc4' },
  D2: { label: 'D2', color: '#ab47bc' },
  D3: { label: 'D3', color: '#1e88e5' },
  D5: { label: 'D5', color: '#69f0ae' },
  D6: { label: 'D6', color: '#4ade80' },
  D9: { label: 'D9', color: '#22d3ee' },
  D10: { label: 'D10', color: '#a3e635' },
  D11: { label: 'D11', color: '#ff9800' },
};

const WIRE_COLOR: Record<string, string> = {
  'sensor-vcc': '#e53935',
  'sensor-gnd': '#546e7a',
  'sensor-trig': '#8e24aa',
  'sensor-echo': '#1e88e5',
  'oled-vcc': '#ff7043',
  'oled-gnd': '#546e7a',
  'oled-sda': '#ce93d8',
  'oled-scl': '#26a69a',
  'buzz-pos': '#ef6c00',
  'buzz-neg': '#546e7a',
  's1-vcc': '#ff7043',
  's1-gnd': '#546e7a',
  's1-signal': '#00e676',
  's2-vcc': '#fb923c',
  's2-gnd': '#546e7a',
  's2-signal': '#4ade80',
  's3-vcc': '#ff7043',
  's3-gnd': '#546e7a',
  's3-signal': '#06b6d4',
  's4-vcc': '#fb923c',
  's4-gnd': '#546e7a',
  's4-signal': '#84cc16',
};

const SERVO_SIZE = 1.2;

interface RingSlot {
  position: Vec3;
  /** Turn about Y so the part's pins face the board. */
  yaw: number;
}

/**
 * Parts sit in a ring around the Uno, each with its own space:
 * the sensor and OLED past the D0 end, servos 1–2 beside the digital header,
 * servo 3 and the buzzer past the USB / polyfuse end, and servo 4 beside the power header.
 * Servo connectors start on the part's +X face, so yaw turns each one towards the board.
 */
function ringSlots(boardBox: { min: { x: number; z: number }; max: { x: number; z: number } }) {
  const span = boardBox.max.z - boardBox.min.z;
  const zAt = (fraction: number) => boardBox.min.z + span * fraction;
  const slot = (x: number, z: number, yaw = 0): RingSlot => ({ position: [x, FLOOR_Y, z], yaw });
  return {
    ultrasonic: slot(boardBox.min.x + 0.4, boardBox.min.z - 1.35, Math.PI),
    oled: slot(boardBox.max.x - 0.2, boardBox.min.z - 1.3),
    servo1: slot(boardBox.min.x - 2.0, zAt(0.23)),
    servo2: slot(boardBox.min.x - 2.0, zAt(0.58)),
    servo3: slot(boardBox.min.x - 0.9, boardBox.max.z + 0.8, Math.PI / 2),
    buzzer: slot(0.3, boardBox.max.z + 1.15),
    servo4: slot(boardBox.max.x + 1.8, zAt(0.76), Math.PI),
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

function turnOffsets(offsets: Record<string, Vec3>, yaw: number): Record<string, Vec3> {
  return placeLocal(offsets, { position: [0, 0, 0], yaw });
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
  const sensor = useUltrasonicSensor(1.55);
  const oled = useOLED(1.45);
  const buzzer = useBuzzer(1.05);
  const servo1 = useServoMotor(SERVO_SIZE);
  const servo2 = useServoMotor(SERVO_SIZE);
  const servo3 = useServoMotor(SERVO_SIZE);
  const servo4 = useServoMotor(SERVO_SIZE);
  const slots = useMemo(() => ringSlots(board.box), [board.box]);

  const sensorPlaced = placedComponents.has('ultrasonic');
  const oledPlaced = placedComponents.has('oled');
  const buzzerPlaced = placedComponents.has('buzzer');
  const servo1Placed = placedComponents.has('servo-1');
  const servo2Placed = placedComponents.has('servo-2');
  const servo3Placed = placedComponents.has('servo-3');
  const servo4Placed = placedComponents.has('servo-4');

  const terms = useMemo<Record<string, Vec3>>(
    () => ({
      ...(sensorPlaced
        ? placeLocal(
            computeUltrasonicTerminals(sensor.localBox, [0, 0, 0], sensor.pinPositions),
            slots.ultrasonic,
          )
        : {}),
      ...(oledPlaced
        ? placeLocal(computeOLEDTerminals(oled.localBox, [0, 0, 0], oled.pinPositions), slots.oled)
        : {}),
      ...(buzzerPlaced
        ? placeLocal(computeBuzzerTerminalsSideMount(buzzer.localBox, [0, 0, 0]), slots.buzzer)
        : {}),
      ...(servo1Placed ? placeLocal(computeServoConnectorTerminals(SERVO_SIZE, [0, 0, 0], SERVO_1_IDS), slots.servo1) : {}),
      ...(servo2Placed ? placeLocal(computeServoConnectorTerminals(SERVO_SIZE, [0, 0, 0], SERVO_2_IDS), slots.servo2) : {}),
      ...(servo3Placed ? placeLocal(computeServoConnectorTerminals(SERVO_SIZE, [0, 0, 0], SERVO_3_IDS), slots.servo3) : {}),
      ...(servo4Placed ? placeLocal(computeServoConnectorTerminals(SERVO_SIZE, [0, 0, 0], SERVO_4_IDS), slots.servo4) : {}),
    }),
    [
      sensor.localBox,
      sensor.pinPositions,
      oled.localBox,
      oled.pinPositions,
      buzzer.localBox,
      slots,
      sensorPlaced,
      oledPlaced,
      buzzerPlaced,
      servo1Placed,
      servo2Placed,
      servo3Placed,
      servo4Placed,
    ],
  );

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
    ...(sensorPlaced ? ['5V', 'GND1', 'D2', 'D3'] : []),
    ...(oledPlaced ? ['5V', 'GND1', 'A4', 'A5'] : []),
    ...(buzzerPlaced ? ['D11', 'GND1'] : []),
    ...(servo1Placed ? ['5V', 'GND2', 'D5'] : []),
    ...(servo2Placed ? ['5V', 'GND2', 'D6'] : []),
    ...(servo3Placed ? ['5V', 'GND2', 'D9'] : []),
    ...(servo4Placed ? ['5V', 'GND2', 'D10'] : []),
  ]);

  const pinLabelOffsets = useMemo(
    () => computeArduinoPinLabelOffsets(pins, visiblePinIds),
    [pins, Array.from(visiblePinIds).sort().join(',')],
  );

  const termLabelOffsets: Record<string, Vec3> = {
    ...turnOffsets(computeUltrasonicLabelOffsets(), slots.ultrasonic.yaw),
    ...computeOLEDLabelOffsets(),
    'buzz-pos': [0.75, 0.95, -0.25],
    'buzz-neg': [0.75, 0.55, 0.25],
    ...turnOffsets(computeServoLabelOffsets(SERVO_1_IDS), slots.servo1.yaw),
    ...turnOffsets(computeServoLabelOffsets(SERVO_2_IDS), slots.servo2.yaw),
    ...turnOffsets(computeServoLabelOffsets(SERVO_3_IDS), slots.servo3.yaw),
    ...turnOffsets(computeServoLabelOffsets(SERVO_4_IDS), slots.servo4.yaw),
  };

  const servos = [
    { placed: servo1Placed, model: servo1, slot: slots.servo1, key: 'servo-1' },
    { placed: servo2Placed, model: servo2, slot: slots.servo2, key: 'servo-2' },
    { placed: servo3Placed, model: servo3, slot: slots.servo3, key: 'servo-3' },
    { placed: servo4Placed, model: servo4, slot: slots.servo4, key: 'servo-4' },
  ];

  const slotProps = (slot: RingSlot) => ({ position: slot.position, rotation: [0, slot.yaw, 0] as Vec3 });

  return (
    <group>
      <WiringLabStage cellColor="#0b1024" sectionColor="#151d3b" ambientIntensity={1.15} />
      <primitive object={board.object} />
      {sensorPlaced ? (
        <group {...slotProps(slots.ultrasonic)}>
          <primitive object={sensor.object} />
        </group>
      ) : null}
      {oledPlaced ? (
        <group {...slotProps(slots.oled)}>
          <primitive object={oled.object} />
        </group>
      ) : null}
      {buzzerPlaced ? (
        <group {...slotProps(slots.buzzer)}>
          <primitive object={buzzer.object} />
        </group>
      ) : null}
      {servos.map(({ placed, model, slot, key }) =>
        placed ? (
          <group key={key} {...slotProps(slot)}>
            <primitive object={model.object} />
          </group>
        ) : null,
      )}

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
  { id: 'ultrasonic', label: 'Ultrasonic Sensor', modelUrl: ULTRASONIC_MODEL_URL },
  { id: 'oled', label: 'OLED Display', modelUrl: OLED_MODEL_URL },
  { id: 'buzzer', label: 'Buzzer', modelUrl: BUZZER_MODEL_URL },
  { id: 'servo-1', label: 'Servo Motor 1', modelUrl: SERVO_MODEL_URL },
  { id: 'servo-2', label: 'Servo Motor 2', modelUrl: SERVO_MODEL_URL },
  { id: 'servo-3', label: 'Servo Motor 3', modelUrl: SERVO_MODEL_URL },
  { id: 'servo-4', label: 'Servo Motor 4', modelUrl: SERVO_MODEL_URL },
];

useDiyGltf.preload(ULTRASONIC_MODEL_URL);
useDiyGltf.preload(OLED_MODEL_URL);
useDiyGltf.preload(BUZZER_MODEL_URL);
useDiyGltf.preload(SERVO_MODEL_URL);

function SatelliteAssemblyPersistence({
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
    const saved = loadSatelliteAssembly();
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
    saveSatelliteAssembly({
      placedComponents: Array.from(placedComponents),
      connections,
      probeConnections,
      assemblyComplete: completeFired,
    });
  }, [placedComponents, connections, probeConnections, completeFired, viewOnly]);

  return null;
}

export default function WiringLabSmartSatelliteLanding({
  onComplete,
}: {
  onComplete?: (options?: { navigate?: boolean }) => void;
}) {
  return (
    <>
      <SatelliteAssemblyPersistence onComplete={onComplete} />
      <WiringLabShell
        sessionKey={SATELLITE_ASSEMBLY_SESSION_KEY}
        componentDefs={COMPONENT_DEFS}
        totalConnections={TOTAL}
        completeToken={`${TOTAL}/${TOTAL}`}
        circuitLegendLines={[
          [
            { color: '#e53935', text: 'US VCC→5V' },
            { color: '#8e24aa', text: 'Trig→D2' },
            { color: '#1e88e5', text: 'Echo→D3' },
          ],
          [
            { color: '#ff7043', text: 'OLED VCC→5V' },
            { color: '#ce93d8', text: 'SDA→A4' },
            { color: '#26a69a', text: 'SCL→A5' },
          ],
          [
            { color: '#00e676', text: 'Servo1→D5' },
            { color: '#4ade80', text: 'Servo2→D6' },
            { color: '#06b6d4', text: 'Servo3→D9' },
            { color: '#84cc16', text: 'Servo4→D10' },
          ],
          [
            { color: '#ef6c00', text: 'Buzzer +→D11' },
            { color: '#ff7043', text: 'Servo VCC→5V' },
            { color: '#546e7a', text: 'GND→GND' },
          ],
        ]}
        circuitSpec={{
          correctConnections: CORRECT_CONNECTIONS,
          requiredComponentIds: COMPONENT_DEFS.map((item) => item.id),
        }}
        componentTerminalMap={{
          ultrasonic: ['sensor-vcc', 'sensor-gnd', 'sensor-trig', 'sensor-echo'],
          oled: ['oled-vcc', 'oled-gnd', 'oled-sda', 'oled-scl'],
          buzzer: ['buzz-pos', 'buzz-neg'],
          'servo-1': ['s1-vcc', 's1-gnd', 's1-signal'],
          'servo-2': ['s2-vcc', 's2-gnd', 's2-signal'],
          'servo-3': ['s3-vcc', 's3-gnd', 's3-signal'],
          'servo-4': ['s4-vcc', 's4-gnd', 's4-signal'],
        }}
        onComplete={onComplete}
        renderScene={({ onStatus, placedComponents }) => (
          <Scene onStatus={onStatus} placedComponents={placedComponents} />
        )}
      />
    </>
  );
}
