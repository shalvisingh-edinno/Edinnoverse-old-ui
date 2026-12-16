'use client';

// Emergency Braking System — 18 connections
// Ultrasonic VCC/GND/Trig/Echo → 5V, GND, D9, D10
// OLED VCC/GND/SDA/SCL → 5V, GND, A4, A5
// Buzzer +/− → D7, GND
// LED long/short → D8, GND
// L293D M1a M1b M2a M2b +ve −ve → D2 D3 D4 D5, 5V, GND

import { useMemo, useRef } from 'react';
import { Html } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import WiringLabShell, {
  BOARD_W,
  FLOOR_Y,
  L293D_MODEL_URL,
  LED_MODEL_URL,
  LedModelSuspense,
  OLED_MODEL_URL,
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
  type Vec3,
} from '@/features/diy/shared/assembly';
import { useDiyGltf } from '@/features/diy/shared/models';

const TOTAL_CONNECTIONS = 18;

const CORRECT_CONNECTIONS: Record<string, string> = {
  'sensor-vcc': '5V',
  'sensor-gnd': 'GND1',
  'sensor-trig': 'D9',
  'sensor-echo': 'D10',
  'oled-vcc': '5V',
  'oled-gnd': 'GND1',
  'oled-sda': 'A4',
  'oled-scl': 'A5',
  'buzz-pos': 'D7',
  'buzz-neg': 'GND2',
  'led-anode': 'D8',
  'led-cathode': 'GND2',
  'm1a': 'D2',
  'm1b': 'D3',
  'm2a': 'D4',
  'm2b': 'D5',
  'm-vcc': '5V',
  'm-gnd': 'GND1',
};

const TERM_META: Record<string, { label: string; color: string }> = {
  'sensor-vcc': { label: 'Sensor VCC', color: '#ff5252' },
  'sensor-gnd': { label: 'Sensor GND', color: '#90a4ae' },
  'sensor-trig': { label: 'Sensor Trig', color: '#ab47bc' },
  'sensor-echo': { label: 'Sensor Echo', color: '#1e88e5' },
  'oled-vcc': { label: 'OLED VCC', color: '#ff8a65' },
  'oled-gnd': { label: 'OLED GND', color: '#78909c' },
  'oled-sda': { label: 'OLED SDA', color: '#69f0ae' },
  'oled-scl': { label: 'OLED SCL', color: '#4dd0e1' },
  'buzz-pos': { label: 'Buzzer (+)', color: '#ff9800' },
  'buzz-neg': { label: 'Buzzer (−)', color: '#78909c' },
  'led-anode': { label: 'LED Long Leg', color: '#ef4444' },
  'led-cathode': { label: 'LED Short Leg', color: '#607d8b' },
  m1a: { label: 'M1a', color: '#22c55e' },
  m1b: { label: 'M1b', color: '#4ade80' },
  m2a: { label: 'M2a', color: '#38bdf8' },
  m2b: { label: 'M2b', color: '#7dd3fc' },
  'm-vcc': { label: 'Driver +ve', color: '#ff5252' },
  'm-gnd': { label: 'Driver −ve', color: '#90a4ae' },
};

const PIN_META: Record<string, { label: string; color: string }> = {
  '5V': { label: '5V', color: '#ff5252' },
  GND1: { label: 'GND', color: '#90a4ae' },
  GND2: { label: 'GND', color: '#78909c' },
  D9: { label: 'D9', color: '#ab47bc' },
  D10: { label: 'D10', color: '#1e88e5' },
  A4: { label: 'A4', color: '#69f0ae' },
  A5: { label: 'A5', color: '#4dd0e1' },
  D7: { label: 'D7', color: '#ff9800' },
  D8: { label: 'D8', color: '#ef4444' },
  D2: { label: 'D2', color: '#22c55e' },
  D3: { label: 'D3', color: '#4ade80' },
  D4: { label: 'D4', color: '#38bdf8' },
  D5: { label: 'D5', color: '#7dd3fc' },
};

const WIRE_COLOR: Record<string, string> = {
  'sensor-vcc': '#e53935',
  'sensor-gnd': '#424242',
  'sensor-trig': '#8e24aa',
  'sensor-echo': '#1e88e5',
  'oled-vcc': '#ff7043',
  'oled-gnd': '#455a64',
  'oled-sda': '#00e676',
  'oled-scl': '#26c6da',
  'buzz-pos': '#ef6c00',
  'buzz-neg': '#546e7a',
  'led-anode': '#e53935',
  'led-cathode': '#546e7a',
  m1a: '#43a047',
  m1b: '#66bb6a',
  m2a: '#039be5',
  m2b: '#29b6f6',
  'm-vcc': '#e53935',
  'm-gnd': '#424242',
};

