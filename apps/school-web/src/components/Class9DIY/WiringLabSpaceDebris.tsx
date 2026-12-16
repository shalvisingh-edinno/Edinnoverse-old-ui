'use client';

// Space Debris Detection System — 12 connections
// Ultrasonic VCC/GND/Trig/Echo → 5V, GND, D9, D10
// OLED VCC/GND/SDA/SCL → 5V, GND, A4, A5
// LED long/short → D7, GND
// Buzzer +/− → D6, GND

import { useMemo } from 'react';
import WiringLabShell, {
  BOARD_W,
  FLOOR_Y,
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
  computeOLEDLabelOffsets,
  computeOLEDTerminals,
  computePins,
  computeUltrasonicLabelOffsets,
  computeUltrasonicTerminals,
  useArduinoGeom,
  useBuzzer,
  useOLED,
  usePinWiringHandlers,
  useUltrasonicSensor,
  type Vec3,
} from '@/features/diy/shared/assembly';
import { useDiyGltf } from '@/features/diy/shared/models';

const TOTAL_CONNECTIONS = 12;

const CORRECT_CONNECTIONS: Record<string, string> = {
  'sensor-vcc': '5V',
  'sensor-gnd': 'GND1',
  'sensor-trig': 'D9',
  'sensor-echo': 'D10',
  'oled-vcc': '5V',
  'oled-gnd': 'GND1',
  'oled-sda': 'A4',
  'oled-scl': 'A5',
  'led-anode': 'D7',
  'led-cathode': 'GND2',
  'buzz-pos': 'D6',
  'buzz-neg': 'GND2',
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
  'led-anode': { label: 'LED Long Leg', color: '#ef4444' },
  'led-cathode': { label: 'LED Short Leg', color: '#607d8b' },
  'buzz-pos': { label: 'Buzzer (+)', color: '#ff9800' },
  'buzz-neg': { label: 'Buzzer (−)', color: '#78909c' },
};

const PIN_META: Record<string, { label: string; color: string }> = {
  '5V': { label: '5V', color: '#ff5252' },
  GND1: { label: 'GND', color: '#90a4ae' },
  GND2: { label: 'GND', color: '#78909c' },
  D6: { label: 'D6', color: '#ff9800' },
  D7: { label: 'D7', color: '#ef4444' },
  D9: { label: 'D9', color: '#ab47bc' },
  D10: { label: 'D10', color: '#1e88e5' },
  A4: { label: 'A4', color: '#69f0ae' },
  A5: { label: 'A5', color: '#4dd0e1' },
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
  'led-anode': '#e53935',
  'led-cathode': '#546e7a',
  'buzz-pos': '#ef6c00',
  'buzz-neg': '#546e7a',
};

/**
 * Hole centers on this Uno header.
 * Digital side, low z (back) to high z (USB): D2 … D10 at ~0.035 pitch.
 * D6 sits in the hole between D5 (0.23) and D7 (0.30).
 * Power header: 5V then the GND holes beside it. A4/A5 are the I2C holes.
 */
const PIN_LAYOUT = {
  D6: { side: 'left' as const, z: 0.265, inset: 0.26 },
  D7: { side: 'left' as const, z: 0.3, inset: 0.26 },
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
  const pins = useMemo(() => {
    const computed = computePins(board.box, board.top, PIN_LAYOUT);
    const seated: Record<string, Vec3> = {};
    for (const [id, pos] of Object.entries(computed)) {
      seated[id] = [pos[0], pos[1] - 0.2, pos[2]];
    }
    return seated;
  }, [board]);
  const sensor = useUltrasonicSensor(1.9);
  const oled = useOLED(1.7);
  const buzzer = useBuzzer(1.2);

  const spanZ = board.box.max.z - board.box.min.z;
  const zAt = (fraction: number) => board.box.min.z + spanZ * fraction;
  const digitalX = board.box.min.x - 0.95;
  const powerX = board.box.max.x + 1.05;

  // Sit each part beside the header holes it uses, so the jumpers stay short.
  const sensorPos: Vec3 = [digitalX - 0.35, FLOOR_Y, zAt(0.52)];
  const ledPos: Vec3 = [digitalX, FLOOR_Y, zAt(0.3)];
  const buzzerPos: Vec3 = [digitalX - 0.15, FLOOR_Y, zAt(0.14)];
  const oledPos: Vec3 = [powerX, FLOOR_Y, zAt(0.02)];

  const sensorPlaced = placedComponents.has('ultrasonic');
  const oledPlaced = placedComponents.has('oled');
  const buzzerPlaced = placedComponents.has('buzzer');
  const ledPlaced = placedComponents.has('led');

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
    return result;
  }, [
    sensor.localBox,
    sensor.pinPositions,
    oled.localBox,
    oled.pinPositions,
    buzzer.localBox,
    sensorPos,
    oledPos,
    buzzerPos,
    ledPos,
    sensorPlaced,
    oledPlaced,
    buzzerPlaced,
    ledPlaced,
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
    ...(ledPlaced ? ['D7', 'GND2'] : []),
    ...(buzzerPlaced ? ['D6', 'GND2'] : []),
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
  };

  return (
    <group>
      <WiringLabStage cellColor="#10182c" sectionColor="#1c2744" ambientIntensity={1.15} />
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

const BUZZER_MODEL_URL = '/models/common/Buzzer.glb';

const COMPONENT_DEFS = [
  { id: 'ultrasonic', label: 'Ultrasonic Sensor', modelUrl: ULTRASONIC_MODEL_URL },
  { id: 'oled', label: 'OLED Display', modelUrl: OLED_MODEL_URL },
  { id: 'led', label: 'LED', modelUrl: LED_MODEL_URL },
  { id: 'buzzer', label: 'Buzzer', modelUrl: BUZZER_MODEL_URL },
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
    { color: '#ef4444', text: 'LED long→D7' },
    { color: '#ff9800', text: 'Buzzer +→D6' },
    { color: '#546e7a', text: 'GND→GND' },
  ],
];

useDiyGltf.preload('/models/common/arduino-uno.glb');
useDiyGltf.preload(ULTRASONIC_MODEL_URL);
useDiyGltf.preload(OLED_MODEL_URL);
useDiyGltf.preload(LED_MODEL_URL);
useDiyGltf.preload(BUZZER_MODEL_URL);

export default function WiringLabSpaceDebris({ onComplete }: { onComplete?: () => void }) {
  return (
    <WiringLabShell
      sessionKey="class9-space-debris"
      componentDefs={COMPONENT_DEFS}
      totalConnections={TOTAL_CONNECTIONS}
      completeToken={`${TOTAL_CONNECTIONS}/${TOTAL_CONNECTIONS}`}
      placedWiringHint="Step 2: Wire all 12 connections — ultrasonic sensor, OLED, LED, and buzzer."
      circuitLegendLines={CIRCUIT_LEGEND_LINES}
      circuitSpec={{
        correctConnections: CORRECT_CONNECTIONS,
        requiredComponentIds: COMPONENT_DEFS.map((component) => component.id),
      }}
      componentTerminalMap={{
        ultrasonic: ['sensor-vcc', 'sensor-trig', 'sensor-echo', 'sensor-gnd'],
        oled: ['oled-vcc', 'oled-gnd', 'oled-sda', 'oled-scl'],
        led: ['led-anode', 'led-cathode'],
        buzzer: ['buzz-pos', 'buzz-neg'],
      }}
      onComplete={onComplete}
      renderScene={({ onStatus, placedComponents }) => (
        <Scene onStatus={onStatus} placedComponents={placedComponents} />
      )}
    />
  );
}
