'use client';

// ════════════════════════════════════════════════════════════════════════
//  Obstacle Alert System — Interactive Wiring Lab
//  HC-SR04 Ultrasonic + LED + Buzzer drag-and-drop wiring lab.
//  Circuit:
//    HC-SR04 VCC  → 5V    |  HC-SR04 GND  → GND1
//    HC-SR04 Echo → D10   |  HC-SR04 Trig → D9
//    LED (+)      → D7    |  LED (−)      → GND2
//    Buzzer +     → D8    |  Buzzer −     → GND3
// ════════════════════════════════════════════════════════════════════════

import { Suspense, useEffect, useMemo, useRef, useState, useCallback } from 'react';
import WiringLabShell from '@/features/diy/shared/assembly/WiringLabShell';
import { useWiringLabSession, WiringLabStage } from '@/features/diy/shared/assembly';
import {
  buildSnapshotFromSession,
  saveAssemblySnapshot,
} from '@/features/diy/shared/assembly/assemblySnapshot';
import {
  OBSTACLE_ASSEMBLY_SESSION_KEY,
  OBSTACLE_PROJECT_ID,
  OBSTACLE_ROVER_CIRCUIT_LAYOUT,
} from '@/features/diy/class-6/projects/obstacle-alert-system/circuitLayout';

import { Canvas, useFrame } from '@react-three/fiber';
import { Html, OrbitControls, Line, PresentationControls } from '@react-three/drei';

import * as THREE from 'three';
import { useDiyGltf } from '@/features/diy/shared/models';

// ── Types ─────────────────────────────────────────────────────────────────

type Vec3 = [number, number, number];

// ── Constants ─────────────────────────────────────────────────────────────

const FLOOR_Y = -0.14;
const BOARD_W = 5.2;
const TOTAL_CONNECTIONS = 8;

const CORRECT_CONNECTIONS: Record<string, string> = {
  'us-vcc':      '5V',
  'us-gnd':      'GND1',
  'us-echo':     'D10',
  'us-trig':     'D9',
  'led-anode':   'D7',
  'led-cathode': 'GND2',
  'buzz-pos':    'D8',
  'buzz-neg':    'GND3',
};

const TERM_META: Record<string, { label: string; color: string }> = {
  'us-vcc':      { label: 'VCC',    color: '#ffd740' },
  'us-gnd':      { label: 'GND',    color: '#546e7a' },
  'us-echo':     { label: 'Echo',   color: '#1e88e5' },
  'us-trig':     { label: 'Trig',   color: '#ab47bc' },
  'led-anode':   { label: 'LED +',     color: '#ff5252' },
  'led-cathode': { label: 'LED −',     color: '#4dd0e1' },
  'buzz-pos':    { label: 'Buzzer +',  color: '#f9a825' },
  'buzz-neg':    { label: 'Buzzer −',  color: '#aed581' },
};

const PIN_META: Record<string, { label: string; color: string }> = {
  '5V':  { label: '5V',  color: '#ffd740' },
  GND1:  { label: 'GND', color: '#546e7a' },
  D10:   { label: 'D10', color: '#1e88e5' },
  D9:    { label: 'D9',  color: '#ab47bc' },
  D7:    { label: 'D7',  color: '#ff5252' },
  GND2:  { label: 'GND', color: '#4dd0e1' },
  D8:    { label: 'D8',  color: '#f9a825' },
  GND3:  { label: 'GND', color: '#aed581' },
};

const WIRE_COLOR: Record<string, string> = {
  'us-vcc':      '#ffd740',
  'us-gnd':      '#546e7a',
  'us-echo':     '#1e88e5',
  'us-trig':     '#ab47bc',
  'led-anode':   '#ff5252',
  'led-cathode': '#4dd0e1',
  'buzz-pos':    '#f9a825',
  'buzz-neg':    '#aed581',
};

const TERM_LABEL_OFFSET: Partial<Record<string, Vec3>> = {
  'us-vcc':  [0.9, 1.8, 0.0],
  'us-gnd':  [0.9, 1.2, 0.0],
  'us-echo': [0.9, 0.6, 0.0],
  'us-trig': [0.9, 0.0, 0.0],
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
      m.castShadow = true;
      m.receiveShadow = true;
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
    GND2: [box.min.x + inset, top, zAt(0.57)],
    D7:   [box.min.x + inset, top, zAt(0.30)],
    D8:   [box.min.x + inset, top, zAt(0.36)],
    D9:   [box.min.x + inset, top, zAt(0.40)],
    D10:  [box.min.x + inset, top, zAt(0.44)],
    '5V': [box.max.x - inset, top, zAt(0.40)],
    GND3: [box.max.x - inset, top, zAt(0.32)],
    GND1: [box.max.x - inset, top, zAt(0.36)],
  };
}

// ── Ultrasonic Sensor (HC-SR04) ───────────────────────────────────────────

