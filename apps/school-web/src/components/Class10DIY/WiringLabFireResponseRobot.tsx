'use client';

/** Class 10 — Autonomous Fire Response Robot: 21 connections from the circuit table. */

import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import WiringLabShell, {
  BOARD_W,
  FLAME_SENSOR_MODEL_URL,
  FLOOR_Y,
  LED_MODEL_URL,
  L293D_MODEL_URL,
  LedModelSuspense,
  RELAY_MODEL_URL,
  SERVO_MODEL_URL,
  WiringLabStage,
  WiringPinMarker,
  WiringTerminal,
  WiringWire,
  computeArduinoPinLabelOffsets,
  computeBuzzerTerminalsSideMount,
  computeFlameSensorTerminals,
  computeL293DLabelOffsets,
  computeL293DTerminals,
  computePins,
  computeRelayInputTerminals,
  computeRelayScrewTerminals,
  computeServoConnectorTerminals,
  setRelayStatusLed,
  useArduinoGeom,
  useBuzzer,
  useFlameSensor,
  useL293DDriver,
  usePinWiringHandlers,
  useRelayModule,
  useServoMotor,
  useWiringLabSession,
  type PinLayoutEntry,
  type Vec3,
} from '@/features/diy/shared/assembly';
import { useDiyGltf } from '@/features/diy/shared/models';
import {
  FIRE_ASSEMBLY_SESSION_KEY,
  loadFireAssembly,
  saveFireAssembly,
} from '@/features/diy/class-10/projects/fire-response-robot/labProgress';

const TOTAL = 21;

const SERVO_IDS = ['servo-signal', 'servo-vcc', 'servo-gnd'] as const;

const BOARD_MODEL_URL = '/models/common/arduino-uno.glb';
const BUZZER_MODEL_URL = '/models/common/Buzzer.glb';

/**
 * Uno header hole centres measured on the board model (same as the Satellite lab).
 * Markers are seated with y − 0.2.
 * One 5V hole (4 wires). Two GND holes (3 wires each).
 * RELAY_NO and PSU_GND are not Uno holes: they sit on the relay screw terminal
 * and on the pump battery pack.
 */
const DIGITAL_INSET = 0.212;
const POWER_INSET = 0.16;

const PIN_LAYOUT: Record<string, PinLayoutEntry> = {
  '5V': { side: 'right', z: 0.4058, inset: POWER_INSET },
  GND1: { side: 'right', z: 0.3721, inset: POWER_INSET },
  GND2: { side: 'right', z: 0.3383, inset: POWER_INSET },
  D2: { side: 'left', z: 0.1286, inset: DIGITAL_INSET },
  D3: { side: 'left', z: 0.1623, inset: DIGITAL_INSET },
  D4: { side: 'left', z: 0.196, inset: DIGITAL_INSET },
  D5: { side: 'left', z: 0.2298, inset: DIGITAL_INSET },
  D6: { side: 'left', z: 0.2635, inset: DIGITAL_INSET },
  D9: { side: 'left', z: 0.3848, inset: DIGITAL_INSET },
  D10: { side: 'left', z: 0.4186, inset: DIGITAL_INSET },
  D11: { side: 'left', z: 0.4524, inset: DIGITAL_INSET },
  D12: { side: 'left', z: 0.4861, inset: DIGITAL_INSET },
};

const CORRECT_CONNECTIONS: Record<string, string> = {
  'flame-vcc': '5V',
  'flame-gnd': 'GND1',
  'flame-d0': 'D2',
  'servo-vcc': '5V',
  'servo-gnd': 'GND1',
  'servo-signal': 'D9',
  'relay-vcc': '5V',
  'relay-gnd': 'GND2',
  'relay-in': 'D10',
  'buzz-pos': 'D12',
  'buzz-neg': 'GND2',
  'led-anode': 'D11',
  'led-cathode': 'GND2',
  'm-vcc': '5V',
  'm-gnd': 'GND1',
  m1a: 'D3',
  m1b: 'D4',
  m2a: 'D5',
  m2b: 'D6',
  'pump-pos': 'RELAY_NO',
  'pump-neg': 'PSU_GND',
};

