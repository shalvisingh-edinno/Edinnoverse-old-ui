'use client';

/** Class 8 — Engine Overheating Warning: DHT11 + OLED + LED + Buzzer */

import { useMemo } from 'react';
import WiringLabShell, {
  BOARD_W,
  DHT_MODEL_URL,
  FLOOR_Y,
  LedModelSuspense,
  OLED_MODEL_URL,
  WiringLabStage,
  WiringPinMarker,
  WiringTerminal,
  WiringWire,
  computeArduinoPinLabelOffsets,
  computeBuzzerTerminalsSideMount,
  computeDHTLabelOffsets,
  computeDHTLabelOffsetsFromPins,
  computeDHTTerminals,
  computeOLEDLabelOffsets,
  computeOLEDTerminals,
  computePins,
  useArduinoGeom,
  useBuzzer,
  useDHT,
  useOLED,
  usePinWiringHandlers,
  type Vec3,
} from '@/features/diy/shared/assembly';
import { BUZZ_LABEL_OFFSETS, LED_LABEL_OFFSETS, ledLegTerminals, quadrantPositions } from './wiringLabKit';
import { useDiyGltf } from '@/features/diy/shared/models';

const TOTAL = 11;

const CORRECT_CONNECTIONS: Record<string, string> = {
  'dht-vcc': '5V',
  'dht-gnd': 'GND1',
  'dht-data': 'D9',
  'oled-vcc': '5V2',
  'oled-gnd': 'GND2',
  'oled-sda': 'A4',
  'oled-scl': 'A5',
  'led-anode': 'D6',
  'led-cathode': 'GND3',
  'buzz-pos': 'D7',
  'buzz-neg': 'GND4',
};

const TERM_META: Record<string, { label: string; color: string }> = {
  'dht-vcc': { label: 'DHT VCC', color: '#ff5252' },
  'dht-gnd': { label: 'DHT GND', color: '#546e7a' },
  'dht-data': { label: 'DHT Data', color: '#29b6f6' },
  'oled-vcc': { label: 'OLED VCC', color: '#ff7043' },
  'oled-gnd': { label: 'OLED GND', color: '#90a4ae' },
  'oled-sda': { label: 'OLED SDA', color: '#ce93d8' },
  'oled-scl': { label: 'OLED SCL', color: '#80cbc4' },
  'led-anode': { label: 'LED +', color: '#40c4ff' },
  'led-cathode': { label: 'LED −', color: '#607d8b' },
  'buzz-pos': { label: 'Buzzer +', color: '#ff9800' },
  'buzz-neg': { label: 'Buzzer −', color: '#78909c' },
};

const PIN_META: Record<string, { label: string; color: string }> = {
  '5V': { label: '5V', color: '#ff5252' },
  GND1: { label: 'GND', color: '#546e7a' },
  D9: { label: 'D9', color: '#29b6f6' },
  '5V2': { label: '5V', color: '#ff7043' },
  GND2: { label: 'GND', color: '#90a4ae' },
  A4: { label: 'A4', color: '#ce93d8' },
  A5: { label: 'A5', color: '#80cbc4' },
  D6: { label: 'D6', color: '#40c4ff' },
  GND3: { label: 'GND', color: '#607d8b' },
  D7: { label: 'D7', color: '#ff9800' },
  GND4: { label: 'GND', color: '#78909c' },
};

const WIRE_COLOR: Record<string, string> = {
  'dht-vcc': '#e53935',
  'dht-gnd': '#546e7a',
  'dht-data': '#29b6f6',
  'oled-vcc': '#ff7043',
  'oled-gnd': '#546e7a',
  'oled-sda': '#ce93d8',
  'oled-scl': '#26a69a',
  'led-anode': '#40c4ff',
  'led-cathode': '#607d8b',
  'buzz-pos': '#ef6c00',
  'buzz-neg': '#78909c',
};

