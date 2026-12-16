'use client';

/** Class 10 — Smart Floor Cleaning Robot: 20 connections from the circuit table. */

import { useLayoutEffect, useMemo, useRef } from 'react';
import WiringLabShell, {
  BOARD_W,
  FLOOR_Y,
  LED_MODEL_URL,
  L293D_MODEL_URL,
  LedModelSuspense,
  OLED_MODEL_URL,
  SERVO_MODEL_URL,
  ULTRASONIC_MODEL_URL,
  WiringLabStage,
  WiringPinMarker,
  WiringTerminal,
  WiringWire,
  computeArduinoPinLabelOffsets,
  computeBuzzerTerminalsSideMount,
  computeL293DLabelOffsets,
  computeL293DTerminals,
  computeOLEDLabelOffsets,
  computeOLEDTerminals,
  computePins,
  computeUltrasonicLabelOffsets,
  computeUltrasonicTerminals,
  useArduinoGeom,
  useBuzzer,
  useL293DDriver,
  useOLED,
  usePinWiringHandlers,
  useUltrasonicSensor,
  useWiringLabSession,
  type PinLayoutEntry,
  type Vec3,
} from '@/features/diy/shared/assembly';
import { useDiyGltf } from '@/features/diy/shared/models';
import {
  FLOOR_ASSEMBLY_SESSION_KEY,
  loadFloorAssembly,
  saveFloorAssembly,
} from '@/features/diy/class-10/projects/smart-floor-cleaning/labProgress';

const TOTAL = 20;

/**
 * Same Uno holes as the other Class 10 labs.
 * inset 0.26 is the header hole center. Markers are seated with y − 0.2.
 * One 5V hole (3 wires). Two GND holes (3 wires each).
 * A shared hole turns green only when every wire on it is connected.
 */
const PIN_LAYOUT: Record<string, PinLayoutEntry> = {
  '5V': { side: 'right', z: 0.4, inset: 0.26 },
  GND1: { side: 'right', z: 0.372, inset: 0.26 },
  GND2: { side: 'right', z: 0.344, inset: 0.26 },
  A5: { side: 'right', z: 0.08, inset: 0.26 },
  A4: { side: 'right', z: 0.11, inset: 0.26 },
  D2: { side: 'left', z: 0.125, inset: 0.26 },
  D3: { side: 'left', z: 0.16, inset: 0.26 },
  D4: { side: 'left', z: 0.195, inset: 0.26 },
  D5: { side: 'left', z: 0.23, inset: 0.26 },
  D7: { side: 'left', z: 0.3, inset: 0.26 },
  D9: { side: 'left', z: 0.39, inset: 0.26 },
  D10: { side: 'left', z: 0.42, inset: 0.26 },
  D11: { side: 'left', z: 0.45, inset: 0.26 },
  D12: { side: 'left', z: 0.48, inset: 0.26 },
};

const CORRECT_CONNECTIONS: Record<string, string> = {
  'sensor-vcc': '5V',
  'sensor-echo': 'D10',
  'sensor-trig': 'D9',
  'sensor-gnd': 'GND1',
  'oled-vcc': 'D7',
  'oled-gnd': 'GND1',
  'oled-scl': 'A5',
  'oled-sda': 'A4',
  'led-anode': 'D11',
  'led-cathode': 'GND1',
  'buzz-pos': 'D12',
  'buzz-neg': 'GND2',
  'motor-pos': '5V',
  'motor-neg': 'GND2',
  'm-vcc': '5V',
  'm-gnd': 'GND2',
  m1a: 'D2',
  m1b: 'D3',
  m2a: 'D4',
  m2b: 'D5',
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
  'led-anode': { label: 'LED Long+', color: '#ffd740' },
  'led-cathode': { label: 'LED Short−', color: '#90a4ae' },
  'buzz-pos': { label: 'Buzzer +', color: '#ff9800' },
  'buzz-neg': { label: 'Buzzer −', color: '#78909c' },
  'motor-pos': { label: 'Motor +', color: '#ff5252' },
  'motor-neg': { label: 'Motor −', color: '#90a4ae' },
  m1a: { label: 'M1a', color: '#22c55e' },
  m1b: { label: 'M1b', color: '#4ade80' },
  m2a: { label: 'M2a', color: '#38bdf8' },
  m2b: { label: 'M2b', color: '#7dd3fc' },
  'm-vcc': { label: 'Driver VCC', color: '#ff5252' },
  'm-gnd': { label: 'Driver GND', color: '#90a4ae' },
};

