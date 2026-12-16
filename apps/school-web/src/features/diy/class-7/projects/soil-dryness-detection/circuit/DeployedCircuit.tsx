'use client';

import { useMemo } from 'react';
import { Line } from '@react-three/drei';

import * as THREE from 'three';
import type { AssemblyLayoutSnapshot, ComponentLayoutEntry } from '@/features/diy/shared/assembly/assemblySnapshot';
import type { Vec3 } from '@/features/diy/shared/virtual-deployment-arena/types';
import type { LedVisualState } from '@/features/diy/shared/virtual-deployment-arena/arduino/ledState';
import { DeployLedOutput } from '@/features/diy/shared/virtual-deployment-arena/hardware/DeployLedOutput';
import { OledScreenMesh } from '@/features/diy/shared/virtual-deployment-arena/three/OledScreenMesh';
import { SOIL_PROBE_GLB_URL } from './soilProbeModel';
import { SOIL_PART_MODELS } from '../soilDrynessAssets';
import { useDiyGltf } from '@/features/diy/shared/models';

function useScaledClone(url: string, targetSize: number) {
  const { scene } = useDiyGltf(url);
  return useMemo(() => {
    const clone = scene.clone(true);
    const box = new THREE.Box3().setFromObject(clone);
    const size = box.getSize(new THREE.Vector3());
    clone.scale.setScalar(targetSize / Math.max(size.x, size.y, size.z));
    const b2 = new THREE.Box3().setFromObject(clone);
    clone.position.sub(b2.getCenter(new THREE.Vector3()));
    clone.position.y += b2.getSize(new THREE.Vector3()).y / 2;
    clone.traverse((c) => {
      const m = c as THREE.Mesh;
      if (m.isMesh) {
        m.castShadow = false;
        m.receiveShadow = true;
      }
    });
    return clone;
  }, [scene, targetSize]);
}

function useArduinoClone(boardWidth: number) {
  const { scene } = useDiyGltf(SOIL_PART_MODELS.arduino);
  return useMemo(() => {
    const clone = scene.clone(true);
    const box = new THREE.Box3().setFromObject(clone);
    clone.scale.setScalar(boardWidth / (box.max.x - box.min.x));
    const box2 = new THREE.Box3().setFromObject(clone);
    clone.position.x -= (box2.max.x + box2.min.x) / 2;
    clone.position.z -= (box2.max.z + box2.min.z) / 2;
    clone.position.y -= box2.min.y;
    clone.traverse((c) => {
      const m = c as THREE.Mesh;
      if (m.isMesh) {
        m.castShadow = false;
        m.receiveShadow = true;
      }
    });
    return clone;
  }, [scene, boardWidth]);
}

function DeployWire({ from, to, color }: { from: Vec3; to: Vec3; color: string }) {
  const points = useMemo(() => {
    const mid: Vec3 = [(from[0] + to[0]) / 2, from[1] + 0.35, (from[2] + to[2]) / 2];
    return [from, mid, to] as Vec3[];
  }, [from, to]);
  return <Line points={points} color={color} lineWidth={2} />;
}

function DeployOled({
  comp,
  oledText,
  isDry,
}: {
  comp: ComponentLayoutEntry;
  oledText: string;
  isDry: boolean;
}) {
  const model = useScaledClone(comp.modelUrl, comp.scale ?? 1.6);
  return (
    <group position={comp.position} rotation={comp.rotation}>
      <primitive object={model} />
      <OledScreenMesh text={oledText} isDry={isDry} />
    </group>
  );
}

function DeployGeneric({ comp }: { comp: ComponentLayoutEntry }) {
  const model = useScaledClone(comp.modelUrl, comp.scale ?? 1);
  return (
    <group position={comp.position} rotation={comp.rotation}>
      <primitive object={model} />
    </group>
  );
}

/** LED sitting on the Arduino board — football centre placement. */
const ARDUINO_LED_POS: Vec3 = [1.15, 0.55, -0.55];

export interface DeployedCircuitProps {
  layout: AssemblyLayoutSnapshot;
  scale?: number;
  ledVisualState: LedVisualState;
  oledText: string;
  isDry: boolean;
  /** Mount LED on the Arduino board. */
  ledOnArduino?: boolean;
  /** Hide the large black lab bench (stadium pitch uses grass only). */
  hidePlatform?: boolean;
}

/** Renders the student's exact assembled circuit from a saved layout snapshot */
export function DeployedCircuit({
  layout,
  scale = 0.42,
  ledVisualState,
  oledText,
  isDry,
  ledOnArduino = false,
  hidePlatform = false,
}: DeployedCircuitProps) {
  const arduino = useArduinoClone(5.2);
  const arduinoComp = layout.components.find((c) => c.id === 'arduino');
  const others = layout.components.filter(
    (c) => c.id !== 'arduino' && c.id !== 'sensor-probe' && !(ledOnArduino && c.id === 'led'),
  );
  const benchWires = layout.wires.filter(
    (w) => w.id !== 'probe-a' && w.id !== 'probe-b',
  );

  return (
    <group scale={scale}>
      {!hidePlatform && (
        <mesh position={layout.platform.position} receiveShadow>
          <boxGeometry args={layout.platform.size} />
          <meshStandardMaterial color="#1a1a1a" roughness={0.85} />
        </mesh>
      )}

      {arduinoComp && (
        <group position={arduinoComp.position}>
          <primitive object={arduino} />
        </group>
      )}

      {ledOnArduino && (
        <group position={ARDUINO_LED_POS}>
          <DeployLedOutput state={ledVisualState} scale={1.35} modelUrl={SOIL_PART_MODELS.led} />
        </group>
      )}

      {others.map((comp) => {
        if (comp.id === 'led') {
          return (
            <DeployLedOutput
              key={comp.id}
              position={comp.position}
              state={ledVisualState}
              scale={comp.scale ?? 0.8}
              modelUrl={SOIL_PART_MODELS.led}
            />
          );
        }
        if (comp.id === 'oled') {
          return (
            <DeployOled key={comp.id} comp={comp} oledText={oledText} isDry={isDry} />
          );
        }
        return <DeployGeneric key={comp.id} comp={comp} />;
      })}

      {benchWires.map((w) => (
        <DeployWire key={w.id} from={w.from} to={w.to} color={w.color} />
      ))}
    </group>
  );
}

useDiyGltf.preload(SOIL_PART_MODELS.arduino);
useDiyGltf.preload(SOIL_PART_MODELS.led);
useDiyGltf.preload(SOIL_PROBE_GLB_URL);
useDiyGltf.preload(SOIL_PART_MODELS.sensorModule);
useDiyGltf.preload(SOIL_PART_MODELS.oled);
