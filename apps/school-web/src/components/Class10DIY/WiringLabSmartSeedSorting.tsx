'use client';

/** Class 10 — Smart Seed Sorting: Color Sensor, Servo, OLED, LED, Buzzer. */

import { useLayoutEffect, useMemo, useRef } from 'react';
import WiringLabShell, {
  AGRITECH_ASSEMBLY_GRID,
  BOARD_W,
  COLOR_SENSOR_MODEL_URL,
  FLOOR_Y,
  LED_MODEL_URL,
  LedModelSuspense,
  OLED_MODEL_URL,
  SERVO_MODEL_URL,
  WiringLabStage,
  WiringPinMarker,
  WiringTerminal,
  WiringWire,
  computeArduinoPinLabelOffsets,
  computeBuzzerTerminals,
  computeColorSensorLabelOffsets,
  computeColorSensorTerminals,
  computeOLEDLabelOffsets,
  computeOLEDTerminals,
  computePins,
  computeServoLabelOffsets,
  computeServoTerminals,
  useArduinoGeom,
  useBuzzer,
  useColorSensor,
  useOLED,
  usePinWiringHandlers,
  useServoMotor,
  useWiringLabSession,
  type PinLayoutEntry,
  type Vec3,
} from '@/features/diy/shared/assembly';
import { loadSeedAssembly, saveSeedAssembly, SEED_ASSEMBLY_SESSION_KEY } from '@/features/diy/class-10/projects/smart-seed-sorting/labProgress';
const TOTAL = 18;

/**
 * Same Uno holes as the waste-segregation lab.
 * inset 0.26 is the header hole center on both sides.
 * A4 and A5 are the last two analog holes at the low-z end (A5, then A4).
 * Digital holes use the same pitch: D9, D10, and D11 sit on pins 9, 10, and 11.
 * One 5V hole. The two GND holes beside it are GND1 then GND2.
 * Several wires may share a hole. That hole turns green only when every wire on it is connected.
 */
const PIN_LAYOUT: Record<string, PinLayoutEntry> = {
  '5V': { side: 'right', z: 0.4, inset: 0.26 },
  GND1: { side: 'right', z: 0.372, inset: 0.26 },
  GND2: { side: 'right', z: 0.344, inset: 0.26 },
  A5: { side: 'right', z: 0.08, inset: 0.26 },
  A4: { side: 'right', z: 0.11, inset: 0.26 },
  D2: { side: 'left', z: 0.125, inset: 0.26 },
  D4: { side: 'left', z: 0.195, inset: 0.26 },
  D5: { side: 'left', z: 0.23, inset: 0.26 },
  D6: { side: 'left', z: 0.265, inset: 0.26 },
  D7: { side: 'left', z: 0.3, inset: 0.26 },
  D9: { side: 'left', z: 0.39, inset: 0.26 },
  D10: { side: 'left', z: 0.42, inset: 0.26 },
  D11: { side: 'left', z: 0.45, inset: 0.26 },
};

const CORRECT_CONNECTIONS: Record<string, string> = {
  'color-vcc': '5V',
  'color-gnd': 'GND1',
  'color-s0': 'D4',
  'color-s1': 'D5',
  'color-s2': 'D6',
  'color-s3': 'D7',
  'color-out': 'D2',
  'oled-vcc': '5V',
  'oled-gnd': 'GND2',
  'oled-sda': 'A4',
  'oled-scl': 'A5',
  'servo-vcc': '5V',
  'servo-gnd': 'GND1',
  'servo-signal': 'D9',
  'led-anode': 'D10',
  'led-cathode': 'GND1',
  'buzz-pos': 'D11',
  'buzz-neg': 'GND2',
};

const TERM_META: Record<string, { label: string; color: string }> = {
  'color-vcc': { label: 'Color VCC', color: '#ff5252' },
  'color-gnd': { label: 'Color GND', color: '#90a4ae' },
  'color-s0': { label: 'Color S0', color: '#ef5350' },
  'color-s1': { label: 'Color S1', color: '#ff7043' },
  'color-s2': { label: 'Color S2', color: '#ffa726' },
  'color-s3': { label: 'Color S3', color: '#ffee58' },
  'color-out': { label: 'Color OUT', color: '#29b6f6' },
  'oled-vcc': { label: 'OLED VCC', color: '#e53935' },
  'oled-gnd': { label: 'OLED GND', color: '#78909c' },
  'oled-sda': { label: 'OLED SDA', color: '#ce93d8' },
  'oled-scl': { label: 'OLED SCL', color: '#80cbc4' },
  'servo-vcc': { label: 'Servo VCC', color: '#ff7043' },
  'servo-gnd': { label: 'Servo GND', color: '#b0bec5' },
  'servo-signal': { label: 'Servo SIG', color: '#69f0ae' },
  'led-anode': { label: 'LED Long+', color: '#ffd740' },
  'led-cathode': { label: 'LED Short−', color: '#90a4ae' },
  'buzz-pos': { label: 'Buzzer +', color: '#ff9800' },
  'buzz-neg': { label: 'Buzzer −', color: '#78909c' },
};

