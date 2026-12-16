'use client';

/** Class 9 — Automated Waste Segregation: Soil + Ultrasonic + Servo + OLED */

import { useMemo } from 'react';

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
  computeOLEDTerminals,
  computePins,
  computeRainTerminals,
  computeServoTerminals,
  computeUltrasonicTerminals,
  useArduinoGeom,
  useOLED,
  usePinWiringHandlers,
  useRainSensor,
  useServoMotor,
  useUltrasonicSensor,
  type Vec3,
} from '@/features/diy/shared/assembly';
import { quadrantPositions } from '../Class8DIY/wiringLabKit';
import { useDiyGltf } from '@/features/diy/shared/models';

const SOIL_SENSOR_MODEL_URL =
  '/models/common/Soil Moisture sensor module.glb';

/** Place each part beside the Arduino pins it wires to (short, readable wires). */
function nearArduinoSlots(
  boardBox: { min: { x: number; z: number }; max: { x: number; z: number } },
  floorY: number,
) {
  const zAt = (f: number) => boardBox.min.z + (boardBox.max.z - boardBox.min.z) * f;
  const rightX = boardBox.max.x + 1.55;
  const leftX = boardBox.min.x - 1.55;
  return {
    /** Soil → 5V / GND / A0 (power + analog header on the right) */
    soil: [rightX, floorY, zAt(0.42)] as Vec3,
    /** OLED → A4 / A5 — keep clear of soil so the display GLB stays visible */
    oled: [rightX + 0.35, floorY, zAt(-0.02)] as Vec3,
    /** Ultrasonic → D11 / D12 — front-left, spaced from servo */
    ultrasonic: [leftX, floorY, zAt(0.58)] as Vec3,
    /** Servo → D8 — mid/back-left, clear of ultrasonic ports */
    servo: [leftX - 0.1, floorY, zAt(0.18)] as Vec3,
  };
}

const TOTAL = 14;

const CORRECT_CONNECTIONS: Record<string, string> = {
  'soil-vcc': '5V',
  'soil-gnd': 'GND1',
  'soil-ao': 'A0',
  'sensor-vcc': '5V',
  'sensor-gnd': 'GND1',
  'sensor-trig': 'D12',
  'sensor-echo': 'D11',
  'servo-vcc': '5V',
  'servo-gnd': 'GND1',
  'servo-signal': 'D8',
  'oled-vcc': '5V',
  'oled-gnd': 'GND2',
  'oled-sda': 'A4',
  'oled-scl': 'A5',
};

const TERM_META: Record<string, { label: string; color: string }> = {
  'soil-vcc': { label: 'Soil VCC', color: '#ff5252' },
  'soil-gnd': { label: 'Soil GND', color: '#90a4ae' },
  'soil-ao': { label: 'Soil A0', color: '#ab47bc' },
  'sensor-vcc': { label: 'US VCC', color: '#ffd740' },
  'sensor-gnd': { label: 'US GND', color: '#546e7a' },
  'sensor-trig': { label: 'US Trig', color: '#7e57c2' },
  'sensor-echo': { label: 'US Echo', color: '#1e88e5' },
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
  GND2: { label: 'GND', color: '#78909c' },
  A0: { label: 'A0', color: '#ab47bc' },
  D11: { label: 'D11', color: '#1e88e5' },
  D12: { label: 'D12', color: '#7e57c2' },
  D8: { label: 'D8', color: '#69f0ae' },
  A4: { label: 'A4', color: '#ce93d8' },
  A5: { label: 'A5', color: '#80cbc4' },
};

const WIRE_COLOR: Record<string, string> = {
  'soil-vcc': '#e53935',
  'soil-gnd': '#546e7a',
  'soil-ao': '#ab47bc',
  'sensor-vcc': '#fdd835',
  'sensor-gnd': '#424242',
  'sensor-trig': '#7e57c2',
  'sensor-echo': '#1e88e5',
  'servo-signal': '#00e676',
  'servo-vcc': '#ff7043',
  'servo-gnd': '#546e7a',
  'oled-vcc': '#e53935',
  'oled-gnd': '#546e7a',
  'oled-sda': '#ce93d8',
  'oled-scl': '#26a69a',
};

