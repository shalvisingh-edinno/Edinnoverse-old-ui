'use client';

// ════════════════════════════════════════════════════════════════════════
//  Wiring Lab — OPTION B (Interactive click-to-connect)
//  Self-contained, drop-in component.
//  Place at: apps/school-web/src/components/DIY/WiringLabOptionB.tsx
//
//  GLB assets: /models/soil-dryness-detection/ (LMS files API + common catalog)
//
//  Circuit — Soil dryness indicator using LED:
//    Sensor VCC  → Arduino 5V
//    Sensor GND  → Arduino GND  (left header)
//    Sensor AOUT → Arduino A0
//    LED anode   → Arduino D7
//    LED cathode → Arduino GND  (right header)
// ════════════════════════════════════════════════════════════════════════

import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import WiringLabShell from '@/features/diy/shared/assembly/WiringLabShell';
import { isWrongConnectionStatus, useWiringLabSession } from '@/features/diy/shared/assembly';
import { useFrame } from '@react-three/fiber';
import { Grid, Html, OrbitControls, Line, PresentationControls } from '@react-three/drei';

import * as THREE from 'three';
import { SOIL_PART_MODELS } from '@/features/diy/class-7/projects/soil-dryness-detection/soilDrynessAssets';
import { useDiyGltf } from '@/features/diy/shared/models';
import { DiyContactShadows } from '@/features/diy/shared/simulation/DiyContactShadows';

// ── Types ─────────────────────────────────────────────────────────────────

type Vec3 = [number, number, number];

// ── Constants ─────────────────────────────────────────────────────────────

const FLOOR_Y = -0.14;
const BOARD_W = 5.2;

const CORRECT_CONNECTIONS: Record<string, string> = {
  'sensor-vcc': '5V',
  'sensor-gnd': 'GND1',
  'sensor-aout': 'A0',
  'led-anode': 'D7',
  'led-cathode': 'GND2',
};

// Probe-to-module connections (component ↔ component, not Arduino pins)
const PROBE_MODULE_CONNECTIONS: Record<string, string> = {
  'probe-a': 'module-a',
  'probe-b': 'module-b',
};

const REQUIRED_COMPONENT_IDS = ['sensor-module', 'sensor-probe', 'led'] as const;
const PIN_CONNECTION_COUNT = Object.keys(CORRECT_CONNECTIONS).length;
const PROBE_CONNECTION_COUNT = Object.keys(PROBE_MODULE_CONNECTIONS).length;
const TOTAL_WIRE_CONNECTIONS = PIN_CONNECTION_COUNT + PROBE_CONNECTION_COUNT;

function getRequiredWireCount(placedComponents: Set<string>): number {
  let count = 0;
  if (placedComponents.has('sensor-module')) count += 3;
  if (placedComponents.has('led')) count += 2;
  if (placedComponents.has('sensor-probe') && placedComponents.has('sensor-module')) {
    count += PROBE_CONNECTION_COUNT;
  }
  return count;
}

function isSoilCircuitComplete(
  placedComponents: Set<string>,
  connections: Record<string, string>,
  probeConnections: Record<string, string>,
): boolean {
  if (!REQUIRED_COMPONENT_IDS.every((id) => placedComponents.has(id))) return false;
  for (const [termId, pinId] of Object.entries(CORRECT_CONNECTIONS)) {
    if (connections[termId] !== pinId) return false;
  }
  for (const [probeId, moduleId] of Object.entries(PROBE_MODULE_CONNECTIONS)) {
    if (probeConnections[probeId] !== moduleId) return false;
  }
  return true;
}

const TERM_META: Record<string, { label: string; color: string }> = {
  'sensor-vcc':  { label: 'VCC',       color: '#ff5252' },
  'sensor-gnd':  { label: 'GND',       color: '#90a4ae' },
  'sensor-aout': { label: 'AOUT',      color: '#40c4ff' },
  'led-anode':   { label: 'LED +',     color: '#ff5252' },
  'led-cathode': { label: 'LED −',     color: '#90a4ae' },
  'probe-a':     { label: 'Probe A',   color: '#ff9800' },
  'probe-b':     { label: 'Probe B',   color: '#ce93d8' },
  'module-a':    { label: 'Module A',  color: '#ff9800' },
  'module-b':    { label: 'Module B',  color: '#ce93d8' },
};

