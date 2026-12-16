'use client';

// Patient Assistance Alert System — 11 connections
// Touch VCC / GND / OUT → 5V, GND (beside 5V), D2
// OLED VCC / GND / SDA / SCL → 5V, GND, A4, A5
// LED long / short → D7, digital GND
// Buzzer + / − → D8, digital GND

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
  computeBuzzerTerminalsSideMount,
  computeOLEDLabelOffsets,
  computeOLEDTerminals,
  computePins,
  useArduinoGeom,
  useBuzzer,
  useOLED,
  usePinWiringHandlers,
  type Vec3,
} from '@/features/diy/shared/assembly';
import { useDiyGltf } from '@/features/diy/shared/models';

const TOUCH_SENSOR_MODEL_URL = '/models/common/touch-sensor.glb';
const BUZZER_MODEL_URL = '/models/common/Buzzer.glb';
const TOTAL = 11;

/** Pin tips on the source GLB, before the lab fit. Three header pins at the +Z edge. */
const TOUCH_PIN_TIPS: Vec3[] = [
  [9.67, 7.75, 26.34],
  [12, 7.75, 26.34],
  [14.33, 7.75, 26.34],
];

const CORRECT_CONNECTIONS: Record<string, string> = {
  'touch-vcc': '5V',
  'touch-gnd': 'GND1',
  'touch-out': 'D2',
  'oled-vcc': '5V',
  'oled-gnd': 'GND2',
  'oled-sda': 'A4',
  'oled-scl': 'A5',
  'led-anode': 'D7',
  'led-cathode': 'GND_D',
  'buzz-pos': 'D8',
  'buzz-neg': 'GND_D',
};

const TERM_META: Record<string, { label: string; color: string }> = {
  'touch-vcc': { label: 'Touch VCC', color: '#ff5252' },
  'touch-gnd': { label: 'Touch GND', color: '#90a4ae' },
  'touch-out': { label: 'Touch OUT', color: '#34d399' },
  'oled-vcc': { label: 'OLED VCC', color: '#e53935' },
  'oled-gnd': { label: 'OLED GND', color: '#78909c' },
  'oled-sda': { label: 'OLED SDA', color: '#ce93d8' },
  'oled-scl': { label: 'OLED SCL', color: '#80cbc4' },
  'led-anode': { label: 'LED Long Leg', color: '#ffd740' },
  'led-cathode': { label: 'LED Short Leg', color: '#90a4ae' },
  'buzz-pos': { label: 'Buzzer +', color: '#ff7043' },
  'buzz-neg': { label: 'Buzzer −', color: '#78909c' },
};

const PIN_META: Record<string, { label: string; color: string }> = {
  '5V': { label: '5V', color: '#ff5252' },
  GND1: { label: 'GND', color: '#90a4ae' },
  GND2: { label: 'GND', color: '#78909c' },
  A4: { label: 'A4', color: '#ce93d8' },
  A5: { label: 'A5', color: '#80cbc4' },
  D2: { label: 'D2', color: '#34d399' },
  D7: { label: 'D7', color: '#ffd740' },
  D8: { label: 'D8', color: '#ff7043' },
  GND_D: { label: 'GND', color: '#b0bec5' },
};

const WIRE_COLOR: Record<string, string> = {
  'touch-vcc': '#e53935',
  'touch-gnd': '#546e7a',
  'touch-out': '#34d399',
  'oled-vcc': '#e53935',
  'oled-gnd': '#546e7a',
  'oled-sda': '#ce93d8',
  'oled-scl': '#26a69a',
  'led-anode': '#fdd835',
  'led-cathode': '#546e7a',
  'buzz-pos': '#ff7043',
  'buzz-neg': '#546e7a',
};

/**
 * Hole centers on this Uno, checked against the waste-segregation header.
 * Power header, inset 0.26: 5V, then the two GND holes toward A0, then A4 and A5.
 * Digital header, inset 0.34, pitch 0.031 from the lab-checked D8 hole:
 * D2, D7, D8, and the GND hole beside D13 (toward AREF).
 * z = 0 is the A5 / D2 end. z = 1 is the USB end.
 */
