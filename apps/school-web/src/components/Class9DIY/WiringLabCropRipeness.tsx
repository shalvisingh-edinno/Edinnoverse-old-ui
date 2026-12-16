'use client';

/** Class 9 — Crop Ripeness Analyzer: Color Sensor + OLED + LED */

import { useMemo } from 'react';
import { useGLTF } from '@react-three/drei';
import WiringLabShell, {
  BOARD_W,
  COLOR_SENSOR_MODEL_URL,
  FLOOR_Y,
  LED_MODEL_URL,
  LedModelSuspense,
  OLED_MODEL_URL,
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
  useArduinoGeom,
  useColorSensor,
  useOLED,
  usePinWiringHandlers,
  type Vec3,
} from '@/features/diy/shared/assembly';

const TOTAL = 13;

const CORRECT_CONNECTIONS: Record<string, string> = {
  'color-vcc': '5V',
  'color-gnd': 'GND1',
  'color-s0': 'D4',
  'color-s1': 'D5',
  'color-s2': 'D6',
  'color-s3': 'D7',
  'color-out': 'D8',
  'oled-vcc': '5V2',
  'oled-gnd': 'GND2',
  'oled-sda': 'A4',
  'oled-scl': 'A5',
  'led-anode': 'D9',
  'led-cathode': 'GND3',
};

const TERM_META: Record<string, { label: string; color: string }> = {
  'color-vcc': { label: 'Color VCC', color: '#ff5252' },
  'color-gnd': { label: 'Color GND', color: '#90a4ae' },
  'color-out': { label: 'Color OUT', color: '#29b6f6' },
  'color-s0': { label: 'Color S0', color: '#ef5350' },
  'color-s1': { label: 'Color S1', color: '#ff7043' },
  'color-s2': { label: 'Color S2', color: '#ffa726' },
  'color-s3': { label: 'Color S3', color: '#ffee58' },
  'oled-vcc': { label: 'OLED VCC', color: '#e53935' },
  'oled-gnd': { label: 'OLED GND', color: '#78909c' },
  'oled-sda': { label: 'OLED SDA', color: '#ce93d8' },
  'oled-scl': { label: 'OLED SCL', color: '#80cbc4' },
  'led-anode': { label: 'LED Long+', color: '#ffd740' },
  'led-cathode': { label: 'LED Short−', color: '#90a4ae' },
};

const PIN_META: Record<string, { label: string; color: string }> = {
  '5V': { label: '5V', color: '#ff5252' },
  GND1: { label: 'GND', color: '#90a4ae' },
  D4: { label: 'D4', color: '#ef5350' },
  D5: { label: 'D5', color: '#ff7043' },
  D6: { label: 'D6', color: '#ffa726' },
  D7: { label: 'D7', color: '#ffee58' },
  D8: { label: 'D8', color: '#29b6f6' },
  '5V2': { label: '5V', color: '#e53935' },
  GND2: { label: 'GND', color: '#78909c' },
  A4: { label: 'A4', color: '#ce93d8' },
  A5: { label: 'A5', color: '#80cbc4' },
  D9: { label: 'D9', color: '#ffd740' },
  GND3: { label: 'GND', color: '#90a4ae' },
};

const WIRE_COLOR: Record<string, string> = {
  'color-vcc': '#e53935',
  'color-gnd': '#546e7a',
  'color-out': '#29b6f6',
  'color-s0': '#ef5350',
  'color-s1': '#ff7043',
  'color-s2': '#ffa726',
  'color-s3': '#fdd835',
  'oled-vcc': '#e53935',
  'oled-gnd': '#546e7a',
  'oled-sda': '#ce93d8',
  'oled-scl': '#26a69a',
  'led-anode': '#fdd835',
  'led-cathode': '#546e7a',
};

const PIN_LAYOUT = {
  '5V': { side: 'right' as const, z: 0.44 },
  GND1: { side: 'right' as const, z: 0.38 },
  '5V2': { side: 'right' as const, z: 0.47 },
  GND2: { side: 'right' as const, z: 0.34 },
  GND3: { side: 'right' as const, z: 0.31 },
  A4: { side: 'right' as const, z: 0.12 },
  A5: { side: 'right' as const, z: 0.08 },
  D4: { side: 'left' as const, z: 0.22 },
  D5: { side: 'left' as const, z: 0.26 },
  D6: { side: 'left' as const, z: 0.3 },
  D7: { side: 'left' as const, z: 0.34 },
  D8: { side: 'left' as const, z: 0.38 },
  D9: { side: 'left' as const, z: 0.42, inset: 0.26 },
};