const PIN_META: Record<string, { label: string; color: string }> = {
  '5V': { label: '5V', color: '#ff5252' },
  GND1: { label: 'GND', color: '#90a4ae' },
  A0: { label: 'A0', color: '#40c4ff' },
  D7: { label: 'D7', color: '#ffd740' },
  GND2: { label: 'GND', color: '#90a4ae' },
};

const TERM_LABEL_OFFSET: Record<string, Vec3> = {
  'sensor-vcc':  [-0.7, 1.4, 0.0],
  'sensor-gnd':  [-0.7, 1.0, 0.0],
  'sensor-aout': [-0.7, 0.6, 0.0],
  'screw-a':     [ 0.7, 1.3, 0.0],
  'screw-b':     [ 0.7, 0.9, 0.0],
};

const WIRE_COLOR: Record<string, string> = {
  'sensor-vcc':  '#e53935',
  'sensor-gnd':  '#212121',
  'sensor-aout': '#2196f3',
  'led-anode':   '#e53935',
  'led-cathode': '#212121',
  'probe-a':     '#ff9800',
  'probe-b':     '#ce93d8',
};

// ── GLTF helpers ──────────────────────────────────────────────────────────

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
      if (m.isMesh) {
        m.castShadow = true;
        m.receiveShadow = true;
      }
    });
    return clone;
  }, [scene, targetSize]);
}

interface BoardGeom {
  object: THREE.Object3D;
  box: THREE.Box3;
  top: number;
}

function useArduinoGeom(targetWidth: number): BoardGeom {
  const { scene } = useDiyGltf(SOIL_PART_MODELS.arduino);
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
    '5V': [box.max.x - inset, top, zAt(0.40)],
    GND1: [box.max.x - inset, top - 0.1, zAt(0.37)],
    A0: [box.max.x - inset, top, zAt(0.24)],
    D7: [box.min.x + inset, top, zAt(0.31)],
    GND2: [box.min.x + inset, top, zAt(0.56)],
  };
}

// ── Sensor models ────────────────────────────────────────────────────────

const SENSOR_LAY_ROT: Vec3 = [-Math.PI / 2, 0, 0];

function useSensor(target = 2.4) {
  const { scene } = useDiyGltf(SOIL_PART_MODELS.sensorProbe);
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
      if (mm.isMesh) {
        mm.castShadow = true;
        mm.receiveShadow = true;
      }
    });
    const localBox = new THREE.Box3().setFromObject(clone);
    return { object: clone, localBox };
  }, [scene, target]);
}

function useSensorModule(target = 2.0) {
  const { scene } = useDiyGltf(SOIL_PART_MODELS.sensorModule);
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

function computeSensorTerminals(
  localBox: THREE.Box3,
  position: Vec3,
): Record<string, Vec3> {
  // Module sits upright with no rotation.
  // Pins are on the LEFT face (min.x side) facing toward Arduino at board.max.x.
  const pinX       = position[0] + localBox.min.x + 0.09;
  const pinY       = position[1] + localBox.min.y + (localBox.max.y - localBox.min.y) * 0.52;
  const pinSpacing = (localBox.max.z - localBox.min.z) * 0.20;
  return {
    'sensor-vcc':  [pinX, pinY, position[2] - pinSpacing] as Vec3,
    'sensor-gnd':  [pinX, pinY, position[2]] as Vec3,
    'sensor-aout': [pinX, pinY, position[2] + pinSpacing] as Vec3,
    // Module A / B — probe connector on the right face (max.x side), wider gap
    'module-a':    [position[0] + localBox.max.x + 0.05, pinY, position[2] - pinSpacing * 1.2] as Vec3,
    'module-b':    [position[0] + localBox.max.x + 0.05, pinY, position[2] + pinSpacing * 1.2] as Vec3,
  };
}

function computeProbeTerminals(
  localBox: THREE.Box3,
  position: Vec3,
): Record<string, Vec3> {
  // Probe lies flat with SENSOR_LAY_ROT (-90° around X).
  // After rotation the probe's local Y becomes world -Z, local Z becomes world Y.
  // The two red connector pins are at the top of the black head (local max.z → world max.y),
  // side by side along local X.
  const pinY   = position[1] + (localBox.max.z - localBox.min.z) * 0.50;
  const pinZ   = position[2];
  const spread = (localBox.max.x - localBox.min.x) * 0.15;
  return {
    'probe-a': [position[0] - spread, pinY, pinZ] as Vec3,
    'probe-b': [position[0] + spread, pinY, pinZ] as Vec3,
  };
}

// ── Wire ──────────────────────────────────────────────────────────────────

function Wire({ from, to, color, sag = 0.5 }: { from?: Vec3; to?: Vec3; color: string; sag?: number }) {
  if (!from || !to) return null;
  const mid: Vec3 = [(from[0] + to[0]) / 2, Math.max(from[1], to[1]) + sag, (from[2] + to[2]) / 2];
  const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(...from), new THREE.Vector3(...mid), new THREE.Vector3(...to));
  return <Line points={curve.getPoints(32)} color={color} lineWidth={3} />;
}

