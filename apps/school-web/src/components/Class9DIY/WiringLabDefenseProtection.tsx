'use client';

/** Class 9 — Laser Protection System: Laser + LDR + OLED + LED + Buzzer */

import '@/features/diy/class-9/projects/defense-protection-system/defenseModelRouting';
import { useMemo } from 'react';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { preloadAssemblyGltf, useAssemblyGltf } from '@/features/diy/shared/assembly/three/assemblyGltf';
import WiringLabShell, {
  BOARD_W,
  FLOOR_Y,
  LASER_DIODE_MODEL_URL,
  LED_MODEL_URL,
  LedModelSuspense,
  OLED_MODEL_URL,
  WiringLabStage,
  WiringPinMarker,
  WiringTerminal,
  WiringWire,
  computeArduinoPinLabelOffsets,
  computeBuzzerTerminalsSideMount,
  computeLaserTerminals,
  computeOLEDLabelOffsets,
  computeOLEDTerminals,
  computePins,
  useArduinoGeom,
  useBuzzer,
  useLaserDiodeSensor,
  useOLED,
  usePinWiringHandlers,
  type Vec3,
} from '@/features/diy/shared/assembly';

const BUZZER_MODEL_URL = '/models/common/Buzzer.glb';
const LDR_MODEL_URL = '/models/common/LDR sensor.glb';
const TOTAL = 14;

const CORRECT_CONNECTIONS: Record<string, string> = {
  'laser-vcc': '5V',
  'laser-gnd': 'GND1',
  'laser-sig': 'D2',
  'oled-vcc': '5V2',
  'oled-gnd': 'GND2',
  'oled-sda': 'A4',
  'oled-scl': 'A5',
  'led-anode': 'D7',
  'led-cathode': 'GND3',
  'buzz-pos': 'D8',
  'buzz-neg': 'GND4',
  'ldr-do': 'D9',
  'ldr-vcc': '5V3',
  'ldr-gnd': 'GND5',
};

const TERM_META: Record<string, { label: string; color: string }> = {
  'laser-vcc': { label: 'Laser VCC', color: '#ff5252' },
  'laser-gnd': { label: 'Laser GND', color: '#90a4ae' },
  'laser-sig': { label: 'Laser Signal', color: '#ff1744' },
  'oled-vcc': { label: 'OLED VCC', color: '#e53935' },
  'oled-gnd': { label: 'OLED GND', color: '#78909c' },
  'oled-sda': { label: 'OLED SDA', color: '#ce93d8' },
  'oled-scl': { label: 'OLED SCL', color: '#80cbc4' },
  'led-anode': { label: 'LED Long+', color: '#ffd740' },
  'led-cathode': { label: 'LED Short−', color: '#90a4ae' },
  'buzz-pos': { label: 'Buzzer +', color: '#ff7043' },
  'buzz-neg': { label: 'Buzzer −', color: '#78909c' },
  'ldr-do': { label: 'LDR DO', color: '#c6ff00' },
  'ldr-vcc': { label: 'LDR VCC', color: '#ff5252' },
  'ldr-gnd': { label: 'LDR GND', color: '#90a4ae' },
};

const PIN_META: Record<string, { label: string; color: string }> = {
  '5V': { label: '5V', color: '#ff5252' },
  GND1: { label: 'GND', color: '#90a4ae' },
  D2: { label: 'D2', color: '#ff1744' },
  '5V2': { label: '5V', color: '#e53935' },
  GND2: { label: 'GND', color: '#78909c' },
  A4: { label: 'A4', color: '#ce93d8' },
  A5: { label: 'A5', color: '#80cbc4' },
  D7: { label: 'D7', color: '#ffd740' },
  GND3: { label: 'GND', color: '#90a4ae' },
  D8: { label: 'D8', color: '#ff7043' },
  GND4: { label: 'GND', color: '#78909c' },
  D9: { label: 'D9', color: '#c6ff00' },
  '5V3': { label: '5V', color: '#ff5252' },
  GND5: { label: 'GND', color: '#90a4ae' },
};

const WIRE_COLOR: Record<string, string> = {
  'laser-vcc': '#e53935',
  'laser-gnd': '#546e7a',
  'laser-sig': '#ff1744',
  'oled-vcc': '#e53935',
  'oled-gnd': '#546e7a',
  'oled-sda': '#ce93d8',
  'oled-scl': '#26a69a',
  'led-anode': '#fdd835',
  'led-cathode': '#546e7a',
  'buzz-pos': '#ff7043',
  'buzz-neg': '#546e7a',
  'ldr-do': '#c6ff00',
  'ldr-vcc': '#e53935',
  'ldr-gnd': '#546e7a',
};

