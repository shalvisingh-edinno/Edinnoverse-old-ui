'use client';

/** Class 10 — Food Delivery Robot: 16 connections from the circuit table. */

import { useLayoutEffect, useMemo, useRef } from 'react';
import WiringLabShell, {
  BOARD_W,
  FLOOR_Y,
  IR_SENSOR_MODEL_URL,
  L293D_MODEL_URL,
  OLED_MODEL_URL,
  WiringLabStage,
  WiringPinMarker,
  WiringTerminal,
  WiringWire,
  computeArduinoPinLabelOffsets,
  computeIRSensorLabelOffsets,
  computeIRSensorTerminals,
  computeL293DLabelOffsets,
  computeL293DTerminals,
  computeOLEDLabelOffsets,
  computeOLEDTerminals,
  computePins,
  useArduinoGeom,
  useIRSensor,
  useL293DDriver,
  useOLED,
  usePinWiringHandlers,
  useWiringLabSession,
  type PinLayoutEntry,
  type Vec3,
} from '@/features/diy/shared/assembly';
import { useDiyGltf } from '@/features/diy/shared/models';
import {
  FOOD_DELIVERY_ASSEMBLY_SESSION_KEY,
  loadFoodDeliveryAssembly,
  saveFoodDeliveryAssembly,
} from '@/features/diy/class-10/projects/food-delivery-robot/labProgress';

const TOTAL = 16;

const IR_LEFT_IDS = ['ir-left-vcc', 'ir-left-gnd', 'ir-left-out'] as const;
const IR_RIGHT_IDS = ['ir-right-vcc', 'ir-right-gnd', 'ir-right-out'] as const;
const DRIVER_IDS = ['m-vcc', 'm-gnd', 'm1a', 'm1b', 'm2a', 'm2b'] as const;
const OLED_IDS = ['oled-vcc', 'oled-gnd', 'oled-sda', 'oled-scl'] as const;

/**
 * Hole centers measured from the header sockets in arduino-uno.glb.
 * Digital holes sit 0.212 in from the left edge, power/analog holes 0.16 in from the right edge.
 * GND1 is the GND next to 5V, GND2 the GND next to Vin. Markers are seated with y − 0.2.
 * One 5V hole (4 wires). GND1 takes both IR sensors; GND2 takes the OLED and the L293D.
 * A shared hole turns green only when every wire on it is connected.
 */
const DIGITAL_INSET = 0.212;
const POWER_INSET = 0.16;

const PIN_LAYOUT: Record<string, PinLayoutEntry> = {
  '5V': { side: 'right', z: 0.4058, inset: POWER_INSET },
  GND1: { side: 'right', z: 0.3721, inset: POWER_INSET },
  GND2: { side: 'right', z: 0.3383, inset: POWER_INSET },
  A4: { side: 'right', z: 0.1135, inset: POWER_INSET },
  A5: { side: 'right', z: 0.0798, inset: POWER_INSET },
  D2: { side: 'left', z: 0.1286, inset: DIGITAL_INSET },
  D3: { side: 'left', z: 0.1623, inset: DIGITAL_INSET },
  D4: { side: 'left', z: 0.196, inset: DIGITAL_INSET },
  D5: { side: 'left', z: 0.2298, inset: DIGITAL_INSET },
  D6: { side: 'left', z: 0.2635, inset: DIGITAL_INSET },
  D7: { side: 'left', z: 0.2972, inset: DIGITAL_INSET },
};

const CORRECT_CONNECTIONS: Record<string, string> = {
  'ir-left-vcc': '5V',
  'ir-left-gnd': 'GND1',
  'ir-left-out': 'D2',
  'ir-right-vcc': '5V',
  'ir-right-gnd': 'GND1',
  'ir-right-out': 'D3',
  'oled-vcc': '5V',
  'oled-gnd': 'GND2',
  'oled-sda': 'A4',
  'oled-scl': 'A5',
  'm-vcc': '5V',
  'm-gnd': 'GND2',
  m1a: 'D4',
  m1b: 'D5',
  m2a: 'D6',
  m2b: 'D7',
};