function nearArduinoSlots(
  boardBox: { min: { x: number; z: number }; max: { x: number; z: number } },
  floorY: number,
) {
  const zAt = (f: number) => boardBox.min.z + (boardBox.max.z - boardBox.min.z) * f;
  const rightX = boardBox.max.x + 1.7;
  const leftX = boardBox.min.x - 1.7;
  return {
    color: [rightX, floorY, zAt(0.55)] as Vec3,
    oled: [rightX + 0.2, floorY, zAt(0.08)] as Vec3,
    led: [leftX, floorY, zAt(0.35)] as Vec3,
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
  const pins = useMemo(() => computePins(board.box, board.top, PIN_LAYOUT), [board]);
  const color = useColorSensor(1.8);
  const oled = useOLED(1.6);
  const slots = nearArduinoSlots(board.box, FLOOR_Y);

  const colorPlaced = placedComponents.has('color');
  const oledPlaced = placedComponents.has('oled');
  const ledPlaced = placedComponents.has('led');

  const colorPos = slots.color;
  const oledPos = slots.oled;
  const ledPos = slots.led;

  const terms = useMemo<Record<string, Vec3>>(
    () => ({
      ...(colorPlaced
        ? computeColorSensorTerminals(color.localBox, colorPos, color.pinPositions)
        : {}),
      ...(oledPlaced ? computeOLEDTerminals(oled.localBox, oledPos, oled.pinPositions) : {}),
      ...(ledPlaced
        ? {
            'led-anode': [ledPos[0] - 0.14, FLOOR_Y + 0.45, ledPos[2]] as Vec3,
            'led-cathode': [ledPos[0] + 0.14, FLOOR_Y + 0.45, ledPos[2]] as Vec3,
          }
        : {}),
    }),
    [
      color.localBox,
      color.pinPositions,
      oled.localBox,
      oled.pinPositions,
      colorPos,
      oledPos,
      ledPos,
      colorPlaced,
      oledPlaced,
      ledPlaced,
    ],
  );

  const TERM_LABEL_OFFSET: Record<string, Vec3> = {
    ...computeColorSensorLabelOffsets(),
    ...computeOLEDLabelOffsets(),
    'led-anode': [-0.55, 0.95, 0],
    'led-cathode': [0.55, 0.55, 0],
  };

  const { handlePin, handleTerminal, selected, connections, usedPins, doneCount } =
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
    ...(colorPlaced ? ['5V', 'GND1', 'D4', 'D5', 'D6', 'D7', 'D8'] : []),
    ...(oledPlaced ? ['5V2', 'GND2', 'A4', 'A5'] : []),
    ...(ledPlaced ? ['D9', 'GND3'] : []),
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
      {oledPlaced && (
        <group position={oledPos}>
          <primitive object={oled.object} />
        </group>
      )}
      {ledPlaced && <LedModelSuspense position={ledPos} lit={doneCount === TOTAL} size={0.8} />}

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
  { id: 'oled', label: 'OLED Display', modelUrl: OLED_MODEL_URL },
  { id: 'led', label: 'LED', modelUrl: LED_MODEL_URL },
];

useGLTF.preload('/models/common/arduino-uno.glb', true, true);
useGLTF.preload(COLOR_SENSOR_MODEL_URL, true, true);
useGLTF.preload(OLED_MODEL_URL, true, true);
useGLTF.preload(LED_MODEL_URL, true, true);

export default function WiringLabCropRipeness({ onComplete }: { onComplete?: () => void }) {
  return (
    <WiringLabShell
      sessionKey="class9-crop-ripeness"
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
          { color: '#ce93d8', text: 'OLED→A4/A5' },
          { color: '#ffd740', text: 'LED→D9' },
        ],
      ]}
      circuitSpec={{
        correctConnections: CORRECT_CONNECTIONS,
        requiredComponentIds: COMPONENT_DEFS.map((c) => c.id),
      }}
      componentTerminalMap={{
        color: ['color-vcc', 'color-gnd', 'color-out', 'color-s0', 'color-s1', 'color-s2', 'color-s3'],
        oled: ['oled-vcc', 'oled-gnd', 'oled-sda', 'oled-scl'],
        led: ['led-anode', 'led-cathode'],
      }}
      onComplete={onComplete}
      renderScene={({ onStatus, placedComponents }) => (
        <Scene onStatus={onStatus} placedComponents={placedComponents} />
      )}
    />
  );
}
