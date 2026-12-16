'use client';

// ════════════════════════════════════════════════════════════════════════
//  Alcohol Detection Alert System - Interactive Wiring Lab
//  MQ3 Gas Sensor + LED + Buzzer drag-and-drop wiring lab.
//  Circuit:
//    MQ3 VCC  -> 5V    |  MQ3 GND  -> GND1  |  MQ3 AO -> A0
//    LED (+)  -> D7    |  LED (-)  -> GND2
//    Buzzer + -> D8    |  Buzzer - -> GND3
// ════════════════════════════════════════════════════════════════════════

import { Suspense, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html, Line } from '@react-three/drei';

import WiringLabShell, { computeArduinoPinLabelOffsets, useWiringLabSession, WiringLabStage } from '@/features/diy/shared/assembly';
import { ensureProjectModels, resolveModelUrl } from '@/features/diy/shared/models';
import * as THREE from 'three';
import { useDiyGltf } from '@/features/diy/shared/models';

// ── Types ─────────────────────────────────────────────────────────────────

type Vec3 = [number, number, number];

// ── Constants ─────────────────────────────────────────────────────────────

const MQ3_MODEL_PATH = '/models/common/MQ3 Sensor.glb';
const ARDUINO_MODEL_PATH = '/models/common/arduino-uno.glb';
const LED_MODEL_PATH = '/models/common/led.glb';
const BUZZER_MODEL_PATH = '/models/common/Buzzer.glb';

const FLOOR_Y = -0.14;
const BOARD_W = 5.2;
const TOTAL_CONNECTIONS = 7;

const CORRECT_CONNECTIONS: Record<string, string> = {
  'mq3-vcc':     '5V',
  'mq3-gnd':     'GND1',
  'mq3-ao':      'A0',
  'led-anode':   'D7',
  'led-cathode': 'GND2',
  'buzz-pos':    'D8',
  'buzz-neg':    'GND3',
};

const TERM_META: Record<string, { label: string; color: string }> = {
  'mq3-vcc':     { label: 'MQ3 VCC',  color: '#ff5252' },
  'mq3-gnd':     { label: 'MQ3 GND',  color: '#546e7a' },
  'mq3-ao':      { label: 'MQ3 AO',   color: '#ab47bc' },
  'led-anode':   { label: 'LED +',    color: '#ffd740' },
  'led-cathode': { label: 'LED -',    color: '#4dd0e1' },
  'buzz-pos':    { label: 'Buzzer +', color: '#f9a825' },
  'buzz-neg':    { label: 'Buzzer -', color: '#aed581' },
};

const PIN_META: Record<string, { label: string; color: string }> = {
  '5V':  { label: '5V',  color: '#ff5252' },
  GND1:  { label: 'GND', color: '#546e7a' },
  A0:    { label: 'A0',  color: '#ab47bc' },
  D7:    { label: 'D7',  color: '#ffd740' },
  GND2:  { label: 'GND', color: '#4dd0e1' },
  D8:    { label: 'D8',  color: '#f9a825' },
  GND3:  { label: 'GND', color: '#aed581' },
};

const WIRE_COLOR: Record<string, string> = {
  'mq3-vcc':     '#ff5252',
  'mq3-gnd':     '#546e7a',
  'mq3-ao':      '#ab47bc',
  'led-anode':   '#ffd740',
  'led-cathode': '#4dd0e1',
  'buzz-pos':    '#f9a825',
  'buzz-neg':    '#aed581',
};

const MQ3_TERMINAL_IDS = ['mq3-vcc', 'mq3-gnd', 'mq3-ao'] as const;
// Measured on MQ3 Sensor.glb at scale 2.0 - bent pin tips on +X face, spread along Z.
const MQ3_PIN_FALLBACK: Vec3[] = [
  [0.9935, 0.0104, 0.3142],
  [0.9609, 0.0104, 0.3969],
  [0.9337, 0.0104, 0.4622],
];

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
    GND2: [box.min.x + inset, top, zAt(0.56)],  // led->arduino
    D7:   [box.min.x + inset, top, zAt(0.31)], // led->arduino
    D8:   [box.min.x + inset, top, zAt(0.36)],
    // Power header (right side, X-max)
     '5V': [box.max.x - inset, top + 0.1, zAt(0.40)],
    GND1: [box.max.x - inset, top + 0.1, zAt(0.34)],
    GND3: [box.max.x - inset, top - 0.1, zAt(0.37)],
    // Analog header (right side, near bottom edge)
    A0:   [box.max.x - inset, top, zAt(0.24)],
  };
}

