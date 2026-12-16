'use client';

import { Suspense, useMemo } from 'react';

import WiringLabShell, {
  BOARD_W,
  BuzzerModel,
  FLOOR_Y,
  LedModelSuspense,
  PIR_LAY_ROT,
  WiringConnectionLines,
  WiringLabStage,
  WiringPinMarker,
  WiringTerminal,
  computeBuzzerTerminals,
  computePIRTerminals,
  computePins,
  useArduinoGeom,
  useBuzzer,
  usePIR,
  usePinWiringHandlers,
  type Vec3,
} from '@/features/diy/shared/assembly';
import { useDiyGltf } from '@/features/diy/shared/models';

const TOTAL_CONNECTIONS = 7;

const CORRECT_CONNECTIONS: Record<string, string> = {
  'pir-vcc': '5V',
  'pir-gnd': 'GND1',
  'pir-out': 'D2',
  'led-anode': 'D7',
  'led-cathode': 'GND2',
  'buzz-pos': 'D8',
  'buzz-neg': 'GND3',
};

const TERM_META: Record<string, { label: string; color: string }> = {
  'pir-vcc': { label: 'PIR VCC', color: '#ff5252' },
  'pir-gnd': { label: 'PIR GND', color: '#90a4ae' },
  'pir-out': { label: 'PIR OUT', color: '#7c4dff' },
  'led-anode': { label: 'LED +', color: '#ffd740' },
  'led-cathode': { label: 'LED −', color: '#4dd0e1' },
  'buzz-pos': { label: 'Buzzer +', color: '#f9a825' },
  'buzz-neg': { label: 'Buzzer −', color: '#aed581' },
};

const PIN_META: Record<string, { label: string; color: string }> = {
  '5V': { label: '5V', color: '#ff5252' },
  GND1: { label: 'GND', color: '#90a4ae' },
  D2: { label: 'D2', color: '#7c4dff' },
  D7: { label: 'D7', color: '#ffd740' },
  GND2: { label: 'GND', color: '#4dd0e1' },
  D8: { label: 'D8', color: '#f9a825' },
  GND3: { label: 'GND', color: '#aed581' },
};

const WIRE_COLOR: Record<string, string> = {
  'pir-vcc': '#ff5252',
  'pir-gnd': '#546e7a',
  'pir-out': '#7c4dff',
  'led-anode': '#ffd740',
  'led-cathode': '#4dd0e1',
  'buzz-pos': '#f9a825',
  'buzz-neg': '#aed581',
};

const TERM_LABEL_OFFSET: Partial<Record<string, Vec3>> = {
  'pir-vcc': [-0.7, 1.6, 0.1],
  'pir-gnd': [0.0, 1.2, 0.1],
  'pir-out': [0.7, 0.8, 0.1],
};

const PIN_LAYOUT = {
  GND2: { side: 'left' as const, z: 0.56 },
  D7: { side: 'left' as const, z: 0.31 },
  D8: { side: 'left' as const, z: 0.36 },
  D2: { side: 'left' as const, z: 0.15 },
  '5V': { side: 'right' as const, z: 0.40 },
  GND3: { side: 'right' as const, z: 0.32 },
  GND1: { side: 'right' as const, z: 0.36 },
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
  const buzzer = useBuzzer(0.9);

  const pirPlaced = placedComponents.has('pir');
  const ledPlaced = placedComponents.has('led');
  const buzzerPlaced = placedComponents.has('buzzer');

  const midZ = (board.box.min.z + board.box.max.z) * 0.5;
  const pirPos: Vec3 = [board.box.max.x + 1.8, FLOOR_Y + 1.9, midZ];
  const ledPos: Vec3 = [board.box.min.x - 1.8, FLOOR_Y + 1.4, midZ - 0.6];
  const buzzerPos: Vec3 = [board.box.min.x - 1.8, FLOOR_Y + 1.5, midZ + 0.6];

  const buzzerTerms = useMemo(
    () => (buzzerPlaced ? computeBuzzerTerminals(buzzer.localBox, buzzerPos) : {}),
    [buzzer.localBox, buzzerPos, buzzerPlaced],
  );

  const terms = useMemo<Record<string, Vec3>>(
    () => ({
      ...(pirPlaced ? computePIRTerminals(pir.localBox, pirPos) : {}),
      ...(ledPlaced
        ? {
            'led-anode': [ledPos[0] - 0.12, board.top, ledPos[2]] as Vec3,
            'led-cathode': [ledPos[0] + 0.12, board.top, ledPos[2]] as Vec3,
          }
        : {}),
      ...buzzerTerms,
    }),
    [pir.localBox, pirPos, ledPos, board.top, buzzerTerms, pirPlaced, ledPlaced],
  );

  const { handlePin, handleTerminal, selected, connections, doneCount, usedPins } =
    usePinWiringHandlers(
      { correctConnections: CORRECT_CONNECTIONS, termMeta: TERM_META, pinMeta: PIN_META, totalConnections: TOTAL_CONNECTIONS },
      onStatus,
    );

  const allWired = doneCount === TOTAL_CONNECTIONS;
  const visiblePinIds = new Set([
    ...(pirPlaced ? ['5V', 'GND1', 'D2'] : []),
    ...(ledPlaced ? ['D7', 'GND2'] : []),
    ...(buzzerPlaced ? ['D8', 'GND3'] : []),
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
        <LedModelSuspense position={[ledPos[0], ledPos[1], ledPos[2]]} lit={allWired} />
      )}

      {buzzerPlaced && (
        <Suspense fallback={null}>
          <BuzzerModel buzzer={buzzer} position={buzzerPos} active={allWired} />
        </Suspense>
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

      <WiringConnectionLines
        connections={connections}
        terms={terms}
        pins={pins}
        wireColors={WIRE_COLOR}
      />
    </group>
  );
}

const COMPONENT_DEFS = [
  { id: 'pir', label: 'PIR Sensor', modelUrl: '/models/common/PIR sensor.glb' },
  { id: 'led', label: 'LED', modelUrl: '/models/common/led.glb' },
  { id: 'buzzer', label: 'Buzzer', modelUrl: '/models/common/Buzzer.glb' },
];

const CIRCUIT_LEGEND = [
  { label: 'VCC → 5V', color: '#ff5252' },
  { label: 'GND → GND', color: '#90a4ae' },
  { label: 'OUT → D2', color: '#7c4dff' },
  { label: 'LED+ → D7', color: '#ffd740' },
  { label: 'LED− → GND', color: '#4dd0e1' },
  { label: 'Buzzer+ → D8', color: '#ff8a65' },
];

useDiyGltf.preload('/models/common/arduino-uno.glb');
useDiyGltf.preload('/models/common/PIR sensor.glb');
useDiyGltf.preload('/models/common/led.glb');
useDiyGltf.preload('/models/common/Buzzer.glb');

export interface IntrusionAlertLabProps {
  onComplete?: () => void;
}

export default function IntrusionAlertLab({ onComplete }: IntrusionAlertLabProps) {
  return (
    <WiringLabShell
      sessionKey="class6-intrusion-alert"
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
