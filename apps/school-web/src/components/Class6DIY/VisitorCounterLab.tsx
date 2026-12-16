'use client';

// ════════════════════════════════════════════════════════════════════════
//  Automatic Visitor Counter System — Interactive Wiring Lab
//  IR Sensor + LED + 16x2 LCD I2C display drag-and-drop wiring lab.
//  Circuit:
//    IR VCC   → 5V    |  IR GND    → GND1  |  IR OUT  → D2
//    LED (+)  → D13   |  LED (−)   → GND2
//    LCD VCC  → 5V    |  LCD GND   → GND3  |  LCD SDA → A4  |  LCD SCL → A5
//  (IR VCC and LCD VCC share the same 5V pin — 8 total connections)
// ════════════════════════════════════════════════════════════════════════

import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import WiringLabShell from '@/features/diy/shared/assembly/WiringLabShell';
import { useWiringLabSession, WiringLabStage } from '@/features/diy/shared/assembly';
import { DIY_LAB_SCENE_CAMERA_OFFSET } from '@/lib/diy-lab-viewport';

import { useFrame } from '@react-three/fiber';
import { Html, OrbitControls, Line, PresentationControls } from '@react-three/drei';

import * as THREE from 'three';
import { useDiyGltf } from '@/features/diy/shared/models';

// ── Types ─────────────────────────────────────────────────────────────────

type Vec3 = [number, number, number];

// ── Constants ─────────────────────────────────────────────────────────────

const FLOOR_Y  = -0.14;
const BOARD_W  = 5.2;

const CORRECT_CONNECTIONS: Record<string, string> = {
  'ir-vcc':      '5V',
  'ir-gnd':      'GND1',
  'ir-out':      'D2',
  'led-anode':   'D13',
  'led-cathode': 'GND2',
  'lcd-vcc':     '5V',
  'lcd-gnd':     'GND3',
  'lcd-sda':     'A4',
  'lcd-scl':     'A5',
};

const TOTAL_CONNECTIONS = Object.keys(CORRECT_CONNECTIONS).length;

const TERM_META: Record<string, { label: string; color: string }> = {
  'ir-vcc':      { label: 'IR VCC',   color: '#ff5252' },
  'ir-gnd':      { label: 'IR GND',   color: '#546e7a' },
  'ir-out':      { label: 'IR OUT',   color: '#ab47bc' },
  'led-anode':   { label: 'LED +',    color: '#ffd740' },
  'led-cathode': { label: 'LED −',    color: '#4dd0e1' },
  'lcd-vcc':     { label: 'LCD VCC',  color: '#ff7043' },
  'lcd-gnd':     { label: 'LCD GND',  color: '#78909c' },
  'lcd-sda':     { label: 'LCD SDA',  color: '#66bb6a' },
  'lcd-scl':     { label: 'LCD SCL',  color: '#29b6f6' },
};

const PIN_META: Record<string, { label: string; color: string }> = {
  '5V':  { label: '5V',   color: '#ff5252' },
  GND1:  { label: 'GND',  color: '#546e7a' },
  D2:    { label: 'D2',   color: '#ab47bc' },
  D13:   { label: 'D13',  color: '#ffd740' },
  GND2:  { label: 'GND',  color: '#4dd0e1' },
  GND3:  { label: 'GND',  color: '#78909c' },
  A4:    { label: 'A4',   color: '#66bb6a' },
  A5:    { label: 'A5',   color: '#29b6f6' },
};

const WIRE_COLOR: Record<string, string> = {
  'ir-vcc':      '#ff5252',
  'ir-gnd':      '#546e7a',
  'ir-out':      '#ab47bc',
  'led-anode':   '#ffd740',
  'led-cathode': '#4dd0e1',
  'lcd-vcc':     '#ff7043',
  'lcd-gnd':     '#78909c',
  'lcd-sda':     '#66bb6a',
  'lcd-scl':     '#29b6f6',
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
    GND2: [box.min.x + inset, top, zAt(0.56)],
    D13:  [box.min.x + inset, top, zAt(0.53)],
    D2:   [box.min.x + inset, top, zAt(0.14)],
    // Power header (right side, X-max)
    '5V':  [box.max.x - inset, top, zAt(0.41)],
    GND1:  [box.max.x - inset, top - 0.2, zAt(0.37)],
    GND3:  [box.max.x - inset, top, zAt(0.33)],
    // Analog header (right side, X-max, lower Z)
    A4:    [box.max.x - inset, top, zAt(0.10)],
    A5:    [box.max.x - inset, top, zAt(0.07)],
  };
}

