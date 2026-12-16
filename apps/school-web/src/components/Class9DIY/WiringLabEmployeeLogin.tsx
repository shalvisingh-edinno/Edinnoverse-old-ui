'use client';

// Smart Employee Login — 13 connections
// RFID SDA/SCK/MOSI/MISO/RST/3.3V/GND → D10, D13, D11, D12, D9, 3.3V, GND
// OLED VCC/GND/SDA/SCL → 5V, GND, A4, A5
// LED long/short → D7, GND

import { useMemo } from 'react';
import * as THREE from 'three';
import WiringLabShell, {
  BOARD_W,
  FLOOR_Y,
  LED_MODEL_URL,
  LedModelSuspense,
  OLED_MODEL_URL,
  WiringLabStage,
  WiringPinMarker,
  WiringTerminal,
  WiringWire,
  computeArduinoPinLabelOffsets,
  computeOLEDLabelOffsets,
  computeOLEDTerminals,
  computePins,
  useArduinoGeom,
  useOLED,
  usePinWiringHandlers,
  type Vec3,
} from '@/features/diy/shared/assembly';
import { useDiyGltf } from '@/features/diy/shared/models';

const TOTAL_CONNECTIONS = 13;
const RFID_MODEL_URL = '/models/common/rfid-reader.glb';

const CORRECT_CONNECTIONS: Record<string, string> = {
  'rfid-sda': 'D10',
  'rfid-sck': 'D13',
  'rfid-mosi': 'D11',
  'rfid-miso': 'D12',
  'rfid-rst': 'D9',
  'rfid-3v3': '3V3',
  'rfid-gnd': 'GND1',
  'oled-vcc': '5V',
  'oled-gnd': 'GND2',
  'oled-sda': 'A4',
  'oled-scl': 'A5',
  'led-anode': 'D7',
  'led-cathode': 'GND2',
};

const TERM_META: Record<string, { label: string; color: string }> = {
  'rfid-sda': { label: 'RFID SDA', color: '#1e88e5' },
  'rfid-sck': { label: 'RFID SCK', color: '#7e57c2' },
  'rfid-mosi': { label: 'RFID MOSI', color: '#26a69a' },
  'rfid-miso': { label: 'RFID MISO', color: '#42a5f5' },
  'rfid-rst': { label: 'RFID RST', color: '#ab47bc' },
  'rfid-3v3': { label: 'RFID 3.3V', color: '#ffb300' },
  'rfid-gnd': { label: 'RFID GND', color: '#90a4ae' },
  'oled-vcc': { label: 'OLED VCC', color: '#ff8a65' },
  'oled-gnd': { label: 'OLED GND', color: '#78909c' },
  'oled-sda': { label: 'OLED SDA', color: '#69f0ae' },
  'oled-scl': { label: 'OLED SCL', color: '#4dd0e1' },
  'led-anode': { label: 'LED Long Leg', color: '#ef4444' },
  'led-cathode': { label: 'LED Short Leg', color: '#607d8b' },
};

const PIN_META: Record<string, { label: string; color: string }> = {
  D7: { label: 'D7', color: '#ef4444' },
  D9: { label: 'D9', color: '#ab47bc' },
  D10: { label: 'D10', color: '#1e88e5' },
  D11: { label: 'D11', color: '#26a69a' },
  D12: { label: 'D12', color: '#42a5f5' },
  D13: { label: 'D13', color: '#7e57c2' },
  '3V3': { label: '3.3V', color: '#ffb300' },
  '5V': { label: '5V', color: '#ff5252' },
  GND1: { label: 'GND', color: '#90a4ae' },
  GND2: { label: 'GND', color: '#78909c' },
  A4: { label: 'A4', color: '#69f0ae' },
  A5: { label: 'A5', color: '#4dd0e1' },
};

const WIRE_COLOR: Record<string, string> = {
  'rfid-sda': '#1e88e5',
  'rfid-sck': '#7e57c2',
  'rfid-mosi': '#00897b',
  'rfid-miso': '#1976d2',
  'rfid-rst': '#8e24aa',
  'rfid-3v3': '#f9a825',
  'rfid-gnd': '#424242',
  'oled-vcc': '#ff7043',
  'oled-gnd': '#455a64',
  'oled-sda': '#00e676',
  'oled-scl': '#26c6da',
  'led-anode': '#e53935',
  'led-cathode': '#546e7a',
};

/**
 * Hole centers on this Uno header.
 * Digital side, low z (back) to high z (USB): D7, D9, D10, then SPI D11 D12 D13.
 * Power header from the analog end toward USB: GND, GND, 5V, 3.3V.
 * A4 and A5 are the I2C holes at the low-z end of the analog header.
 */