// ── MQ3 Sensor ────────────────────────────────────────────────────────────

function clusterPinTipsAlongZ(tips: THREE.Vector3[], count: number): THREE.Vector3[] {
  if (tips.length < count) return [];

  const zMin = Math.min(...tips.map((p) => p.z));
  const zMax = Math.max(...tips.map((p) => p.z));
  const pins: THREE.Vector3[] = [];

  for (let i = 0; i < count; i++) {
    const targetZ = zMin + ((zMax - zMin) * (i + 0.5)) / count;
    const nearby = tips
      .slice()
      .sort((a, b) => Math.abs(a.z - targetZ) - Math.abs(b.z - targetZ))
      .slice(0, Math.max(6, Math.floor(tips.length / (count * 2))));

    const cx = nearby.reduce((sum, p) => sum + p.x, 0) / nearby.length;
    const cy = nearby.reduce((sum, p) => sum + p.y, 0) / nearby.length;
    const cz = nearby.reduce((sum, p) => sum + p.z, 0) / nearby.length;
    pins.push(new THREE.Vector3(cx, cy, cz));
  }

  return pins;
}

function extractMQ3PinPositions(object: THREE.Object3D, localBox: THREE.Box3): Vec3[] {
  const size = localBox.getSize(new THREE.Vector3());
  const tips: THREE.Vector3[] = [];
  // Bent L-pin tips sit on the outer +X edge, just above the floor.
  const pinFaceMinX = localBox.max.x - size.x * 0.08;
  const maxTipY = localBox.min.y + size.y * 0.08;
  const v = new THREE.Vector3();

  object.updateMatrixWorld(true);

  object.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh || !mesh.geometry) return;

    const attr = mesh.geometry.getAttribute('position');
    if (!attr) return;

    for (let i = 0; i < attr.count; i++) {
      v.fromBufferAttribute(attr as THREE.BufferAttribute, i);
      v.applyMatrix4(mesh.matrixWorld);
      if (v.x >= pinFaceMinX && v.y <= maxTipY) {
        tips.push(v.clone());
      }
    }
  });

  const pins = clusterPinTipsAlongZ(tips, 4);
  if (pins.length >= 3) {
    // 4-pin row on +X (VCC, GND, AO, D0) - use first three.
    return pins.slice(0, 3).map((p) => [p.x, p.y, p.z] as Vec3);
  }
  return [];
}

function useMQ3(target = 2.0) {
  const url = resolveModelUrl(MQ3_MODEL_PATH);
  const { scene } = useDiyGltf(url);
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
    const pinPositions = extractMQ3PinPositions(clone, localBox);
    return { object: clone, localBox, pinPositions };
  }, [scene, target]);
}

function computeMQ3Terminals(
  localBox: THREE.Box3,
  position: Vec3,
  pinPositions?: Vec3[],
): Record<string, Vec3> {
  const toWorld = (local: Vec3): Vec3 => [
    position[0] + local[0],
    position[1] + local[1],
    position[2] + local[2],
  ];

  if (pinPositions && pinPositions.length >= 3) {
    const terms: Record<string, Vec3> = {};
    MQ3_TERMINAL_IDS.forEach((id, i) => { terms[id] = toWorld(pinPositions[i]); });
    return terms;
  }

  const terms: Record<string, Vec3> = {};
  MQ3_TERMINAL_IDS.forEach((id, i) => {
    terms[id] = toWorld(MQ3_PIN_FALLBACK[i]);
  });
  return terms;
}

function computeMQ3LabelOffsets(
  terminals?: Partial<Record<string, Vec3>>,
): Record<string, Vec3> {
  const items = MQ3_TERMINAL_IDS.filter((id) => terminals?.[id]).map((id) => ({
    id,
    pos: terminals![id]!,
  }));

  if (items.length === 0) {
    return {
      'mq3-vcc': [-0.88, 0.20, -0.16],
      'mq3-gnd': [-0.95, 0.58,  0.00],
      'mq3-ao':  [-0.82, 0.38,  0.16],
    };
  }

  // Stack labels toward the Arduino (-X) with enough vertical spread to avoid overlap.
  const sorted = items.slice().sort((a, b) => a.pos[2] - b.pos[2]);
  const count = sorted.length;
  const yStep = Math.max(0.22, 0.62 / Math.max(1, count - 1));
  const baseY = 0.24;
  const offsets: Record<string, Vec3> = {};

  sorted.forEach((item, index) => {
    const y = baseY + index * yStep;
    const fanX = -0.86 - (index % 2) * 0.1;
    const zBias = (index - (count - 1) / 2) * 0.08;
    offsets[item.id] = [fanX, y, zBias];
  });

  return offsets;
}

