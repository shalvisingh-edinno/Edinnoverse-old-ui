'use client';

/** Class 8 — Color Sorting Machine: Color Sensor + Servo + OLED */

import { useMemo } from 'react';
import WiringLabShell, {
  BOARD_W,
  COLOR_SENSOR_MODEL_URL,
  FLOOR_Y,
  OLED_MODEL_URL,
  SERVO_MODEL_URL,
  WiringLabStage,
  WiringPinMarker,
  WiringTerminal,
  WiringWire,
  computeArduinoPinLabelOffsets,
  computeColorSensorLabelOffsets,
  computeColorSensorTerminals,
  computeOLEDLabelOffsets,
  computeOLEDTerminals,
  computePins,
  computeServoLabelOffsets,
  computeServoTerminals,
  useArduinoGeom,
  useColorSensor,
  useOLED,
  usePinWiringHandlers,
  useServoMotor,
  type Vec3,
} from '@/features/diy/shared/assembly';
import { quadrantPositions } from './wiringLabKit';
import { useDiyGltf } from '@/features/diy/shared/models';

const TOTAL = 14;

const CORRECT_CONNECTIONS: Record<string, string> = {
  'color-vcc': '5V',
  'color-gnd': 'GND1',
  'color-out': 'D8',
  'color-s0': 'D4',
  'color-s1': 'D5',
  'color-s2': 'D6',
  'color-s3': 'D7',
  'servo-vcc': '5V2',
  'servo-gnd': 'GND2',
  'servo-signal': 'D9',
  'oled-vcc': '5V3',
  'oled-gnd': 'GND3',
  'oled-sda': 'A4',
  'oled-scl': 'A5',
};

const TERM_META: Record<string, { label: string; color: string }> = {
  'color-vcc': { label: 'Color VCC', color: '#ff5252' },
  'color-gnd': { label: 'Color GND', color: '#90a4ae' },
  'color-out': { label: 'Color OUT', color: '#29b6f6' },
  'color-s0': { label: 'Color S0', color: '#ef5350' },
  'color-s1': { label: 'Color S1', color: '#ff7043' },
  'color-s2': { label: 'Color S2', color: '#ffa726' },
  'color-s3': { label: 'Color S3', color: '#ffee58' },
  'servo-signal': { label: 'Servo SIG', color: '#69f0ae' },
  'servo-vcc': { label: 'Servo VCC', color: '#ff7043' },
  'servo-gnd': { label: 'Servo GND', color: '#b0bec5' },
  'oled-vcc': { label: 'OLED VCC', color: '#e53935' },
  'oled-gnd': { label: 'OLED GND', color: '#78909c' },
  'oled-sda': { label: 'OLED SDA', color: '#ce93d8' },
  'oled-scl': { label: 'OLED SCL', color: '#80cbc4' },
};

const PIN_META: Record<string, { label: string; color: string }> = {
  '5V': { label: '5V', color: '#ff5252' },
  GND1: { label: 'GND', color: '#90a4ae' },
  D8: { label: 'D8', color: '#29b6f6' },
  D4: { label: 'D4', color: '#ef5350' },
  D5: { label: 'D5', color: '#ff7043' },
  D6: { label: 'D6', color: '#ffa726' },
  D7: { label: 'D7', color: '#ffee58' },
  '5V2': { label: '5V', color: '#ff7043' },
  GND2: { label: 'GND', color: '#b0bec5' },
  D9: { label: 'D9', color: '#69f0ae' },
  '5V3': { label: '5V', color: '#e53935' },
  GND3: { label: 'GND', color: '#78909c' },
  A4: { label: 'A4', color: '#ce93d8' },
  A5: { label: 'A5', color: '#80cbc4' },
};

const WIRE_COLOR: Record<string, string> = {
  'color-vcc': '#e53935',
  'color-gnd': '#546e7a',
  'color-out': '#29b6f6',
  'color-s0': '#ef5350',
  'color-s1': '#ff7043',
  'color-s2': '#ffa726',
  'color-s3': '#fdd835',
  'servo-signal': '#00e676',
  'servo-vcc': '#ff7043',
  'servo-gnd': '#546e7a',
  'oled-vcc': '#e53935',
  'oled-gnd': '#546e7a',
  'oled-sda': '#ce93d8',
  'oled-scl': '#26a69a',
};

