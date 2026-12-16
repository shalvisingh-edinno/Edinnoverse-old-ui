'use client';

// ════════════════════════════════════════════════════════════════════════
//  Patient Room Temperature Monitoring System — Interactive Wiring Lab
//  DHT11 Sensor + 16x2 LCD I2C + Buzzer drag-and-drop wiring lab.
//  Circuit:
//    DHT11 VCC  → 5V    |  DHT11 GND  → GND1  |  DHT11 DATA → D2
//    LCD VCC    → 5V    |  LCD GND    → GND2  |  LCD SDA → A4  |  LCD SCL → A5
//    Buzzer +   → D8    |  Buzzer −   → GND3
// ════════════════════════════════════════════════════════════════════════

import { Suspense, useMemo, useRef } from 'react';
import WiringLabShell from '@/features/diy/shared/assembly/WiringLabShell';
import { useWiringLabSession, WiringLabStage } from '@/features/diy/shared/assembly';

import { useFrame } from '@react-three/fiber';
import { Html, Line } from '@react-three/drei';

import * as THREE from 'three';
import { useDiyGltf } from '@/features/diy/shared/models';

// ── Types ─────────────────────────────────────────────────────────────────

type Vec3 = [number, number, number];

// ── Constants ─────────────────────────────────────────────────────────────

const FLOOR_Y = -0.14;
const BOARD_W = 5.2;
const TOTAL_CONNECTIONS = 9;

const CORRECT_CONNECTIONS: Record<string, string> = {
  'dht-vcc':  '5V',
  'dht-gnd':  'GND1',
  'dht-data': 'D2',
  'lcd-vcc':  '5V',
  'lcd-gnd':  'GND2',
  'lcd-sda':  'A4',
  'lcd-scl':  'A5',
  'buzz-pos': 'D8',
  'buzz-neg': 'GND3',
};

const TERM_META: Record<string, { label: string; color: string }> = {
  'dht-vcc':  { label: 'DHT VCC',  color: '#ff5252' },
  'dht-gnd':  { label: 'DHT GND',  color: '#546e7a' },
  'dht-data': { label: 'DHT DATA', color: '#29b6f6' },
  'lcd-vcc':  { label: 'LCD VCC',  color: '#ff7043' },
  'lcd-gnd':  { label: 'LCD GND',  color: '#78909c' },
  'lcd-sda':  { label: 'LCD SDA',  color: '#66bb6a' },
  'lcd-scl':  { label: 'LCD SCL',  color: '#26c6da' },
  'buzz-pos': { label: 'Buzzer +', color: '#f9a825' },
  'buzz-neg': { label: 'Buzzer −', color: '#aed581' },
};

const PIN_META: Record<string, { label: string; color: string }> = {
  '5V':  { label: '5V',  color: '#ff5252' },
  GND1:  { label: 'GND', color: '#546e7a' },
  D2:    { label: 'D2',  color: '#29b6f6' },
  GND2:  { label: 'GND', color: '#78909c' },
  A4:    { label: 'A4',  color: '#66bb6a' },
  A5:    { label: 'A5',  color: '#26c6da' },
  D8:    { label: 'D8',  color: '#f9a825' },
  GND3:  { label: 'GND', color: '#aed581' },
};

const WIRE_COLOR: Record<string, string> = {
  'dht-vcc':  '#ff5252',
  'dht-gnd':  '#546e7a',
  'dht-data': '#29b6f6',
  'lcd-vcc':  '#ff7043',
  'lcd-gnd':  '#78909c',
  'lcd-sda':  '#66bb6a',
  'lcd-scl':  '#26c6da',
  'buzz-pos': '#f9a825',
  'buzz-neg': '#aed581',
};