const PIN_META: Record<string, { label: string; color: string }> = {
  '5V': { label: '5V', color: '#ff5252' },
  GND1: { label: 'GND', color: '#90a4ae' },
  GND2: { label: 'GND', color: '#78909c' },
  A4: { label: 'A4', color: '#ce93d8' },
  A5: { label: 'A5', color: '#80cbc4' },
  D2: { label: 'D2', color: '#22c55e' },
  D3: { label: 'D3', color: '#4ade80' },
  D4: { label: 'D4', color: '#38bdf8' },
  D5: { label: 'D5', color: '#7dd3fc' },
  D7: { label: 'D7', color: '#ff8a65' },
  D9: { label: 'D9', color: '#ab47bc' },
  D10: { label: 'D10', color: '#1e88e5' },
  D11: { label: 'D11', color: '#ffd740' },
  D12: { label: 'D12', color: '#ff9800' },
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
  'led-anode': '#fdd835',
  'led-cathode': '#546e7a',
  'buzz-pos': '#ef6c00',
  'buzz-neg': '#546e7a',
  'motor-pos': '#e53935',
  'motor-neg': '#546e7a',
  m1a: '#43a047',
  m1b: '#66bb6a',
  m2a: '#039be5',
  m2b: '#29b6f6',
  'm-vcc': '#e53935',
  'm-gnd': '#546e7a',
};

function nearPinSlots(boardBox: { min: { x: number; z: number }; max: { x: number; z: number } }) {
  const span = boardBox.max.z - boardBox.min.z;
  const zAt = (fraction: number) => boardBox.min.z + span * fraction;
  const digitalX = boardBox.min.x - 1.45;
  const analogX = boardBox.max.x + 1.45;
  return {
    ultrasonic: [digitalX, FLOOR_Y, zAt(0.4)] as Vec3,
    led: [digitalX - 1.35, FLOOR_Y, zAt(0.5)] as Vec3,
    buzzer: [digitalX - 1.35, FLOOR_Y, zAt(0.66)] as Vec3,
    driver: [digitalX, FLOOR_Y, zAt(0.16)] as Vec3,
    oled: [analogX, FLOOR_Y, zAt(0.09)] as Vec3,
    motor: [analogX, FLOOR_Y, zAt(0.4)] as Vec3,
  };
}

function dcMotorTerminals(pos: Vec3): Record<string, Vec3> {
  const [x, , z] = pos;
  const y = FLOOR_Y + 0.28;
  return {
    'motor-pos': [x - 0.16, y, z + 0.22],
    'motor-neg': [x + 0.16, y, z + 0.22],
  };
}

