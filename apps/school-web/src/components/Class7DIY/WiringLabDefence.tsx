'use client';

import { useMemo } from 'react';

import WiringLabShell, {
  BOARD_W,
  FLOOR_Y,
  LedModelSuspense,
  WiringLabStage,
  WiringPinMarker,
  WiringTerminal,
  WiringWire,
  computeArduinoPinLabelOffsets,
  computeBuzzerTerminalsSideMount,
  computeMQ2Terminals,
  computePins,
  useArduinoGeom,
  useBuzzer,
  useMQSensor,
  usePinWiringHandlers,
  type Vec3,
} from '@/features/diy/shared/assembly';
import { useDiyGltf } from '@/features/diy/shared/models';

const TOTAL_CONNECTIONS = 7;

const CORRECT_CONNECTIONS: Record<string, string> = {
  'mq2-vcc': '5V',
  'mq2-gnd': 'GND1',
  'mq2-ao': 'A0',
  'led-anode': 'D7',
  'led-cathode': 'GND2',
  'buzz-pos': 'D8',
  'buzz-neg': 'GND3',
};

const TERM_META: Record<string, { label: string; color: string }> = {
  'mq2-vcc': { label: 'MQ2 VCC', color: '#ff5252' },
  'mq2-gnd': { label: 'MQ2 GND', color: '#90a4ae' },
  'mq2-ao': { label: 'MQ2 AO', color: '#69f0ae' },
  'led-anode': { label: 'LED Anode+', color: '#ffd740' },
  'led-cathode': { label: 'LED Cathode-', color: '#607d8b' },
  'buzz-pos': { label: 'Buzzer (+)', color: '#ff9800' },
  'buzz-neg': { label: 'Buzzer (-)', color: '#78909c' },
};

const PIN_META: Record<string, { label: string; color: string }> = {
  '5V': { label: '5V', color: '#ff5252' },
  GND1: { label: 'GND', color: '#90a4ae' },
  A0: { label: 'A0', color: '#69f0ae' },
  D7: { label: 'D7', color: '#ffd740' },
  GND2: { label: 'GND', color: '#607d8b' },
  D8: { label: 'D8', color: '#ff9800' },
  GND3: { label: 'GND', color: '#78909c' },
};

const WIRE_COLOR: Record<string, string> = {
  'mq2-vcc': '#e53935',
  'mq2-gnd': '#424242',
  'mq2-ao': '#00e676',
  'led-anode': '#fdd835',
  'led-cathode': '#455a64',
  'buzz-pos': '#ef6c00',
  'buzz-neg': '#546e7a',
};

const TERM_LABEL_OFFSET: Record<string, Vec3> = {
  'mq2-vcc': [-0.65, 1.4, 0.0],
  'mq2-gnd': [0.0, 1.0, 0.0],
  'mq2-ao': [0.65, 1.4, 0.0],
  'led-anode': [-0.6, 1.1, 0.0],
  'led-cathode': [0.6, 1.1, 0.0],
  'buzz-pos': [0.85, 1.0, -0.3],
  'buzz-neg': [0.85, 0.6, 0.3],
};