// Per-terminal label offsets to prevent overlap
const TERM_LABEL_OFFSET: Record<string, Vec3> = {
  'dht-vcc':  [-1.4,  0.4, 0],
  'dht-gnd':  [-1.4, -0.2, 0],
  'dht-data': [-1.4, -0.8, 0],
  'lcd-vcc':  [-0.8, 1.4, 0],
  'lcd-gnd':  [-0.8, 0.9, 0],
  'lcd-sda':  [-0.8, 0.4, 0],
  'lcd-scl':  [-0.8, -0.1, 0],
  'buzz-pos': [0, 0.6, -0.8],
  'buzz-neg': [0, -0.1, -0.8],
};

// ── Arduino board ─────────────────────────────────────────────────────────

interface BoardGeom { object: THREE.Object3D; box: THREE.Box3; top: number; }

function useArduinoGeom(targetWidth: number): BoardGeom {
  const { scene } = useDiyGltf('/models/common/arduino-uno.glb');
  return useMemo(() => {
    const clone = scene.clone(true);
    const box = new THREE.Box3().setFromObject(clone);
    clone.scale.setScalar(targetWidth / (box.max.x - box.min.x));
    const box2 = new THREE.Box3().setFromObject(clone);
    clone.position.x -= (box2.max.x + box2.min.x) / 2;
    clone.position.z -= (box2.max.z + box2.min.z) / 2;
    clone.position.y -= box2.min.y;
    clone.traverse((c) => {
      const m = c as THREE.Mesh;
      if (!m.isMesh) return;
      m.castShadow = true; m.receiveShadow = true;
      // Keep original GLB materials - no override
    });
    clone.updateMatrixWorld(true);
    const finalBox = new THREE.Box3().setFromObject(clone);
    return { object: clone, box: finalBox, top: finalBox.max.y };
  }, [scene, targetWidth]);
}

function computePins(box: THREE.Box3, top: number): Record<string, Vec3> {
  const inset = 0.18;
  const zAt = (f: number) => box.min.z + (box.max.z - box.min.z) * f;
  return {
    // Digital header (left side, X-min)
    D8:   [box.min.x + inset, top, zAt(0.35)],
    D2:   [box.min.x + inset, top, zAt(0.13)],
    GND3: [box.min.x + inset, top, zAt(0.55)],

    // Power + analog header (right side, X-max)
    '5V': [box.max.x - inset, top, zAt(0.42)],
    GND1: [box.max.x - inset, top, zAt(0.38)],
    GND2: [box.max.x - inset, top, zAt(0.35)],
    A4:   [box.max.x - inset, top, zAt(0.11)],
    A5:   [box.max.x - inset, top, zAt(0.07)],
  };
}

// ── DHT11 Sensor ──────────────────────────────────────────────────────────

function useDHT(target = 2.0) {
  const { scene } = useDiyGltf('/models/common/DHT  Sensor.glb');
  return useMemo(() => {
    const clone = scene.clone(true);
    const box = new THREE.Box3().setFromObject(clone);
    const size = box.getSize(new THREE.Vector3());
    clone.scale.setScalar(target / Math.max(size.x, size.y, size.z));
    const b2 = new THREE.Box3().setFromObject(clone);
    const c2 = b2.getCenter(new THREE.Vector3());
    clone.position.sub(c2);
    clone.position.y += b2.getSize(new THREE.Vector3()).y / 2;
    clone.traverse((m) => {
      const mm = m as THREE.Mesh;
      if (mm.isMesh) { mm.castShadow = true; mm.receiveShadow = true; }
    });
    const localBox = new THREE.Box3().setFromObject(clone);
    return { object: clone, localBox };
  }, [scene, target]);
}

// DHT11 pins are at the back edge, facing toward Arduino
function computeDHTTerminals(localBox: THREE.Box3, position: Vec3): Record<string, Vec3> {
  const size = localBox.getSize(new THREE.Vector3());
  // Pins at the back edge of sensor, facing left toward Arduino
  const pinX = position[0] - size.x * 1.75; // back edge where pins are
  const pinY = position[1] + size.y * 0.11;  // at pin height
  const spread = 0.17; // tight spacing for 3 pins in a row
  return {
    'dht-vcc':  [pinX - 0.05, pinY, position[2] - spread] as Vec3,
    'dht-gnd':  [pinX - 0.05, pinY, position[2]]            as Vec3,
    'dht-data': [pinX - 0.05, pinY, position[2] + spread]  as Vec3,
  };
}