const PIN_LAYOUT = {
  D2: { side: 'left' as const, z: 0.125, inset: 0.34 },
  D7: { side: 'left' as const, z: 0.28, inset: 0.34 },
  D8: { side: 'left' as const, z: 0.311, inset: 0.34 },
  GND_D: { side: 'left' as const, z: 0.498, inset: 0.34 },
  A5: { side: 'right' as const, z: 0.12, inset: 0.26 },
  A4: { side: 'right' as const, z: 0.148, inset: 0.26 },
  GND2: { side: 'right' as const, z: 0.344, inset: 0.26 },
  GND1: { side: 'right' as const, z: 0.372, inset: 0.26 },
  '5V': { side: 'right' as const, z: 0.4, inset: 0.26 },
};

function nearArduinoSlots(
  boardBox: { min: { x: number; z: number }; max: { x: number; z: number } },
  floorY: number,
) {
  const zAt = (fraction: number) =>
    boardBox.min.z + (boardBox.max.z - boardBox.min.z) * fraction;
  const leftX = boardBox.min.x - 1.55;
  const rightX = boardBox.max.x + 1.45;
  return {
    /** OUT is D2. Power wires reach 5V and the GND beside it. */
    touch: [leftX - 0.25, floorY, zAt(0.1)] as Vec3,
    /** Long leg is D7. Short leg shares the digital GND with the buzzer. */
    led: [leftX + 0.45, floorY, zAt(0.28)] as Vec3,
    /** Positive pin is D8, just beside the digital GND hole. */
    buzzer: [leftX - 0.05, floorY, zAt(0.42)] as Vec3,
    /** SDA / SCL are A4 and A5 on the analog header. */
    oled: [rightX, floorY, zAt(0.12)] as Vec3,
  };
}

function useTouchSensor(target = 1.7) {
  const { scene } = useDiyGltf(TOUCH_SENSOR_MODEL_URL);
  return useMemo(() => {
    const clone = scene.clone(true);
    // Header pins point +Z in the file. Turn them toward the Uno (+X).
    clone.rotation.y = Math.PI / 2;
    clone.updateMatrixWorld(true);
    const raw = new THREE.Box3().setFromObject(clone);
    const rawSize = raw.getSize(new THREE.Vector3());
    clone.scale.setScalar(target / Math.max(rawSize.x, rawSize.y, rawSize.z));
    clone.updateMatrixWorld(true);
    const scaled = new THREE.Box3().setFromObject(clone);
    const center = scaled.getCenter(new THREE.Vector3());
    clone.position.x -= center.x;
    clone.position.z -= center.z;
    clone.position.y -= scaled.min.y;
    clone.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
    });
    clone.updateMatrixWorld(true);
    const pinLocals = TOUCH_PIN_TIPS.map((tip) => {
      const point = new THREE.Vector3(tip[0], tip[1], tip[2]).applyMatrix4(clone.matrixWorld);
      return [point.x, point.y, point.z] as Vec3;
    });
    return { object: clone, pinLocals };
  }, [scene, target]);
}