function computeBuzzerTerminals(localBox: THREE.Box3, position: Vec3): Record<string, Vec3> {
  const pinX = position[0] + localBox.max.x + 0.08;
  const pinY = position[1] + (localBox.max.y - localBox.min.y) * 0.50;
  const depth = localBox.max.z - localBox.min.z;
  const step = depth * 0.20;
  const cz = position[2] + (localBox.max.z + localBox.min.z) / 2;
  return {
    'buzz-pos': [pinX, pinY, cz - step] as Vec3,
    'buzz-neg': [pinX, pinY, cz + step] as Vec3,
  };
}

// ── Scaled GLTF helper ────────────────────────────────────────────────────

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

function BuzzerModel({ position, active = false, buzzer }: { position: Vec3; active?: boolean; buzzer?: { object: THREE.Object3D; localBox: THREE.Box3 } }) {
  const obj = buzzer?.object ?? useScaledGLTF('/models/common/Buzzer.glb', 0.9);
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!ref.current || !active) return;
    ref.current.position.y = position[1] + Math.sin(clock.getElapsedTime() * 18) * 0.012;
  });
  return (
    <group ref={ref} position={position}>
      <primitive object={obj} />
      <pointLight color="#f9a825" intensity={active ? 1.5 : 0} distance={2.5} decay={2} />
    </group>
  );
}

// ── LED ───────────────────────────────────────────────────────────────────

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

function Terminal({ position, label, color, active, connected, labelOffset, htmlCenter, onClick }: {
  position: Vec3; label: string; color: string;
  active?: boolean; connected?: boolean; labelOffset?: Vec3;
  htmlCenter?: boolean; onClick?: () => void;
}) {
  const ref = useRef<THREE.Mesh>(null);
  
  const off: Vec3 = labelOffset ?? [0, 1.1, 0];
  const bg = connected ? '#4caf50' : color;
  return (
    <group position={position}>
      <mesh ref={ref} onClick={(e) => { e.stopPropagation(); onClick?.(); }}>
        <sphereGeometry args={[0.055, 12, 12]} />
        <meshStandardMaterial
          color={bg} emissive={bg}
          emissiveIntensity={active ? 1.8 : 0.7}
          toneMapped={false}
        />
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
        depthTest={false}
        renderOrder={10}
      />
      <Html
        center={htmlCenter ?? true}
        distanceFactor={6}
        position={off}
        zIndexRange={
          label === 'MQ3 VCC'
            ? [45, 55]
            : label === 'MQ3 GND'
              ? [35, 45]
              : label === 'MQ3 AO'
                ? [25, 35]
                : [20, 50]
        }
      >
        <button onClick={(e) => { e.stopPropagation(); onClick?.(); }} style={{
          background: active ? color : connected ? '#1b5e20' : 'rgba(0,0,0,0.82)',
          border: `2px solid ${bg}`, color: active ? '#000' : '#fff',
          padding: '3px 8px', borderRadius: '8px', fontSize: '11px', fontWeight: 800,
          whiteSpace: 'nowrap', cursor: 'pointer',
          boxShadow: active ? `0 0 12px ${color}` : 'none',
          transition: 'all 0.15s',
          transform: htmlCenter === false ? 'translateX(-50%)' : undefined,
        }}>
          {connected ? `${label}` : label}
        </button>
      </Html>
    </group>
  );
}

// ── PinMarker ─────────────────────────────────────────────────────────────