const PIN_LAYOUT = {
  '5V': { side: 'right' as const, z: 0.41 },
  GND1: { side: 'right' as const, z: 0.37 },
  '5V2': { side: 'right' as const, z: 0.44 },
  GND2: { side: 'right' as const, z: 0.34 },
  A4: { side: 'right' as const, z: 0.18 },
  A5: { side: 'right' as const, z: 0.14 },
  GND4: { side: 'right' as const, z: 0.3 },
  D6: { side: 'left' as const, z: 0.26 },
  D7: { side: 'left' as const, z: 0.31 },
  D9: { side: 'left' as const, z: 0.39, inset: 0.26 },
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
  const dht = useDHT(1.8);
  const oled = useOLED(1.6);
  const buzzer = useBuzzer(1.1);
  const slots = quadrantPositions(board.box, FLOOR_Y);

  const dhtPlaced = placedComponents.has('dht');
  const oledPlaced = placedComponents.has('oled');
  const ledPlaced = placedComponents.has('led');
  const buzzPlaced = placedComponents.has('buzzer');

  const dhtPos = slots.frontRight;
  const oledPos = slots.backRight;
  const ledPos = slots.backLeft;
  const buzzPos = slots.frontLeft;

  const terms = useMemo<Record<string, Vec3>>(
    () => ({
      ...(dhtPlaced ? computeDHTTerminals(dht.localBox, dhtPos, dht.pinPositions) : {}),
      ...(oledPlaced ? computeOLEDTerminals(oled.localBox, oledPos, oled.pinPositions) : {}),
      ...(ledPlaced ? ledLegTerminals(ledPos, FLOOR_Y) : {}),
      ...(buzzPlaced ? computeBuzzerTerminalsSideMount(buzzer.localBox, buzzPos) : {}),
    }),
    [
      dht.localBox,
      dht.pinPositions,
      oled.localBox,
      oled.pinPositions,
      buzzer.localBox,
      dhtPos,
      oledPos,
      ledPos,
      buzzPos,
      dhtPlaced,
      oledPlaced,
      ledPlaced,
      buzzPlaced,
    ],
  );

  const TERM_LABEL_OFFSET = {
    ...(dhtPlaced && dht.pinPositions.length >= 3
      ? computeDHTLabelOffsetsFromPins(dht.pinPositions)
      : computeDHTLabelOffsets()),
    ...computeOLEDLabelOffsets(),
    ...LED_LABEL_OFFSETS,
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
    ...(dhtPlaced ? ['5V', 'GND1', 'D9'] : []),
    ...(oledPlaced ? ['5V2', 'GND2', 'A4', 'A5'] : []),
    ...(ledPlaced ? ['D6', 'GND3'] : []),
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
      {dhtPlaced && (
        <group position={dhtPos}>
          <primitive object={dht.object} />
        </group>
      )}
      {oledPlaced && (
        <group position={oledPos}>
          <primitive object={oled.object} />
        </group>
      )}
      {ledPlaced && <LedModelSuspense position={ledPos} lit={doneCount === TOTAL} size={0.8} />}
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
  { id: 'dht', label: 'DHT11 Sensor', modelUrl: DHT_MODEL_URL },
  { id: 'oled', label: 'OLED Display', modelUrl: OLED_MODEL_URL },
  { id: 'led', label: 'Red LED', modelUrl: '/models/common/led.glb' },
  { id: 'buzzer', label: 'Buzzer', modelUrl: '/models/common/Buzzer.glb' },
];

useDiyGltf.preload('/models/common/arduino-uno.glb');
useDiyGltf.preload(DHT_MODEL_URL);
useDiyGltf.preload(OLED_MODEL_URL);
useDiyGltf.preload('/models/common/led.glb');
useDiyGltf.preload('/models/common/Buzzer.glb');

export default function WiringLabEngineOverheat({ onComplete }: { onComplete?: () => void }) {
  return (
    <WiringLabShell
      sessionKey="class8-engine-overheat"
      componentDefs={COMPONENT_DEFS}
      totalConnections={TOTAL}
      completeToken={`${TOTAL}/${TOTAL}`}
      circuitLegendLines={[
        [
          { color: '#ff5252', text: 'DHT VCC→5V' },
          { color: '#546e7a', text: 'GND→GND' },
          { color: '#29b6f6', text: 'Data→D9' },
        ],
        [
          { color: '#ff7043', text: 'OLED→5V/GND' },
          { color: '#ce93d8', text: 'SDA→A4' },
          { color: '#80cbc4', text: 'SCL→A5' },
        ],
        [
          { color: '#40c4ff', text: 'LED→D6' },
          { color: '#ff9800', text: 'BUZ→D7' },
        ],
      ]}
      circuitSpec={{
        correctConnections: CORRECT_CONNECTIONS,
        requiredComponentIds: COMPONENT_DEFS.map((c) => c.id),
      }}
      componentTerminalMap={{
        dht: ['dht-vcc', 'dht-gnd', 'dht-data'],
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