const PIN_META: Record<string, { label: string; color: string }> = {
  '5V': { label: '5V', color: '#ff5252' },
  GND1: { label: 'GND', color: '#90a4ae' },
  GND2: { label: 'GND', color: '#78909c' },
  A4: { label: 'A4', color: '#ce93d8' },
  A5: { label: 'A5', color: '#80cbc4' },
  D2: { label: 'D2', color: '#29b6f6' },
  D4: { label: 'D4', color: '#ef5350' },
  D5: { label: 'D5', color: '#ff7043' },
  D6: { label: 'D6', color: '#ffa726' },
  D7: { label: 'D7', color: '#ffee58' },
  D9: { label: 'D9', color: '#69f0ae' },
  D10: { label: 'D10', color: '#ffd740' },
  D11: { label: 'D11', color: '#ff9800' },
};

const WIRE_COLOR: Record<string, string> = {
  'color-vcc': '#e53935',
  'color-gnd': '#546e7a',
  'color-s0': '#ef5350',
  'color-s1': '#ff7043',
  'color-s2': '#ffa726',
  'color-s3': '#fdd835',
  'color-out': '#29b6f6',
  'oled-vcc': '#e53935',
  'oled-gnd': '#546e7a',
  'oled-sda': '#ce93d8',
  'oled-scl': '#26a69a',
  'servo-vcc': '#ff7043',
  'servo-gnd': '#546e7a',
  'servo-signal': '#00e676',
  'led-anode': '#fdd835',
  'led-cathode': '#546e7a',
  'buzz-pos': '#ef6c00',
  'buzz-neg': '#546e7a',
};