/** Markers sit in the header holes printed on this Uno (inset 0.26 = hole center). */
const PIN_LAYOUT = {
  D2: { side: 'left' as const, z: 0.13, inset: 0.26 },
  D3: { side: 'left' as const, z: 0.16, inset: 0.26 },
  D4: { side: 'left' as const, z: 0.2, inset: 0.26 },
  D5: { side: 'left' as const, z: 0.23, inset: 0.26 },
  D7: { side: 'left' as const, z: 0.3, inset: 0.26 },
  D8: { side: 'left' as const, z: 0.35, inset: 0.26 },
  D9: { side: 'left' as const, z: 0.39, inset: 0.26 },
  D10: { side: 'left' as const, z: 0.42, inset: 0.26 },
  A5: { side: 'right' as const, z: 0.08, inset: 0.26 },
  A4: { side: 'right' as const, z: 0.11, inset: 0.26 },
  GND2: { side: 'right' as const, z: 0.34, inset: 0.26 },
  GND1: { side: 'right' as const, z: 0.37, inset: 0.26 },
  '5V': { side: 'right' as const, z: 0.41, inset: 0.26 },
};

function Scene({
  onStatus,
  placedComponents,
}: {
  onStatus: (msg: string, ok: boolean) => void;
  placedComponents: Set<string>;
}) {
  const board = useArduinoGeom(BOARD_W);
  const pins = useMemo(() => computePins(board.box, board.top, PIN_LAYOUT), [board]);
  const sensor = useUltrasonicSensor(1.9);
  const oled = useOLED(1.7);
  const buzzer = useBuzzer(1.2);
  const driver = useL293DDriver();

  const frontZ = board.box.max.z + 1.45;
  const powerX = board.box.max.x + 1.85;
  const digitalX = board.box.min.x - 1.85;

  const sensorPos: Vec3 = [powerX, FLOOR_Y, frontZ - 0.2];
  const oledPos: Vec3 = [powerX, FLOOR_Y, board.box.min.z - 0.55];
  const buzzerPos: Vec3 = [digitalX + 0.15, FLOOR_Y, board.box.min.z - 0.35];
  const ledPos: Vec3 = [digitalX, FLOOR_Y, frontZ + 0.15];
  const motorPos: Vec3 = [digitalX + 0.35, FLOOR_Y, board.box.min.z + 1.25];

  const sensorPlaced = placedComponents.has('ultrasonic');
  const oledPlaced = placedComponents.has('oled');
  const buzzerPlaced = placedComponents.has('buzzer');
  const ledPlaced = placedComponents.has('led');
  const motorPlaced = placedComponents.has('motor-driver');

  const terms = useMemo<Record<string, Vec3>>(() => {
    const result: Record<string, Vec3> = {
      ...(sensorPlaced ? computeUltrasonicTerminals(sensor.localBox, sensorPos, sensor.pinPositions) : {}),
      ...(oledPlaced ? computeOLEDTerminals(oled.localBox, oledPos, oled.pinPositions) : {}),
      ...(buzzerPlaced ? computeBuzzerTerminalsSideMount(buzzer.localBox, buzzerPos) : {}),
    };
    if (ledPlaced) {
      result['led-anode'] = [ledPos[0] - 0.14, FLOOR_Y + 0.45, ledPos[2]];
      result['led-cathode'] = [ledPos[0] + 0.14, FLOOR_Y + 0.45, ledPos[2]];
    }
    if (motorPlaced) Object.assign(result, computeL293DTerminals(motorPos, driver.pinPositions));
    return result;
  }, [
    sensor.localBox,
    sensor.pinPositions,
    oled.localBox,
    oled.pinPositions,
    buzzer.localBox,
    driver.pinPositions,
    sensorPos,
    oledPos,
    buzzerPos,
    ledPos,
    motorPos,
    sensorPlaced,
    oledPlaced,
    buzzerPlaced,
    ledPlaced,
    motorPlaced,
  ]);

  const { handlePin, handleTerminal, selected, connections, doneCount, completedPins } = usePinWiringHandlers(
    {
      correctConnections: CORRECT_CONNECTIONS,
      termMeta: TERM_META,
      pinMeta: PIN_META,
      totalConnections: TOTAL_CONNECTIONS,
    },
    onStatus,
  );

  const visiblePinIds = new Set([
    ...(sensorPlaced ? ['5V', 'GND1', 'D9', 'D10'] : []),
    ...(oledPlaced ? ['5V', 'GND1', 'A4', 'A5'] : []),
    ...(buzzerPlaced ? ['D7', 'GND2'] : []),
    ...(ledPlaced ? ['D8', 'GND2'] : []),
    ...(motorPlaced ? ['D2', 'D3', 'D4', 'D5', '5V', 'GND1'] : []),
  ]);

  const pinLabelOffsets = useMemo(
    () => computeArduinoPinLabelOffsets(pins, visiblePinIds),
    [pins, Array.from(visiblePinIds).sort().join(',')],
  );

  const termLabelOffsets: Record<string, Vec3> = {
    ...computeUltrasonicLabelOffsets(),
    ...computeOLEDLabelOffsets(),
    'led-anode': [-0.55, 1.15, 0],
    'led-cathode': [0.55, 0.8, 0],
    'buzz-pos': [0.85, 1.0, -0.3],
    'buzz-neg': [0.85, 0.6, 0.3],
    ...computeL293DLabelOffsets(),
  };

  return (
    <group>
      <WiringLabStage cellColor="#161c2e" sectionColor="#222b45" ambientIntensity={1.15} />
      <primitive object={board.object} />
      {sensorPlaced ? (
        <group position={sensorPos}>
          <primitive object={sensor.object} />
        </group>
      ) : null}
      {oledPlaced ? (
        <group position={oledPos}>
          <primitive object={oled.object} />
        </group>
      ) : null}
      {buzzerPlaced ? (
        <group position={buzzerPos}>
          <primitive object={buzzer.object} />
        </group>
      ) : null}
      {ledPlaced ? (
        <LedModelSuspense
          position={ledPos}
          lit={doneCount === TOTAL_CONNECTIONS}
          size={0.8}
          modelUrl={LED_MODEL_URL}
          litColor="#ef4444"
        />
      ) : null}
      {motorPlaced ? (
        <group position={motorPos}>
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
  { id: 'buzzer', label: 'Buzzer', modelUrl: '/models/common/Buzzer.glb' },
  { id: 'led', label: 'LED', modelUrl: LED_MODEL_URL },
  { id: 'motor-driver', label: 'L293D Motor Driver', modelUrl: L293D_MODEL_URL },
];

const CIRCUIT_LEGEND_LINES = [
  [
    { color: '#ff5252', text: 'US VCC→5V' },
    { color: '#8e24aa', text: 'Trig→D9' },
    { color: '#1e88e5', text: 'Echo→D10' },
  ],
  [
    { color: '#ff8a65', text: 'OLED VCC→5V' },
    { color: '#00e676', text: 'SDA→A4' },
    { color: '#26c6da', text: 'SCL→A5' },
  ],
  [
    { color: '#ef4444', text: 'LED→D8' },
    { color: '#ff9800', text: 'Buzzer→D7' },
    { color: '#546e7a', text: 'GND→GND' },
  ],
  [
    { color: '#22c55e', text: 'M1a→D2 M1b→D3' },
    { color: '#38bdf8', text: 'M2a→D4 M2b→D5' },
    { color: '#e53935', text: '+ve→5V  −ve→GND' },
  ],
];

useDiyGltf.preload('/models/common/arduino-uno.glb');
useDiyGltf.preload(ULTRASONIC_MODEL_URL);
useDiyGltf.preload(OLED_MODEL_URL);
useDiyGltf.preload(LED_MODEL_URL);
useDiyGltf.preload('/models/common/Buzzer.glb');

/** The finished 18-wire assembly, mounted on the truck. */
export function EmergencyBrakeTruckAssembly({
  lit,
  distanceText,
  labelMirror = false,
}: {
  lit: boolean;
  distanceText: string;
  /** Cancel a mirrored parent so the distance label stays on the OLED. */
  labelMirror?: boolean;
}) {
  const board = useArduinoGeom(BOARD_W);
  const pins = useMemo(() => computePins(board.box, board.top, PIN_LAYOUT), [board]);
  const sensor = useUltrasonicSensor(1.9);
  const oled = useOLED(1.7);
  const buzzer = useBuzzer(1.2);
  const driver = useL293DDriver();
  const buzzRef = useRef<THREE.Group>(null);

  const frontZ = board.box.max.z + 1.45;
  const powerX = board.box.max.x + 1.85;
  const digitalX = board.box.min.x - 1.85;
  const sensorPos: Vec3 = [powerX, FLOOR_Y, frontZ - 0.2];
  const oledPos: Vec3 = [powerX, FLOOR_Y, board.box.min.z - 0.55];
  const buzzerPos: Vec3 = [digitalX + 0.15, FLOOR_Y, board.box.min.z - 0.35];
  const ledPos: Vec3 = [digitalX, FLOOR_Y, frontZ + 0.15];
  const motorPos: Vec3 = [digitalX + 0.35, FLOOR_Y, board.box.min.z + 1.25];

  const terms = useMemo<Record<string, Vec3>>(() => {
    const result: Record<string, Vec3> = {
      ...computeUltrasonicTerminals(sensor.localBox, sensorPos, sensor.pinPositions),
      ...computeOLEDTerminals(oled.localBox, oledPos, oled.pinPositions),
      ...computeBuzzerTerminalsSideMount(buzzer.localBox, buzzerPos),
      'led-anode': [ledPos[0] - 0.14, FLOOR_Y + 0.45, ledPos[2]],
      'led-cathode': [ledPos[0] + 0.14, FLOOR_Y + 0.45, ledPos[2]],
      ...computeL293DTerminals(motorPos, driver.pinPositions),
    };
    return result;
  }, [sensor.localBox, sensor.pinPositions, oled.localBox, oled.pinPositions, buzzer.localBox, driver.pinPositions, sensorPos, oledPos, buzzerPos, ledPos, motorPos]);

  useFrame((state) => {
    if (!buzzRef.current) return;
    const pulse = lit ? 1 + Math.sin(state.clock.elapsedTime * 32) * 0.1 : 1;
    buzzRef.current.scale.setScalar(pulse);
  });

  return (
    <group>
      <primitive object={board.object} />
      <group position={sensorPos}>
        <primitive object={sensor.object} />
      </group>
      <group position={oledPos}>
        <primitive object={oled.object} />
        <group scale={labelMirror ? [-1, 1, 1] : [1, 1, 1]}>
        <Html transform position={[0, 0.42, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={0.42} occlude={false}>
          <div
            style={{
              width: 150,
              background: '#020617',
              color: lit ? '#f87171' : '#6ee7b7',
              fontFamily: 'ui-monospace, monospace',
              fontWeight: 800,
              fontSize: 18,
              lineHeight: 1.2,
              padding: '6px 4px',
              textAlign: 'center',
              borderRadius: 4,
            }}
          >
            <div>{distanceText}</div>
            {lit ? <div>BRAKE!</div> : null}
          </div>
        </Html>
        </group>
      </group>
      <group ref={buzzRef} position={buzzerPos}>
        <primitive object={buzzer.object} />
      </group>
      <LedModelSuspense position={ledPos} lit={lit} size={0.8} modelUrl={LED_MODEL_URL} litColor="#ef4444" />
      <group position={motorPos}>
        <primitive object={driver.object} />
      </group>
      {Object.entries(CORRECT_CONNECTIONS).map(([termId, pinId]) => (
        <WiringWire key={termId} from={terms[termId]} to={pins[pinId]} color={WIRE_COLOR[termId] ?? '#94a3b8'} />
      ))}
    </group>
  );
}

export default function WiringLabEmergencyBrake({ onComplete }: { onComplete?: () => void }) {
  return (
    <WiringLabShell
      sessionKey="class9-emergency-braking"
      componentDefs={COMPONENT_DEFS}
      totalConnections={TOTAL_CONNECTIONS}
      completeToken={`${TOTAL_CONNECTIONS}/${TOTAL_CONNECTIONS}`}
      placedWiringHint="Step 2: Wire all 18 connections — ultrasonic sensor, OLED, buzzer, LED, and L293D motor driver."
      circuitLegendLines={CIRCUIT_LEGEND_LINES}
      circuitSpec={{
        correctConnections: CORRECT_CONNECTIONS,
        requiredComponentIds: COMPONENT_DEFS.map((component) => component.id),
      }}
      componentTerminalMap={{
        ultrasonic: ['sensor-vcc', 'sensor-trig', 'sensor-echo', 'sensor-gnd'],
        oled: ['oled-vcc', 'oled-gnd', 'oled-sda', 'oled-scl'],
        buzzer: ['buzz-pos', 'buzz-neg'],
        led: ['led-anode', 'led-cathode'],
        'motor-driver': ['m1a', 'm1b', 'm2a', 'm2b', 'm-vcc', 'm-gnd'],
      }}
      onComplete={onComplete}
      renderScene={({ onStatus, placedComponents }) => (
        <Scene onStatus={onStatus} placedComponents={placedComponents} />
      )}
    />
  );
}
