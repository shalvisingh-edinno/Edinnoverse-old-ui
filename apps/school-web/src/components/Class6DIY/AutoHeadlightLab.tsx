'use client';

// ════════════════════════════════════════════════════════════════════════
//  Automatic Car Headlight — Interactive Wiring Lab
//  GLB assets: /models/common/arduino-uno.glb  /models/common/led.glb  /models/common/LDR sensor.glb
//
//  Circuit:
//    LDR VCC  → Arduino 5V
//    LDR AO   → Arduino A0
//    LDR GND  → Arduino GND (power header)
//    LED +    → Arduino D7
//    LED −    → Arduino GND (digital header, near AREF)
// ════════════════════════════════════════════════════════════════════════

import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import WiringLabShell from '@/features/diy/shared/assembly/WiringLabShell';
import { useWiringLabSession, WiringLabStage } from '@/features/diy/shared/assembly';
import { Html, PresentationControls, Line } from '@react-three/drei';

import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useDiyGltf } from '@/features/diy/shared/models';

// ── Types ─────────────────────────────────────────────────────────────────

type Vec3 = [number, number, number];

// ── Constants ─────────────────────────────────────────────────────────────

const FLOOR_Y = -0.14;
const BOARD_W = 5.2;
const TOTAL_CONNECTIONS = 5;

const CORRECT_CONNECTIONS: Record<string, string> = {
  'ldr-vcc':     '5V',
  'ldr-gnd':     'GND_PWR',
  'ldr-ao':      'A0',
  'led-anode':   'D7',
  'led-cathode': 'GND_DIG',
};

const TERM_META: Record<string, { label: string; color: string }> = {
  'ldr-vcc':     { label: 'VCC',   color: '#ce93d8' },
  'ldr-gnd':     { label: 'GND',   color: '#1565c0' },
  'ldr-ao':      { label: 'AO',    color: '#7986cb' },
  'led-anode':   { label: 'LED +', color: '#ffd740' },
  'led-cathode': { label: 'LED −', color: '#4caf50' },
};

const PIN_META: Record<string, { label: string; color: string }> = {
  '5V':      { label: '5V',   color: '#ff5252' },
  GND_PWR:   { label: 'GND',  color: '#1565c0' },
  A0:        { label: 'A0',   color: '#7986cb' },
  D7:        { label: 'D7',   color: '#ffd740' },
  GND_DIG:   { label: 'GND',  color: '#4caf50' },
};

// Label offsets (relative to terminal sphere, in local space)
const TERM_LABEL_OFFSET: Record<string, Vec3> = {
  'ldr-vcc':     [ 0.5,  0.6, -0.4], // upright: labels below pins
  'ldr-gnd':     [ 0.5,  0.6,  0.0],
  'ldr-ao':      [ 0.5,  0.6,  0.4],
  'led-anode':   [-0.5,  1.2,  0.0],
  'led-cathode': [ 0.5,  1.2,  0.0],
};

// Wire colours matching the circuit diagram
const WIRE_COLOR: Record<string, string> = {
  'ldr-vcc':     '#ce93d8', // purple
  'ldr-gnd':     '#1565c0', // dark blue
  'ldr-ao':      '#7986cb', // indigo/light blue
  'led-anode':   '#f9a825', // yellow
  'led-cathode': '#2e7d32', // green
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

  // Axis system matches WiringLabOptionB (confirmed working):
  //   min.x + inset  →  digital / power-left header   (along Z)
  //   max.x - inset  →  analog / power-right header  (along Z)
  //
  // From circuit diagram (Fritzing image):
  //   GND_DIG  → digital header first pin (near AREF)      zAt(0.22)
  //   D7       → digital header ~7th pin                   zAt(0.34)
  //   5V       → power header left                         zAt(0.28)  max.x side
  //   GND_PWR  → power header, next to 5V                  zAt(0.40)  max.x side
  //   A0       → analog header first pin                   zAt(0.58)  max.x side

  return {
    GND_DIG: [box.min.x + inset, top, zAt(0.56)],
    D7:      [box.min.x + inset, top, zAt(0.31)],
    '5V':    [box.max.x - inset, top, zAt(0.42)],
    GND_PWR: [box.max.x - inset, top, zAt(0.37)],
    A0:      [box.max.x - inset, top, zAt(0.24)],
  };
}

// ── LDR Sensor ────────────────────────────────────────────────────────────

// LDR stands upright (Fritzing-style), pins at bottom, facing Arduino
const LDR_ROT: Vec3 = [3.2, 4.8, 0];
const LDR_POS_OFFSET: Vec3 = [2.1, 0.9, 0]; // right of Arduino, raised for straight wiring

