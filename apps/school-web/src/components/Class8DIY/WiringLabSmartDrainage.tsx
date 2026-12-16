'use client';

/**
 * Class 8 — Smart Drainage Monitoring (3D wiring, Class 6/7 rules)
 * Rain sensor + Ultrasonic + Buzzer
 */

import { useMemo } from 'react';
import WiringLabShell, {
  BOARD_W,
  FLOOR_Y,
  RAIN_SENSOR_MODEL_URL,
  ULTRASONIC_MODEL_URL,
  ULTRASONIC_TERMINAL_IDS,
  WiringLabStage,
  WiringPinMarker,
  WiringTerminal,
  WiringWire,
  computeArduinoPinLabelOffsets,
  computeBuzzerTerminalsSideMount,
  computePins,
  computeRainLabelOffsetsFromPins,
  computeRainTerminals,
  computeUltrasonicLabelOffsets,
  computeUltrasonicTerminals,
  useArduinoGeom,
  useBuzzer,
  usePinWiringHandlers,
  useRainSensor,
  useUltrasonicSensor,
  type Vec3,
} from '@/features/diy/shared/assembly';
import { BUZZ_LABEL_OFFSETS, quadrantPositions } from './wiringLabKit';
import { useDiyGltf } from '@/features/diy/shared/models';

const TOTAL = 9;

const CORRECT_CONNECTIONS: Record<string, string> = {
  'rain-vcc': '5V',
  'rain-gnd': 'GND1',
  'rain-ao': 'A0',
  'sensor-vcc': '5V2',
  'sensor-gnd': 'GND2',
  'sensor-trig': 'D9',
  'sensor-echo': 'D10',
  'buzz-pos': 'D7',
  'buzz-neg': 'GND3',
};

const TERM_META: Record<string, { label: string; color: string }> = {
  'rain-vcc': { label: 'Rain VCC', color: '#ff5252' },
  'rain-gnd': { label: 'Rain GND', color: '#90a4ae' },
  'rain-ao': { label: 'Rain AO', color: '#ab47bc' },
  'sensor-vcc': { label: 'US VCC', color: '#ffd740' },
  'sensor-gnd': { label: 'US GND', color: '#546e7a' },
  'sensor-trig': { label: 'US Trig', color: '#7e57c2' },
  'sensor-echo': { label: 'US Echo', color: '#1e88e5' },
  'buzz-pos': { label: 'Buzzer +', color: '#ff9800' },
  'buzz-neg': { label: 'Buzzer −', color: '#78909c' },
};

const PIN_META: Record<string, { label: string; color: string }> = {
  '5V': { label: '5V', color: '#ff5252' },
  GND1: { label: 'GND', color: '#90a4ae' },
  A0: { label: 'A0', color: '#ab47bc' },
  '5V2': { label: '5V', color: '#ffd740' },
  GND2: { label: 'GND', color: '#546e7a' },
  D9: { label: 'D9', color: '#7e57c2' },
  D10: { label: 'D10', color: '#1e88e5' },
  D7: { label: 'D7', color: '#ff9800' },
  GND3: { label: 'GND', color: '#78909c' },
};

const WIRE_COLOR: Record<string, string> = {
  'rain-vcc': '#e53935',
  'rain-gnd': '#546e7a',
  'rain-ao': '#ab47bc',
  'sensor-vcc': '#fdd835',
  'sensor-gnd': '#424242',
  'sensor-trig': '#7e57c2',
  'sensor-echo': '#1e88e5',
  'buzz-pos': '#ef6c00',
  'buzz-neg': '#78909c',
};