/** Each part sits just outside the header it uses so the wires stay short. */
function nearPinSlots(boardBox: { min: { x: number; z: number }; max: { x: number; z: number } }) {
  const span = boardBox.max.z - boardBox.min.z;
  const zAt = (fraction: number) => boardBox.min.z + span * fraction;
  const digitalX = boardBox.min.x - 1.6;
  const analogX = boardBox.max.x + 1.6;
  return {
    // Centered on D2 and D4–D7
    color: [digitalX, FLOOR_Y, zAt(0.21)] as Vec3,
    // Beside D9, separated from the color sensor along the header
    servo: [digitalX, FLOOR_Y, zAt(0.55)] as Vec3,
    // Beside D10, one step out so it does not sit on the servo
    led: [digitalX - 1.65, FLOOR_Y, zAt(0.42)] as Vec3,
    // Beside D11, past the servo
    buzzer: [digitalX - 1.65, FLOOR_Y, zAt(0.68)] as Vec3,
    // Beside A4 / A5
    oled: [analogX, FLOOR_Y, zAt(0.1)] as Vec3,
  };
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
  const color = useColorSensor(1.55);
  const servo = useServoMotor(1.7);
  const oled = useOLED(1.35);
  const buzzer = useBuzzer(0.75);
  const slots = nearPinSlots(board.box);

  const colorPlaced = placedComponents.has('color');
  const servoPlaced = placedComponents.has('servo');
  const oledPlaced = placedComponents.has('oled');
  const ledPlaced = placedComponents.has('led');
  const buzzerPlaced = placedComponents.has('buzzer');

  const terms = useMemo<Record<string, Vec3>>(
    () => ({
      ...(colorPlaced
        ? computeColorSensorTerminals(color.localBox, slots.color, color.pinPositions)
        : {}),
      ...(servoPlaced ? computeServoTerminals(servo.localBox, slots.servo, servo.pinPositions) : {}),
      ...(oledPlaced ? computeOLEDTerminals(oled.localBox, slots.oled, oled.pinPositions) : {}),
      ...(ledPlaced
        ? {
            'led-anode': [slots.led[0] - 0.14, FLOOR_Y + 0.45, slots.led[2]] as Vec3,
            'led-cathode': [slots.led[0] + 0.14, FLOOR_Y + 0.45, slots.led[2]] as Vec3,
          }
        : {}),
      ...(buzzerPlaced ? computeBuzzerTerminals(buzzer.localBox, slots.buzzer) : {}),
    }),
    [
      color.localBox,
      color.pinPositions,
      servo.localBox,
      servo.pinPositions,
      oled.localBox,
      oled.pinPositions,
      buzzer.localBox,
      slots,
      colorPlaced,
      servoPlaced,
      oledPlaced,
      ledPlaced,
      buzzerPlaced,
    ],
  );

  const termLabelOffsets: Record<string, Vec3> = {
    ...computeColorSensorLabelOffsets(),
    ...computeServoLabelOffsets(),
    ...computeOLEDLabelOffsets(),
    'led-anode': [-0.55, 0.95, 0],
    'led-cathode': [0.55, 0.55, 0],
    'buzz-pos': [0.85, 1.0, -0.25],
    'buzz-neg': [0.85, 0.6, 0.25],
  };

  const { handlePin, handleTerminal, selected, connections, completedPins, doneCount } =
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
    ...(colorPlaced || oledPlaced || servoPlaced ? ['5V'] : []),
    ...(colorPlaced || servoPlaced || ledPlaced ? ['GND1'] : []),
    ...(oledPlaced || buzzerPlaced ? ['GND2'] : []),
    ...(colorPlaced ? ['D2', 'D4', 'D5', 'D6', 'D7'] : []),
    ...(oledPlaced ? ['A4', 'A5'] : []),
    ...(servoPlaced ? ['D9'] : []),
    ...(ledPlaced ? ['D10'] : []),
    ...(buzzerPlaced ? ['D11'] : []),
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
      <WiringLabStage
        cellColor={AGRITECH_ASSEMBLY_GRID.cellColor}
        sectionColor={AGRITECH_ASSEMBLY_GRID.sectionColor}
        ambientIntensity={1.1}
      />
      <primitive object={board.object} />
      {colorPlaced && (
        <group position={slots.color}>
          <primitive object={color.object} />
        </group>
      )}
      {servoPlaced && (
        <group position={slots.servo}>
          <primitive object={servo.object} />
        </group>
      )}
      {oledPlaced && (
        <group position={slots.oled}>
          <primitive object={oled.object} />
        </group>
      )}
      {ledPlaced && <LedModelSuspense position={slots.led} lit={doneCount === TOTAL} size={0.72} />}
      {buzzerPlaced && (
        <group position={slots.buzzer}>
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
            connected={completedPins.has(id)}
            labelOffset={pinLabelOffsets[id]}
            onClick={() => handlePin(id)}
          />
        ))}

      {Object.entries(terms).map(([id, pos]) => (
        <WiringTerminal
          key={id}
          position={pos}
          label={TERM_META[id].label}
          color={TERM_META[id].color}
          active={selected === id}
          connected={!!connections[id]}
          labelOffset={termLabelOffsets[id]}
          htmlCenter={id.startsWith('oled-') ? false : undefined}
          onClick={() => handleTerminal(id)}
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
  { id: 'led', label: 'LED', modelUrl: LED_MODEL_URL },
  { id: 'buzzer', label: 'Buzzer', modelUrl: '/models/common/Buzzer.glb' },
];

/** Keep placed parts and wires when the student leaves Assemble and comes back. */
function SeedAssemblyPersistence({
  onComplete,
}: {
  onComplete?: (options?: { navigate?: boolean }) => void;
}) {
  const {
    placedComponents,
    connections,
    probeConnections,
    completeFired,
    replaceSession,
    viewOnly,
  } = useWiringLabSession();
  const restoredRef = useRef(false);

  useLayoutEffect(() => {
    if (restoredRef.current) return;
    restoredRef.current = true;
    if (viewOnly) return;
    const saved = loadSeedAssembly();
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
    saveSeedAssembly({
      placedComponents: Array.from(placedComponents),
      connections,
      probeConnections,
      assemblyComplete: completeFired,
    });
  }, [placedComponents, connections, probeConnections, completeFired, viewOnly]);

  return null;
}

export default function WiringLabSmartSeedSorting({
  onComplete,
}: {
  onComplete?: (options?: { navigate?: boolean }) => void;
}) {
  return (
    <>
      <SeedAssemblyPersistence onComplete={onComplete} />
      <WiringLabShell
      sessionKey={SEED_ASSEMBLY_SESSION_KEY}
      componentDefs={COMPONENT_DEFS}
      totalConnections={TOTAL}
      completeToken={`${TOTAL}/${TOTAL}`}
      circuitLegendLines={[
        [
          { color: '#ff5252', text: 'Color→5V/GND' },
          { color: '#29b6f6', text: 'OUT→D2' },
          { color: '#ffa726', text: 'S0–S3→D4–D7' },
        ],
        [
          { color: '#69f0ae', text: 'Servo→D9' },
          { color: '#ce93d8', text: 'OLED→A4/A5' },
          { color: '#ffd740', text: 'LED→D10' },
          { color: '#ff9800', text: 'Buzzer→D11' },
        ],
      ]}
      circuitSpec={{
        correctConnections: CORRECT_CONNECTIONS,
        requiredComponentIds: COMPONENT_DEFS.map((item) => item.id),
      }}
      componentTerminalMap={{
        color: ['color-vcc', 'color-gnd', 'color-out', 'color-s0', 'color-s1', 'color-s2', 'color-s3'],
        servo: ['servo-vcc', 'servo-gnd', 'servo-signal'],
        oled: ['oled-vcc', 'oled-gnd', 'oled-sda', 'oled-scl'],
        led: ['led-anode', 'led-cathode'],
        buzzer: ['buzz-pos', 'buzz-neg'],
      }}
      onComplete={onComplete}
      renderScene={({ onStatus, placedComponents }) => (
        <Scene onStatus={onStatus} placedComponents={placedComponents} />
      )}
    />
    </>
  );
}