// ── LED ───────────────────────────────────────────────────────────────────

function LEDGrounded({
  position,
  lit = false,
}: {
  position: Vec3;
  lit?: boolean;
}) {
  const obj = useScaledGLTF(SOIL_PART_MODELS.led, 0.7);
  const ref = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (!ref.current) return;
    ref.current.traverse((c) => {
      const m = c as THREE.Mesh;
      if (m.isMesh) {
        const mat = m.material as THREE.MeshStandardMaterial;
        if (mat?.emissive) {
          mat.emissiveIntensity = lit
            ? 1.2 + Math.sin(clock.getElapsedTime() * 5) * 0.5
            : 0.2;
        }
      }
    });
  });

  return (
    <group ref={ref} position={position}>
      <primitive object={obj} />
    </group>
  );
}

// ── Terminal ──────────────────────────────────────────────────────────────

function Terminal({
  position,
  label,
  color,
  active,
  connected,
  labelOffset,
  onClick,
}: {
  position: Vec3;
  label: string;
  color: string;
  active?: boolean;
  connected?: boolean;
  labelOffset?: Vec3;
  onClick?: () => void;
}) {
  const ref = useRef<THREE.Mesh>(null);

  

  const bg = connected ? '#4caf50' : color;
  const off: Vec3 = labelOffset ?? [0, 1.1, 0];

  return (
    <group position={position}>
      <mesh ref={ref}>
        <sphereGeometry args={[active ? 0.038 : 0.025, 16, 16]} />
        <meshStandardMaterial
          color={bg}
          emissive={bg}
          emissiveIntensity={active ? 2.5 : 1.0}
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
      />
      <Html center distanceFactor={6} position={off} zIndexRange={[20, 40]}>
        <button
          onClick={(e) => {
            e.stopPropagation();
            onClick?.();
          }}
          style={{
            background: active
              ? color
              : connected
                ? '#1b5e20'
                : 'rgba(0,0,0,0.82)',
            border: `2px solid ${bg}`,
            color: active ? '#000' : '#fff',
            padding: '4px 10px',
            borderRadius: '8px',
            fontSize: '12px',
            fontWeight: 800,
            whiteSpace: 'nowrap',
            cursor: onClick ? 'pointer' : 'default',
            pointerEvents: 'auto',
            boxShadow: active ? `0 0 14px ${color}` : 'none',
          }}
        >
          {connected ? '✓ ' : ''}
          {label}
        </button>
      </Html>
    </group>
  );
}

// ── PinMarker ─────────────────────────────────────────────────────────────