// ── IR Sensor ─────────────────────────────────────────────────────────────

function useIRSensor(target = 1.8) {
  const { scene } = useDiyGltf('/models/common/IR sensor.glb');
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

// IR sensor pins are at the back edge, facing toward Arduino
function computeIRTerminals(localBox: THREE.Box3, position: Vec3): Record<string, Vec3> {
  const size = localBox.getSize(new THREE.Vector3());
  // Pins at the back edge of sensor, facing left toward Arduino
  const pinX = position[0] - size.x * 0.52; // back edge where pins are
  const pinY = position[1] + size.y * 1.05; // slight height adjustment
  const spread = 0.06; // tight spacing for 3 pins in a row
  return {
    'ir-gnd': [pinX - 0.08, pinY, position[2] - spread] as Vec3,
    'ir-vcc': [pinX - 0.08, pinY, position[2]]          as Vec3,
    'ir-out': [pinX - 0.08, pinY, position[2] + spread] as Vec3,
  };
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

// LCD I2C has 4 pins on the left face (-X side) stacked vertically: GND, VCC, SDA, SCL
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

// ── LED ───────────────────────────────────────────────────────────────────

function useScaledGLTF(url: string, targetSize: number) {
  const { scene } = useDiyGltf(url);
  return useMemo(() => {
    const clone = scene.clone(true);
    const box = new THREE.Box3().setFromObject(clone);
    const size = box.getSize(new THREE.Vector3());
    clone.scale.setScalar(targetSize / Math.max(size.x, size.y, size.z));
    const box2 = new THREE.Box3().setFromObject(clone);
    const center = box2.getCenter(new THREE.Vector3());
    clone.position.sub(center);
    clone.position.y += box2.getSize(new THREE.Vector3()).y / 2;
    clone.traverse((c) => {
      const m = c as THREE.Mesh;
      if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; }
    });
    return clone;
  }, [scene, targetSize]);
}

function LEDModel({ position, lit = false }: { position: Vec3; lit?: boolean }) {
  const obj = useScaledGLTF('/models/common/led.glb', 0.7);
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    ref.current.traverse((c) => {
      const m = c as THREE.Mesh;
      if (m.isMesh) {
        const mat = m.material as THREE.MeshStandardMaterial;
        if (mat?.emissive) {
          mat.emissive = new THREE.Color(lit ? '#ffd740' : '#888888');
          mat.emissiveIntensity = lit ? 1.4 + Math.sin(clock.getElapsedTime() * 4) * 0.4 : 0.15;
        }
      }
    });
  });
  return (
    <group ref={ref} position={position}>
      <primitive object={obj} />
      <pointLight color="#ffd740" intensity={lit ? 2.5 : 0} distance={4} decay={2} />
    </group>
  );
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
      <Line points={[[0, 0, 0], [off[0] * 0.3, off[1] * 0.6, off[2]], off]} color={bg} lineWidth={1.5} dashed dashSize={0.09} gapSize={0.07} transparent opacity={0.85} />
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
  const ir     = useIRSensor(1.8);
  const lcd    = useLCD(4.5);

  const irPlaced    = placedComponents.has('ir');
  const ledPlaced   = placedComponents.has('led');
  const lcdPlaced   = placedComponents.has('lcd');

  // Layout from circuit diagram image:
  // IR sensor: between Arduino and LCD, slightly above board top
  // LCD: to the right of the Arduino
  // LED: top-left above Arduino
  const midZ   = (board.box.min.z + board.box.max.z) * 0.5;
  const irPos:  Vec3 = [board.box.max.x + 3.2, FLOOR_Y + 0.9, midZ - 1.2];
  const lcdPos: Vec3 = [board.box.max.x + 5.0, FLOOR_Y + 0.9, midZ + 2.8];
  const ledPos: Vec3 = [board.box.min.x - 2.8, FLOOR_Y + 1.4, midZ];

  const terms = useMemo<Record<string, Vec3>>(() => ({
    ...(irPlaced  ? computeIRTerminals(ir.localBox, irPos)   : {}),
    ...(lcdPlaced ? computeLCDTerminals(lcd.localBox, lcdPos) : {}),
    ...(ledPlaced ? {
      'led-anode':   [ledPos[0] - 0.12, board.top, ledPos[2]] as Vec3,
      'led-cathode': [ledPos[0] + 0.12, board.top, ledPos[2]] as Vec3,
    } : {}),
  }),
  // eslint-disable-next-line react-hooks/exhaustive-deps
  [ir.localBox, lcd.localBox, irPos[0], irPos[2], lcdPos[0], lcdPos[2], ledPos[0], ledPos[2], irPlaced, lcdPlaced, ledPlaced, board.top]);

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

  const selPinForSelected = selected ? CORRECT_CONNECTIONS[selected] : null;
  const usedPins = new Set(Object.values(connections));

  const visiblePinIds = new Set([
    ...(irPlaced  ? ['5V', 'GND1', 'D2']       : []),
    ...(ledPlaced ? ['D13', 'GND2']             : []),
    ...(lcdPlaced ? ['5V', 'GND3', 'A4', 'A5'] : []),
  ]);

  return (
    <group>
      <Stage />
      <primitive object={board.object} />

      {/* IR Sensor — rotated 180° so pins face Arduino (left) */}
      {irPlaced && (
        <group position={irPos} rotation={[0, Math.PI, 0]}>
          <primitive object={ir.object} />
        </group>
      )}

      {/* LCD — to the right of Arduino */}
      {lcdPlaced && (
        <group position={lcdPos}>
          <primitive object={lcd.object} />
        </group>
      )}

      {/* LED — top-left above Arduino */}
      {ledPlaced && (
        <Suspense fallback={null}>
          <LEDModel position={[ledPos[0], ledPos[1], ledPos[2]]} lit={allWired} />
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
          labelOffset={
            k === 'ir-vcc'      ? [-0.6, 1.4, 0] as Vec3 :
            k === 'ir-gnd'      ? [-0.6, 0.9, 0] as Vec3 :
            k === 'ir-out'      ? [-0.6, 0.4, 0] as Vec3 :
            k === 'lcd-vcc'     ? [-0.8, 1.4, 0] as Vec3 :
            k === 'lcd-gnd'     ? [-0.8, 0.9, 0] as Vec3 :
            k === 'lcd-sda'     ? [-0.8, 0.4, 0] as Vec3 :
            k === 'lcd-scl'     ? [-0.8, -0.1, 0] as Vec3 :
            undefined
          }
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
useDiyGltf.preload('/models/common/IR sensor.glb');
useDiyGltf.preload('/models/common/16x2 LCD display.glb');
useDiyGltf.preload('/models/common/led.glb');

// ── Component definitions ─────────────────────────────────────────────────

const COMPONENT_DEFS = [
  { id: 'ir',  label: 'IR Sensor',      modelUrl: '/models/common/IR sensor.glb' },
  { id: 'led', label: 'LED',            modelUrl: '/models/common/led.glb' },
  { id: 'lcd', label: '16x2 LCD I2C',  modelUrl: '/models/common/16x2 LCD display.glb' },
];

const VISITOR_CIRCUIT_LEGEND = [
  { label: 'IR VCC → 5V', color: '#ff5252' },
  { label: 'IR GND → GND', color: '#546e7a' },
  { label: 'IR OUT → D2', color: '#ab47bc' },
  { label: 'LED+ → D13', color: '#ffd740' },
  { label: 'LCD SDA → A4', color: '#4dd0e1' },
];

// ── Public component ──────────────────────────────────────────────────────

export interface VisitorCounterLabProps { onComplete?: () => void; }

export default function VisitorCounterLab({ onComplete }: VisitorCounterLabProps) {
  return (
    <WiringLabShell
      sessionKey="class6-visitor-counter"
      componentDefs={COMPONENT_DEFS}
      totalConnections={TOTAL_CONNECTIONS}
      completeToken={`${TOTAL_CONNECTIONS}/${TOTAL_CONNECTIONS}`}
      circuitLegend={VISITOR_CIRCUIT_LEGEND}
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
