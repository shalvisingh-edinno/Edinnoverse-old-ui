import type { Vec3 } from '../../../../shared/virtual-deployment-arena/types';
import type { AssemblyLayoutSnapshot, WireLayoutEntry, ComponentLayoutEntry } from '../../../../shared/assembly/assemblySnapshot';
import { SOIL_PROBE_GLB_URL, PART_A_PROBE_SCALE } from './soilProbeModel';
import { SOIL_PART_MODELS } from '../soilDrynessAssets';

export const SOIL_CIRCUIT_MODELS: Record<string, { url: string; scale: number }> = {
  arduino: { url: SOIL_PART_MODELS.arduino, scale: 5.2 },
  'sensor-module': { url: SOIL_PART_MODELS.sensorModule, scale: 1.8 },
  'sensor-probe': { url: SOIL_PROBE_GLB_URL, scale: PART_A_PROBE_SCALE },
  led: { url: SOIL_PART_MODELS.led, scale: 0.8 },
  oled: { url: SOIL_PART_MODELS.oled, scale: 1.6 },
};

export const SOIL_WIRE_COLORS: Record<string, string> = {
  'sensor-vcc': '#e53935',
  'sensor-gnd': '#424242',
  'sensor-aout': '#2196f3',
  'led-anode': '#fdd835',
  'led-cathode': '#424242',
  'oled-vcc': '#e53935',
  'oled-gnd': '#424242',
  'oled-sda': '#ab47bc',
  'oled-scl': '#26a69a',
  'probe-a': '#e53935',
  'probe-b': '#424242',
};

export const SENSOR_LAY_ROT: Vec3 = [-Math.PI / 2, 0, 0];

export interface SoilCircuitLayoutInput {
  placedComponents: Set<string> | string[];
  connections: Record<string, string>;
  probeConnections: Record<string, string>;
  /** Precomputed from assembly scene — terminal & pin world positions */
  terms: Record<string, Vec3>;
  pins: Record<string, Vec3>;
  componentPositions: {
    probe?: Vec3;
    module?: Vec3;
    led?: Vec3;
    oled?: Vec3;
  };
}

export function buildSoilCircuitLayout(input: SoilCircuitLayoutInput): AssemblyLayoutSnapshot {
  const placed = new Set(input.placedComponents);
  const components: ComponentLayoutEntry[] = [
    {
      id: 'arduino',
      modelUrl: SOIL_CIRCUIT_MODELS.arduino.url,
      position: [0, -0.14, 0],
      scale: SOIL_CIRCUIT_MODELS.arduino.scale,
    },
  ];

  if (placed.has('sensor-module') && input.componentPositions.module) {
    components.push({
      id: 'sensor-module',
      modelUrl: SOIL_CIRCUIT_MODELS['sensor-module'].url,
      position: input.componentPositions.module,
      scale: SOIL_CIRCUIT_MODELS['sensor-module'].scale,
    });
  }
  if (placed.has('sensor-probe') && input.componentPositions.probe) {
    components.push({
      id: 'sensor-probe',
      modelUrl: SOIL_CIRCUIT_MODELS['sensor-probe'].url,
      position: input.componentPositions.probe,
      rotation: SENSOR_LAY_ROT,
      scale: SOIL_CIRCUIT_MODELS['sensor-probe'].scale,
    });
  }
  if (placed.has('led') && input.componentPositions.led) {
    components.push({
      id: 'led',
      modelUrl: SOIL_CIRCUIT_MODELS.led.url,
      position: input.componentPositions.led,
      scale: SOIL_CIRCUIT_MODELS.led.scale,
    });
  }
  if (placed.has('oled') && input.componentPositions.oled) {
    components.push({
      id: 'oled',
      modelUrl: SOIL_CIRCUIT_MODELS.oled.url,
      position: input.componentPositions.oled,
      scale: SOIL_CIRCUIT_MODELS.oled.scale,
    });
  }

  const wires: WireLayoutEntry[] = [];

  Object.entries(input.connections).forEach(([termId, pinId]) => {
    const from = input.terms[termId];
    const to = input.pins[pinId];
    if (from && to) {
      wires.push({
        id: termId,
        from,
        to,
        color: SOIL_WIRE_COLORS[termId] ?? '#888888',
      });
    }
  });

  Object.entries(input.probeConnections).forEach(([probeTermId, moduleTermId]) => {
    const from = input.terms[probeTermId];
    const to = input.terms[moduleTermId];
    if (from && to) {
      wires.push({
        id: probeTermId,
        from,
        to,
        color: SOIL_WIRE_COLORS[probeTermId] ?? '#e53935',
      });
    }
  });

  return {
    components,
    wires,
    platform: { position: [0, -0.18, 0], size: [8, 0.12, 6] },
  };
}
