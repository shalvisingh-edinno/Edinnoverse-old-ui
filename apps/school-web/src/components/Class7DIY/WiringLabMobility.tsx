'use client';

// ════════════════════════════════════════════════════════════════════════
//  Wiring Lab — Class 7: Display Parking Distance (Mobility & Automotive)
//
//  Circuit — 16 connections:
//    Ultrasonic VCC  -> 5V          Ultrasonic Trig -> D9
//    Ultrasonic Echo -> D10         Ultrasonic GND  -> GND
//    OLED VCC -> 3V3   OLED GND -> GND   OLED SDA -> A4   OLED SCL -> A5
//    Red LED   + -> D3   - -> GND
//    Green LED + -> D4   - -> GND
//    Blue LED  + -> D5   - -> GND
//    Buzzer    + -> D6   - -> GND
// ════════════════════════════════════════════════════════════════════════

import { useMemo } from 'react';
import WiringLabShell, {
  BOARD_W,
  FLOOR_Y,
  LedModelSuspense,
  LED_GREEN_MODEL_URL,
  LED_MODEL_URL,
  LED_YELLOW_MODEL_URL,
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
  useUltrasonicSensor,
  usePinWiringHandlers,
  type Vec3,
} from '@/features/diy/shared/assembly';
import { useDiyGltf } from '@/features/diy/shared/models';

const TOTAL_CONNECTIONS = 16;

const CORRECT_CONNECTIONS: Record<string, string> = {
  'sensor-vcc': '5V',
  'sensor-trig': 'D9',
  'sensor-echo': 'D10',
  'sensor-gnd': 'GND1',
  'oled-vcc': '3V3',
  'oled-gnd': 'GND2',
  'oled-sda': 'A4',
  'oled-scl': 'A5',
  'red-anode': 'D3',
  'red-cathode': 'GND3',
  'green-anode': 'D4',
  'green-cathode': 'GND4',
  'blue-anode': 'D5',
  'blue-cathode': 'GND5',
  'buzz-pos': 'D6',
  'buzz-neg': 'GND6',
};

const TERM_META: Record<string, { label: string; color: string }> = {
  'sensor-vcc': { label: 'Sensor VCC', color: '#ff5252' },
  'sensor-trig': { label: 'Sensor Trig', color: '#ab47bc' },
  'sensor-echo': { label: 'Sensor Echo', color: '#1e88e5' },
  'sensor-gnd': { label: 'Sensor GND', color: '#90a4ae' },
  'oled-vcc': { label: 'OLED VCC', color: '#ff8a65' },
  'oled-gnd': { label: 'OLED GND', color: '#78909c' },
  'oled-sda': { label: 'OLED SDA', color: '#69f0ae' },
  'oled-scl': { label: 'OLED SCL', color: '#4dd0e1' },
  'red-anode': { label: 'Red LED +', color: '#ef4444' },
  'red-cathode': { label: 'Red LED -', color: '#607d8b' },
  'green-anode': { label: 'Green LED +', color: '#22c55e' },
  'green-cathode': { label: 'Green LED -', color: '#607d8b' },
  'blue-anode': { label: 'Blue LED +', color: '#3b82f6' },
  'blue-cathode': { label: 'Blue LED -', color: '#607d8b' },
  'buzz-pos': { label: 'Buzzer (+)', color: '#ff9800' },
  'buzz-neg': { label: 'Buzzer (-)', color: '#78909c' },
};

const PIN_META: Record<string, { label: string; color: string }> = {
  '5V': { label: '5V', color: '#ff5252' },
  '3V3': { label: '3V3', color: '#ff8a65' },
  D9: { label: 'D9', color: '#ab47bc' },
  D10: { label: 'D10', color: '#1e88e5' },
  A4: { label: 'A4', color: '#69f0ae' },
  A5: { label: 'A5', color: '#4dd0e1' },
  D3: { label: 'D3', color: '#ef4444' },
  D4: { label: 'D4', color: '#22c55e' },
  D5: { label: 'D5', color: '#3b82f6' },
  D6: { label: 'D6', color: '#ff9800' },
  GND1: { label: 'GND', color: '#90a4ae' },
  GND2: { label: 'GND', color: '#78909c' },
  GND3: { label: 'GND', color: '#607d8b' },
  GND4: { label: 'GND', color: '#546e7a' },
  GND5: { label: 'GND', color: '#455a64' },
  GND6: { label: 'GND', color: '#37474f' },
};

const WIRE_COLOR: Record<string, string> = {
  'sensor-vcc': '#e53935',
  'sensor-trig': '#8e24aa',
  'sensor-echo': '#1e88e5',
  'sensor-gnd': '#424242',
  'oled-vcc': '#ff7043',
  'oled-gnd': '#455a64',
  'oled-sda': '#00e676',
  'oled-scl': '#26c6da',
  'red-anode': '#e53935',
  'red-cathode': '#546e7a',
  'green-anode': '#43a047',
  'green-cathode': '#546e7a',
  'blue-anode': '#1e88e5',
  'blue-cathode': '#546e7a',
  'buzz-pos': '#ef6c00',
  'buzz-neg': '#546e7a',
};