const PIN_LAYOUT = {
  '5V': { side: 'right' as const, z: 0.41 },
  GND1: { side: 'right' as const, z: 0.37 },
  A0: { side: 'right' as const, z: 0.24 },
  '5V2': { side: 'right' as const, z: 0.44 },
  GND2: { side: 'right' as const, z: 0.34 },
  GND3: { side: 'right' as const, z: 0.3 },
  D7: { side: 'left' as const, z: 0.31 },
  D9: { side: 'left' as const, z: 0.39, inset: 0.26 },
  D10: { side: 'left' as const, z: 0.43, inset: 0.26 },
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
  const rain = useRainSensor(2.0);
  const us = useUltrasonicSensor(1.8);
  const buzzer = useBuzzer(1.1);
  const slots = quadrantPositions(board.box, FLOOR_Y);

  const rainPlaced = placedComponents.has('rain');
  const usPlaced = placedComponents.has('ultrasonic');
  const buzzPlaced = placedComponents.has('buzzer');

  const rainPos = slots.frontRight;
  const usPos = slots.backRight;
  const buzzPos = slots.frontLeft;

  const terms = useMemo<Record<string, Vec3>>(
    () => ({
      ...(rainPlaced ? computeRainTerminals(rain.localBox, rainPos, rain.pinPositions) : {}),
      ...(usPlaced
        ? computeUltrasonicTerminals(us.localBox, usPos, us.pinPositions, ULTRASONIC_TERMINAL_IDS)
        : {}),
      ...(buzzPlaced ? computeBuzzerTerminalsSideMount(buzzer.localBox, buzzPos) : {}),
    }),
    [
      rain.localBox,
      rain.pinPositions,
      us.localBox,
      us.pinPositions,
      buzzer.localBox,
      rainPos,
      usPos,
      buzzPos,
      rainPlaced,
      usPlaced,
      buzzPlaced,
    ],
  );

  const TERM_LABEL_OFFSET: Record<string, Vec3> = {
    ...(rainPlaced && rain.pinPositions.length >= 3
      ? computeRainLabelOffsetsFromPins(rain.pinPositions)
      : {}),
    ...computeUltrasonicLabelOffsets(),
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
    ...(rainPlaced ? ['5V', 'GND1', 'A0'] : []),
    ...(usPlaced ? ['5V2', 'GND2', 'D9', 'D10'] : []),
    ...(buzzPlaced ? ['D7', 'GND3'] : []),
  ]);
  const pinLabelOffsets = useMemo(
    () => computeArduinoPinLabelOffsets(pins, visiblePinIds),
    [pins, Array.from(visiblePinIds).sort().join(',')],
  );

  return (
    <group>
      <WiringLabStage cellColor="#12261f" sectionColor="#1c3a2e" ambientIntensity={1.1} />
      <primitive object={board.object} />
      {rainPlaced && (
        <group position={rainPos}>
          <primitive object={rain.object} />
        </group>
      )}
      {usPlaced && (
        <group position={usPos}>
          <primitive object={us.object} />
        </group>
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
  { id: 'rain', label: 'Rain Drop Sensor', modelUrl: RAIN_SENSOR_MODEL_URL },
  { id: 'ultrasonic', label: 'Ultrasonic Sensor', modelUrl: ULTRASONIC_MODEL_URL },
  { id: 'buzzer', label: 'Buzzer', modelUrl: '/models/common/Buzzer.glb' },
];

const COMPONENT_TERMINALS: Record<string, string[]> = {
  rain: ['rain-vcc', 'rain-gnd', 'rain-ao'],
  ultrasonic: ['sensor-vcc', 'sensor-gnd', 'sensor-trig', 'sensor-echo'],
  buzzer: ['buzz-pos', 'buzz-neg'],
};

const CIRCUIT_LEGEND_LINES = [
  [
    { color: '#ff5252', text: 'Rain VCC→5V' },
    { color: '#90a4ae', text: 'GND→GND' },
    { color: '#ab47bc', text: 'AO→A0' },
  ],
  [
    { color: '#ffd740', text: 'US VCC→5V' },
    { color: '#7e57c2', text: 'Trig→D9' },
    { color: '#1e88e5', text: 'Echo→D10' },
  ],
  [
    { color: '#ff9800', text: 'BUZ+→D7' },
    { color: '#78909c', text: 'BUZ−→GND' },
  ],
];

useDiyGltf.preload('/models/common/arduino-uno.glb');
useDiyGltf.preload(RAIN_SENSOR_MODEL_URL);
useDiyGltf.preload(ULTRASONIC_MODEL_URL);
useDiyGltf.preload('/models/common/Buzzer.glb');

export default function WiringLabSmartDrainage({ onComplete }: { onComplete?: () => void }) {
  return (
    <WiringLabShell
      sessionKey="class8-smart-drainage"
      componentDefs={COMPONENT_DEFS}
      totalConnections={TOTAL}
      completeToken={`${TOTAL}/${TOTAL}`}
      circuitLegendLines={CIRCUIT_LEGEND_LINES}
      circuitSpec={{
        correctConnections: CORRECT_CONNECTIONS,
        requiredComponentIds: COMPONENT_DEFS.map((c) => c.id),
      }}
      componentTerminalMap={COMPONENT_TERMINALS}
      onComplete={onComplete}
      renderScene={({ onStatus, placedComponents }) => (
        <Scene onStatus={onStatus} placedComponents={placedComponents} />
      )}
    />
  );
}