function DcMotor({ position }: { position: Vec3 }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.16, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.22, 0.22, 0.42, 20]} />
        <meshStandardMaterial color="#334155" metalness={0.45} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.16, 0.28]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.06, 0.06, 0.22, 12]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.7} roughness={0.25} />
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
  const driver = useL293DDriver();
  const slots = nearPinSlots(board.box);

  const sensorPlaced = placedComponents.has('ultrasonic');
  const oledPlaced = placedComponents.has('oled');
  const buzzerPlaced = placedComponents.has('buzzer');
  const ledPlaced = placedComponents.has('led');
  const motorPlaced = placedComponents.has('dc-motor');
  const driverPlaced = placedComponents.has('motor-driver');

  const terms = useMemo<Record<string, Vec3>>(() => {
    const result: Record<string, Vec3> = {
      ...(sensorPlaced
        ? computeUltrasonicTerminals(sensor.localBox, slots.ultrasonic, sensor.pinPositions)
        : {}),
      ...(oledPlaced ? computeOLEDTerminals(oled.localBox, slots.oled, oled.pinPositions) : {}),
      ...(buzzerPlaced ? computeBuzzerTerminalsSideMount(buzzer.localBox, slots.buzzer) : {}),
    };
    if (ledPlaced) {
      result['led-anode'] = [slots.led[0] - 0.12, FLOOR_Y + 0.42, slots.led[2]];
      result['led-cathode'] = [slots.led[0] + 0.12, FLOOR_Y + 0.42, slots.led[2]];
    }
    if (motorPlaced) Object.assign(result, dcMotorTerminals(slots.motor));
    if (driverPlaced) Object.assign(result, computeL293DTerminals(slots.driver, driver.pinPositions));
    return result;
  }, [
    sensor.localBox,
    sensor.pinPositions,
    oled.localBox,
    oled.pinPositions,
    buzzer.localBox,
    driver.pinPositions,
    slots,
    sensorPlaced,
    oledPlaced,
    buzzerPlaced,
    ledPlaced,
    motorPlaced,
    driverPlaced,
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

  const visiblePinIds = new Set([
    ...(sensorPlaced ? ['5V', 'GND1', 'D9', 'D10'] : []),
    ...(oledPlaced ? ['D7', 'GND1', 'A4', 'A5'] : []),
    ...(ledPlaced ? ['D11', 'GND1'] : []),
    ...(buzzerPlaced ? ['D12', 'GND2'] : []),
    ...(motorPlaced ? ['5V', 'GND2'] : []),
    ...(driverPlaced ? ['5V', 'GND2', 'D2', 'D3', 'D4', 'D5'] : []),
  ]);

  const pinLabelOffsets = useMemo(
    () => computeArduinoPinLabelOffsets(pins, visiblePinIds),
    [pins, Array.from(visiblePinIds).sort().join(',')],
  );

  const termLabelOffsets: Record<string, Vec3> = {
    ...computeUltrasonicLabelOffsets(),
    ...computeOLEDLabelOffsets(),
    'led-anode': [-0.5, 1.05, 0],
    'led-cathode': [0.5, 0.75, 0],
    'buzz-pos': [0.75, 0.95, -0.25],
    'buzz-neg': [0.75, 0.55, 0.25],
    'motor-pos': [-0.45, 0.7, 0.2],
    'motor-neg': [0.45, 0.45, 0.2],
    ...computeL293DLabelOffsets(),
  };

  return (
    <group>
      <WiringLabStage cellColor="#121826" sectionColor="#1c2638" ambientIntensity={1.15} />
      <primitive object={board.object} />
      {sensorPlaced ? (
        <group position={slots.ultrasonic}>
          <primitive object={sensor.object} />
        </group>
      ) : null}
      {oledPlaced ? (
        <group position={slots.oled}>
          <primitive object={oled.object} />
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
          litColor="#fbbf24"
        />
      ) : null}
      {motorPlaced ? <DcMotor position={slots.motor} /> : null}
      {driverPlaced ? (
        <group position={slots.driver}>
          <primitive object={driver.object} />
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
  { id: 'ultrasonic', label: 'Ultrasonic Sensor', modelUrl: ULTRASONIC_MODEL_URL },
  { id: 'oled', label: 'OLED Display', modelUrl: OLED_MODEL_URL },
  { id: 'led', label: 'LED', modelUrl: LED_MODEL_URL },
  { id: 'buzzer', label: 'Buzzer', modelUrl: '/models/common/Buzzer.glb' },
  { id: 'dc-motor', label: 'DC Motor', modelUrl: SERVO_MODEL_URL },
  { id: 'motor-driver', label: 'L293D Motor Driver', modelUrl: L293D_MODEL_URL },
];

useDiyGltf.preload(ULTRASONIC_MODEL_URL);
useDiyGltf.preload(OLED_MODEL_URL);
useDiyGltf.preload(LED_MODEL_URL);
useDiyGltf.preload('/models/common/Buzzer.glb');
useDiyGltf.preload(SERVO_MODEL_URL);
useDiyGltf.preload('/models/common/arduino-uno.glb');

function FloorAssemblyPersistence({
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
    const saved = loadFloorAssembly();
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
    saveFloorAssembly({
      placedComponents: Array.from(placedComponents),
      connections,
      probeConnections,
      assemblyComplete: completeFired,
    });
  }, [placedComponents, connections, probeConnections, completeFired, viewOnly]);

  return null;
}

export default function WiringLabSmartFloorCleaning({
  onComplete,
}: {
  onComplete?: (options?: { navigate?: boolean }) => void;
}) {
  return (
    <>
      <FloorAssemblyPersistence onComplete={onComplete} />
      <WiringLabShell
        sessionKey={FLOOR_ASSEMBLY_SESSION_KEY}
        componentDefs={COMPONENT_DEFS}
        totalConnections={TOTAL}
        completeToken={`${TOTAL}/${TOTAL}`}
        circuitLegendLines={[
          [
            { color: '#ff5252', text: 'US VCC→5V' },
            { color: '#8e24aa', text: 'Trig→D9' },
            { color: '#1e88e5', text: 'Echo→D10' },
          ],
          [
            { color: '#ff7043', text: 'OLED VCC→D7' },
            { color: '#ce93d8', text: 'SDA→A4' },
            { color: '#26a69a', text: 'SCL→A5' },
          ],
          [
            { color: '#fdd835', text: 'LED→D11' },
            { color: '#ef6c00', text: 'Buzzer→D12' },
            { color: '#546e7a', text: 'GND→GND' },
          ],
          [
            { color: '#e53935', text: 'Motor +→5V' },
            { color: '#22c55e', text: 'M1a→D2 M1b→D3' },
            { color: '#38bdf8', text: 'M2a→D4 M2b→D5' },
          ],
        ]}
        circuitSpec={{
          correctConnections: CORRECT_CONNECTIONS,
          requiredComponentIds: COMPONENT_DEFS.map((item) => item.id),
        }}
        componentTerminalMap={{
          ultrasonic: ['sensor-vcc', 'sensor-gnd', 'sensor-trig', 'sensor-echo'],
          oled: ['oled-vcc', 'oled-gnd', 'oled-sda', 'oled-scl'],
          led: ['led-anode', 'led-cathode'],
          buzzer: ['buzz-pos', 'buzz-neg'],
          'dc-motor': ['motor-pos', 'motor-neg'],
          'motor-driver': ['m-vcc', 'm-gnd', 'm1a', 'm1b', 'm2a', 'm2b'],
        }}
        onComplete={onComplete}
        renderScene={({ onStatus, placedComponents }) => (
          <Scene onStatus={onStatus} placedComponents={placedComponents} />
        )}
      />
    </>
  );
}