// ── Buzzer ────────────────────────────────────────────────────────────────

function useBuzzer(target = 0.9) {
  const { scene } = useDiyGltf('/models/common/Buzzer.glb');
  return useMemo(() => {
    const clone = scene.clone(true);
    const box = new THREE.Box3().setFromObject(clone);
    const size = box.getSize(new THREE.Vector3());
    clone.scale.setScalar(target / Math.max(size.x, size.y, size.z));
    const b2 = new THREE.Box3().setFromObject(clone);
    const c2 = b2.getCenter(new THREE.Vector3());
    clone.position.sub(c2);
    clone.position.y += b2.getSize(new THREE.Vector3()).y / 2;
    clone.traverse((m) => {
      const mm = m as THREE.Mesh;
      if (mm.isMesh) { mm.castShadow = true; mm.receiveShadow = true; }
    });
    const localBox = new THREE.Box3().setFromObject(clone);
    return { object: clone, localBox };
  }, [scene, target]);
}

function computeBuzzerTerminals(
  localBox: THREE.Box3,
  position: Vec3,
): Record<string, Vec3> {
  const size = localBox.getSize(new THREE.Vector3());
  // Buzzer pins at bottom, facing toward Arduino
  const pinY   = position[1] + size.y * 0.8;
  const pinZ   = position[2];
  const pinX   = position[0] + size.x * 0.54; // right edge facing Arduino
  const spread = size.z * 0.15;
  return {
    'buzz-pos': [pinX + 0.05, pinY, pinZ - spread] as Vec3,
    'buzz-neg': [pinX + 0.05, pinY, pinZ + spread] as Vec3,
  };
}

function BuzzerModel({ buzzer, position, active = false }: { buzzer: { object: THREE.Object3D; localBox: THREE.Box3 }; position: Vec3; active?: boolean }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!ref.current || !active) return;
    ref.current.position.y = position[1] + Math.sin(clock.getElapsedTime() * 18) * 0.012;
  });
  return (
    <group ref={ref} position={position}>
      <primitive object={buzzer.object} />
      <pointLight color="#f9a825" intensity={active ? 1.5 : 0} distance={2.5} decay={2} />
    </group>
  );
}

// ── LCD Display ───────────────────────────────────────────────────────────

function useLCD(target = 4.5) {
  const { scene } = useDiyGltf('/models/common/16x2 LCD display.glb');
  return useMemo(() => {
    const clone = scene.clone(true);
    const box = new THREE.Box3().setFromObject(clone);
    const size = box.getSize(new THREE.Vector3());
    clone.scale.setScalar(target / Math.max(size.x, size.y, size.z));
    const b2 = new THREE.Box3().setFromObject(clone);
    const c2 = b2.getCenter(new THREE.Vector3());
    clone.position.sub(c2);
    clone.position.y += b2.getSize(new THREE.Vector3()).y / 2;
    clone.traverse((m) => {
      const mm = m as THREE.Mesh;
      if (mm.isMesh) { mm.castShadow = true; mm.receiveShadow = true; }
    });
    const localBox = new THREE.Box3().setFromObject(clone);
    return { object: clone, localBox };
  }, [scene, target]);
}

// LCD I2C has 4 pins on the left face (-X side): GND, VCC, SDA, SCL
function computeLCDTerminals(localBox: THREE.Box3, position: Vec3): Record<string, Vec3> {
  const size = localBox.getSize(new THREE.Vector3());
  const pinX = position[0] + localBox.min.x - 0.08;
  const pinMidY = position[1] + localBox.min.y + size.y * 0.55;
  const spread = size.y * 0.1;
  return {
    'lcd-gnd': [pinX, pinMidY + spread * 1.5, position[2]] as Vec3,
    'lcd-vcc': [pinX, pinMidY + spread * 0.5, position[2]] as Vec3,
    'lcd-sda': [pinX, pinMidY - spread * 0.5, position[2]] as Vec3,
    'lcd-scl': [pinX, pinMidY - spread * 1.5, position[2]] as Vec3,
  };
}