const PIN_LAYOUT = {
  D7: { side: 'left' as const, z: 0.3, inset: 0.26 },
  D9: { side: 'left' as const, z: 0.39, inset: 0.26 },
  D10: { side: 'left' as const, z: 0.42, inset: 0.26 },
  D11: { side: 'left' as const, z: 0.45, inset: 0.26 },
  D12: { side: 'left' as const, z: 0.48, inset: 0.26 },
  D13: { side: 'left' as const, z: 0.51, inset: 0.26 },
  A5: { side: 'right' as const, z: 0.08, inset: 0.26 },
  A4: { side: 'right' as const, z: 0.11, inset: 0.26 },
  GND2: { side: 'right' as const, z: 0.34, inset: 0.26 },
  GND1: { side: 'right' as const, z: 0.37, inset: 0.26 },
  '5V': { side: 'right' as const, z: 0.41, inset: 0.26 },
  '3V3': { side: 'right' as const, z: 0.46, inset: 0.26 },
};

const RFID_EDGE = [
  'rfid-sck',
  'rfid-miso',
  'rfid-mosi',
  'rfid-sda',
  'rfid-rst',
  'rfid-3v3',
  'rfid-gnd',
] as const;

function useRfid(target = 2.15) {
  const { scene } = useDiyGltf(RFID_MODEL_URL);
  return useMemo(() => {
    const clone = scene.clone(true);
    clone.rotation.x = -Math.PI / 2;
    clone.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(clone);
    const size = box.getSize(new THREE.Vector3());
    clone.scale.setScalar(target / Math.max(size.x, size.y, size.z));
    clone.updateMatrixWorld(true);
    const fitted = new THREE.Box3().setFromObject(clone);
    clone.position.sub(fitted.getCenter(new THREE.Vector3()));
    clone.position.y += fitted.getSize(new THREE.Vector3()).y / 2;
    clone.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
    });
    clone.updateMatrixWorld(true);
    return { object: clone, localBox: new THREE.Box3().setFromObject(clone) };
  }, [scene, target]);
}

function rfidTerminals(localBox: THREE.Box3, position: Vec3): Record<string, Vec3> {
  const span = localBox.max.z - localBox.min.z;
  const height = localBox.max.y - localBox.min.y;
  const result: Record<string, Vec3> = {};
  RFID_EDGE.forEach((id, index) => {
    const t = index / (RFID_EDGE.length - 1);
    result[id] = [
      position[0] + localBox.max.x,
      position[1] + height * 0.72,
      position[2] + localBox.max.z - span * t,
    ];
  });
  return result;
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
  const rfid = useRfid();
  const oled = useOLED(1.55);

  const spanZ = board.box.max.z - board.box.min.z;
  const zAt = (fraction: number) => board.box.min.z + spanZ * fraction;
  const digitalX = board.box.min.x - 0.95;
  const powerX = board.box.max.x + 1.05;

  // RFID sits beside the digital header, clear of the Uno so the SPI wires stay visible.
  // LED sits beside D7. OLED sits on the analog header beside A4 and A5.
  const rfidPos: Vec3 = [digitalX - 1.55, FLOOR_Y, zAt(0.45)];
  const ledPos: Vec3 = [digitalX + 0.15, FLOOR_Y, zAt(0.3)];
  const oledPos: Vec3 = [powerX, FLOOR_Y, zAt(0.09)];

  const rfidPlaced = placedComponents.has('rfid');
  const oledPlaced = placedComponents.has('oled');
  const ledPlaced = placedComponents.has('led');

  const terms = useMemo<Record<string, Vec3>>(() => {
    const result: Record<string, Vec3> = {
      ...(rfidPlaced ? rfidTerminals(rfid.localBox, rfidPos) : {}),
      ...(oledPlaced ? computeOLEDTerminals(oled.localBox, oledPos, oled.pinPositions) : {}),
    };
    if (ledPlaced) {
      result['led-anode'] = [ledPos[0] + 0.14, FLOOR_Y + 0.45, ledPos[2]];
      result['led-cathode'] = [ledPos[0] - 0.14, FLOOR_Y + 0.45, ledPos[2]];
    }
    return result;
  }, [rfid.localBox, oled.localBox, oled.pinPositions, rfidPos, oledPos, ledPos, rfidPlaced, oledPlaced, ledPlaced]);

  const { handlePin, handleTerminal, selected, connections, doneCount, completedPins } = usePinWiringHandlers(
    {
      correctConnections: CORRECT_CONNECTIONS,
      termMeta: TERM_META,
      pinMeta: PIN_META,
      totalConnections: TOTAL_CONNECTIONS,
    },
    onStatus,
  );

  const visiblePinIds = new Set([
    ...(rfidPlaced ? ['D9', 'D10', 'D11', 'D12', 'D13', '3V3', 'GND1'] : []),
    ...(oledPlaced ? ['5V', 'GND2', 'A4', 'A5'] : []),
    ...(ledPlaced ? ['D7', 'GND2'] : []),
  ]);

  const pinLabelOffsets = useMemo(
    () => computeArduinoPinLabelOffsets(pins, visiblePinIds),
    [pins, Array.from(visiblePinIds).sort().join(',')],
  );

  const termLabelOffsets: Record<string, Vec3> = {
    ...computeOLEDLabelOffsets(),
    'rfid-sck': [-0.85, 0.85, 0.15],
    'rfid-miso': [-0.85, 0.7, 0.05],
    'rfid-mosi': [-0.85, 0.55, 0],
    'rfid-sda': [-0.85, 0.4, 0],
    'rfid-rst': [-0.85, 0.25, 0],
    'rfid-3v3': [-0.85, 0.1, -0.05],
    'rfid-gnd': [-0.85, -0.05, -0.1],
    'led-anode': [0.55, 1.05, 0],
    'led-cathode': [-0.55, 0.75, 0],
  };

  return (
    <group>
      <WiringLabStage cellColor="#10182c" sectionColor="#1c2744" ambientIntensity={1.15} />
      <primitive object={board.object} />
      {rfidPlaced ? (
        <group position={rfidPos}>
          <primitive object={rfid.object} />
        </group>
      ) : null}
      {oledPlaced ? (
        <group position={oledPos}>
          <primitive object={oled.object} />
        </group>
      ) : null}
      {ledPlaced ? (
        <LedModelSuspense
          position={ledPos}
          lit={doneCount === TOTAL_CONNECTIONS}
          size={0.8}
          modelUrl={LED_MODEL_URL}
          litColor="#ef4444"
        />
      ) : null}

      {Object.entries(pins)
        .filter(([id]) => visiblePinIds.has(id))
        .map(([id, pos]) => (
          <WiringPinMarker
            key={id}
            position={pos}
            label={PIN_META[id]!.label}
            color={PIN_META[id]!.color}
            connected={completedPins.has(id)}
            labelOffset={pinLabelOffsets[id]}
            onClick={() => handlePin(id)}
          />
        ))}

      {Object.entries(terms).map(([id, pos]) => (
        <WiringTerminal
          key={id}
          position={pos}
          label={TERM_META[id]!.label}
          color={TERM_META[id]!.color}
          active={selected === id}
          connected={!!connections[id]}
          labelOffset={termLabelOffsets[id]}
          onClick={() => handleTerminal(id)}
        />
      ))}

      {Object.entries(connections).map(([termId, pinId]) => {
        const from = terms[termId];
        const to = pins[pinId];
        if (!from || !to) return null;
        return <WiringWire key={termId} from={from} to={to} color={WIRE_COLOR[termId] ?? '#94a3b8'} />;
      })}
    </group>
  );
}