const TERM_META: Record<string, { label: string; color: string }> = {
  'ir-left-vcc': { label: 'Left IR VCC', color: '#ff5252' },
  'ir-left-gnd': { label: 'Left IR GND', color: '#90a4ae' },
  'ir-left-out': { label: 'Left IR OUT', color: '#ab47bc' },
  'ir-right-vcc': { label: 'Right IR VCC', color: '#ff7043' },
  'ir-right-gnd': { label: 'Right IR GND', color: '#94a3b8' },
  'ir-right-out': { label: 'Right IR OUT', color: '#1e88e5' },
  'oled-vcc': { label: 'OLED VCC', color: '#ff8a65' },
  'oled-gnd': { label: 'OLED GND', color: '#78909c' },
  'oled-sda': { label: 'OLED SDA', color: '#ce93d8' },
  'oled-scl': { label: 'OLED SCL', color: '#80cbc4' },
  'm-vcc': { label: 'Driver VCC', color: '#ff5252' },
  'm-gnd': { label: 'Driver GND', color: '#90a4ae' },
  m1a: { label: 'M1a', color: '#22c55e' },
  m1b: { label: 'M1b', color: '#86efac' },
  m2a: { label: 'M2a', color: '#0ea5e9' },
  m2b: { label: 'M2b', color: '#7dd3fc' },
};

const PIN_META: Record<string, { label: string; color: string }> = {
  '5V': { label: '5V', color: '#ff5252' },
  GND1: { label: 'GND', color: '#90a4ae' },
  GND2: { label: 'GND', color: '#78909c' },
  A4: { label: 'A4', color: '#ce93d8' },
  A5: { label: 'A5', color: '#80cbc4' },
  D2: { label: 'D2', color: '#ab47bc' },
  D3: { label: 'D3', color: '#1e88e5' },
  D4: { label: 'D4', color: '#22c55e' },
  D5: { label: 'D5', color: '#86efac' },
  D6: { label: 'D6', color: '#0ea5e9' },
  D7: { label: 'D7', color: '#7dd3fc' },
};

const WIRE_COLOR: Record<string, string> = {
  'ir-left-vcc': '#e53935',
  'ir-left-gnd': '#546e7a',
  'ir-left-out': '#8e24aa',
  'ir-right-vcc': '#ff7043',
  'ir-right-gnd': '#546e7a',
  'ir-right-out': '#1e88e5',
  'oled-vcc': '#ff8a65',
  'oled-gnd': '#546e7a',
  'oled-sda': '#ce93d8',
  'oled-scl': '#26a69a',
  'm-vcc': '#e53935',
  'm-gnd': '#546e7a',
  m1a: '#16a34a',
  m1b: '#4ade80',
  m2a: '#0284c7',
  m2b: '#38bdf8',
};

const IR_SIZE = 2.0;

interface RingSlot {
  position: Vec3;
  /** Turn about Y so the part's pins face the board. */
  yaw: number;
}

/**
 * Parts sit in a ring around the Uno, each with its own space:
 * the left IR past the D0 corner near D2/D3, the right IR past the A5 corner,
 * the OLED between them near A4/A5, and the L293D beside D4–D7.
 * The IR sensors sit outside the board's width and 1.9 behind it, so the default camera sees them
 * above the board and the L293D labels. IR pins start on the part's +X face; yaw π turns the right one.
 */
function ringSlots(boardBox: { min: { x: number; z: number }; max: { x: number; z: number } }) {
  const span = boardBox.max.z - boardBox.min.z;
  const zAt = (fraction: number) => boardBox.min.z + span * fraction;
  const slot = (x: number, z: number, yaw = 0): RingSlot => ({ position: [x, FLOOR_Y, z], yaw });
  return {
    irLeft: slot(boardBox.min.x - 1.4, boardBox.min.z - 1.9),
    irRight: slot(boardBox.max.x + 1.4, boardBox.min.z - 1.9, Math.PI),
    oled: slot(boardBox.max.x - 0.6, boardBox.min.z - 1.3),
    driver: slot(boardBox.min.x - 2.0, zAt(0.24)),
  };
}