function useLDR(target = 2.2) {
  const { scene } = useDiyGltf('/models/common/LDR sensor.glb');
  return useMemo(() => {
    const clone = scene.clone(true);
    const box = new THREE.Box3().setFromObject(clone);
    const size = box.getSize(new THREE.Vector3());
    clone.scale.setScalar(target / Math.max(size.x, size.y, size.z));
    // Rotate to upright position (Fritzing-style), pins at bottom
    clone.rotation.x = Math.PI / 2;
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

function computeLDRTerminals(
  localBox: THREE.Box3,
  position: Vec3,
): Record<string, Vec3> {
  const size = localBox.getSize(new THREE.Vector3());
  // Upright LDR: pins at bottom edge of sensor, facing left toward Arduino
  // VCC = leftmost pin (closest to Arduino), GND = middle, AO = rightmost
  const pinY   = position[1] - size.y * 0.28; // bottom edge where pins are
  const pinZ   = position[2];
  const pinX   = position[0] - size.x * 1.57; // left edge of sensor body
  const spread = 0.06; // tight spacing for 3 pins
  return {
    'ldr-vcc': [pinX - 0.08, pinY, pinZ - spread] as Vec3,
    'ldr-gnd': [pinX - 0.08, pinY, pinZ]         as Vec3,
    'ldr-ao':  [pinX - 0.08, pinY, pinZ + spread] as Vec3,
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
          mat.emissive = new THREE.Color(lit ? '#ffc107' : '#888888');
          mat.emissiveIntensity = lit ? 1.4 + Math.sin(clock.getElapsedTime() * 4) * 0.4 : 0.15;
        }
      }
    });
  });
  return (
    <group ref={ref} position={position}>
      <primitive object={obj} />
      <pointLight color="#ffc107" intensity={lit ? 2 : 0} distance={3} decay={2} />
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
  const off: Vec3 = labelOffset ?? [0, 0.36, 0];
  return (
    <group position={position}>
      <mesh ref={ref}>
        <sphereGeometry args={[active ? 0.038 : 0.025, 16, 16]} />
        <meshStandardMaterial color={bg} emissive={bg} emissiveIntensity={active ? 1.4 : 0.6} toneMapped={false} />
      </mesh>
      <Line
        points={[[0, 0, 0], off]}
        color={bg}
        lineWidth={1.5}
        dashed
        dashSize={0.09}
        gapSize={0.07}
        transparent
        opacity={0.85}
      />
      <Html center distanceFactor={6} position={off} zIndexRange={[20, 40]}>
        <button onClick={(e) => { e.stopPropagation(); onClick?.(); }}
          style={{
            background: active ? color : connected ? '#1b5e20' : 'rgba(0,0,0,0.82)',
            border: `2px solid ${bg}`, color: active ? '#000' : '#fff',
            padding: '4px 10px', borderRadius: '8px', fontSize: '12px',
            fontWeight: 800, whiteSpace: 'nowrap', cursor: onClick ? 'pointer' : 'default',
            pointerEvents: 'auto', boxShadow: active ? `0 0 14px ${color}` : 'none',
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
        <meshStandardMaterial color={bg} emissive={bg} emissiveIntensity={active ? 1.6 : dim ? 0.12 : 0.6}
          toneMapped={false} transparent opacity={dim ? 0.4 : 1} />
      </mesh>
      <Html center distanceFactor={6} position={[0, 0.34, 0]} zIndexRange={[20, 40]}>
        <button onClick={(e) => { e.stopPropagation(); onClick?.(); }}
          style={{
            background: active ? color : connected ? '#1b5e20' : 'rgba(0,0,0,0.82)',
            border: `1.5px solid ${bg}`, color: active ? '#000' : '#fff',
            padding: '2px 6px', borderRadius: '5px', fontSize: '9px',
            fontWeight: 700, whiteSpace: 'nowrap', cursor: onClick ? 'pointer' : 'default',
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
  const board = useArduinoGeom(BOARD_W);
  const pins  = useMemo(() => computePins(board.box, board.top), [board]);
  const ldr   = useLDR(1.8);

  const midZ   = (board.box.min.z + board.box.max.z) * 0.5;
  const ldrPos: Vec3 = [board.box.max.x + LDR_POS_OFFSET[0], FLOOR_Y + 1.4, midZ];
  const ledPos: Vec3 = [board.box.min.x - 1.8, FLOOR_Y + 1.4, midZ];

  const ldrPlaced = placedComponents.has('ldr');
  const ledPlaced = placedComponents.has('led');

  const ldrTerms = useMemo(() =>
    ldrPlaced ? computeLDRTerminals(ldr.localBox, ldrPos) : {},
    [ldr.localBox, ldrPos, ldrPlaced]
  );

  const ledAnodePos:   Vec3 = [ledPos[0] - 0.12, FLOOR_Y + 0.5, ledPos[2]];
  const ledCathodePos: Vec3 = [ledPos[0] + 0.12, FLOOR_Y + 0.5, ledPos[2]];

  const terms = useMemo<Record<string, Vec3>>(
    () => ({
      ...ldrTerms,
      ...(ledPlaced ? { 'led-anode': ledAnodePos, 'led-cathode': ledCathodePos } : {}),
    }),
    [ldrTerms, ledPos, ledPlaced],
  );

  const { selected, setSelected, connections, setConnections } = useWiringLabSession();
  const done = Object.keys(connections).length;

  const handlePin = (pinId: string) => {
    if (!selected) {
      onStatus('Step 1: click a glowing terminal on a component first.', false);
      return;
    }
    if (CORRECT_CONNECTIONS[selected] === pinId) {
      const next = { ...connections, [selected]: pinId };
      setConnections(next);
      onStatus(`✓ ${TERM_META[selected].label} → ${PIN_META[pinId].label} connected! (${Object.keys(next).length}/5)`, true);
      setSelected(null);
    } else {
      onStatus(`✗ ${TERM_META[selected].label} does not go to ${PIN_META[pinId].label}. Try the glowing pin.`, false);
    }
  };

  const handleTerminal = (termId: string) => {
    if (connections[termId]) { onStatus(`${TERM_META[termId].label} is already connected.`, true); return; }
    setSelected(termId);
    onStatus(`${TERM_META[termId].label} selected — now click the correct Arduino pin on the board.`, true);
  };

  const selPin    = selected ? CORRECT_CONNECTIONS[selected] : null;
  const usedPins  = new Set(Object.values(connections));
  const totalTerms = (ldrPlaced ? 3 : 0) + (ledPlaced ? 2 : 0);
  const visiblePinIds = new Set([
    ...(ldrPlaced ? ['5V', 'GND_PWR', 'A0'] : []),
    ...(ledPlaced ? ['D7', 'GND_DIG']       : []),
  ]);

  return (
    <group>
      <Stage />
      <primitive object={board.object} />

      {ldrPlaced && (
        <group position={ldrPos} rotation={LDR_ROT}>
          <primitive object={ldr.object} />
        </group>
      )}

      {ledPlaced && (
        <Suspense fallback={null}>
          <LEDGrounded position={[ledPos[0], FLOOR_Y + 0.45, ledPos[2]]} lit={done === totalTerms && totalTerms === 5} />
        </Suspense>
      )}

      {Object.entries(pins)
        .filter(([k]) => visiblePinIds.has(k))
        .map(([k, p]) => (
          <PinMarker key={k} position={p}
            label={PIN_META[k].label} color={PIN_META[k].color}
            active={false} dim={false}
            connected={usedPins.has(k)} onClick={() => handlePin(k)} />
        ))}

      {Object.entries(terms).map(([k, p]) => (
        <Terminal key={k} position={p}
          label={TERM_META[k].label} color={TERM_META[k].color}
          active={selected === k} connected={!!connections[k]}
          labelOffset={TERM_LABEL_OFFSET[k]}
          onClick={() => handleTerminal(k)} />
      ))}

      {Object.entries(connections).map(([termId, pinId]) => (
        <Wire key={termId}
          from={terms[termId]} to={pins[pinId]}
          color={WIRE_COLOR[termId]} />
      ))}
    </group>
  );
}

// ── Preload ───────────────────────────────────────────────────────────────

useDiyGltf.preload('/models/common/arduino-uno.glb');
useDiyGltf.preload('/models/common/led.glb');
useDiyGltf.preload('/models/common/LDR sensor.glb');

const HEADLIGHT_CIRCUIT_LEGEND = [
  { label: 'VCC → 5V', color: '#ce93d8' },
  { label: 'GND → GND', color: '#1565c0' },
  { label: 'AO → A0', color: '#7986cb' },
  { label: 'LED → D7', color: '#f9a825' },
];

// ── Public component ──────────────────────────────────────────────────────

const COMPONENT_DEFS = [
  { id: 'ldr', label: 'LDR Sensor', modelUrl: '/models/common/LDR sensor.glb' },
  { id: 'led', label: 'LED',        modelUrl: '/models/common/led.glb' },
];

export interface AutoHeadlightLabProps { onComplete?: () => void; }

export default function AutoHeadlightLab({ onComplete }: AutoHeadlightLabProps) {
  return (
    <WiringLabShell
      sessionKey="class6-auto-headlight"
      componentDefs={COMPONENT_DEFS}
      totalConnections={TOTAL_CONNECTIONS}
      completeToken={`${TOTAL_CONNECTIONS}/${TOTAL_CONNECTIONS}`}
      circuitLegend={HEADLIGHT_CIRCUIT_LEGEND}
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