const TERM_META: Record<string, { label: string; color: string }> = {
  'flame-vcc': { label: 'Flame VCC', color: '#ff5252' },
  'flame-gnd': { label: 'Flame GND', color: '#90a4ae' },
  'flame-d0': { label: 'Flame D0', color: '#f97316' },
  'servo-vcc': { label: 'Servo VCC', color: '#ff8a65' },
  'servo-gnd': { label: 'Servo GND', color: '#78909c' },
  'servo-signal': { label: 'Servo Signal', color: '#ab47bc' },
  'relay-vcc': { label: 'Relay VCC', color: '#ff5252' },
  'relay-gnd': { label: 'Relay GND', color: '#90a4ae' },
  'relay-in': { label: 'Relay IN', color: '#1e88e5' },
  'buzz-pos': { label: 'Buzzer +', color: '#ff9800' },
  'buzz-neg': { label: 'Buzzer −', color: '#78909c' },
  'led-anode': { label: 'LED Long+', color: '#ffd740' },
  'led-cathode': { label: 'LED Short−', color: '#90a4ae' },
  'm-vcc': { label: 'Driver VCC', color: '#ff5252' },
  'm-gnd': { label: 'Driver GND', color: '#90a4ae' },
  m1a: { label: 'M1A', color: '#22c55e' },
  m1b: { label: 'M1B', color: '#4ade80' },
  m2a: { label: 'M2A', color: '#38bdf8' },
  m2b: { label: 'M2B', color: '#7dd3fc' },
  'pump-pos': { label: 'Pump +', color: '#ef4444' },
  'pump-neg': { label: 'Pump −', color: '#64748b' },
};

const PIN_META: Record<string, { label: string; color: string }> = {
  '5V': { label: '5V', color: '#ff5252' },
  GND1: { label: 'GND', color: '#90a4ae' },
  GND2: { label: 'GND', color: '#78909c' },
  D2: { label: 'D2', color: '#f97316' },
  D3: { label: 'D3', color: '#22c55e' },
  D4: { label: 'D4', color: '#4ade80' },
  D5: { label: 'D5', color: '#38bdf8' },
  D6: { label: 'D6', color: '#7dd3fc' },
  D9: { label: 'D9', color: '#ab47bc' },
  D10: { label: 'D10', color: '#1e88e5' },
  D11: { label: 'D11', color: '#ffd740' },
  D12: { label: 'D12', color: '#ff9800' },
  RELAY_NO: { label: 'Relay NO', color: '#ef4444' },
  PSU_GND: { label: 'Supply GND', color: '#64748b' },
};

const WIRE_COLOR: Record<string, string> = {
  'flame-vcc': '#e53935',
  'flame-gnd': '#546e7a',
  'flame-d0': '#f97316',
  'servo-vcc': '#ff7043',
  'servo-gnd': '#546e7a',
  'servo-signal': '#8e24aa',
  'relay-vcc': '#e53935',
  'relay-gnd': '#546e7a',
  'relay-in': '#1e88e5',
  'buzz-pos': '#ef6c00',
  'buzz-neg': '#546e7a',
  'led-anode': '#fdd835',
  'led-cathode': '#546e7a',
  'm-vcc': '#e53935',
  'm-gnd': '#546e7a',
  m1a: '#43a047',
  m1b: '#66bb6a',
  m2a: '#039be5',
  m2b: '#29b6f6',
  'pump-pos': '#dc2626',
  'pump-neg': '#334155',
};

const OFF_BOARD_LABEL_OFFSETS: Record<string, Vec3> = {
  RELAY_NO: [0.45, 0.95, -0.3],
  PSU_GND: [-0.55, 0.75, -0.2],
};

/**
 * Parts sit in a ring around the Uno, each with its own space (≈2.5 units apart).
 * Digital-pin parts go round the header side in pin order: flame sensor past the D0 corner,
 * L293D beside D3–D6, servo beside D9, LED, and the buzzer past the USB corner.
 * The relay faces the power header; pump and battery close the ring on the front-right.
 */
function ringSlots(boardBox: { min: { x: number; z: number }; max: { x: number; z: number } }) {
  const span = boardBox.max.z - boardBox.min.z;
  const zAt = (fraction: number) => boardBox.min.z + span * fraction;
  const leftX = boardBox.min.x - 2.0;
  return {
    flame: [leftX, FLOOR_Y, boardBox.min.z - 1.2] as Vec3,
    driver: [leftX, FLOOR_Y, zAt(0.2)] as Vec3,
    servo: [leftX, FLOOR_Y, zAt(0.48)] as Vec3,
    led: [boardBox.min.x - 1.7, FLOOR_Y, zAt(0.76)] as Vec3,
    buzzer: [boardBox.min.x - 0.9, FLOOR_Y, boardBox.max.z + 0.6] as Vec3,
    relay: [boardBox.max.x + 1.8, FLOOR_Y, zAt(0.37)] as Vec3,
    pump: [boardBox.max.x + 2.3, FLOOR_Y, zAt(0.75)] as Vec3,
    battery: [boardBox.max.x + 0.9, FLOOR_Y, boardBox.max.z + 0.6] as Vec3,
  };
}