/** Same turn three.js applies for `rotation.y = yaw`, then moved to the slot. */
function placeLocal(local: Record<string, Vec3>, { position, yaw }: RingSlot): Record<string, Vec3> {
  const cos = Math.cos(yaw);
  const sin = Math.sin(yaw);
  return Object.fromEntries(
    Object.entries(local).map(([id, [x, y, z]]) => [
      id,
      [position[0] + x * cos + z * sin, position[1] + y, position[2] - x * sin + z * cos] as Vec3,
    ]),
  );
}

function turnOffsets(offsets: Record<string, Vec3>, yaw: number): Record<string, Vec3> {
  return placeLocal(offsets, { position: [0, 0, 0], yaw });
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
  const irLeft = useIRSensor(IR_SIZE);
  const irRight = useIRSensor(IR_SIZE);
  const oled = useOLED(1.45);
  const driver = useL293DDriver();
  const slots = useMemo(() => ringSlots(board.box), [board.box]);

  const irLeftPlaced = placedComponents.has('ir-left');
  const irRightPlaced = placedComponents.has('ir-right');
  const oledPlaced = placedComponents.has('oled');
  const driverPlaced = placedComponents.has('motor-driver');

  const terms = useMemo<Record<string, Vec3>>(
    () => ({
      ...(irLeftPlaced
        ? placeLocal(computeIRSensorTerminals([0, 0, 0], irLeft.pinPositions, IR_LEFT_IDS), slots.irLeft)
        : {}),
      ...(irRightPlaced
        ? placeLocal(computeIRSensorTerminals([0, 0, 0], irRight.pinPositions, IR_RIGHT_IDS), slots.irRight)
        : {}),
      ...(oledPlaced
        ? placeLocal(computeOLEDTerminals(oled.localBox, [0, 0, 0], oled.pinPositions), slots.oled)
        : {}),
      ...(driverPlaced ? computeL293DTerminals(slots.driver.position, driver.pinPositions) : {}),
    }),
    [
      irLeft.pinPositions,
      irRight.pinPositions,
      oled.localBox,
      oled.pinPositions,
      driver.pinPositions,
      slots,
      irLeftPlaced,
      irRightPlaced,
      oledPlaced,
      driverPlaced,
    ],
  );

  const { handlePin, handleTerminal, selected, connections, completedPins } = usePinWiringHandlers(
    {
      correctConnections: CORRECT_CONNECTIONS,
      termMeta: TERM_META,
      pinMeta: PIN_META,
      totalConnections: TOTAL,
    },
    onStatus,
  );

  const visiblePinIds = new Set([
    ...(irLeftPlaced ? ['5V', 'GND1', 'D2'] : []),
    ...(irRightPlaced ? ['5V', 'GND1', 'D3'] : []),
    ...(oledPlaced ? ['5V', 'GND2', 'A4', 'A5'] : []),
    ...(driverPlaced ? ['5V', 'GND2', 'D4', 'D5', 'D6', 'D7'] : []),
  ]);

  const pinLabelOffsets = useMemo(
    () => computeArduinoPinLabelOffsets(pins, visiblePinIds),
    [pins, Array.from(visiblePinIds).sort().join(',')],
  );

  const termLabelOffsets: Record<string, Vec3> = {
    ...turnOffsets(computeIRSensorLabelOffsets(IR_LEFT_IDS), slots.irLeft.yaw),
    ...turnOffsets(computeIRSensorLabelOffsets(IR_RIGHT_IDS), slots.irRight.yaw),
    ...computeOLEDLabelOffsets(),
    ...computeL293DLabelOffsets(),
  };

  const slotProps = (slot: RingSlot) => ({ position: slot.position, rotation: [0, slot.yaw, 0] as Vec3 });

  return (
    <group>
      <WiringLabStage cellColor="#0b1620" sectionColor="#123040" ambientIntensity={1.15} />
      <primitive object={board.object} />
      {irLeftPlaced ? (
        <group {...slotProps(slots.irLeft)}>
          <primitive object={irLeft.object} />
        </group>
      ) : null}
      {irRightPlaced ? (
        <group {...slotProps(slots.irRight)}>
          <primitive object={irRight.object} />
        </group>
      ) : null}
      {oledPlaced ? (
        <group {...slotProps(slots.oled)}>
          <primitive object={oled.object} />
        </group>
      ) : null}
      {driverPlaced ? (
        <group position={slots.driver.position}>
          <primitive object={driver.object} />
        </group>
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

      {Object.entries(terms).map(([k, p]) => (
        <WiringTerminal
          key={k}
          position={p}
          label={TERM_META[k]!.label}
          color={TERM_META[k]!.color}
          active={selected === k}
          connected={!!connections[k]}
          labelOffset={termLabelOffsets[k]}
          onClick={() => handleTerminal(k)}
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
  { id: 'ir-left', label: 'Left IR Sensor', modelUrl: IR_SENSOR_MODEL_URL },
  { id: 'ir-right', label: 'Right IR Sensor', modelUrl: IR_SENSOR_MODEL_URL },
  { id: 'oled', label: 'OLED Display', modelUrl: OLED_MODEL_URL },
  { id: 'motor-driver', label: 'L293D Motor Driver', modelUrl: L293D_MODEL_URL },
];
const COMPONENT_IDS = new Set(COMPONENT_DEFS.map((item) => item.id));

useDiyGltf.preload(IR_SENSOR_MODEL_URL);
useDiyGltf.preload(OLED_MODEL_URL);
useDiyGltf.preload(L293D_MODEL_URL);

function FoodDeliveryAssemblyPersistence({
  onComplete,
}: {
  onComplete?: (options?: { navigate?: boolean }) => void;
}) {
  const { placedComponents, connections, probeConnections, completeFired, replaceSession, viewOnly } =
    useWiringLabSession();
  const restoredRef = useRef(false);

  useLayoutEffect(() => {
    if (restoredRef.current) return;
    restoredRef.current = true;
    if (viewOnly) return;
    const saved = loadFoodDeliveryAssembly();
    if (!saved) return;
    if (saved.placedComponents.length === 0 && Object.keys(saved.connections).length === 0) return;
    replaceSession({
      placedComponents: saved.placedComponents.filter((id) => COMPONENT_IDS.has(id)),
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
    saveFoodDeliveryAssembly({
      placedComponents: Array.from(placedComponents),
      connections,
      probeConnections,
      assemblyComplete: completeFired,
    });
  }, [placedComponents, connections, probeConnections, completeFired, viewOnly]);

  return null;
}

export default function WiringLabFoodDeliveryRobot({
  onComplete,
}: {
  onComplete?: (options?: { navigate?: boolean }) => void;
}) {
  return (
    <>
      <FoodDeliveryAssemblyPersistence onComplete={onComplete} />
      <WiringLabShell
        sessionKey={FOOD_DELIVERY_ASSEMBLY_SESSION_KEY}
        componentDefs={COMPONENT_DEFS}
        totalConnections={TOTAL}
        completeToken={`${TOTAL}/${TOTAL}`}
        circuitLegendLines={[
          [
            { color: '#8e24aa', text: 'Left IR OUT→D2' },
            { color: '#1e88e5', text: 'Right IR OUT→D3' },
            { color: '#e53935', text: 'IR VCC→5V' },
          ],
          [
            { color: '#ff8a65', text: 'OLED VCC→5V' },
            { color: '#ce93d8', text: 'SDA→A4' },
            { color: '#26a69a', text: 'SCL→A5' },
          ],
          [
            { color: '#16a34a', text: 'M1a→D4' },
            { color: '#4ade80', text: 'M1b→D5' },
            { color: '#0284c7', text: 'M2a→D6' },
            { color: '#38bdf8', text: 'M2b→D7' },
          ],
          [
            { color: '#e53935', text: 'Driver VCC→5V' },
            { color: '#546e7a', text: 'GND→GND' },
          ],
        ]}
        circuitSpec={{
          correctConnections: CORRECT_CONNECTIONS,
          requiredComponentIds: COMPONENT_DEFS.map((item) => item.id),
        }}
        componentTerminalMap={{
          'ir-left': [...IR_LEFT_IDS],
          'ir-right': [...IR_RIGHT_IDS],
          oled: [...OLED_IDS],
          'motor-driver': [...DRIVER_IDS],
        }}
        onComplete={onComplete}
        renderScene={({ onStatus, placedComponents }) => (
          <Scene onStatus={onStatus} placedComponents={placedComponents} />
        )}
      />
    </>
  );
}