const PIN_LAYOUT = {
  '5V': { side: 'right' as const, z: 0.41 },
  GND1: { side: 'right' as const, z: 0.37 },
  '5V2': { side: 'right' as const, z: 0.44 },
  GND2: { side: 'right' as const, z: 0.34 },
  '5V3': { side: 'right' as const, z: 0.47 },
  GND3: { side: 'right' as const, z: 0.31 },
  A4: { side: 'right' as const, z: 0.18 },
  A5: { side: 'right' as const, z: 0.14 },
  D4: { side: 'left' as const, z: 0.22 },
  D5: { side: 'left' as const, z: 0.26 },
  D6: { side: 'left' as const, z: 0.3 },
  D7: { side: 'left' as const, z: 0.34 },
  D8: { side: 'left' as const, z: 0.38 },
  D9: { side: 'left' as const, z: 0.42, inset: 0.26 },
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
  const color = useColorSensor(1.8);
  const servo = useServoMotor(2.0);
  const oled = useOLED(1.6);
  const slots = quadrantPositions(board.box, FLOOR_Y);

  const colorPlaced = placedComponents.has('color');
  const servoPlaced = placedComponents.has('servo');
  const oledPlaced = placedComponents.has('oled');

  const colorPos = slots.frontRight;
  const servoPos = slots.frontLeft;
  const oledPos = slots.backRight;

  const terms = useMemo<Record<string, Vec3>>(
    () => ({
      ...(colorPlaced
        ? computeColorSensorTerminals(color.localBox, colorPos, color.pinPositions)
        : {}),
      ...(servoPlaced ? computeServoTerminals(servo.localBox, servoPos, servo.pinPositions) : {}),
      ...(oledPlaced ? computeOLEDTerminals(oled.localBox, oledPos, oled.pinPositions) : {}),
    }),
    [
      color.localBox,
      color.pinPositions,
      servo.localBox,
      servo.pinPositions,
      oled.localBox,
      oled.pinPositions,
      colorPos,
      servoPos,
      oledPos,
      colorPlaced,
      servoPlaced,
      oledPlaced,
    ],
  );

  const TERM_LABEL_OFFSET = {
    ...computeColorSensorLabelOffsets(),
    ...computeServoLabelOffsets(),
    ...computeOLEDLabelOffsets(),
  };

  const { handlePin, handleTerminal, selected, connections, usedPins } = usePinWiringHandlers(
    {
      correctConnections: CORRECT_CONNECTIONS,
      termMeta: TERM_META,
      pinMeta: PIN_META,
      totalConnections: TOTAL,
    },
    onStatus,
  );

  const visiblePinIds = new Set([
    ...(colorPlaced ? ['5V', 'GND1', 'D8', 'D4', 'D5', 'D6', 'D7'] : []),
    ...(servoPlaced ? ['5V2', 'GND2', 'D9'] : []),
    ...(oledPlaced ? ['5V3', 'GND3', 'A4', 'A5'] : []),
  ]);
  const pinLabelOffsets = useMemo(
    () => computeArduinoPinLabelOffsets(pins, visiblePinIds),
    [pins, Array.from(visiblePinIds).sort().join(',')],
  );

  return (
    <group>
      <WiringLabStage cellColor="#12261f" sectionColor="#1c3a2e" ambientIntensity={1.1} />
      <primitive object={board.object} />
      {colorPlaced && (
        <group position={colorPos}>
          <primitive object={color.object} />
        </group>
      )}
      {servoPlaced && (
        <group position={servoPos}>
          <primitive object={servo.object} />
        </group>
      )}
      {oledPlaced && (
        <group position={oledPos}>
          <primitive object={oled.object} />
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
          htmlCenter={k.startsWith('oled-') ? false : undefined}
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
  { id: 'color', label: 'Color Sensor', modelUrl: COLOR_SENSOR_MODEL_URL },
  { id: 'servo', label: 'Servo Motor', modelUrl: SERVO_MODEL_URL },
  { id: 'oled', label: 'OLED Display', modelUrl: OLED_MODEL_URL },
];

useDiyGltf.preload('/models/common/arduino-uno.glb');
useDiyGltf.preload(COLOR_SENSOR_MODEL_URL);
useDiyGltf.preload(SERVO_MODEL_URL);
useDiyGltf.preload(OLED_MODEL_URL);

export default function WiringLabColorSorting({ onComplete }: { onComplete?: () => void }) {
  return (
    <WiringLabShell
      sessionKey="class8-color-sorting"
      componentDefs={COMPONENT_DEFS}
      totalConnections={TOTAL}
      completeToken={`${TOTAL}/${TOTAL}`}
      circuitLegendLines={[
        [
          { color: '#ff5252', text: 'Color→5V/GND' },
          { color: '#29b6f6', text: 'OUT→D8' },
          { color: '#ffa726', text: 'S0–S3→D4–D7' },
        ],
        [
          { color: '#69f0ae', text: 'Servo→D9' },
          { color: '#ce93d8', text: 'OLED→A4/A5' },
        ],
      ]}
      circuitSpec={{
        correctConnections: CORRECT_CONNECTIONS,
        requiredComponentIds: COMPONENT_DEFS.map((c) => c.id),
      }}
      componentTerminalMap={{
        color: ['color-vcc', 'color-gnd', 'color-out', 'color-s0', 'color-s1', 'color-s2', 'color-s3'],
        servo: ['servo-vcc', 'servo-gnd', 'servo-signal'],
        oled: ['oled-vcc', 'oled-gnd', 'oled-sda', 'oled-scl'],
      }}
      onComplete={onComplete}
      renderScene={({ onStatus, placedComponents }) => (
        <Scene onStatus={onStatus} placedComponents={placedComponents} />
      )}
    />
  );
}
