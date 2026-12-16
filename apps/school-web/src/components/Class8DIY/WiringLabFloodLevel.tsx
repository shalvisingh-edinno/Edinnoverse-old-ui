'use client';

/** Class 8 — Flood Level Monitoring: Ultrasonic + R/Y/G LEDs + Buzzer */

import { useMemo } from 'react';
import WiringLabShell, {
  BOARD_W,
  FLOOR_Y,
  LED_GREEN_MODEL_URL,
  LED_MODEL_URL,
  LED_YELLOW_MODEL_URL,
  LedModelSuspense,
  ULTRASONIC_MODEL_URL,
  ULTRASONIC_TERMINAL_IDS,
  WiringLabStage,
  WiringPinMarker,
  WiringTerminal,
  WiringWire,
  computeArduinoPinLabelOffsets,
  computeBuzzerTerminalsSideMount,
  computePins,
  computeUltrasonicLabelOffsets,
  computeUltrasonicTerminals,
  useArduinoGeom,
  useBuzzer,
  usePinWiringHandlers,
  useUltrasonicSensor,
  type Vec3,
} from '@/features/diy/shared/assembly';
import { BUZZ_LABEL_OFFSETS, ledLegTerminals, moduleLedPinTerminals, quadrantPositions } from './wiringLabKit';
import { useDiyGltf } from '@/features/diy/shared/models';

const TOTAL = 12;

const CORRECT_CONNECTIONS: Record<string, string> = {
  'sensor-vcc': '5V',
  'sensor-gnd': 'GND1',
  'sensor-trig': 'D9',
  'sensor-echo': 'D10',
  'led-r-anode': 'D3',
  'led-r-cathode': 'GND2',
  'led-y-anode': 'D4',
  'led-y-cathode': 'GND3',
  'led-g-anode': 'D5',
  'led-g-cathode': 'GND4',
  'buzz-pos': 'D7',
  'buzz-neg': 'GND5',
};

const TERM_META: Record<string, { label: string; color: string }> = {
  'sensor-vcc': { label: 'US VCC', color: '#ffd740' },
  'sensor-gnd': { label: 'US GND', color: '#546e7a' },
  'sensor-trig': { label: 'US Trig', color: '#ab47bc' },
  'sensor-echo': { label: 'US Echo', color: '#1e88e5' },
  'led-r-anode': { label: 'Red LED +', color: '#ef5350' },
  'led-r-cathode': { label: 'Red LED −', color: '#78909c' },
  'led-y-anode': { label: 'Yellow LED +', color: '#ffee58' },
  'led-y-cathode': { label: 'Yellow LED −', color: '#90a4ae' },
  'led-g-anode': { label: 'Green LED +', color: '#66bb6a' },
  'led-g-cathode': { label: 'Green LED −', color: '#607d8b' },
  'buzz-pos': { label: 'Buzzer +', color: '#ff9800' },
  'buzz-neg': { label: 'Buzzer −', color: '#78909c' },
};

const PIN_META: Record<string, { label: string; color: string }> = {
  '5V': { label: '5V', color: '#ffd740' },
  GND1: { label: 'GND', color: '#546e7a' },
  D9: { label: 'D9', color: '#ab47bc' },
  D10: { label: 'D10', color: '#1e88e5' },
  D3: { label: 'D3', color: '#ef5350' },
  GND2: { label: 'GND', color: '#78909c' },
  D4: { label: 'D4', color: '#ffee58' },
  GND3: { label: 'GND', color: '#90a4ae' },
  D5: { label: 'D5', color: '#66bb6a' },
  GND4: { label: 'GND', color: '#607d8b' },
  D7: { label: 'D7', color: '#ff9800' },
  GND5: { label: 'GND', color: '#78909c' },
};

const WIRE_COLOR: Record<string, string> = {
  'sensor-vcc': '#fdd835',
  'sensor-gnd': '#424242',
  'sensor-trig': '#ab47bc',
  'sensor-echo': '#1e88e5',
  'led-r-anode': '#ef5350',
  'led-r-cathode': '#546e7a',
  'led-y-anode': '#fdd835',
  'led-y-cathode': '#546e7a',
  'led-g-anode': '#66bb6a',
  'led-g-cathode': '#546e7a',
  'buzz-pos': '#ef6c00',
  'buzz-neg': '#78909c',
};