const LED_TERM_LABEL_OFFSET: Record<string, Vec3> = {
  'red-anode': [-0.55, 1.15, 0],
  'red-cathode': [0.55, 0.8, 0],
  'green-anode': [-0.55, 1.15, 0],
  'green-cathode': [0.55, 0.8, 0],
  'blue-anode': [-0.55, 1.15, 0],
  'blue-cathode': [0.55, 0.8, 0],
  'buzz-pos': [0.85, 1.0, -0.3],
  'buzz-neg': [0.85, 0.6, 0.3],
};

const PIN_LAYOUT = {
  '5V': { side: 'right' as const, z: 0.41 },
  '3V3': { side: 'right' as const, z: 0.46 },
  GND1: { side: 'right' as const, z: 0.37 },
  GND2: { side: 'right' as const, z: 0.32 },
  A4: { side: 'right' as const, z: 0.2 },
  A5: { side: 'right' as const, z: 0.14 },
  D3: { side: 'left' as const, z: 0.66 },
  D4: { side: 'left' as const, z: 0.6 },
  D5: { side: 'left' as const, z: 0.54 },
  D6: { side: 'left' as const, z: 0.48 },
  D9: { side: 'left' as const, z: 0.3 },
  D10: { side: 'left' as const, z: 0.24 },
  GND3: { side: 'left' as const, z: 0.18 },
  GND4: { side: 'left' as const, z: 0.12 },
  GND5: { side: 'left' as const, z: 0.06 },
  GND6: { side: 'right' as const, z: 0.08 },
};

const LED_DEFS = [
  { id: 'led-red', prefix: 'red', modelUrl: LED_MODEL_URL, litColor: '#ef4444' },
  { id: 'led-green', prefix: 'green', modelUrl: LED_GREEN_MODEL_URL, litColor: '#22c55e' },
  // No dedicated blue GLB ships with the platform — the module LED body reads
  // neutral and the emissive colour is what students actually see.
  { id: 'led-blue', prefix: 'blue', modelUrl: LED_YELLOW_MODEL_URL, litColor: '#3b82f6' },
] as const;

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

  const frontZ = board.box.max.z + 1.5;
  const powerX = board.box.max.x + 1.9;
  const digitalX = board.box.min.x - 1.9;

  const sensorPos: Vec3 = [powerX, FLOOR_Y, frontZ - 0.3];
  const oledPos: Vec3 = [powerX, FLOOR_Y, board.box.min.z - 0.7];
  const buzzerPos: Vec3 = [digitalX, FLOOR_Y, board.box.min.z - 0.7];
  const ledPositions: Vec3[] = [
    [digitalX, FLOOR_Y, frontZ - 0.9],
    [digitalX, FLOOR_Y, frontZ + 0.2],
    [digitalX, FLOOR_Y, frontZ + 1.3],
  ];

  const sensorPlaced = placedComponents.has('ultrasonic');
  const oledPlaced = placedComponents.has('oled');
  const buzzerPlaced = placedComponents.has('buzzer');

  const terms = useMemo<Record<string, Vec3>>(() => {
    const result: Record<string, Vec3> = {
      ...(sensorPlaced
        ? computeUltrasonicTerminals(sensor.localBox, sensorPos, sensor.pinPositions)
        : {}),
      ...(oledPlaced ? computeOLEDTerminals(oled.localBox, oledPos, oled.pinPositions) : {}),
      ...(buzzerPlaced ? computeBuzzerTerminalsSideMount(buzzer.localBox, buzzerPos) : {}),
    };
    LED_DEFS.forEach((led, i) => {
      if (!placedComponents.has(led.id)) return;
      const pos = ledPositions[i]!;
      result[`${led.prefix}-anode`] = [pos[0] - 0.14, FLOOR_Y + 0.45, pos[2]];
      result[`${led.prefix}-cathode`] = [pos[0] + 0.14, FLOOR_Y + 0.45, pos[2]];
    });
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
    ledPositions,
    sensorPlaced,
    oledPlaced,
    buzzerPlaced,
    placedComponents,
  ]);

  const { handlePin, handleTerminal, selected, connections, doneCount, usedPins } =
    usePinWiringHandlers(
      {
        correctConnections: CORRECT_CONNECTIONS,
        termMeta: TERM_META,
        pinMeta: PIN_META,
        totalConnections: TOTAL_CONNECTIONS,
      },
      onStatus,
    );

  const visiblePinIds = new Set([
    ...(sensorPlaced ? ['5V', 'D9', 'D10', 'GND1'] : []),
    ...(oledPlaced ? ['3V3', 'GND2', 'A4', 'A5'] : []),
    ...(placedComponents.has('led-red') ? ['D3', 'GND3'] : []),
    ...(placedComponents.has('led-green') ? ['D4', 'GND4'] : []),
    ...(placedComponents.has('led-blue') ? ['D5', 'GND5'] : []),
    ...(buzzerPlaced ? ['D6', 'GND6'] : []),
  ]);

  const pinLabelOffsets = useMemo(
    () => computeArduinoPinLabelOffsets(pins, visiblePinIds),
    [pins, Array.from(visiblePinIds).sort().join(',')],
  );

  const termLabelOffsets: Record<string, Vec3> = {
    ...computeUltrasonicLabelOffsets(),
    ...computeOLEDLabelOffsets(),
    ...LED_TERM_LABEL_OFFSET,
  };

  const circuitLive = doneCount === TOTAL_CONNECTIONS;

  return (
    <group>
      <WiringLabStage cellColor="#161c2e" sectionColor="#222b45" ambientIntensity={1.15} />
      <primitive object={board.object} />

      {sensorPlaced && (
        <group position={sensorPos}>
          <primitive object={sensor.object} />
        </group>
      )}
      {oledPlaced && (
        <group position={oledPos}>
          <primitive object={oled.object} />
        </group>
      )}
      {buzzerPlaced && (
        <group position={buzzerPos}>
          <primitive object={buzzer.object} />
        </group>
      )}
      {LED_DEFS.map((led, i) =>
        placedComponents.has(led.id) ? (
          <LedModelSuspense
            key={led.id}
            position={ledPositions[i]!}
            lit={circuitLive}
            size={0.8}
            modelUrl={led.modelUrl}
            litColor={led.litColor}
          />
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
            connected={usedPins.has(id)}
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
        return <WiringWire key={termId} from={from} to={to} color={WIRE_COLOR[termId]} />;
      })}
    </group>
  );
}