// ── Wire ──────────────────────────────────────────────────────────────────

function Wire({ from, to, color, sag = 0.5 }: { from: Vec3; to: Vec3; color: string; sag?: number }) {
  const mid: Vec3 = [(from[0] + to[0]) / 2, Math.max(from[1], to[1]) + sag, (from[2] + to[2]) / 2];
  const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(...from), new THREE.Vector3(...mid), new THREE.Vector3(...to));
  return <Line points={curve.getPoints(32)} color={color} lineWidth={3} />;
}

// ── Terminal ──────────────────────────────────────────────────────────────

function Terminal({ position, label, color, active, connected, labelOffset, onClick }: {
  position: Vec3; label: string; color: string;
  active?: boolean; connected?: boolean; labelOffset?: Vec3; onClick?: () => void;
}) {
  const ref = useRef<THREE.Mesh>(null);
  
  const bg = connected ? '#4caf50' : color;
  const off: Vec3 = labelOffset ?? [0, 0.4, 0];
  return (
    <group position={position}>
      <mesh ref={ref}>
        <sphereGeometry args={[active ? 0.038 : 0.025, 16, 16]} />
        <meshStandardMaterial color={bg} emissive={bg} emissiveIntensity={active ? 1.4 : 0.6} toneMapped={false} />
      </mesh>
      <Line points={[[0, 0, 0], off]} color={bg} lineWidth={1.5} dashed dashSize={0.09} gapSize={0.07} transparent opacity={0.85} />
      <Html center distanceFactor={6} position={off} zIndexRange={[20, 40]}>
        <button onClick={(e) => { e.stopPropagation(); onClick?.(); }} style={{
          background: active ? color : connected ? '#1b5e20' : 'rgba(0,0,0,0.82)',
          border: `2px solid ${bg}`, color: active ? '#000' : '#fff',
          padding: '4px 10px', borderRadius: '8px', fontSize: '12px', fontWeight: 800,
          whiteSpace: 'nowrap', cursor: onClick ? 'pointer' : 'default', pointerEvents: 'auto',
          boxShadow: active ? `0 0 14px ${color}` : 'none',
        }}>
          {connected ? '✓ ' : ''}{label}
        </button>
      </Html>
    </group>
  );
}

// ── PinMarker ─────────────────────────────────────────────────────────────

function PinMarker({ position, label, color, active, dim, connected, onClick }: {
  position: Vec3; label: string; color: string;
  active?: boolean; dim?: boolean; connected?: boolean; onClick?: () => void;
}) {
  const ref = useRef<THREE.Mesh>(null);
  
  const bg = connected ? '#4caf50' : color;
  return (
    <group position={position}>
      <mesh ref={ref}>
        <cylinderGeometry args={[active ? 0.07 : 0.05, active ? 0.07 : 0.05, 0.04, 16]} />
        <meshStandardMaterial color={bg} emissive={bg}
          emissiveIntensity={active ? 1.6 : dim ? 0.12 : 0.6}
          toneMapped={false} transparent opacity={dim ? 0.4 : 1} />
      </mesh>
      <Html center distanceFactor={6} position={[0, 0.34, 0]} zIndexRange={[20, 40]}>
        <button onClick={(e) => { e.stopPropagation(); onClick?.(); }} style={{
          background: active ? color : connected ? '#1b5e20' : 'rgba(0,0,0,0.82)',
          border: `1.5px solid ${bg}`, color: active ? '#000' : '#fff',
          padding: '2px 6px', borderRadius: '5px', fontSize: '9px', fontWeight: 700,
          whiteSpace: 'nowrap', cursor: onClick ? 'pointer' : 'default',
          pointerEvents: onClick ? 'auto' : 'none', opacity: dim ? 0.45 : 1,
          boxShadow: active ? `0 0 14px ${color}` : 'none',
        }}>
          {connected ? '✓ ' : ''}{label}
        </button>
      </Html>
    </group>
  );
}