const PIN_LAYOUT = {
  '5V': { side: 'right' as const, z: 0.46 },
  GND1: { side: 'right' as const, z: 0.4 },
  '5V2': { side: 'right' as const, z: 0.5 },
  GND2: { side: 'right' as const, z: 0.34 },
  GND3: { side: 'left' as const, z: 0.16 },
  GND4: { side: 'left' as const, z: 0.08 },
  '5V3': { side: 'right' as const, z: 0.56 },
  GND5: { side: 'right' as const, z: 0.28 },
  A4: { side: 'right' as const, z: 0.12 },
  A5: { side: 'right' as const, z: 0.08 },
  D2: { side: 'left' as const, z: 0.48 },
  D7: { side: 'left' as const, z: 0.38 },
  D8: { side: 'left' as const, z: 0.32 },
  D9: { side: 'left' as const, z: 0.24 },
};

function nearArduinoSlots(
  boardBox: { min: { x: number; z: number }; max: { x: number; z: number } },
  floorY: number,
) {
  const zAt = (f: number) => boardBox.min.z + (boardBox.max.z - boardBox.min.z) * f;
  const rightX = boardBox.max.x + 1.7;
  const leftX = boardBox.min.x - 1.7;
  return {
    laser: [leftX, floorY, zAt(0.62)] as Vec3,
    ldr: [rightX + 0.15, floorY, zAt(0.58)] as Vec3,
    oled: [rightX, floorY, zAt(0.12)] as Vec3,
    led: [leftX, floorY, zAt(0.28)] as Vec3,
    buzzer: [leftX - 0.15, floorY, zAt(0.02)] as Vec3,
  };
}

function useLdrSensor(target = 1.05) {
  const { scene } = useAssemblyGltf(LDR_MODEL_URL);
  return useMemo(() => {
    const clone = scene.clone(true);
    clone.rotation.x = Math.PI / 2;
    clone.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(clone);
    const size = box.getSize(new THREE.Vector3());
    clone.scale.setScalar(target / Math.max(size.x, size.y, size.z, 0.001));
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
    return { object: clone, localBox: new THREE.Box3().setFromObject(clone) };
  }, [scene, target]);
}