/**
 * Header holes on this Uno. inset 0.26 is the hole center (5V checked in the lab).
 * z = 0 at the A5 / D13 end, z = 1 at the USB end. Pin pitch ≈ 0.028.
 * Power from USB: IOREF, RESET, 3.3V, 5V, GND, GND, Vin, then A0–A5.
 * On the digital header, higher z is toward AREF / D13. GND1 is the GND beside 5V; GND2 is the next GND (OLED).
 */
const PIN_LAYOUT = {
  '5V': { side: 'right' as const, z: 0.4, inset: 0.26 },
  GND1: { side: 'right' as const, z: 0.372, inset: 0.26 },
  GND2: { side: 'right' as const, z: 0.344, inset: 0.26 },
  A0: { side: 'right' as const, z: 0.26, inset: 0.26 },
  A4: { side: 'right' as const, z: 0.148, inset: 0.26 },
  A5: { side: 'right' as const, z: 0.12, inset: 0.26 },
  // Digital header: higher z is toward AREF / pin 13. Pitch ≈ 0.031 in the D8–D13 block.
  // Lab check: D8 on the pin-8 hole, D11 on 11, D12 on 12 (above the gap to pin 7).
  D8: { side: 'left' as const, z: 0.311, inset: 0.34 },
  D11: { side: 'left' as const, z: 0.405, inset: 0.34 },
  D12: { side: 'left' as const, z: 0.436, inset: 0.34 },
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
  const soil = useRainSensor(1.7, SOIL_SENSOR_MODEL_URL);
  const ultrasonic = useUltrasonicSensor(1.9);
  const servo = useServoMotor(2.0);
  const oled = useOLED(1.6);
  const slots = nearArduinoSlots(board.box, FLOOR_Y);

  const soilPlaced = placedComponents.has('soil');
  const ultrasonicPlaced = placedComponents.has('ultrasonic');
  const servoPlaced = placedComponents.has('servo');
  const oledPlaced = placedComponents.has('oled');

  const soilPos = slots.soil;
  const ultrasonicPos = slots.ultrasonic;
  const servoPos = slots.servo;
  const oledPos = slots.oled;

  const terms = useMemo<Record<string, Vec3>>(
    () => ({
      ...(soilPlaced
        ? computeRainTerminals(soil.localBox, soilPos, soil.pinPositions, [
            'soil-vcc',
            'soil-gnd',
            'soil-ao',
          ])
        : {}),
      ...(ultrasonicPlaced
        ? computeUltrasonicTerminals(ultrasonic.localBox, ultrasonicPos, ultrasonic.pinPositions)
        : {}),
      ...(servoPlaced ? computeServoTerminals(servo.localBox, servoPos, servo.pinPositions) : {}),
      ...(oledPlaced
        ? (() => {
            const raw = computeOLEDTerminals(oled.localBox, oledPos, oled.pinPositions);
            // Lift hotspots slightly above the header so spheres stay visible on the PCB.
            return Object.fromEntries(
              Object.entries(raw).map(([id, p]) => [id, [p[0], p[1] + 0.1, p[2]] as Vec3]),
            );
          })()
        : {}),
    }),
    [
      soil.localBox,
      soil.pinPositions,
      ultrasonic.localBox,
      ultrasonic.pinPositions,
      servo.localBox,
      servo.pinPositions,
      oled.localBox,
      oled.pinPositions,
      soilPos,
      ultrasonicPos,
      servoPos,
      oledPos,
      soilPlaced,
      ultrasonicPlaced,
      servoPlaced,
      oledPlaced,
    ],
  );

  const TERM_LABEL_OFFSET: Record<string, Vec3> = {
    // Soil (right of Arduino) — short leaders next to the three silk pins (Class 7 rain style)
    'soil-vcc': [0.55, 0.72, 0.1],
    'soil-gnd': [0.62, 0.42, 0],
    'soil-ao': [0.55, 0.14, -0.1],
    // Ultrasonic (left) — keep labels beside the header, not mid-wire
    'sensor-vcc': [-0.55, 0.85, 0.35],
    'sensor-gnd': [-0.55, 0.55, 0.2],
    'sensor-trig': [-0.55, 0.55, -0.2],
    'sensor-echo': [-0.55, 0.85, -0.35],
    // Servo (left)
    'servo-signal': [-0.55, 0.7, 0],
    'servo-vcc': [-0.6, 0.4, 0],
    'servo-gnd': [-0.55, 0.12, 0],
    // OLED — fan all 4 labels clear of each other (GND · VCC · SCL · SDA left→right)
    'oled-gnd': [-0.72, 0.55, 0.2],
    'oled-vcc': [-0.72, 1.15, 0.2],
    'oled-scl': [0.72, 1.15, 0.2],
    'oled-sda': [0.72, 0.55, 0.2],
  };

  const { handlePin, handleTerminal, selected, connections, completedPins } = usePinWiringHandlers(
    {
      correctConnections: CORRECT_CONNECTIONS,
      termMeta: TERM_META,
      pinMeta: PIN_META,
      totalConnections: TOTAL,
    },
    onStatus,
  );

  const sensorPowered = soilPlaced || ultrasonicPlaced || servoPlaced;
  const visiblePinIds = new Set([
    ...(sensorPowered || oledPlaced ? ['5V'] : []),
    ...(sensorPowered ? ['GND1'] : []),
    ...(oledPlaced ? ['GND2', 'A4', 'A5'] : []),
    ...(soilPlaced ? ['A0'] : []),
    ...(ultrasonicPlaced ? ['D11', 'D12'] : []),
    ...(servoPlaced ? ['D8'] : []),
  ]);
  const pinLabelOffsets = useMemo(
    () =>
      computeArduinoPinLabelOffsets(pins, visiblePinIds, {
        fanX: 0.42,
        baseY: 0.48,
        yStep: 0.38,
      }),
    [pins, Array.from(visiblePinIds).sort().join(',')],
  );

  return (
    <group>
      <WiringLabStage cellColor="#12261f" sectionColor="#1c3a2e" ambientIntensity={1.1} />
      <primitive object={board.object} />
      {soilPlaced && (
        <group position={soilPos}>
          <primitive object={soil.object} />
        </group>
      )}
      {ultrasonicPlaced && (
        <group position={ultrasonicPos}>
          <primitive object={ultrasonic.object} />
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
            connected={completedPins.has(id)}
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
  { id: 'soil', label: 'Soil Moisture Sensor', modelUrl: SOIL_SENSOR_MODEL_URL },
  { id: 'ultrasonic', label: 'Ultrasonic Sensor', modelUrl: ULTRASONIC_MODEL_URL },
  { id: 'servo', label: 'Servo Motor', modelUrl: SERVO_MODEL_URL },
  { id: 'oled', label: 'OLED Display', modelUrl: OLED_MODEL_URL },
];

useDiyGltf.preload('/models/common/arduino-uno.glb');
useDiyGltf.preload(SOIL_SENSOR_MODEL_URL);
useDiyGltf.preload(ULTRASONIC_MODEL_URL);
useDiyGltf.preload(SERVO_MODEL_URL);
useDiyGltf.preload(OLED_MODEL_URL);

export default function WiringLabWasteSegregation({ onComplete }: { onComplete?: () => void }) {
  return (
    <WiringLabShell
      sessionKey="class9-waste-segregation"
      componentDefs={COMPONENT_DEFS}
      totalConnections={TOTAL}
      completeToken={`${TOTAL}/${TOTAL}`}
      circuitLegendLines={[
        [
          { color: '#ab47bc', text: 'Soil→A0' },
          { color: '#1e88e5', text: 'US→D11/D12' },
        ],
        [
          { color: '#69f0ae', text: 'Servo→D8' },
          { color: '#ce93d8', text: 'OLED→A4/A5' },
        ],
      ]}
      circuitSpec={{
        correctConnections: CORRECT_CONNECTIONS,
        requiredComponentIds: COMPONENT_DEFS.map((c) => c.id),
      }}
      componentTerminalMap={{
        soil: ['soil-vcc', 'soil-gnd', 'soil-ao'],
        ultrasonic: ['sensor-vcc', 'sensor-gnd', 'sensor-trig', 'sensor-echo'],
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
