'use client';

import { useMemo } from 'react';

import WiringLabShell, {
  BOARD_W,
  FLOOR_Y,
  LedModelSuspense,
  PIR_LAY_ROT,
  WiringLabStage,
  WiringPinMarker,
  WiringTerminal,
  WiringWire,
  computePIRTerminals,
  computePins,
  useArduinoGeom,
  usePIR,
  usePinWiringHandlers,
  type Vec3,
} from '@/features/diy/shared/assembly';
import { useDiyGltf } from '@/features/diy/shared/models';

const TOTAL_CONNECTIONS = 5;

const CORRECT_CONNECTIONS: Record<string, string> = {
  'pir-vcc': '5V',
  'pir-gnd': 'GND1',
  'pir-out': 'D2',
  'led-anode': 'D7',
  'led-cathode': 'GND2',
};

const TERM_META: Record<string, { label: string; color: string }> = {
  'pir-vcc': { label: 'VCC', color: '#ff5252' },
  'pir-gnd': { label: 'GND', color: '#90a4ae' },
  'pir-out': { label: 'OUT', color: '#ab47bc' },
  'led-anode': { label: 'LED +', color: '#ffd740' },
  'led-cathode': { label: 'LED −', color: '#90a4ae' },
};

const PIN_META: Record<string, { label: string; color: string }> = {
  '5V': { label: '5V', color: '#ff5252' },
  GND1: { label: 'GND', color: '#90a4ae' },
  D2: { label: 'D2', color: '#ab47bc' },
  D7: { label: 'D7', color: '#ffd740' },
  GND2: { label: 'GND', color: '#90a4ae' },
};

const TERM_LABEL_OFFSET: Record<string, Vec3> = {
  'pir-vcc': [-0.7, 1.7, 0.15],
  'pir-gnd': [0.0, 1.3, 0.15],
  'pir-out': [0.7, 0.9, 0.15],
};

const WIRE_COLOR: Record<string, string> = {
  'pir-vcc': '#7b1fa2',
  'pir-gnd': '#1565c0',
  'pir-out': '#1e88e5',
  'led-anode': '#f9a825',
  'led-cathode': '#2e7d32',
};

const PIN_LAYOUT = {
  GND2: { side: 'left' as const, z: 0.56 },
  D7: { side: 'left' as const, z: 0.30 },
  D2: { side: 'left' as const, z: 0.15 },
  '5V': { side: 'right' as const, z: 0.41 },
  GND1: { side: 'right' as const, z: 0.37 },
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
  const pir = usePIR(2.0);

  const midZ = (board.box.min.z + board.box.max.z) * 0.5;
  const pirPos: Vec3 = [board.box.max.x + 1.8, FLOOR_Y + 1.9, midZ];
  const ledPos: Vec3 = [board.box.min.x - 1.8, FLOOR_Y + 1.4, midZ];

  const pirPlaced = placedComponents.has('pir');
  const ledPlaced = placedComponents.has('led');

  const terms = useMemo<Record<string, Vec3>>(
    () => ({
      ...(pirPlaced ? computePIRTerminals(pir.localBox, pirPos) : {}),
      ...(ledPlaced
        ? {
            'led-anode': [ledPos[0] - 0.12, board.top, ledPos[2]] as Vec3,
            'led-cathode': [ledPos[0] + 0.12, board.top, ledPos[2]] as Vec3,
          }
        : {}),
    }),
    [pir.localBox, pirPos, ledPos, board.top, pirPlaced, ledPlaced],
  );

  const { handlePin, handleTerminal, selected, connections, doneCount, usedPins } =
    usePinWiringHandlers(
      { correctConnections: CORRECT_CONNECTIONS, termMeta: TERM_META, pinMeta: PIN_META, totalConnections: TOTAL_CONNECTIONS },
      onStatus,
    );

  const totalTerms = (pirPlaced ? 3 : 0) + (ledPlaced ? 2 : 0);
  const visiblePinIds = new Set([
    ...(pirPlaced ? ['5V', 'GND1', 'D2'] : []),
    ...(ledPlaced ? ['D7', 'GND2'] : []),
  ]);

  return (
    <group>
      <WiringLabStage />
      <primitive object={board.object} />

      {pirPlaced && (
        <group position={pirPos} rotation={PIR_LAY_ROT}>
          <primitive object={pir.object} />
        </group>
      )}

      {ledPlaced && (
        <LedModelSuspense
          position={[ledPos[0], ledPos[1], ledPos[2]]}
          lit={doneCount === totalTerms && totalTerms === TOTAL_CONNECTIONS}
        />
      )}

      {Object.entries(pins)
        .filter(([k]) => visiblePinIds.has(k))
        .map(([k, p]) => (
          <WiringPinMarker
            key={k}
            position={p}
            label={PIN_META[k].label}
            color={PIN_META[k].color}
            connected={usedPins.has(k)}
            onClick={() => handlePin(k)}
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
        <WiringWire
          key={termId}
          from={terms[termId]}
          to={pins[pinId]}
          color={WIRE_COLOR[termId]}
        />
      ))}
    </group>
  );
}

const COMPONENT_DEFS = [
  { id: 'pir', label: 'PIR Sensor', modelUrl: '/models/common/PIR sensor.glb' },
  { id: 'led', label: 'LED', modelUrl: '/models/common/led.glb' },
];

const CIRCUIT_LEGEND = [
  { label: 'VCC → 5V', color: '#7b1fa2' },
  { label: 'GND → GND', color: '#1565c0' },
  { label: 'OUT → D2', color: '#1e88e5' },
  { label: 'LED → D7', color: '#f9a825' },
];

useDiyGltf.preload('/models/common/arduino-uno.glb');
useDiyGltf.preload('/models/common/led.glb');
useDiyGltf.preload('/models/common/PIR sensor.glb');

export interface MotionDetectionLabProps {
  onComplete?: () => void;
}

export default function MotionDetectionLab({ onComplete }: MotionDetectionLabProps) {
  return (
    <WiringLabShell
      sessionKey="class6-motion-detection"
      componentDefs={COMPONENT_DEFS}
      totalConnections={TOTAL_CONNECTIONS}
      completeToken={`${TOTAL_CONNECTIONS}/${TOTAL_CONNECTIONS}`}
      circuitLegend={CIRCUIT_LEGEND}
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