const SERVO_SIZE = 1.25;

const PUMP_LEAD_TOP = 0.3;

function pumpTerminals(pos: Vec3): Record<string, Vec3> {
  const [x, y, z] = pos;
  return {
    'pump-pos': [x - 0.34, y + PUMP_LEAD_TOP, z],
    'pump-neg': [x, y + PUMP_LEAD_TOP, z + 0.34],
  };
}

const BATTERY_TOP = 0.42;
const BATTERY_POST_Z = -0.16;
const BATTERY_POST_X = { pos: 0.16, neg: -0.16 } as const;

function batteryGndPosition(pos: Vec3): Vec3 {
  return [pos[0] + BATTERY_POST_X.neg, pos[1] + BATTERY_TOP + 0.04, pos[2] + BATTERY_POST_Z];
}

function WaterPump({ position }: { position: Vec3 }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.2, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.2, 0.22, 0.4, 24]} />
        <meshStandardMaterial color="#1f2937" roughness={0.45} metalness={0.2} />
      </mesh>
      <mesh position={[0, 0.42, 0]} castShadow>
        <cylinderGeometry args={[0.16, 0.2, 0.06, 24]} />
        <meshStandardMaterial color="#374151" roughness={0.4} />
      </mesh>
      <mesh position={[0.2, 0.32, -0.12]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.045, 0.045, 0.22, 12]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.5} roughness={0.3} />
      </mesh>
      <mesh position={[0.38, 0.32, -0.12]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.05, 0.05, 0.16, 12]} />
        <meshStandardMaterial color="#bae6fd" transparent opacity={0.65} roughness={0.1} />
      </mesh>
      <mesh position={[-0.27, PUMP_LEAD_TOP - 0.02, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.018, 0.018, 0.14, 8]} />
        <meshStandardMaterial color="#dc2626" roughness={0.5} />
      </mesh>
      <mesh position={[0, PUMP_LEAD_TOP - 0.02, 0.27]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.018, 0.018, 0.14, 8]} />
        <meshStandardMaterial color="#111827" roughness={0.5} />
      </mesh>
    </group>
  );
}

function BatteryPack({ position }: { position: Vec3 }) {
  return (
    <group position={position}>
      <mesh position={[0, BATTERY_TOP / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.7, BATTERY_TOP, 0.5]} />
        <meshStandardMaterial color="#111827" roughness={0.5} />
      </mesh>
      <mesh position={[0, BATTERY_TOP / 2, 0.252]}>
        <boxGeometry args={[0.5, 0.16, 0.005]} />
        <meshStandardMaterial color="#f59e0b" roughness={0.4} />
      </mesh>
      <mesh position={[BATTERY_POST_X.pos, BATTERY_TOP + 0.02, BATTERY_POST_Z]}>
        <cylinderGeometry args={[0.05, 0.05, 0.05, 12]} />
        <meshStandardMaterial color="#dc2626" metalness={0.4} roughness={0.35} />
      </mesh>
      <mesh position={[BATTERY_POST_X.neg, BATTERY_TOP + 0.02, BATTERY_POST_Z]}>
        <cylinderGeometry args={[0.05, 0.05, 0.05, 12]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.8} roughness={0.25} />
      </mesh>
    </group>
  );
}