function PinMarker({
  position,
  label,
  color,
  active,
  dim,
  connected,
  onClick,
}: {
  position: Vec3;
  label: string;
  color: string;
  active?: boolean;
  dim?: boolean;
  connected?: boolean;
  onClick?: () => void;
}) {
  const ref = useRef<THREE.Mesh>(null);

  

  const bg = connected ? '#4caf50' : color;

  return (
    <group position={position}>
      <mesh ref={ref}>
        <cylinderGeometry
          args={[active ? 0.07 : 0.05, active ? 0.07 : 0.05, 0.04, 16]}
        />
        <meshStandardMaterial
          color={bg}
          emissive={bg}
          emissiveIntensity={active ? 2.0 : dim ? 0.2 : 0.8}
          toneMapped={false}
          transparent
          opacity={dim ? 0.4 : 1}
        />
      </mesh>
      <Line points={[[0,0,0],[0,0.85,0]]} color={bg} lineWidth={1.5} dashed dashSize={0.09} gapSize={0.07} transparent opacity={dim ? 0.35 : 0.85} />
      <Html
        center
        distanceFactor={6}
        position={[0, 0.85, 0]}
        zIndexRange={[20, 40]}
      >
        <button
          onClick={(e) => {
            e.stopPropagation();
            onClick?.();
          }}
          style={{
            background: active
              ? color
              : connected
                ? '#1b5e20'
                : 'rgba(0,0,0,0.82)',
            border: `1.5px solid ${bg}`,
            color: active ? '#000' : '#fff',
            padding: '2px 6px',
            borderRadius: '5px',
            fontSize: '9px',
            fontWeight: 700,
            whiteSpace: 'nowrap',
            cursor: onClick ? 'pointer' : 'default',
            pointerEvents: onClick ? 'auto' : 'none',
            opacity: dim ? 0.45 : 1,
            boxShadow: active ? `0 0 14px ${color}` : 'none',
          }}
        >
          {connected ? '✓ ' : ''}
          {label}
        </button>
      </Html>
    </group>
  );
}

// ── Stage ─────────────────────────────────────────────────────────────────

function Stage() {
  return (
    <>
      <ambientLight intensity={1.1} />
      <directionalLight
        position={[5, 9, 5]}
        intensity={1.5}
        castShadow
        shadow-mapSize={[2048, 2048]}
      />
      <directionalLight position={[-5, 5, 3]} intensity={0.7} />
      <Grid
        args={[40, 40]}
        position={[0, FLOOR_Y, 0]}
        cellSize={0.6}
        cellThickness={0.4}
        cellColor="#1a2e1a"
        sectionSize={3}
        sectionThickness={0.8}
        sectionColor="#243824"
        fadeDistance={26}
        infiniteGrid
      />
      <DiyContactShadows
        position={[0, FLOOR_Y + 0.01, 0]}
        opacity={0.5}
        scale={20}
        blur={2}
      />
      <hemisphereLight args={['#e2e8f0', '#334155', 0.55]} />
    </>
  );
}

// ── Scene ─────────────────────────────────────────────────────────────────

