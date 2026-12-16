'use client';

/** Class 8 — Aircraft B-Scope Radar: Ultrasonic + Servo + OLED + Buzzer */

import { useMemo } from 'react';
import WiringLabShell, {
  BOARD_W,
  FLOOR_Y,
  OLED_MODEL_URL,
  SERVO_MODEL_URL,
  ULTRASONIC_MODEL_URL,
  ULTRASONIC_TERMINAL_IDS,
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
  computeServoTerminals,
  computeUltrasonicLabelOffsets,
  computeUltrasonicTerminals,
  useArduinoGeom,
  useBuzzer,
  useOLED,
  usePinWiringHandlers,
  useServoMotor,
  useUltrasonicSensor,
  type Vec3,
} from '@/features/diy/shared/assembly';
import { BUZZ_LABEL_OFFSETS, quadrantPositions } from './wiringLabKit';
import { useDiyGltf } from '@/features/diy/shared/models';

const TOTAL = 13;

const CORRECT_CONNECTIONS: Record<string, string> = {
  'sensor-vcc': '5V',
  'sensor-gnd': 'GND1',
  'sensor-trig': 'D9',
  'sensor-echo': 'D10',
  'oled-vcc': '5V2',
  'oled-gnd': 'GND2',
  'oled-sda': 'A4',
  'oled-scl': 'A5',
  'servo-vcc': '5V3',
  'servo-gnd': 'GND3',
  'servo-signal': 'D6',
  'buzz-pos': 'D7',
  'buzz-neg': 'GND4',
};

const TERM_META: Record<string, { label: string; color: string }> = {
  'sensor-vcc': { label: 'US VCC', color: '#ffd740' },
  'sensor-gnd': { label: 'US GND', color: '#546e7a' },
  'sensor-trig': { label: 'US Trig', color: '#ab47bc' },
  'sensor-echo': { label: 'US Echo', color: '#1e88e5' },
  'oled-vcc': { label: 'OLED VCC', color: '#ff5252' },
  'oled-gnd': { label: 'OLED GND', color: '#90a4ae' },
  'oled-sda': { label: 'OLED SDA', color: '#ce93d8' },
  'oled-scl': { label: 'OLED SCL', color: '#80cbc4' },
  'servo-signal': { label: 'Servo SIG', color: '#69f0ae' },
  'servo-vcc': { label: 'Servo VCC', color: '#ff7043' },
  'servo-gnd': { label: 'Servo GND', color: '#b0bec5' },
  'buzz-pos': { label: 'Buzzer +', color: '#ff9800' },
  'buzz-neg': { label: 'Buzzer −', color: '#78909c' },
};

const PIN_META: Record<string, { label: string; color: string }> = {
  '5V': { label: '5V', color: '#ffd740' },
  GND1: { label: 'GND', color: '#546e7a' },
  D9: { label: 'D9', color: '#ab47bc' },
  D10: { label: 'D10', color: '#1e88e5' },
  '5V2': { label: '5V', color: '#ff5252' },
  GND2: { label: 'GND', color: '#90a4ae' },
  A4: { label: 'A4', color: '#ce93d8' },
  A5: { label: 'A5', color: '#80cbc4' },
  '5V3': { label: '5V', color: '#ff7043' },
  GND3: { label: 'GND', color: '#b0bec5' },
  D6: { label: 'D6', color: '#69f0ae' },
  D7: { label: 'D7', color: '#ff9800' },
  GND4: { label: 'GND', color: '#78909c' },
};

