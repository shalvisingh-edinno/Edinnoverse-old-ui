import type { AssemblyLayoutSnapshot } from '@/features/diy/shared/assembly/assemblySnapshot';

/** Rover-mounted layout mirroring Part A assembly positions (scaled for Mars rover). */
export const OBSTACLE_ROVER_CIRCUIT_LAYOUT: AssemblyLayoutSnapshot = {
  platform: { position: [0, 0.58, 0], size: [1.6, 0.1, 2.2] },
  components: [
    { id: 'arduino', modelUrl: '/models/common/arduino-uno.glb', position: [-0.35, 0.08, 0], scale: 1.1 },
    { id: 'ultrasonic', modelUrl: '/models/common/Ultrasonic Sensor.glb', position: [0.45, 0.2, 0.85], rotation: [0, 0, 0], scale: 0.5 },
    { id: 'led', modelUrl: '/models/common/led.glb', position: [0.65, 0.28, 0.35], scale: 0.3 },
    { id: 'buzzer', modelUrl: '/models/common/Buzzer.glb', position: [-0.15, 0.18, -0.35], scale: 0.35 },
  ],
  wires: [],
};

export const OBSTACLE_ASSEMBLY_SESSION_KEY = 'class6-obstacle-alert';
export const OBSTACLE_PROJECT_ID = 'obstacle-alert-system';
