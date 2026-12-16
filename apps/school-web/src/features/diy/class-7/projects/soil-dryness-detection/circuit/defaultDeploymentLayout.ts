import type { AssemblyLayoutSnapshot } from '@/features/diy/shared/assembly/assemblySnapshot';
import { SOIL_PROBE_GLB_URL } from './soilProbeModel';
import { SOIL_PART_MODELS } from '../soilDrynessAssets';

/** Default deployed layout when Part A snapshot is not saved yet — matches assembly positions */
export const DEFAULT_SOIL_DEPLOYMENT_LAYOUT: AssemblyLayoutSnapshot = {
  platform: { position: [0, -0.18, 0], size: [8, 0.12, 6] },
  components: [
    { id: 'arduino', modelUrl: SOIL_PART_MODELS.arduino, position: [0, -0.14, 0], scale: 5.2 },
    {
      id: 'sensor-module',
      modelUrl: SOIL_PART_MODELS.sensorModule,
      position: [-2.4, 0.08, 0.6],
      scale: 1.8,
    },
    {
      id: 'sensor-probe',
      modelUrl: SOIL_PROBE_GLB_URL,
      position: [-3.2, 0.2, 1.2],
      rotation: [-Math.PI / 2, 0, 0],
      scale: 2.2,
    },
    { id: 'led', modelUrl: SOIL_PART_MODELS.led, position: [2.2, 0.12, -0.4], scale: 0.8 },
    {
      id: 'oled',
      modelUrl: SOIL_PART_MODELS.oled,
      position: [1.8, 0.2, 0.8],
      scale: 1.6,
    },
  ],
  wires: [
    { id: 'sensor-vcc', from: [-2.1, 0.25, 0.5], to: [-0.8, 0.1, 0.2], color: '#e53935' },
    { id: 'sensor-gnd', from: [-2.1, 0.15, 0.5], to: [-0.8, -0.05, 0.2], color: '#424242' },
    { id: 'sensor-aout', from: [-2.1, 0.2, 0.5], to: [-0.5, 0.05, 0.2], color: '#2196f3' },
    { id: 'led-anode', from: [2.1, 0.2, -0.35], to: [0.9, 0.08, -0.1], color: '#fdd835' },
    { id: 'led-cathode', from: [2.1, 0.12, -0.35], to: [0.9, -0.02, -0.1], color: '#424242' },
    { id: 'probe-a', from: [-3.0, 0.35, 1.1], to: [-2.3, 0.22, 0.65], color: '#e53935' },
    { id: 'probe-b', from: [-3.0, 0.28, 1.1], to: [-2.3, 0.18, 0.65], color: '#424242' },
  ],
};