const WIRE_COLOR: Record<string, string> = {
  'sensor-vcc': '#fdd835',
  'sensor-gnd': '#424242',
  'sensor-trig': '#ab47bc',
  'sensor-echo': '#1e88e5',
  'oled-vcc': '#e53935',
  'oled-gnd': '#546e7a',
  'oled-sda': '#ce93d8',
  'oled-scl': '#26a69a',
  'servo-signal': '#00e676',
  'servo-vcc': '#ff7043',
  'servo-gnd': '#546e7a',
  'buzz-pos': '#ef6c00',
  'buzz-neg': '#78909c',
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
  GND4: { side: 'right' as const, z: 0.28 },
  D6: { side: 'left' as const, z: 0.26 },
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
  const us = useUltrasonicSensor(1.8);
  const oled = useOLED(1.6);
  const servo = useServoMotor(2.0);
  const buzzer = useBuzzer(1.1);
  const slots = quadrantPositions(board.box, FLOOR_Y);

  const usPlaced = placedComponents.has('ultrasonic');
  const oledPlaced = placedComponents.has('oled');
  const servoPlaced = placedComponents.has('servo');
  const buzzPlaced = placedComponents.has('buzzer');

  const usPos = slots.frontRight;
  const oledPos = slots.backRight;
  const servoPos = slots.backLeft;
  const buzzPos = slots.frontLeft;

  const terms = useMemo<Record<string, Vec3>>(
    () => ({
      ...(usPlaced
        ? computeUltrasonicTerminals(us.localBox, usPos, us.pinPositions, ULTRASONIC_TERMINAL_IDS)
        : {}),
      ...(oledPlaced ? computeOLEDTerminals(oled.localBox, oledPos, oled.pinPositions) : {}),
      ...(servoPlaced ? computeServoTerminals(servo.localBox, servoPos, servo.pinPositions) : {}),
      ...(buzzPlaced ? computeBuzzerTerminalsSideMount(buzzer.localBox, buzzPos) : {}),
    }),
    [
      us.localBox,
      us.pinPositions,
      oled.localBox,
      oled.pinPositions,
      servo.localBox,
      servo.pinPositions,
      buzzer.localBox,
      usPos,
      oledPos,
      servoPos,
      buzzPos,
      usPlaced,
      oledPlaced,
      servoPlaced,
      buzzPlaced,
    ],
  );

  const TERM_LABEL_OFFSET = {
    ...computeUltrasonicLabelOffsets(),
    ...computeOLEDLabelOffsets(),
    ...computeServoLabelOffsets(),
    ...BUZZ_LABEL_OFFSETS,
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
    ...(usPlaced ? ['5V', 'GND1', 'D9', 'D10'] : []),
    ...(oledPlaced ? ['5V2', 'GND2', 'A4', 'A5'] : []),
    ...(servoPlaced ? ['5V3', 'GND3', 'D6'] : []),
    ...(buzzPlaced ? ['D7', 'GND4'] : []),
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
      {oledPlaced && (
        <group position={oledPos}>
          <primitive object={oled.object} />
        </group>
      )}
      {servoPlaced && (
        <group position={servoPos}>
          <primitive object={servo.object} />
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
  { id: 'ultrasonic', label: 'Ultrasonic Sensor', modelUrl: ULTRASONIC_MODEL_URL },
  { id: 'servo', label: 'Servo Motor', modelUrl: SERVO_MODEL_URL },
  { id: 'oled', label: 'OLED Display', modelUrl: OLED_MODEL_URL },
  { id: 'buzzer', label: 'Buzzer', modelUrl: '/models/common/Buzzer.glb' },
];

useDiyGltf.preload('/models/common/arduino-uno.glb');
useDiyGltf.preload(ULTRASONIC_MODEL_URL);
useDiyGltf.preload(SERVO_MODEL_URL);
useDiyGltf.preload(OLED_MODEL_URL);
useDiyGltf.preload('/models/common/Buzzer.glb');

export default function WiringLabBScopeRadar({ onComplete }: { onComplete?: () => void }) {
  return (
    <WiringLabShell
      sessionKey="class8-b-scope-radar"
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
          { color: '#ff5252', text: 'OLED→I2C' },
          { color: '#69f0ae', text: 'Servo→D6' },
          { color: '#ff9800', text: 'BUZ→D7' },
        ],
      ]}
      circuitSpec={{
        correctConnections: CORRECT_CONNECTIONS,
        requiredComponentIds: COMPONENT_DEFS.map((c) => c.id),
      }}
      componentTerminalMap={{
        ultrasonic: ['sensor-vcc', 'sensor-gnd', 'sensor-trig', 'sensor-echo'],
        oled: ['oled-vcc', 'oled-gnd', 'oled-sda', 'oled-scl'],
        servo: ['servo-vcc', 'servo-gnd', 'servo-signal'],
        buzzer: ['buzz-pos', 'buzz-neg'],
      }}
      onComplete={onComplete}
      renderScene={({ onStatus, placedComponents }) => (
        <Scene onStatus={onStatus} placedComponents={placedComponents} />
      )}
    />
  );
}