const PIN_LAYOUT = {
  '5V': { side: 'right' as const, z: 0.41 },
  GND1: { side: 'right' as const, z: 0.37 },
  A0: { side: 'right' as const, z: 0.24 },
  D7: { side: 'left' as const, z: 0.31 },
  GND2: { side: 'left' as const, z: 0.56 },
  D8: { side: 'left' as const, z: 0.36 },
  GND3: { side: 'right' as const, z: 0.34 },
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
  const mq2 = useMQSensor('/models/common/MQ2 sensor (Smoke sensor).glb', 1.8);
  const buzzer = useBuzzer(1.2);

  const frontZ = board.box.max.z + 1.4;
  const powerX = board.box.max.x + 1.8;
  const digitalX = board.box.min.x - 1.8;

  const mq2Pos: Vec3 = [powerX, FLOOR_Y, frontZ - 0.2];
  const ledPos: Vec3 = [digitalX, FLOOR_Y, frontZ - 0.2];
  const buzzerPos: Vec3 = [digitalX, FLOOR_Y, board.box.min.z - 0.6];

  const mq2Placed = placedComponents.has('mq2');
  const buzzerPlaced = placedComponents.has('buzzer');
  const ledPlaced = placedComponents.has('led');

  const terms = useMemo<Record<string, Vec3>>(
    () => ({
      ...(mq2Placed ? computeMQ2Terminals(mq2.localBox, mq2Pos) : {}),
      ...(buzzerPlaced ? computeBuzzerTerminalsSideMount(buzzer.localBox, buzzerPos) : {}),
      ...(ledPlaced
        ? {
            'led-anode': [ledPos[0] - 0.14, FLOOR_Y + 0.45, ledPos[2]] as Vec3,
            'led-cathode': [ledPos[0] + 0.14, FLOOR_Y + 0.45, ledPos[2]] as Vec3,
          }
        : {}),
    }),
    [mq2.localBox, buzzer.localBox, mq2Pos, buzzerPos, ledPos, mq2Placed, buzzerPlaced, ledPlaced],
  );

  const { handlePin, handleTerminal, selected, connections, doneCount, usedPins } =
    usePinWiringHandlers(
      { correctConnections: CORRECT_CONNECTIONS, termMeta: TERM_META, pinMeta: PIN_META, totalConnections: TOTAL_CONNECTIONS },
      onStatus,
    );

  const visiblePinIds = new Set([
    ...(mq2Placed ? ['5V', 'GND1', 'A0'] : []),
    ...(ledPlaced ? ['D7', 'GND2'] : []),
    ...(buzzerPlaced ? ['D8', 'GND3'] : []),
  ]);
  const pinLabelOffsets = useMemo(
    () => computeArduinoPinLabelOffsets(pins, visiblePinIds),
    [pins, Array.from(visiblePinIds).sort().join(',')],
  );

  return (
    <group>
      <WiringLabStage cellColor="#1a2e1a" sectionColor="#243824" ambientIntensity={1.1} />
      <primitive object={board.object} />

      {mq2Placed && (
        <group position={mq2Pos}>
          <primitive object={mq2.object} />
        </group>
      )}
      {buzzerPlaced && (
        <group position={buzzerPos}>
          <primitive object={buzzer.object} />
        </group>
      )}
      {ledPlaced && (
        <LedModelSuspense position={ledPos} lit={doneCount === TOTAL_CONNECTIONS} size={0.8} />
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
  { id: 'mq2', label: 'MQ2 Smoke Sensor', modelUrl: '/models/common/MQ2 sensor (Smoke sensor).glb' },
  { id: 'led', label: 'LED', modelUrl: '/models/common/led.glb' },
  { id: 'buzzer', label: 'Buzzer', modelUrl: '/models/common/Buzzer.glb' },
];

const CIRCUIT_LEGEND_LINES = [
  [
    { color: '#ff5252', text: 'VCC->5V' },
    { color: '#546e7a', text: 'GND->GND' },
    { color: '#ab47bc', text: 'AO->A0' },
  ],
  [
    { color: '#ffd740', text: 'LED+->D7' },
    { color: '#4dd0e1', text: 'LED-->GND' },
  ],
  [
    { color: '#f9a825', text: 'BUZ+->D8' },
    { color: '#aed581', text: 'BUZ-->GND' },
  ],
];

useDiyGltf.preload('/models/common/arduino-uno.glb');
useDiyGltf.preload('/models/common/MQ2 sensor (Smoke sensor).glb');
useDiyGltf.preload('/models/common/led.glb');
useDiyGltf.preload('/models/common/Buzzer.glb');

export interface WiringLabDefenceProps {
  onComplete?: () => void;
}

export default function WiringLabDefence({ onComplete }: WiringLabDefenceProps) {
  return (
    <WiringLabShell
      sessionKey="class7-defence"
      componentDefs={COMPONENT_DEFS}
      totalConnections={TOTAL_CONNECTIONS}
      completeToken={`${TOTAL_CONNECTIONS}/${TOTAL_CONNECTIONS}`}
      circuitLegendLines={CIRCUIT_LEGEND_LINES}
      circuitSpec={{
        correctConnections: CORRECT_CONNECTIONS,
        requiredComponentIds: COMPONENT_DEFS.map((component) => component.id),
      }}
      onComplete={onComplete}
      renderScene={({ onStatus, placedComponents }) => (
        <Scene onStatus={onStatus} placedComponents={placedComponents} />
      )}
    />
  );
}