function PinMarker({ position, label, color, active, dim, connected, labelOffset, onClick }: {
  position: Vec3; label: string; color: string;
  active?: boolean; dim?: boolean; connected?: boolean; labelOffset?: Vec3; onClick?: () => void;
}) {
  const ref = useRef<THREE.Mesh>(null);
  
  const bg = connected ? '#4caf50' : color;
  const off: Vec3 = labelOffset ?? [0, 0.85, 0];
  return (
    <group position={position}>
      <mesh ref={ref}>
        <cylinderGeometry args={[active ? 0.07 : 0.045, active ? 0.07 : 0.045, 0.06, 12]} />
        <meshStandardMaterial color={bg} emissive={bg}
          emissiveIntensity={active ? 2.0 : dim ? 0.2 : 0.8}
          toneMapped={false} transparent opacity={dim ? 0.4 : 1} />
      </mesh>
      <Line points={[[0, 0, 0], off]} color={bg} lineWidth={1.5} dashed dashSize={0.09} gapSize={0.07} transparent opacity={dim ? 0.35 : 0.85} />
      <Html center distanceFactor={6} position={off} zIndexRange={[20, 40]}>
        <button onClick={(e) => { e.stopPropagation(); onClick?.(); }} style={{
          background: active ? color : connected ? '#1b5e20' : 'rgba(0,0,0,0.82)',
          border: `2px solid ${bg}`, color: active ? '#000' : '#fff',
          padding: '4px 10px', borderRadius: '8px', fontSize: '12px', fontWeight: 800,
          whiteSpace: 'nowrap', cursor: onClick ? 'pointer' : 'default',
          boxShadow: active ? `0 0 14px ${color}` : 'none', transition: 'all 0.15s',
        }}>
          {connected ? `${label}` : label}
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
  const mq3    = useMQ3(2.0);
  const buzzer = useBuzzer(1.2);

  const mq3Placed    = placedComponents.has('mq3');
  const ledPlaced    = placedComponents.has('led');
  const buzzerPlaced = placedComponents.has('buzzer');

  const frontZ = board.box.max.z + 1.4;
  const powerX = board.box.max.x + 1.8;
  const digitalX = board.box.min.x - 1.8;

  const mq3Pos:    Vec3 = [powerX, FLOOR_Y, frontZ - 0.2];
  const ledPos:    Vec3 = [digitalX, FLOOR_Y, frontZ - 0.2];
  const buzzerPos: Vec3 = [digitalX, FLOOR_Y, board.box.min.z - 0.6];

  const ledAnode: Vec3 = [ledPos[0] - 0.14, FLOOR_Y + 0.45, ledPos[2]];
  const ledCathode: Vec3 = [ledPos[0] + 0.14, FLOOR_Y + 0.45, ledPos[2]];

  const mq3Terms = useMemo(
    () => (mq3Placed ? computeMQ3Terminals(mq3.localBox, mq3Pos, mq3.pinPositions) : {}),
    [mq3.localBox, mq3.pinPositions, mq3Pos, mq3Placed],
  );

  const terms = useMemo<Record<string, Vec3>>(() => ({
    ...mq3Terms,
    ...(ledPlaced ? { 'led-anode': ledAnode, 'led-cathode': ledCathode } : {}),
    ...(buzzerPlaced ? computeBuzzerTerminals(buzzer.localBox, buzzerPos) : {}),
  }), [
    mq3Terms,
    buzzer.localBox,
    buzzerPos[0], buzzerPos[2],
    ledAnode, ledCathode,
    ledPlaced, buzzerPlaced,
  ]);

  const TERM_LABEL_OFFSET: Record<string, Vec3> = useMemo(
    () => ({
      ...computeMQ3LabelOffsets(mq3Terms),
      'led-anode':   [-0.6, 1.1, 0.0],
      'led-cathode': [ 0.6, 1.1, 0.0],
      'buzz-pos':    [0.85, 1.0, -0.3],
      'buzz-neg':    [0.85, 0.6,  0.3],
    }),
    [mq3Terms],
  );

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
      onStatus(`${TERM_META[selected].label} -> ${PIN_META[pinId].label} connected! (${Object.keys(next).length}/${TOTAL_CONNECTIONS})`, true);
      setSelected(null);
    } else {
      onStatus(`${TERM_META[selected].label} does not go to ${PIN_META[pinId].label}. Try the glowing pin.`, false);
    }
  };

  const handleTerminal = (termId: string) => {
    if (connections[termId]) {
      onStatus(`${TERM_META[termId].label} is already connected.`, true);
      return;
    }
    setSelected(termId);
    onStatus(`${TERM_META[termId].label} selected - now click the correct Arduino pin on the board.`, true);
  };

  const selPinForSelected = selected ? CORRECT_CONNECTIONS[selected] : null;
  const usedPins = new Set(Object.values(connections));
  const visiblePinIds = new Set([
    ...(mq3Placed    ? ['5V', 'GND1', 'A0']   : []),
    ...(ledPlaced    ? ['D7', 'GND2']          : []),
    ...(buzzerPlaced ? ['D8', 'GND3']          : []),
  ]);
  const visiblePinKey = Array.from(visiblePinIds).sort().join(',');
  const pinLabelOffsets = useMemo(
    () => computeArduinoPinLabelOffsets(pins, visiblePinIds),
    [pins, visiblePinKey],
  );

  return (
    <group>
      <Stage />
      <primitive object={board.object} />

      {mq3Placed && (
        <group position={mq3Pos}>
          <primitive object={mq3.object} />
        </group>
      )}

      {ledPlaced && (
        <Suspense fallback={null}>
          <LEDModel position={ledPos} lit={allWired} />
        </Suspense>
      )}

      {buzzerPlaced && (
        <group position={buzzerPos}>
          <primitive object={buzzer.object} />
        </group>
      )}

      {Object.entries(pins)
        .filter(([k]) => visiblePinIds.has(k))
        .map(([k, p]) => (
          <PinMarker key={k} position={p}
            label={PIN_META[k].label} color={PIN_META[k].color}
            active={false}
            dim={false}
            connected={usedPins.has(k)}
            labelOffset={pinLabelOffsets[k]}
            onClick={() => handlePin(k)} />
        ))}

      {Object.entries(terms).map(([k, p]) => (
        <Terminal key={k} position={p}
          label={TERM_META[k].label} color={TERM_META[k].color}
          active={selected === k} connected={!!connections[k]}
          labelOffset={TERM_LABEL_OFFSET[k]}
          htmlCenter={k.startsWith('mq3-') ? false : undefined}
          onClick={() => handleTerminal(k)} />
      ))}

      {Object.entries(connections).map(([termId, pinId]) => (
        <Wire key={termId} from={terms[termId]} to={pins[pinId]} color={WIRE_COLOR[termId]} />
      ))}
    </group>
  );
}

