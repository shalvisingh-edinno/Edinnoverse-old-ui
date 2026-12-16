'use client';

/**
 * Class 8 — Rainwater Tank Monitoring System wiring lab
 * Reuses shared assembly models: ultrasonic, OLED, LED, buzzer.
 *
 *   Sensor VCC  → 5V     Sensor GND  → GND1
 *   Sensor Trig → D9     Sensor Echo → D10
 *   OLED VCC    → 5V2    OLED GND    → GND2
 *   OLED SDA    → A4     OLED SCL    → A5
 *   LED Long    → D13    LED Short   → GND3
 *   Buzzer +    → D7     Buzzer −    → GND4
 */

import { useMemo } from 'react';
import WiringLabShell, {
  BOARD_W,
  FLOOR_Y,
  LedModelSuspense,
  OLED_MODEL_URL,
  ULTRASONIC_MODEL_URL,
  ULTRASONIC_TERMINAL_IDS_US,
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
  'us-vcc': '5V',
  'us-gnd': 'GND1',
  'us-trig': 'D9',
  'us-echo': 'D10',
  'oled-vcc': '5V2',
  'oled-gnd': 'GND2',
  'oled-sda': 'A4',
  'oled-scl': 'A5',
  'led-anode': 'D13',
  'led-cathode': 'GND3',
  'buzz-pos': 'D7',
  'buzz-neg': 'GND4',
};

const TERM_META: Record<string, { label: string; color: string }> = {
  'us-vcc': { label: 'Sensor VCC', color: '#ffd740' },
  'us-gnd': { label: 'Sensor GND', color: '#546e7a' },
  'us-trig': { label: 'Sensor Trig', color: '#ab47bc' },
  'us-echo': { label: 'Sensor Echo', color: '#1e88e5' },
  'oled-vcc': { label: 'OLED VCC', color: '#ff5252' },
  'oled-gnd': { label: 'OLED GND', color: '#90a4ae' },
  'oled-sda': { label: 'OLED SDA', color: '#ce93d8' },
  'oled-scl': { label: 'OLED SCL', color: '#80cbc4' },
  'led-anode': { label: 'LED +', color: '#40c4ff' },
  'led-cathode': { label: 'LED −', color: '#607d8b' },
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
  D13: { label: 'D13', color: '#40c4ff' },
  GND3: { label: 'GND', color: '#607d8b' },
  D7: { label: 'D7', color: '#ff9800' },
  GND4: { label: 'GND', color: '#78909c' },
};

const WIRE_COLOR: Record<string, string> = {
  'us-vcc': '#ffd740',
  'us-gnd': '#546e7a',
  'us-trig': '#ab47bc',
  'us-echo': '#1e88e5',
  'oled-vcc': '#e53935',
  'oled-gnd': '#546e7a',
  'oled-sda': '#ce93d8',
  'oled-scl': '#26a69a',
  'led-anode': '#40c4ff',
  'led-cathode': '#607d8b',
  'buzz-pos': '#ef6c00',
  'buzz-neg': '#78909c',
};

const TERM_LABEL_OFFSET: Record<string, Vec3> = {
  ...computeUltrasonicLabelOffsets(ULTRASONIC_TERMINAL_IDS_US),
  ...computeOLEDLabelOffsets(),
  // Same short side fans used in Class 7 labs
  'led-anode': [-0.55, 0.95, 0],
  'led-cathode': [0.55, 0.95, 0],
  'buzz-pos': [0.85, 1.0, -0.25],
  'buzz-neg': [0.85, 0.6, 0.25],
};