const COMPONENT_DEFS = [
  { id: 'rfid', label: 'RFID Reader', modelUrl: RFID_MODEL_URL },
  { id: 'oled', label: 'OLED Display', modelUrl: OLED_MODEL_URL },
  { id: 'led', label: 'LED', modelUrl: LED_MODEL_URL },
];

const CIRCUIT_LEGEND_LINES = [
  [
    { color: '#1e88e5', text: 'SDA→D10' },
    { color: '#7e57c2', text: 'SCK→D13' },
    { color: '#00897b', text: 'MOSI→D11' },
    { color: '#1976d2', text: 'MISO→D12' },
  ],
  [
    { color: '#8e24aa', text: 'RST→D9' },
    { color: '#f9a825', text: '3.3V→3.3V' },
    { color: '#424242', text: 'RFID GND→GND' },
  ],
  [
    { color: '#ff7043', text: 'OLED VCC→5V' },
    { color: '#00e676', text: 'SDA→A4' },
    { color: '#26c6da', text: 'SCL→A5' },
  ],
  [
    { color: '#e53935', text: 'LED long→D7' },
    { color: '#546e7a', text: 'LED short→GND' },
  ],
];

useDiyGltf.preload('/models/common/arduino-uno.glb');
useDiyGltf.preload(RFID_MODEL_URL);
useDiyGltf.preload(OLED_MODEL_URL);
useDiyGltf.preload(LED_MODEL_URL);

export default function WiringLabEmployeeLogin({ onComplete }: { onComplete?: () => void }) {
  return (
    <WiringLabShell
      sessionKey="class9-employee-login"
      componentDefs={COMPONENT_DEFS}
      totalConnections={TOTAL_CONNECTIONS}
      completeToken={`${TOTAL_CONNECTIONS}/${TOTAL_CONNECTIONS}`}
      placedWiringHint="Step 2: Wire all 13 connections — RFID reader, OLED, and LED."
      circuitLegendLines={CIRCUIT_LEGEND_LINES}
      circuitSpec={{
        correctConnections: CORRECT_CONNECTIONS,
        requiredComponentIds: COMPONENT_DEFS.map((component) => component.id),
      }}
      componentTerminalMap={{
        rfid: ['rfid-sda', 'rfid-sck', 'rfid-mosi', 'rfid-miso', 'rfid-rst', 'rfid-3v3', 'rfid-gnd'],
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