// ── Preload (after LMS catalog so /models/… resolve to signed CDN URLs) ───

if (typeof window !== 'undefined') {
  void ensureProjectModels('alcohol-detection-alert')
    .then(() => {
      useDiyGltf.preload(resolveModelUrl(ARDUINO_MODEL_PATH));
      useDiyGltf.preload(resolveModelUrl(MQ3_MODEL_PATH));
      useDiyGltf.preload(resolveModelUrl(LED_MODEL_PATH));
      useDiyGltf.preload(resolveModelUrl(BUZZER_MODEL_PATH));
    })
    .catch(() => undefined);
}

// ── Component definitions ─────────────────────────────────────────────────

const COMPONENT_DEFS = [
  { id: 'mq3',    label: 'MQ3 Gas Sensor', modelUrl: MQ3_MODEL_PATH },
  { id: 'led',    label: 'LED',            modelUrl: LED_MODEL_PATH },
  { id: 'buzzer', label: 'Buzzer',         modelUrl: BUZZER_MODEL_PATH },
];

// ── Public component ──────────────────────────────────────────────────────

export interface AlcoholDetectionLabProps { onComplete?: () => void; }

const CIRCUIT_LEGEND_LINES = [
    [
      { color: '#ff5252', text: 'VCC->5V' },
      { color: '#546e7a', text: 'GND->GND' },
    ],
    [
      { color: '#ab47bc', text: 'AO->A0' },
    ],
    [
      { color: '#ffd740', text: 'LED+->D7' },
      { color: '#4dd0e1', text: 'LED-->GND' },
    ],
    [
      { color: '#f9a825', text: 'BUZ+->D8' },
      { color: '#aed581', text: 'BUZ-->GND' },
    ],
  ];

export default function AlcoholDetectionLab({ onComplete }: AlcoholDetectionLabProps) {
  return (
    <WiringLabShell
      sessionKey="class7-alcohol-detection"
      componentDefs={COMPONENT_DEFS}
      totalConnections={TOTAL_CONNECTIONS}
      completeToken={`${TOTAL_CONNECTIONS}/${TOTAL_CONNECTIONS}`}
      circuitLegendLines={CIRCUIT_LEGEND_LINES}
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