function computeLdrTerminals(localBox: THREE.Box3, position: Vec3): Record<string, Vec3> {
  const pinX = position[0] + localBox.min.x - 0.06;
  const pinY = position[1] + Math.max(localBox.max.y * 0.45, 0.2);
  const centerZ = position[2] + (localBox.min.z + localBox.max.z) / 2;
  const step = Math.max(0.14, (localBox.max.z - localBox.min.z) * 0.28);
  return {
    'ldr-vcc': [pinX, pinY, centerZ - step],
    'ldr-gnd': [pinX, pinY, centerZ],
    'ldr-do': [pinX, pinY, centerZ + step],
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
  const laser = useLaserDiodeSensor(1.15);
  const ldr = useLdrSensor(1.05);
  const oled = useOLED(1.6);
  const buzzer = useBuzzer(1.15);
  const slots = nearArduinoSlots(board.box, FLOOR_Y);

  const laserPlaced = placedComponents.has('laser');
  const ldrPlaced = placedComponents.has('ldr');
  const oledPlaced = placedComponents.has('oled');
  const ledPlaced = placedComponents.has('led');
  const buzzerPlaced = placedComponents.has('buzzer');

  const terms = useMemo<Record<string, Vec3>>(
    () => ({
      ...(laserPlaced ? computeLaserTerminals(laser.localBox, slots.laser) : {}),
      ...(ldrPlaced ? computeLdrTerminals(ldr.localBox, slots.ldr) : {}),
      ...(oledPlaced ? computeOLEDTerminals(oled.localBox, slots.oled, oled.pinPositions) : {}),
      ...(ledPlaced
        ? {
            'led-anode': [slots.led[0] - 0.14, FLOOR_Y + 0.45, slots.led[2]] as Vec3,
            'led-cathode': [slots.led[0] + 0.14, FLOOR_Y + 0.45, slots.led[2]] as Vec3,
          }
        : {}),
      ...(buzzerPlaced ? computeBuzzerTerminalsSideMount(buzzer.localBox, slots.buzzer) : {}),
    }),
    [laserPlaced, ldrPlaced, oledPlaced, ledPlaced, buzzerPlaced, laser.localBox, ldr.localBox, oled.localBox, oled.pinPositions, buzzer.localBox, slots],
  );

  const TERM_LABEL_OFFSET: Record<string, Vec3> = {
    'laser-vcc': [0.42, 0.62, 0],
    'laser-gnd': [0.42, 0.36, 0],
    'laser-sig': [0.42, 0.1, 0],
    'ldr-vcc': [0.55, 0.72, 0],
    'ldr-gnd': [0.55, 0.42, 0],
    'ldr-do': [0.55, 0.12, 0],
    ...computeOLEDLabelOffsets(),
    'led-anode': [-0.55, 0.95, 0],
    'led-cathode': [0.55, 0.55, 0],
    'buzz-pos': [0.7, 0.7, 0],
    'buzz-neg': [0.7, 0.35, 0],
  };

  const { handlePin, handleTerminal, selected, connections, usedPins, doneCount } = usePinWiringHandlers(
    {
      correctConnections: CORRECT_CONNECTIONS,
      termMeta: TERM_META,
      pinMeta: PIN_META,
      totalConnections: TOTAL,
    },
    onStatus,
  );

  const visiblePinIds = new Set([
    ...(laserPlaced ? ['5V', 'GND1', 'D2'] : []),
    ...(ldrPlaced ? ['5V3', 'GND5', 'D9'] : []),
    ...(oledPlaced ? ['5V2', 'GND2', 'A4', 'A5'] : []),
    ...(ledPlaced ? ['D7', 'GND3'] : []),
    ...(buzzerPlaced ? ['D8', 'GND4'] : []),
  ]);
  const pinLabelOffsets = useMemo(
    () => computeArduinoPinLabelOffsets(pins, visiblePinIds),
    [pins, Array.from(visiblePinIds).sort().join(',')],
  );

  return (
    <group>
      <WiringLabStage cellColor="#1a1420" sectionColor="#2a2033" ambientIntensity={1.1} />
      <primitive object={board.object} />
      {laserPlaced && (
        <group position={slots.laser}>
          <primitive object={laser.object} />
        </group>
      )}
      {ldrPlaced && (
        <group position={slots.ldr}>
          <primitive object={ldr.object} />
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
  { id: 'laser', label: 'Laser Diode Sensor', modelUrl: LASER_DIODE_MODEL_URL },
  { id: 'ldr', label: 'LDR Sensor', modelUrl: LDR_MODEL_URL },
  { id: 'oled', label: 'OLED Display', modelUrl: OLED_MODEL_URL },
  { id: 'led', label: 'LED', modelUrl: LED_MODEL_URL },
  { id: 'buzzer', label: 'Buzzer', modelUrl: BUZZER_MODEL_URL },
];

useGLTF.preload('/models/common/arduino-uno.glb', true, true);
useGLTF.preload(OLED_MODEL_URL, true, true);
useGLTF.preload(LED_MODEL_URL, true, true);
useGLTF.preload(BUZZER_MODEL_URL, true, true);
preloadAssemblyGltf(LDR_MODEL_URL);

export default function WiringLabDefenseProtection({ onComplete }: { onComplete?: () => void }) {
  return (
    <WiringLabShell
      sessionKey="class9-defense-protection"
      componentDefs={COMPONENT_DEFS}
      totalConnections={TOTAL}
      completeToken={`${TOTAL}/${TOTAL}`}
      circuitLegendLines={[
        [
          { color: '#ff1744', text: 'Laser→5V/GND/D2' },
          { color: '#c6ff00', text: 'LDR→5V/GND/D9' },
          { color: '#ce93d8', text: 'OLED→A4/A5' },
        ],
        [
          { color: '#ffd740', text: 'LED→D7' },
          { color: '#ff7043', text: 'Buzzer→D8' },
        ],
      ]}
      circuitSpec={{
        correctConnections: CORRECT_CONNECTIONS,
        requiredComponentIds: COMPONENT_DEFS.map((c) => c.id),
      }}
      componentTerminalMap={{
        laser: ['laser-vcc', 'laser-gnd', 'laser-sig'],
        ldr: ['ldr-vcc', 'ldr-gnd', 'ldr-do'],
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