// ── Stage ─────────────────────────────────────────────────────────────────

function Stage() {
  return <WiringLabStage />;
}

// ── Scene ─────────────────────────────────────────────────────────────────

function Scene({ onStatus, placedComponents }: {
  onStatus: (msg: string, ok: boolean) => void;
  placedComponents: Set<string>;
}) {
  const board  = useArduinoGeom(BOARD_W);
  const pins   = useMemo(() => computePins(board.box, board.top), [board]);
  const dht    = useDHT(2.0);
  const lcd    = useLCD(4.5);
  const buzzer = useBuzzer(0.9);

  const dhtPlaced    = placedComponents.has('dht');
  const lcdPlaced    = placedComponents.has('lcd');
  const buzzerPlaced = placedComponents.has('buzzer');

  // Layout:
  // DHT11  → right of Arduino, pins face left toward Arduino
  // LCD    → further right / slightly forward (I2C A4/A5)
  // Buzzer → left of Arduino near D8
  const midZ      = (board.box.min.z + board.box.max.z) * 0.5;
  const dhtPos:    Vec3 = [board.box.max.x + 4.0, FLOOR_Y + 0.9, midZ - 0.4];
  const lcdPos:    Vec3 = [board.box.max.x + 5.0, FLOOR_Y + 0.9, midZ + 2.4];
  const buzzerPos: Vec3 = [board.box.min.x - 1.8, FLOOR_Y + 1.2, midZ + 0.4];

  const buzzerTerms = useMemo(() =>
    buzzerPlaced ? computeBuzzerTerminals(buzzer.localBox, buzzerPos) : {},
    [buzzer.localBox, buzzerPos, buzzerPlaced]
  );

  const terms = useMemo<Record<string, Vec3>>(() => ({
    ...(dhtPlaced ? computeDHTTerminals(dht.localBox, dhtPos) : {}),
    ...(lcdPlaced ? computeLCDTerminals(lcd.localBox, lcdPos) : {}),
    ...buzzerTerms,
  }),
  // eslint-disable-next-line react-hooks/exhaustive-deps
  [dht.localBox, lcd.localBox, dhtPos[0], dhtPos[2], lcdPos[0], lcdPos[2], buzzerTerms, dhtPlaced, lcdPlaced, buzzerPlaced, board.top]);

  const { selected, setSelected, connections, setConnections } = useWiringLabSession();
  const done     = Object.keys(connections).length;
  const allWired = done === TOTAL_CONNECTIONS;

  const handlePin = (pinId: string) => {
    if (!selected) {
      onStatus('Step 1: click a glowing terminal on a component first.', false);
      return;
    }
    if (CORRECT_CONNECTIONS[selected] === pinId) {
      const next = { ...connections, [selected]: pinId };
      setConnections(next);
      onStatus(`✓ ${TERM_META[selected].label} → ${PIN_META[pinId].label} connected! (${Object.keys(next).length}/${TOTAL_CONNECTIONS})`, true);
      setSelected(null);
    } else {
      onStatus(`✗ ${TERM_META[selected].label} does not go to ${PIN_META[pinId].label}. Try the correct pin.`, false);
    }
  };

  const handleTerminal = (termId: string) => {
    if (connections[termId]) {
      onStatus(`${TERM_META[termId].label} is already connected.`, true);
      return;
    }
    setSelected(termId);
    onStatus(`${TERM_META[termId].label} selected — now click the correct Arduino pin on the board.`, true);
  };

  const usedPins = new Set(Object.values(connections));

  const visiblePinIds = new Set([
    ...(dhtPlaced    ? ['5V', 'GND1', 'D2']         : []),
    ...(lcdPlaced    ? ['5V', 'GND2', 'A4', 'A5']   : []),
    ...(buzzerPlaced ? ['D8', 'GND3']               : []),
  ]);

  return (
    <group>
      <Stage />
      <primitive object={board.object} />

      {/* DHT11 — rotated so physical pin header faces left toward Arduino */}
      {dhtPlaced && (
        <group position={dhtPos} rotation={[4.7, Math.PI, 4.7]}>
          <primitive object={dht.object} />
        </group>
      )}

      {/* 16x2 LCD I2C */}
      {lcdPlaced && (
        <group position={lcdPos}>
          <primitive object={lcd.object} />
        </group>
      )}

      {/* Buzzer */}
      {buzzerPlaced && (
        <Suspense fallback={null}>
          <BuzzerModel buzzer={buzzer} position={[buzzerPos[0], buzzerPos[1], buzzerPos[2]]} active={allWired} />
        </Suspense>
      )}

      {/* Arduino pin markers */}
      {Object.entries(pins)
        .filter(([k]) => visiblePinIds.has(k))
        .map(([k, p]) => (
          <PinMarker key={k} position={p}
            label={PIN_META[k].label} color={PIN_META[k].color}
            active={false}
            dim={false}
            connected={usedPins.has(k)}
            onClick={() => handlePin(k)} />
        ))}

      {/* Component terminals */}
      {Object.entries(terms).map(([k, p]) => (
        <Terminal key={k} position={p}
          label={TERM_META[k].label} color={TERM_META[k].color}
          active={selected === k} connected={!!connections[k]}
          labelOffset={TERM_LABEL_OFFSET[k]}
          onClick={() => handleTerminal(k)} />
      ))}

      {/* Wires */}
      {Object.entries(connections).map(([termId, pinId]) => (
        <Wire key={termId} from={terms[termId]} to={pins[pinId]} color={WIRE_COLOR[termId]} />
      ))}
    </group>
  );
}