function useUltrasonic(target = 2.2) {
  const { scene } = useDiyGltf('/models/common/Ultrasonic Sensor.glb');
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

// Ultrasonic sensor pins are at the back of the sensor, facing toward Arduino
function computeUSTerminals(localBox: THREE.Box3, position: Vec3): Record<string, Vec3> {
  const size = localBox.getSize(new THREE.Vector3());
  // Sensor rotated [1.6, PI, 1.5] — pins face toward Arduino (−X side)
  const pinX = position[0] - size.x * 0.02;
  const pinY = position[1] - size.y * 0.25;
  const spread = 0.12;
  const cz = position[2];
  return {
    'us-vcc':  [pinX, pinY, cz - spread * 1.5] as Vec3,
    'us-trig': [pinX, pinY, cz - spread * 0.5] as Vec3,
    'us-echo': [pinX, pinY, cz + spread * 0.5] as Vec3,
    'us-gnd':  [pinX, pinY, cz + spread * 1.5] as Vec3,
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

function BuzzerModel({ buzzer, position, active = false }: { buzzer: { object: THREE.Object3D }; position: Vec3; active?: boolean }) {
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

// ── LED ───────────────────────────────────────────────────────────────────

function LEDGrounded({ position, lit = false }: { position: Vec3; lit?: boolean }) {
  const obj = useScaledGLTF('/models/common/led.glb', 0.7);
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    ref.current.traverse((c) => {
      const m = c as THREE.Mesh;
      if (m.isMesh) {
        const mat = m.material as THREE.MeshStandardMaterial;
        if (mat?.emissive) {
          mat.emissive = new THREE.Color(lit ? '#ff5252' : '#888888');
          mat.emissiveIntensity = lit ? 1.4 + Math.sin(clock.getElapsedTime() * 4) * 0.4 : 0.15;
        }
      }
    });
  });
  return (
    <group ref={ref} position={position}>
      <primitive object={obj} />
      <pointLight color="#ff5252" intensity={lit ? 2 : 0} distance={3} decay={2} />
    </group>
  );
}

// ── Wire ──────────────────────────────────────────────────────────────────

function Wire({ from, to, color, sag = 0.5 }: { from?: Vec3; to?: Vec3; color: string; sag?: number }) {
  if (!from || !to) return null;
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
  const off: Vec3 = labelOffset ?? [0, 0.36, 0];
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
  return (
    <WiringLabStage
      ambientIntensity={0.9}
      cellColor="#1e3a5f"
      sectionColor="#38bdf8"
      environmentPreset="night"
      environmentIntensity={0.55}
    />
  );
}

// ── Scene ─────────────────────────────────────────────────────────────────

function Scene({ onStatus, placedComponents }: {
  onStatus: (msg: string, ok: boolean) => void;
  placedComponents: Set<string>;
}) {
  const board = useArduinoGeom(BOARD_W);
  const pins  = useMemo(() => computePins(board.box, board.top), [board]);
  const us    = useUltrasonic(2.4);
  const buzzer = useBuzzer(0.9);

  const usPlaced     = placedComponents.has('ultrasonic');
  const ledPlaced    = placedComponents.has('led');
  const buzzerPlaced = placedComponents.has('buzzer');

  const midZ      = (board.box.min.z + board.box.max.z) * 0.5;
  const usPos:     Vec3 = [board.box.max.x + 1.8, FLOOR_Y + 1.2, midZ];
  const ledPos:    Vec3 = [board.box.min.x - 1.8, FLOOR_Y + 1.4, midZ - 0.6];
  const buzzerPos: Vec3 = [board.box.min.x - 1.8, FLOOR_Y + 1.2, midZ + 0.6];

  const buzzerTerms = useMemo(() =>
    buzzerPlaced ? computeBuzzerTerminals(buzzer.localBox, buzzerPos) : {},
    [buzzer.localBox, buzzerPos, buzzerPlaced]
  );

  const terms = useMemo<Record<string, Vec3>>(() => ({
    ...(usPlaced ? computeUSTerminals(us.localBox, usPos) : {}),
    ...(ledPlaced ? {
      'led-anode':   [ledPos[0] - 0.12, board.top, ledPos[2]] as Vec3,
      'led-cathode': [ledPos[0] + 0.12, board.top, ledPos[2]] as Vec3,
    } : {}),
    ...buzzerTerms,
  }),
  // eslint-disable-next-line react-hooks/exhaustive-deps
  [us.localBox, usPos[0], usPos[2], ledPos[0], ledPos[2], buzzerTerms, usPlaced, ledPlaced, buzzerPlaced, board.top]);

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
      onStatus(`✗ ${TERM_META[selected].label} does not go to ${PIN_META[pinId].label}. Try the glowing pin.`, false);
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
    ...(usPlaced     ? ['5V', 'GND1', 'D9', 'D10'] : []),
    ...(ledPlaced    ? ['D7', 'GND2']               : []),
    ...(buzzerPlaced ? ['D8', 'GND3']               : []),
  ]);

  return (
    <group>
      <Stage />
      <primitive object={board.object} />

      {usPlaced && (
        <group position={usPos} 
          rotation={[1.6, Math.PI, 1.5]}
        >
          <primitive object={us.object} />
        </group>
      )}

      {ledPlaced && (
        <Suspense fallback={null}>
          <LEDGrounded position={[ledPos[0], ledPos[1], ledPos[2]]} lit={allWired} />
        </Suspense>
      )}

      {buzzerPlaced && (
        <Suspense fallback={null}>
          <BuzzerModel buzzer={buzzer} position={[buzzerPos[0], buzzerPos[1], buzzerPos[2]]} active={allWired} />
        </Suspense>
      )}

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

      {Object.entries(terms).map(([k, p]) => (
        <Terminal key={k} position={p}
          label={TERM_META[k].label} color={TERM_META[k].color}
          active={selected === k} connected={!!connections[k]}
          labelOffset={TERM_LABEL_OFFSET[k]}
          onClick={() => handleTerminal(k)} />
      ))}

      {Object.entries(connections).map(([termId, pinId]) => {
        const from = terms[termId];
        const to = pins[pinId];
        if (!from || !to) return null;
        return <Wire key={termId} from={from} to={to} color={WIRE_COLOR[termId]} />;
      })}
    </group>
  );
}