function Scene({
  onStatus,
  placedComponents,
}: {
  onStatus: (msg: string, ok: boolean) => void;
  placedComponents: Set<string>;
}) {
  const board = useArduinoGeom(BOARD_W);
  const pins = useMemo(
    () => computePins(board.box, board.top),
    [board],
  );
  const sensor = useSensor(2.4);
  const sensorModule = useSensorModule(2.0);

  // Sensor module close to right-side power pins (5V/GND/A0), LED close to left digital pins (D7/GND2)
  const midZ = (board.box.min.z + board.box.max.z) * 0.5;
  const modulePos: Vec3 = [board.box.max.x + 1.6, FLOOR_Y + 0.9, midZ];
  const sensorPos: Vec3 = [board.box.max.x + 4.2, FLOOR_Y + 0.5, midZ];
  const ledPos: Vec3 = [board.box.min.x - 1.8, FLOOR_Y + 6.5, midZ];

  const sensorPlaced = placedComponents.has('sensor-probe');
  const modulePropsPlaced = placedComponents.has('sensor-module');
  const ledPlaced = placedComponents.has('led');

  const terms = useMemo<Record<string, Vec3>>(
    () => ({
      ...(modulePropsPlaced
        ? computeSensorTerminals(sensorModule.localBox, modulePos)
        : {}),
      ...(sensorPlaced
        ? computeProbeTerminals(sensor.localBox, sensorPos)
        : {}),
      ...(ledPlaced
        ? {
          'led-anode': [ledPos[0] - 0.22, FLOOR_Y + 0.5, ledPos[2]] as Vec3,
          'led-cathode': [ledPos[0] + 0.22, FLOOR_Y + 0.5, ledPos[2]] as Vec3,
        }
        : {}),
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [sensorModule.localBox, sensor.localBox, modulePos[0], modulePos[2], sensorPos[0], sensorPos[2], ledPos[0], ledPos[2], modulePropsPlaced, sensorPlaced, ledPlaced],
  );

  const {
    selected, setSelected, connections, setConnections, probeConnections, setProbeConnections,
  } = useWiringLabSession();
  // probe-module connections stored separately
  const done = Object.keys(connections).length + Object.keys(probeConnections).length;
  const totalTerms = getRequiredWireCount(placedComponents);
  const circuitComplete = isSoilCircuitComplete(placedComponents, connections, probeConnections);

  const handlePin = (pinId: string) => {
    if (!selected) {
      onStatus('Step 1: click a glowing terminal on a component first.', false);
      return;
    }
    if (CORRECT_CONNECTIONS[selected] === pinId) {
      const next = { ...connections, [selected]: pinId };
      setConnections(next);
      onStatus(
        `✓ ${TERM_META[selected].label} → ${PIN_META[pinId].label} connected! (${Object.keys(next).length}/${totalTerms})`,
        true,
      );
      setSelected(null);
    } else {
      onStatus(
        `✗ ${TERM_META[selected].label} does not go to ${PIN_META[pinId].label}. Try the glowing pin.`,
        false,
      );
    }
  };

  const DISPLAY_ONLY_TERMS = new Set(['screw-a', 'screw-b']);

  const handleTerminal = (termId: string) => {
    const isProbe = termId in PROBE_MODULE_CONNECTIONS;
    const isModule = Object.values(PROBE_MODULE_CONNECTIONS).includes(termId);
    if (isProbe && probeConnections[termId]) {
      onStatus(`${TERM_META[termId].label} is already connected.`, true);
      return;
    }
    if (!isProbe && !isModule && connections[termId]) {
      onStatus(`${TERM_META[termId].label} is already connected.`, true);
      return;
    }
    // If a module terminal is selected first and user clicks a probe terminal
    if (selected && Object.values(PROBE_MODULE_CONNECTIONS).includes(selected) && isProbe) {
      if (PROBE_MODULE_CONNECTIONS[termId] === selected) {
        const next = { ...probeConnections, [termId]: selected };
        setProbeConnections(next);
        onStatus(
          `✓ ${TERM_META[termId].label} → ${TERM_META[selected].label} connected! (${Object.keys(connections).length + Object.keys(next).length}/${totalTerms})`,
          true,
        );
        setSelected(null);
      } else {
        onStatus(`✗ ${TERM_META[termId].label} does not connect to ${TERM_META[selected].label}.`, false);
      }
      return;
    }
    // If a probe terminal is selected and user clicks the matching module terminal
    if (selected && selected in PROBE_MODULE_CONNECTIONS && isModule) {
      const expected = PROBE_MODULE_CONNECTIONS[selected];
      if (expected === termId) {
        const next = { ...probeConnections, [selected]: termId };
        setProbeConnections(next);
        onStatus(
          `✓ ${TERM_META[selected].label} → ${TERM_META[termId].label} connected! (${Object.keys(connections).length + Object.keys(next).length}/${totalTerms})`,
          true,
        );
        setSelected(null);
      } else {
        onStatus(
          `✗ ${TERM_META[selected].label} does not connect to ${TERM_META[termId].label}.`,
          false,
        );
      }
      return;
    }
    setSelected(termId);
    const hint = isProbe
      ? `${TERM_META[termId].label} selected — click the matching Module pin.`
      : isModule
        ? `${TERM_META[termId].label} selected — click the matching Probe pin.`
        : `${TERM_META[termId].label} selected — now click the correct Arduino pin on the board.`;
    onStatus(hint, true);
  };

  const usedPins = new Set(Object.values(connections));

  const visiblePinIds = new Set([
    ...(modulePropsPlaced ? ['5V', 'GND1', 'A0'] : []),
    ...(ledPlaced ? ['D7', 'GND2'] : []),
  ]);

  return (
    <group>
      <Stage />
      <primitive object={board.object} />

      {sensorPlaced && (
        <group position={sensorPos} rotation={SENSOR_LAY_ROT}>
          <primitive object={sensor.object} />
        </group>
      )}

      {modulePropsPlaced && (
        <group position={modulePos}>
          <primitive object={sensorModule.object} />
        </group>
      )}

      {ledPlaced && (
        <Suspense fallback={null}>
          <LEDGrounded
            position={[ledPos[0], FLOOR_Y + 0.45, ledPos[2]]}
            lit={circuitComplete}
          />
        </Suspense>
      )}

      {Object.entries(pins)
        .filter(([k]) => visiblePinIds.has(k))
        .map(([k, p]) => (
          <PinMarker
            key={k}
            position={p}
            label={PIN_META[k].label}
            color={PIN_META[k].color}
            active={false}
            dim={false}
            connected={usedPins.has(k)}
            onClick={() => handlePin(k)}
          />
        ))}

      {Object.entries(terms).map(([k, p]) => (
        <Terminal
          key={k}
          position={p}
          label={TERM_META[k].label}
          color={TERM_META[k].color}
          active={selected === k}
          connected={
            !!connections[k] ||
            !!probeConnections[k] ||
            Object.values(probeConnections).includes(k)
          }
          labelOffset={TERM_LABEL_OFFSET[k]}
          onClick={DISPLAY_ONLY_TERMS.has(k) ? undefined : () => handleTerminal(k)}
        />
      ))}

      {Object.entries(connections).map(([termId, pinId]) => {
        const from = terms[termId];
        const to = pins[pinId];
        if (!from || !to) return null;
        return <Wire key={termId} from={from} to={to} color={WIRE_COLOR[termId]} />;
      })}

      {Object.entries(probeConnections).map(([probeId, moduleId]) => (
        terms[probeId] && terms[moduleId] ? (
          <Wire
            key={probeId}
            from={terms[probeId]}
            to={terms[moduleId]}
            color={WIRE_COLOR[probeId]}
          />
        ) : null
      ))}
    </group>
  );
}

// ── Preload ───────────────────────────────────────────────────────────────

useDiyGltf.preload(SOIL_PART_MODELS.arduino);
useDiyGltf.preload(SOIL_PART_MODELS.led);
useDiyGltf.preload(SOIL_PART_MODELS.sensorProbe);
useDiyGltf.preload(SOIL_PART_MODELS.sensorModule);

// ── COMPONENT_DEFS ─────────────────────────────────────────────────────────

const COMPONENT_DEFS = [
  {
    id: 'sensor-module',
    label: 'Sensor Module (PCB)',
    description: 'Drag onto the board to place it',
    modelUrl: SOIL_PART_MODELS.sensorModule,
  },
  {
    id: 'sensor-probe',
    label: 'Sensor Probe',
    description: 'Drag onto the board to place it',
    modelUrl: SOIL_PART_MODELS.sensorProbe,
  },
  {
    id: 'led',
    label: 'LED',
    description: 'Drag onto the board to place it',
    modelUrl: SOIL_PART_MODELS.led,
  },
];

const SOIL_CIRCUIT_LEGEND = [
  { label: 'VCC → 5V', color: '#ff5252' },
  { label: 'GND → GND', color: '#90a4ae' },
  { label: 'AOUT → A0', color: '#40c4ff' },
  { label: 'LED → D7', color: '#ffd740' },
];

// ── Public component ──────────────────────────────────────────────────────

export interface WiringLabOptionBProps {
  onComplete?: () => void;
}

export default function WiringLabOptionB({ onComplete }: WiringLabOptionBProps) {
  return (
    <WiringLabShell
      sessionKey="class6-soil-detection"
      componentDefs={COMPONENT_DEFS}
      totalConnections={TOTAL_WIRE_CONNECTIONS}
      completeToken={`${TOTAL_WIRE_CONNECTIONS}/${TOTAL_WIRE_CONNECTIONS}`}
      circuitLegend={SOIL_CIRCUIT_LEGEND}
      circuitSpec={{
        correctConnections: CORRECT_CONNECTIONS,
        requiredComponentIds: [...REQUIRED_COMPONENT_IDS],
        probeModuleConnections: PROBE_MODULE_CONNECTIONS,
      }}
      onComplete={onComplete}
      renderScene={({ onStatus, placedComponents }) => (
        <Scene onStatus={onStatus} placedComponents={placedComponents} />
      )}
    />
  );
}