// ── Preload ───────────────────────────────────────────────────────────────

useDiyGltf.preload('/models/common/arduino-uno.glb');
useDiyGltf.preload('/models/common/DHT  Sensor.glb');
useDiyGltf.preload('/models/common/16x2 LCD display.glb');
useDiyGltf.preload('/models/common/Buzzer.glb');

// ── Component definitions ─────────────────────────────────────────────────

const COMPONENT_DEFS = [
  { id: 'dht',    label: 'DHT11 Sensor',  modelUrl: '/models/common/DHT  Sensor.glb' },
  { id: 'lcd',    label: '16x2 LCD I2C',  modelUrl: '/models/common/16x2 LCD display.glb' },
  { id: 'buzzer', label: 'Buzzer',        modelUrl: '/models/common/Buzzer.glb' },
];

const TEMP_CIRCUIT_LEGEND = [
  { label: 'DHT VCC → 5V', color: '#ff5252' },
  { label: 'DHT GND → GND', color: '#546e7a' },
  { label: 'DHT DATA → D2', color: '#29b6f6' },
  { label: 'LCD VCC → 5V', color: '#ff7043' },
  { label: 'LCD GND → GND', color: '#78909c' },
  { label: 'LCD SDA → A4', color: '#66bb6a' },
  { label: 'LCD SCL → A5', color: '#26c6da' },
  { label: 'Buzzer+ → D8', color: '#f9a825' },
  { label: 'Buzzer− → GND', color: '#aed581' },
];

// ── Public component ──────────────────────────────────────────────────────

export interface TempMonitorLabProps { onComplete?: () => void; }

export default function TempMonitorLab({ onComplete }: TempMonitorLabProps) {
  return (
    <WiringLabShell
      sessionKey="class6-temp-monitor"
      componentDefs={COMPONENT_DEFS}
      totalConnections={TOTAL_CONNECTIONS}
      completeToken={`${TOTAL_CONNECTIONS}/${TOTAL_CONNECTIONS}`}
      circuitLegend={TEMP_CIRCUIT_LEGEND}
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