// ── Preload ───────────────────────────────────────────────────────────────

useDiyGltf.preload('/models/common/arduino-uno.glb');
useDiyGltf.preload('/models/common/Ultrasonic Sensor.glb');
useDiyGltf.preload('/models/common/led.glb');
useDiyGltf.preload('/models/common/Buzzer.glb');

// ── Component definitions ─────────────────────────────────────────────────

const COMPONENT_TERMINALS: Record<string, string[]> = {
  ultrasonic: ['us-vcc', 'us-gnd', 'us-echo', 'us-trig'],
  led: ['led-anode', 'led-cathode'],
  buzzer: ['buzz-pos', 'buzz-neg'],
};

const COMPONENT_DEFS = [
  { id: 'ultrasonic', label: 'HC-SR04 Sensor', modelUrl: '/models/common/Ultrasonic Sensor.glb' },
  { id: 'led',        label: 'LED',             modelUrl: '/models/common/led.glb' },
  { id: 'buzzer',     label: 'Buzzer',          modelUrl: '/models/common/Buzzer.glb' },
];

const OBSTACLE_CIRCUIT_LEGEND = [
  { label: 'VCC → 5V', color: '#ffd740' },
  { label: 'GND → GND', color: '#546e7a' },
  { label: 'Echo → D10', color: '#1e88e5' },
  { label: 'Trig → D9', color: '#ab47bc' },
  { label: 'LED+ → D7', color: '#ff5252' },
  { label: 'LED− → GND', color: '#4dd0e1' },
];

// ── Public component ──────────────────────────────────────────────────────

export interface ObstacleAlertLabProps { onComplete?: () => void; }

export default function ObstacleAlertLab({ onComplete }: ObstacleAlertLabProps) {
  const handleSessionChange = useCallback(
    ({
      placedComponents,
      connections,
      probeConnections,
    }: {
      placedComponents: Set<string>;
      connections: Record<string, string>;
      probeConnections: Record<string, string>;
    }) => {
      if (placedComponents.size === 0 && Object.keys(connections).length === 0) return;
      saveAssemblySnapshot(
        OBSTACLE_ASSEMBLY_SESSION_KEY,
        buildSnapshotFromSession(
          OBSTACLE_ASSEMBLY_SESSION_KEY,
          OBSTACLE_PROJECT_ID,
          Array.from(placedComponents),
          connections,
          probeConnections,
          OBSTACLE_ROVER_CIRCUIT_LAYOUT,
          Object.keys(connections).length >= TOTAL_CONNECTIONS,
        ),
      );
    },
    [],
  );

  return (
    <WiringLabShell
      sessionKey="class6-obstacle-alert"
      componentDefs={COMPONENT_DEFS}
      totalConnections={TOTAL_CONNECTIONS}
      completeToken={`${TOTAL_CONNECTIONS}/${TOTAL_CONNECTIONS}`}
      circuitLegend={OBSTACLE_CIRCUIT_LEGEND}
      circuitSpec={{
        correctConnections: CORRECT_CONNECTIONS,
        requiredComponentIds: COMPONENT_DEFS.map((component) => component.id),
      }}
      componentTerminalMap={COMPONENT_TERMINALS}
      onSessionChange={handleSessionChange}
      onComplete={onComplete}
      renderScene={({ onStatus, placedComponents }) => (
        <Scene onStatus={onStatus} placedComponents={placedComponents} />
      )}
    />
  );
}