function Scene({
  onStatus,
  placedComponents,
}: {
  onStatus: (msg: string, ok: boolean) => void;
  placedComponents: Set<string>;
}) {
  const board = useArduinoGeom(BOARD_W);
  const servo = useServoMotor(SERVO_SIZE);
  const buzzer = useBuzzer(0.95);
  const driver = useL293DDriver();
  const flame = useFlameSensor();
  const relay = useRelayModule();
  const slots = useMemo(() => ringSlots(board.box), [board.box]);

  const flamePlaced = placedComponents.has('flame');
  const servoPlaced = placedComponents.has('servo');
  const relayPlaced = placedComponents.has('relay');
  const buzzerPlaced = placedComponents.has('buzzer');
  const ledPlaced = placedComponents.has('led');
  const driverPlaced = placedComponents.has('motor-driver');
  const pumpPlaced = placedComponents.has('water-pump');

  const boardPins = useMemo(() => {
    const computed = computePins(board.box, board.top, PIN_LAYOUT);
    const seated: Record<string, Vec3> = {};
    for (const [id, pos] of Object.entries(computed)) {
      seated[id] = [pos[0], pos[1] - 0.2, pos[2]];
    }
    return seated;
  }, [board]);

  const pins = useMemo<Record<string, Vec3>>(
    () => ({
      ...boardPins,
      ...(relayPlaced ? { RELAY_NO: computeRelayScrewTerminals(slots.relay, relay.screwPositions).NO! } : {}),
      ...(pumpPlaced ? { PSU_GND: batteryGndPosition(slots.battery) } : {}),
    }),
    [boardPins, slots, relay.screwPositions, relayPlaced, pumpPlaced],
  );

  const terms = useMemo<Record<string, Vec3>>(() => {
    const result: Record<string, Vec3> = {};
    if (flamePlaced) Object.assign(result, computeFlameSensorTerminals(slots.flame, flame.pinPositions));
    if (servoPlaced) Object.assign(result, computeServoConnectorTerminals(SERVO_SIZE, slots.servo, SERVO_IDS));
    if (relayPlaced) Object.assign(result, computeRelayInputTerminals(slots.relay, relay.inputPinPositions));
    if (buzzerPlaced) Object.assign(result, computeBuzzerTerminalsSideMount(buzzer.localBox, slots.buzzer));
    if (ledPlaced) {
      result['led-anode'] = [slots.led[0] - 0.12, FLOOR_Y + 0.42, slots.led[2]];
      result['led-cathode'] = [slots.led[0] + 0.12, FLOOR_Y + 0.42, slots.led[2]];
    }
    if (driverPlaced) Object.assign(result, computeL293DTerminals(slots.driver, driver.pinPositions));
    if (pumpPlaced) Object.assign(result, pumpTerminals(slots.pump));
    return result;
  }, [
    buzzer.localBox,
    driver.pinPositions,
    flame.pinPositions,
    relay.inputPinPositions,
    slots,
    flamePlaced,
    servoPlaced,
    relayPlaced,
    buzzerPlaced,
    ledPlaced,
    driverPlaced,
    pumpPlaced,
  ]);

  const { handlePin, handleTerminal, selected, connections, doneCount, completedPins } =
    usePinWiringHandlers(
      {
        correctConnections: CORRECT_CONNECTIONS,
        termMeta: TERM_META,
        pinMeta: PIN_META,
        totalConnections: TOTAL,
      },
      onStatus,
    );

  const allWired = doneCount === TOTAL;
  useEffect(() => setRelayStatusLed(relay.statusLed, allWired), [relay.statusLed, allWired]);

  const visiblePinIds = new Set([
    ...(flamePlaced ? ['5V', 'GND1', 'D2'] : []),
    ...(servoPlaced ? ['5V', 'GND1', 'D9'] : []),
    ...(relayPlaced ? ['5V', 'GND2', 'D10'] : []),
    ...(buzzerPlaced ? ['D12', 'GND2'] : []),
    ...(ledPlaced ? ['D11', 'GND2'] : []),
    ...(driverPlaced ? ['5V', 'GND1', 'D3', 'D4', 'D5', 'D6'] : []),
    ...(pumpPlaced && relayPlaced ? ['RELAY_NO'] : []),
    ...(pumpPlaced ? ['PSU_GND'] : []),
  ]);

  const visibleKey = Array.from(visiblePinIds).sort().join(',');
  const pinLabelOffsets = useMemo(
    () => ({
      ...computeArduinoPinLabelOffsets(
        boardPins,
        visibleKey.split(',').filter((id) => id in boardPins),
      ),
      ...OFF_BOARD_LABEL_OFFSETS,
    }),
    [boardPins, visibleKey],
  );

  const termLabelOffsets: Record<string, Vec3> = {
    'flame-vcc': [-0.35, 1.05, -0.3],
    'flame-gnd': [-0.45, 0.8, 0],
    'flame-d0': [-0.35, 0.55, 0.3],
    'servo-signal': [0.55, 0.75, 0],
    'servo-vcc': [0.55, 0.5, 0],
    'servo-gnd': [0.55, 0.25, 0],
    'relay-in': [0.3, 1.2, 0.3],
    'relay-vcc': [0.4, 0.95, 0],
    'relay-gnd': [0.3, 0.7, -0.3],
    'buzz-pos': [-0.25, 0.95, -0.3],
    'buzz-neg': [-0.25, 0.6, 0.3],
    'led-anode': [-0.5, 1.05, 0],
    'led-cathode': [0.45, 0.75, 0],
    ...computeL293DLabelOffsets(),
    'pump-pos': [-0.2, 0.75, -0.25],
    'pump-neg': [0.45, 0.6, 0.15],
  };

  return (
    <group>
      <WiringLabStage cellColor="#1a1212" sectionColor="#2a1c1c" ambientIntensity={1.15} />
      <primitive object={board.object} />
      {flamePlaced ? (
        <group position={slots.flame}>
          <primitive object={flame.object} />
        </group>
      ) : null}
      {servoPlaced ? (
        <group position={slots.servo}>
          <primitive object={servo.object} />
        </group>
      ) : null}
      {relayPlaced ? (
        <group position={slots.relay}>
          <primitive object={relay.object} />
        </group>
      ) : null}
      {buzzerPlaced ? (
        <group position={slots.buzzer}>
          <primitive object={buzzer.object} />
        </group>
      ) : null}
      {ledPlaced ? (
        <LedModelSuspense
          position={slots.led}
          lit={doneCount === TOTAL}
          size={0.72}
          modelUrl={LED_MODEL_URL}
          litColor="#ef4444"
        />
      ) : null}
      {driverPlaced ? (
        <group position={slots.driver}>
          <primitive object={driver.object} />
        </group>
      ) : null}
      {pumpPlaced ? (
        <>
          <WaterPump position={slots.pump} />
          <BatteryPack position={slots.battery} />
        </>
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
  { id: 'flame', label: 'Flame Sensor', modelUrl: FLAME_SENSOR_MODEL_URL },
  { id: 'servo', label: 'Nozzle Servo Motor', modelUrl: SERVO_MODEL_URL },
  { id: 'relay', label: 'One-Channel Relay', modelUrl: RELAY_MODEL_URL },
  { id: 'buzzer', label: 'Buzzer', modelUrl: BUZZER_MODEL_URL },
  { id: 'led', label: 'LED', modelUrl: LED_MODEL_URL },
  { id: 'motor-driver', label: 'L293D Motor Driver', modelUrl: L293D_MODEL_URL },
  { id: 'water-pump', label: 'Water Pump + Supply', modelUrl: SERVO_MODEL_URL },
];

useDiyGltf.preload(SERVO_MODEL_URL);
useDiyGltf.preload(BUZZER_MODEL_URL);
useDiyGltf.preload(LED_MODEL_URL);
useDiyGltf.preload(BOARD_MODEL_URL);

function FireAssemblyPersistence({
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
    const saved = loadFireAssembly();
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
    saveFireAssembly({
      placedComponents: Array.from(placedComponents),
      connections,
      probeConnections,
      assemblyComplete: completeFired,
    });
  }, [placedComponents, connections, probeConnections, completeFired, viewOnly]);

  return null;
}

export default function WiringLabFireResponseRobot({
  onComplete,
}: {
  onComplete?: (options?: { navigate?: boolean }) => void;
}) {
  return (
    <>
      <FireAssemblyPersistence onComplete={onComplete} />
      <WiringLabShell
        sessionKey={FIRE_ASSEMBLY_SESSION_KEY}
        componentDefs={COMPONENT_DEFS}
        totalConnections={TOTAL}
        completeToken={TOTAL + '/' + TOTAL}
        circuitLegendLines={[
          [
            { color: '#e53935', text: 'Flame VCC→5V' },
            { color: '#f97316', text: 'D0→D2' },
            { color: '#8e24aa', text: 'Servo→D9' },
          ],
          [
            { color: '#1e88e5', text: 'Relay IN→D10' },
            { color: '#fdd835', text: 'LED→D11' },
            { color: '#ef6c00', text: 'Buzzer→D12' },
          ],
          [
            { color: '#43a047', text: 'M1A→D3 M1B→D4' },
            { color: '#039be5', text: 'M2A→D5 M2B→D6' },
            { color: '#546e7a', text: 'GND→GND' },
          ],
          [
            { color: '#dc2626', text: 'Pump +→Relay NO' },
            { color: '#334155', text: 'Pump −→Supply GND' },
          ],
        ]}
        circuitSpec={{
          correctConnections: CORRECT_CONNECTIONS,
          requiredComponentIds: COMPONENT_DEFS.map((item) => item.id),
        }}
        componentTerminalMap={{
          flame: ['flame-vcc', 'flame-gnd', 'flame-d0'],
          servo: ['servo-signal', 'servo-vcc', 'servo-gnd'],
          relay: ['relay-vcc', 'relay-gnd', 'relay-in'],
          buzzer: ['buzz-pos', 'buzz-neg'],
          led: ['led-anode', 'led-cathode'],
          'motor-driver': ['m-vcc', 'm-gnd', 'm1a', 'm1b', 'm2a', 'm2b'],
          'water-pump': ['pump-pos', 'pump-neg'],
        }}
        onComplete={onComplete}
        renderScene={({ onStatus, placedComponents }) => (
          <Scene onStatus={onStatus} placedComponents={placedComponents} />
        )}
      />
    </>
  );
}