const PIN_LAYOUT = {
  '5V': { side: 'right' as const, z: 0.41 },
  GND1: { side: 'right' as const, z: 0.37 },
  GND5: { side: 'right' as const, z: 0.3 },
  D3: { side: 'left' as const, z: 0.18 },
  D4: { side: 'left' as const, z: 0.22 },
  D5: { side: 'left' as const, z: 0.26 },
  D7: { side: 'left' as const, z: 0.31 },
  D9: { side: 'left' as const, z: 0.39, inset: 0.26 },
  D10: { side: 'left' as const, z: 0.43, inset: 0.26 },
  GND2: { side: 'left' as const, z: 0.5 },
  GND3: { side: 'left' as const, z: 0.53 },
  GND4: { side: 'left' as const, z: 0.56 },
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
  const us = useUltrasonicSensor(1.8);
  const buzzer = useBuzzer(1.1);
  const slots = quadrantPositions(board.box, FLOOR_Y);

  const usPlaced = placedComponents.has('ultrasonic');
  const redPlaced = placedComponents.has('led-red');
  const yellowPlaced = placedComponents.has('led-yellow');
  const greenPlaced = placedComponents.has('led-green');
  const buzzPlaced = placedComponents.has('buzzer');

  const usPos = slots.frontRight;
  // Full GLB height (~targetSize); keep R/Y/G clearly separated.
  const redPos: Vec3 = [slots.backLeft[0], FLOOR_Y, slots.backLeft[2] - 1.25];
  const yellowPos: Vec3 = [slots.backLeft[0], FLOOR_Y, slots.backLeft[2]];
  const greenPos: Vec3 = [slots.backLeft[0], FLOOR_Y, slots.backLeft[2] + 1.25];
  const buzzPos = slots.frontLeft;

  const terms = useMemo<Record<string, Vec3>>(
    () => ({
      ...(usPlaced
        ? computeUltrasonicTerminals(us.localBox, usPos, us.pinPositions, ULTRASONIC_TERMINAL_IDS)
        : {}),
      ...(redPlaced ? ledLegTerminals(redPos, FLOOR_Y, 'led-r-anode', 'led-r-cathode') : {}),
      ...(yellowPlaced ? moduleLedPinTerminals(yellowPos, FLOOR_Y, 'led-y-anode', 'led-y-cathode') : {}),
      ...(greenPlaced ? moduleLedPinTerminals(greenPos, FLOOR_Y, 'led-g-anode', 'led-g-cathode') : {}),
      ...(buzzPlaced ? computeBuzzerTerminalsSideMount(buzzer.localBox, buzzPos) : {}),
    }),
    [
      us.localBox,
      us.pinPositions,
      buzzer.localBox,
      usPos,
      redPos,
      yellowPos,
      greenPos,
      buzzPos,
      usPlaced,
      redPlaced,
      yellowPlaced,
      greenPlaced,
      buzzPlaced,
    ],
  );

  const TERM_LABEL_OFFSET: Record<string, Vec3> = {
    ...computeUltrasonicLabelOffsets(),
    'led-r-anode': [-0.75, 1.45, -0.4],
    'led-r-cathode': [0.75, 1.45, -0.4],
    'led-y-anode': [-0.65, 0.55, -0.15],
    'led-y-cathode': [0.65, 0.55, 0.15],
    'led-g-anode': [-0.65, 0.55, -0.15],
    'led-g-cathode': [0.65, 0.55, 0.15],
    ...BUZZ_LABEL_OFFSETS,
  };

  const { handlePin, handleTerminal, selected, connections, doneCount, usedPins } =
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
    ...(usPlaced ? ['5V', 'GND1', 'D9', 'D10'] : []),
    ...(redPlaced ? ['D3', 'GND2'] : []),
    ...(yellowPlaced ? ['D4', 'GND3'] : []),
    ...(greenPlaced ? ['D5', 'GND4'] : []),
    ...(buzzPlaced ? ['D7', 'GND5'] : []),
  ]);
  const pinLabelOffsets = useMemo(
    () => computeArduinoPinLabelOffsets(pins, visiblePinIds),
    [pins, Array.from(visiblePinIds).sort().join(',')],
  );

  return (
    <group>
      <WiringLabStage cellColor="#12261f" sectionColor="#1c3a2e" ambientIntensity={1.1} />
      <primitive object={board.object} />
      {usPlaced && (
        <group position={usPos}>
          <primitive object={us.object} />
        </group>
      )}
      {redPlaced && (
        <LedModelSuspense
          position={redPos}
          lit={doneCount === TOTAL}
          size={0.85}
          modelUrl={LED_MODEL_URL}
          litColor="#ef5350"
        />
      )}
      {yellowPlaced && (
        <LedModelSuspense
          position={yellowPos}
          lit={doneCount === TOTAL}
          size={0.85}
          modelUrl={LED_YELLOW_MODEL_URL}
          litColor="#ffee58"
        />
      )}
      {greenPlaced && (
        <LedModelSuspense
          position={greenPos}
          lit={doneCount === TOTAL}
          size={0.85}
          modelUrl={LED_GREEN_MODEL_URL}
          litColor="#66bb6a"
        />
      )}
      {buzzPlaced && (
        <group position={buzzPos}>
          <primitive object={buzzer.object} />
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
            labelOffset={pinLabelOffsets[id]}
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

      {Object.entries(connections).map(([termId, pinId]) => (
        <WiringWire key={termId} from={terms[termId]} to={pins[pinId]} color={WIRE_COLOR[termId]} />
      ))}
    </group>
  );
}

const COMPONENT_DEFS = [
  { id: 'ultrasonic', label: 'Ultrasonic Sensor', modelUrl: ULTRASONIC_MODEL_URL },
  { id: 'led-red', label: 'Red LED', modelUrl: LED_MODEL_URL },
  { id: 'led-yellow', label: 'Yellow LED', modelUrl: LED_YELLOW_MODEL_URL },
  { id: 'led-green', label: 'Green LED', modelUrl: LED_GREEN_MODEL_URL },
  { id: 'buzzer', label: 'Buzzer', modelUrl: '/models/common/Buzzer.glb' },
];

useDiyGltf.preload('/models/common/arduino-uno.glb');
useDiyGltf.preload(ULTRASONIC_MODEL_URL);
useDiyGltf.preload(LED_MODEL_URL);
useDiyGltf.preload(LED_YELLOW_MODEL_URL);
useDiyGltf.preload(LED_GREEN_MODEL_URL);
useDiyGltf.preload('/models/common/Buzzer.glb');

export default function WiringLabFloodLevel({ onComplete }: { onComplete?: () => void }) {
  return (
    <WiringLabShell
      sessionKey="class8-flood-level"
      componentDefs={COMPONENT_DEFS}
      totalConnections={TOTAL}
      completeToken={`${TOTAL}/${TOTAL}`}
      circuitLegendLines={[
        [
          { color: '#ffd740', text: 'US→5V/GND' },
          { color: '#ab47bc', text: 'Trig→D9' },
          { color: '#1e88e5', text: 'Echo→D10' },
        ],
        [
          { color: '#ef5350', text: 'Red→D3' },
          { color: '#ffee58', text: 'Yellow→D4' },
          { color: '#66bb6a', text: 'Green→D5' },
        ],
        [{ color: '#ff9800', text: 'BUZ→D7' }],
      ]}
      circuitSpec={{
        correctConnections: CORRECT_CONNECTIONS,
        requiredComponentIds: COMPONENT_DEFS.map((c) => c.id),
      }}
      componentTerminalMap={{
        ultrasonic: ['sensor-vcc', 'sensor-gnd', 'sensor-trig', 'sensor-echo'],
        'led-red': ['led-r-anode', 'led-r-cathode'],
        'led-yellow': ['led-y-anode', 'led-y-cathode'],
        'led-green': ['led-g-anode', 'led-g-cathode'],
        buzzer: ['buzz-pos', 'buzz-neg'],
      }}
      onComplete={onComplete}
      renderScene={({ onStatus, placedComponents }) => (
        <Scene onStatus={onStatus} placedComponents={placedComponents} />
      )}
    />
  );
}