const PIN_LAYOUT = {
  '5V': { side: 'right' as const, z: 0.41 },
  GND1: { side: 'right' as const, z: 0.37 },
  '5V2': { side: 'right' as const, z: 0.44 },
  GND2: { side: 'right' as const, z: 0.34 },
  A4: { side: 'right' as const, z: 0.18 },
  A5: { side: 'right' as const, z: 0.14 },
  GND4: { side: 'right' as const, z: 0.3 },
  // Digital header, past D10 toward pin 13 (pitch ≈ 0.04).
  D13: { side: 'left' as const, z: 0.51, inset: 0.26 },
  D7: { side: 'left' as const, z: 0.31 },
  // Nudge toward board center so markers sit on the digital header holes
  D9: { side: 'left' as const, z: 0.39, inset: 0.26 },
  D10: { side: 'left' as const, z: 0.43, inset: 0.26 },
  GND3: { side: 'left' as const, z: 0.56 },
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
  const us = useUltrasonicSensor(2.0);
  const oled = useOLED(1.6);
  const buzzer = useBuzzer(1.1);

  const usPlaced = placedComponents.has('ultrasonic');
  const oledPlaced = placedComponents.has('oled');
  const ledPlaced = placedComponents.has('led');
  const buzzerPlaced = placedComponents.has('buzzer');

  const frontZ = board.box.max.z + 1.8;
  const backZ = board.box.min.z - 1.8;
  const rightX = board.box.max.x + 2.3;
  const leftX = board.box.min.x - 2.3;
  const usPos: Vec3 = [rightX, FLOOR_Y, frontZ];
  const oledPos: Vec3 = [rightX, FLOOR_Y, backZ];
  const ledPos: Vec3 = [leftX, FLOOR_Y, backZ];
  const buzzerPos: Vec3 = [leftX, FLOOR_Y, frontZ];

  const terms = useMemo<Record<string, Vec3>>(
    () => ({
      ...(usPlaced
        ? computeUltrasonicTerminals(us.localBox, usPos, us.pinPositions, ULTRASONIC_TERMINAL_IDS_US)
        : {}),
      ...(oledPlaced ? computeOLEDTerminals(oled.localBox, oledPos, oled.pinPositions) : {}),
      ...(ledPlaced
        ? {
            'led-anode': [ledPos[0] - 0.14, FLOOR_Y + 0.45, ledPos[2]] as Vec3,
            'led-cathode': [ledPos[0] + 0.14, FLOOR_Y + 0.45, ledPos[2]] as Vec3,
          }
        : {}),
      ...(buzzerPlaced ? computeBuzzerTerminalsSideMount(buzzer.localBox, buzzerPos) : {}),
    }),
    [
      us.localBox,
      us.pinPositions,
      oled.localBox,
      oled.pinPositions,
      buzzer.localBox,
      usPos,
      oledPos,
      ledPos,
      buzzerPos,
      usPlaced,
      oledPlaced,
      ledPlaced,
      buzzerPlaced,
    ],
  );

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
    ...(usPlaced ? ['5V', 'GND1', 'D9', 'D10'] : []),
    ...(oledPlaced ? ['5V2', 'GND2', 'A4', 'A5'] : []),
    ...(ledPlaced ? ['D13', 'GND3'] : []),
    ...(buzzerPlaced ? ['D7', 'GND4'] : []),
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
      {ledPlaced && <LedModelSuspense position={ledPos} lit={doneCount === TOTAL_CONNECTIONS} size={0.8} />}
      {buzzerPlaced && (
        <group position={buzzerPos}>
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
  { id: 'led', label: 'Red LED', modelUrl: '/models/common/led.glb' },
  { id: 'buzzer', label: 'Buzzer', modelUrl: '/models/common/Buzzer.glb' },
];

const COMPONENT_TERMINALS: Record<string, string[]> = {
  ultrasonic: ['us-vcc', 'us-gnd', 'us-trig', 'us-echo'],
  oled: ['oled-vcc', 'oled-gnd', 'oled-sda', 'oled-scl'],
  led: ['led-anode', 'led-cathode'],
  buzzer: ['buzz-pos', 'buzz-neg'],
};

const CIRCUIT_LEGEND_LINES = [
  [
    { color: '#ffd740', text: 'Sensor VCC→5V' },
    { color: '#546e7a', text: 'GND→GND' },
    { color: '#ab47bc', text: 'Trig→D9' },
    { color: '#1e88e5', text: 'Echo→D10' },
  ],
  [
    { color: '#ff5252', text: 'OLED VCC→5V' },
    { color: '#90a4ae', text: 'GND→GND' },
    { color: '#ce93d8', text: 'SDA→A4' },
    { color: '#80cbc4', text: 'SCL→A5' },
  ],
  [
    { color: '#40c4ff', text: 'LED+→D13' },
    { color: '#607d8b', text: 'LED−→GND' },
    { color: '#ff9800', text: 'BUZ+→D7' },
    { color: '#78909c', text: 'BUZ−→GND' },
  ],
];

useDiyGltf.preload('/models/common/arduino-uno.glb');
useDiyGltf.preload(ULTRASONIC_MODEL_URL);
useDiyGltf.preload(OLED_MODEL_URL);
useDiyGltf.preload('/models/common/led.glb');
useDiyGltf.preload('/models/common/Buzzer.glb');

export interface WiringLabRainwaterTankProps {
  onComplete?: () => void;
}

export default function WiringLabRainwaterTank({ onComplete }: WiringLabRainwaterTankProps) {
  return (
    <WiringLabShell
      sessionKey="class8-rainwater-tank"
      componentDefs={COMPONENT_DEFS}
      totalConnections={TOTAL_CONNECTIONS}
      completeToken={`${TOTAL_CONNECTIONS}/${TOTAL_CONNECTIONS}`}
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