const COMPONENT_DEFS = [
  { id: 'ultrasonic', label: 'Ultrasonic Sensor', modelUrl: ULTRASONIC_MODEL_URL },
  { id: 'oled', label: 'OLED Display', modelUrl: OLED_MODEL_URL },
  { id: 'led-red', label: 'Red LED', modelUrl: LED_MODEL_URL },
  { id: 'led-green', label: 'Green LED', modelUrl: LED_GREEN_MODEL_URL },
  { id: 'led-blue', label: 'Blue LED', modelUrl: LED_YELLOW_MODEL_URL },
  { id: 'buzzer', label: 'Buzzer', modelUrl: '/models/common/Buzzer.glb' },
];

const CIRCUIT_LEGEND_LINES = [
    [
    { color: '#ff5252', text: 'VCC->5V' },
    { color: '#8e24aa', text: 'Trig->D9' },
    { color: '#1e88e5', text: 'Echo->D10' },
  ],
  [
    { color: '#ff8a65', text: 'OLED VCC->3V3' },
    { color: '#00e676', text: 'SDA->A4' },
    { color: '#26c6da', text: 'SCL->A5' },
  ],
  [
    { color: '#ef4444', text: 'Red+->D3' },
    { color: '#22c55e', text: 'Green+->D4' },
    { color: '#3b82f6', text: 'Blue+->D5' },
  ],
  [
    { color: '#ff9800', text: 'BUZ+->D6' },
    { color: '#546e7a', text: 'All GND->GND' },
  ],
];

useDiyGltf.preload('/models/common/arduino-uno.glb');
useDiyGltf.preload(ULTRASONIC_MODEL_URL);
useDiyGltf.preload(OLED_MODEL_URL);
useDiyGltf.preload(LED_MODEL_URL);
useDiyGltf.preload(LED_GREEN_MODEL_URL);
useDiyGltf.preload(LED_YELLOW_MODEL_URL);
useDiyGltf.preload('/models/common/Buzzer.glb');

export interface WiringLabMobilityProps {
  onComplete?: () => void;
}

export default function WiringLabMobility({ onComplete }: WiringLabMobilityProps) {
  return (
    <WiringLabShell
      sessionKey="class7-mobility"
      componentDefs={COMPONENT_DEFS}
      totalConnections={TOTAL_CONNECTIONS}
      completeToken={`${TOTAL_CONNECTIONS}/${TOTAL_CONNECTIONS}`}
      placedWiringHint="Step 2: Wire all 16 connections — ultrasonic sensor, OLED, LEDs (red, green, blue), and buzzer."
      circuitLegendLines={CIRCUIT_LEGEND_LINES}
      circuitSpec={{
        correctConnections: CORRECT_CONNECTIONS,
        requiredComponentIds: COMPONENT_DEFS.map((component) => component.id),
      }}
      componentTerminalMap={{
        ultrasonic: ['sensor-vcc', 'sensor-trig', 'sensor-echo', 'sensor-gnd'],
        oled: ['oled-vcc', 'oled-gnd', 'oled-sda', 'oled-scl'],
        'led-red': ['red-anode', 'red-cathode'],
        'led-green': ['green-anode', 'green-cathode'],
        'led-blue': ['blue-anode', 'blue-cathode'],
        buzzer: ['buzz-pos', 'buzz-neg'],
      }}
      onComplete={onComplete}
      renderScene={({ onStatus, placedComponents }) => (
        <Scene onStatus={onStatus} placedComponents={placedComponents} />
      )}
    />
  );
}
