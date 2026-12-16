'use client';

import { useMemo } from 'react';
import { Line } from '@react-three/drei';
import type { AssemblyLayoutSnapshot } from '@/features/diy/shared/assembly/assemblySnapshot';
import type { LedVisualState } from '@/features/diy/shared/virtual-deployment-arena/arduino/ledState';
import { DeployLedOutput } from '@/features/diy/shared/virtual-deployment-arena/hardware/DeployLedOutput';
import { LED_GLB_URL } from '@/features/diy/shared/virtual-deployment-arena/hardware/ledModel';
import type { Vec3 } from '@/features/diy/shared/virtual-deployment-arena/types';
import {
  PART_A_PROBE_SCALE,
  SENSOR_LAY_ROT,
  SOIL_PROBE_GLB_URL,
  useSoilProbeGlb,
} from './soilProbeModel';

export const FIELD_PROBE_WORLD_SCALE = 1.08;
const BURIED_DEPTH = 0.34;
const BENCH_SCALE = 0.42;
/** Field LED uses same GLB as Part A, scaled up for pitch visibility */
const FIELD_LED_SCALE = 2.2;

function addVec(a: Vec3, b: Vec3): Vec3 {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}

function scaleVec(v: Vec3, s: number): Vec3 {
  return [v[0] * s, v[1] * s, v[2] * s];
}

function benchToWorld(local: Vec3, anchor: Vec3, benchScale = BENCH_SCALE): Vec3 {
  return addVec(anchor, scaleVec(local, benchScale));
}

function FieldWire({ from, to, color }: { from: Vec3; to: Vec3; color: string }) {
  const points = useMemo(() => {
    const midY = Math.max(from[1], to[1]) + 1.8;
    const mid: Vec3 = [(from[0] + to[0]) / 2, midY, (from[2] + to[2]) / 2];
    return [from, mid, to] as Vec3[];
  }, [from, to]);

  return <Line points={points} color={color} lineWidth={2.5} />;
}

export interface DeployedFieldProbeProps {
  layout?: AssemblyLayoutSnapshot | null;
  soilSurfaceY: number;
  soilPosition: Vec3;
  deviceAnchor: Vec3;
  benchScale?: number;
  /** IF moisture < threshold → 'on', ELSE → 'off' (from Arduino block program) */
  ledVisualState: LedVisualState;
  /** When false, LED stays on the Arduino bench only (football arena). */
  mountLedOnProbe?: boolean;
  /** When false, hide arched probe↔Arduino jumper lines (football pitch). */
  showFieldWires?: boolean;
}

/**
 * Large Part A soil probe in the pitch.
 * Optionally mounts `led.glb` on the probe arm (farm layout); football mounts LED on Arduino.
 */
export function DeployedFieldProbe({
  layout,
  soilSurfaceY,
  soilPosition,
  deviceAnchor,
  benchScale = BENCH_SCALE,
  ledVisualState,
  mountLedOnProbe = true,
  showFieldWires = true,
}: DeployedFieldProbeProps) {
  const { object, height } = useSoilProbeGlb(PART_A_PROBE_SCALE);

  const probeWires = layout?.wires.filter((w) => w.id === 'probe-a' || w.id === 'probe-b') ?? [];
  const ledBenchWire = layout?.wires.find((w) => w.id === 'led-anode');

  const worldHeight = height * FIELD_PROBE_WORLD_SCALE;
  const buried = worldHeight * BURIED_DEPTH;
  const probeWorldBase: Vec3 = [
    soilPosition[0],
    soilSurfaceY - buried,
    soilPosition[2],
  ];

  /** LED arm extends from upper probe body — clearly visible beside probe */
  const ledMountY = worldHeight * 0.72;
  const ledWorldPos: Vec3 = [
    probeWorldBase[0] + 0.42,
    probeWorldBase[1] + ledMountY,
    probeWorldBase[2] + 0.12,
  ];

  const wireConnections = useMemo(() => {
    const connections: Array<{ id: string; from: Vec3; to: Vec3; color: string }> = [];

    if (probeWires.length > 0) {
      const topY = probeWorldBase[1] + worldHeight * 0.82;
      const offsets: Record<string, number> = { 'probe-a': -0.08, 'probe-b': 0.08 };
      for (const wire of probeWires) {
        const xOff = offsets[wire.id] ?? 0;
        const fieldTerminal: Vec3 = [probeWorldBase[0] + xOff, topY, probeWorldBase[2]];
        const moduleTerminal = benchToWorld(wire.to, deviceAnchor, benchScale);
        connections.push({ id: wire.id, from: fieldTerminal, to: moduleTerminal, color: wire.color });
      }
    }

    if (mountLedOnProbe && ledBenchWire) {
      const benchLedTerminal = benchToWorld(ledBenchWire.from, deviceAnchor, benchScale);
      connections.push({
        id: 'field-led',
        from: ledWorldPos,
        to: benchLedTerminal,
        color: ledBenchWire.color,
      });
    }

    return connections;
  }, [
    probeWires,
    ledBenchWire,
    probeWorldBase,
    worldHeight,
    deviceAnchor,
    benchScale,
    ledWorldPos,
    mountLedOnProbe,
  ]);

  return (
    <group>
      <group
        position={probeWorldBase}
        rotation={[SENSOR_LAY_ROT[0], SENSOR_LAY_ROT[1], SENSOR_LAY_ROT[2] + Math.PI / 2]}
        scale={FIELD_PROBE_WORLD_SCALE}
      >
        <primitive object={object} />
      </group>

      {mountLedOnProbe && (
        <group position={ledWorldPos}>
          <mesh position={[-0.18, -0.04, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.025, 0.025, 0.22, 8]} />
            <meshStandardMaterial color="#78909c" metalness={0.5} />
          </mesh>
          <DeployLedOutput state={ledVisualState} scale={FIELD_LED_SCALE} />
        </group>
      )}

      {showFieldWires &&
        wireConnections.map((w) => (
          <FieldWire key={w.id} from={w.from} to={w.to} color={w.color} />
        ))}
    </group>
  );
}

export { SOIL_PROBE_GLB_URL, LED_GLB_URL };