function touchTerminals(pinLocals: Vec3[], position: Vec3): Record<string, Vec3> {
  const ordered = [...pinLocals].sort((a, b) => a[2] - b[2]);
  const ids = ['touch-vcc', 'touch-gnd', 'touch-out'] as const;
  const result: Record<string, Vec3> = {};
  ids.forEach((id, index) => {
    const pin = ordered[index] ?? ordered[0];
    result[id] = [position[0] + pin[0] + 0.05, position[1] + pin[1], position[2] + pin[2]];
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
  const touch = useTouchSensor();
  const oled = useOLED(1.55);
  const buzzer = useBuzzer(1.1);
  const slots = useMemo(() => nearArduinoSlots(board.box, FLOOR_Y), [board]);

  const touchPlaced = placedComponents.has('touch');
  const oledPlaced = placedComponents.has('oled');
  const ledPlaced = placedComponents.has('led');
  const buzzerPlaced = placedComponents.has('buzzer');

  const terms = useMemo<Record<string, Vec3>>(
    () => ({
      ...(touchPlaced ? touchTerminals(touch.pinLocals, slots.touch) : {}),
      ...(oledPlaced ? computeOLEDTerminals(oled.localBox, slots.oled, oled.pinPositions) : {}),
      ...(ledPlaced
        ? {
            'led-anode': [slots.led[0] - 0.14, FLOOR_Y + 0.45, slots.led[2]] as Vec3,
            'led-cathode': [slots.led[0] + 0.14, FLOOR_Y + 0.45, slots.led[2]] as Vec3,
          }
        : {}),
      ...(buzzerPlaced ? computeBuzzerTerminalsSideMount(buzzer.localBox, slots.buzzer) : {}),
    }),
    [
      touchPlaced,
      oledPlaced,
      ledPlaced,
      buzzerPlaced,
      touch.pinLocals,
      oled.localBox,
      oled.pinPositions,
      buzzer.localBox,
      slots,
    ],
  );

  const TERM_LABEL_OFFSET: Record<string, Vec3> = {
    'touch-vcc': [-0.85, 0.55, -0.2],
    'touch-gnd': [-0.9, 0.3, 0],
    'touch-out': [-0.85, 0.08, 0.2],
    ...computeOLEDLabelOffsets(),
    'led-anode': [-0.55, 0.95, 0],
    'led-cathode': [0.55, 0.55, 0],
    'buzz-pos': [0.75, 0.7, 0],
    'buzz-neg': [0.75, 0.35, 0],
  };

  const { handlePin, handleTerminal, selected, connections, doneCount, completedPins } = usePinWiringHandlers(
    {
      correctConnections: CORRECT_CONNECTIONS,
      termMeta: TERM_META,
      pinMeta: PIN_META,
      totalConnections: TOTAL,
    },
    onStatus,
  );

  const visiblePinIds = new Set([
    ...(touchPlaced ? ['5V', 'GND1', 'D2'] : []),
    ...(oledPlaced ? ['5V', 'GND2', 'A4', 'A5'] : []),
    ...(ledPlaced ? ['D7', 'GND_D'] : []),
    ...(buzzerPlaced ? ['D8', 'GND_D'] : []),
  ]);
  const pinLabelOffsets = useMemo(
    () => computeArduinoPinLabelOffsets(pins, visiblePinIds),
    [pins, Array.from(visiblePinIds).sort().join(',')],
  );

  return (
    <group>
      <WiringLabStage cellColor="#102028" sectionColor="#16343a" ambientIntensity={1.15} />
      <primitive object={board.object} />
      {touchPlaced && (
        <group position={slots.touch}>
          <primitive object={touch.object} />
        </group>
      )}
      {oledPlaced && (
        <group position={slots.oled}>
          <primitive object={oled.object} />
        </group>
      )}
      {ledPlaced && <LedModelSuspense position={slots.led} lit={doneCount === TOTAL} size={0.8} />}
      {buzzerPlaced && <primitive object={buzzer.object} position={slots.buzzer} />}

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
          labelOffset={TERM_LABEL_OFFSET[id]}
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
  { id: 'touch', label: 'Touch Sensor', modelUrl: TOUCH_SENSOR_MODEL_URL },
  { id: 'oled', label: 'OLED Display', modelUrl: OLED_MODEL_URL },
  { id: 'led', label: 'LED', modelUrl: LED_MODEL_URL },
  { id: 'buzzer', label: 'Buzzer', modelUrl: BUZZER_MODEL_URL },
];

useDiyGltf.preload(TOUCH_SENSOR_MODEL_URL);
useDiyGltf.preload('/models/common/arduino-uno.glb');
useDiyGltf.preload(OLED_MODEL_URL);
useDiyGltf.preload(LED_MODEL_URL);
useDiyGltf.preload(BUZZER_MODEL_URL);

export default function WiringLabPatientAssistance({ onComplete }: { onComplete?: () => void }) {
  return (
    <WiringLabShell
      sessionKey="class9-patient-assistance"
      componentDefs={COMPONENT_DEFS}
      totalConnections={TOTAL}
      completeToken={`${TOTAL}/${TOTAL}`}
      circuitLegendLines={[
        [
          { color: '#34d399', text: 'Touch→5V/GND/D2' },
          { color: '#ce93d8', text: 'OLED→A4/A5' },
        ],
        [
          { color: '#ffd740', text: 'LED→D7' },
          { color: '#ff7043', text: 'Buzzer→D8' },
        ],
      ]}
      circuitSpec={{
        correctConnections: CORRECT_CONNECTIONS,
        requiredComponentIds: COMPONENT_DEFS.map((part) => part.id),
      }}
      componentTerminalMap={{
        touch: ['touch-vcc', 'touch-gnd', 'touch-out'],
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
