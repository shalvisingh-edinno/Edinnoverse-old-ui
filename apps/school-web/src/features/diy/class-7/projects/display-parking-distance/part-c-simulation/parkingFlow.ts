import { loadParkingDistanceProgram } from '../programStorage';
import {
  CAUTION_DISTANCE_CM,
  DANGER_DISTANCE_CM,
  DEFAULT_THRESHOLD_CM,
  FAR_DISTANCE_CM,
  RAMP_CLIMB_GATE_POS,
  type SelectedCar,
} from './parkingTypes';

export interface ParkingSensorReading {
  distanceCm: number;
  nearestObstacle: string;
  sideLeftCm: number;
  sideRightCm: number;
  rearDistCm: number;
  redLed: boolean;
  greenLed: boolean;
  blueLed: boolean;
  buzzerActive: boolean;
  oledText: string;
  statusText: string;
  beepSpeed: 'none' | 'slow' | 'medium' | 'fast';
}

export function isProgramReady(): boolean {
  if (typeof window === 'undefined') return true;
  const saved = loadParkingDistanceProgram();
  return Boolean(saved && saved.loopBlocks && saved.loopBlocks.length >= 4);
}

export function getActiveThreshold(): number {
  if (typeof window === 'undefined') return DEFAULT_THRESHOLD_CM;
  const saved = loadParkingDistanceProgram();
  return saved?.threshold ?? DEFAULT_THRESHOLD_CM;
}

export interface Obstacle {
  name: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export const GARAGE_OBSTACLES: Obstacle[] = [
  // Pillar / Wall Behind Bay 01
  { name: 'Bay 01 Pillar', minX: -0.7, maxX: 0.7, minZ: -7.2, maxZ: -5.8 },
  // Garage Rear Wall
  { name: 'Rear Garage Wall', minX: -14.0, maxX: 14.0, minZ: -7.5, maxZ: -5.9 },
  // Left Row Horizontal Parked Cars (rot 90°: minX: -9.8, maxX: -5.2)
  { name: 'White Town Car (Bay L1)', minX: -9.8, maxX: -5.2, minZ: -4.3, maxZ: -2.1 },
  { name: 'Red Mini (Bay L2)', minX: -9.8, maxX: -5.2, minZ: -1.6, maxZ: 0.6 },
  { name: 'White Town Car (Bay L3)', minX: -9.8, maxX: -5.2, minZ: 1.1, maxZ: 3.3 },
  // Right Row Horizontal Parked Cars (rot -90°: minX: 5.2, maxX: 9.8)
  { name: 'Red Mini (Bay R1)', minX: 5.2, maxX: 9.8, minZ: -4.3, maxZ: -2.1 },
  { name: 'White Town Car (Bay R2)', minX: 5.2, maxX: 9.8, minZ: -1.6, maxZ: 0.6 },
  { name: 'Red Mini (Bay R3)', minX: 5.2, maxX: 9.8, minZ: 1.1, maxZ: 3.3 },
  // Security Guard
  { name: 'Security Guard', minX: 2.0, maxX: 3.4, minZ: -6.5, maxZ: -4.6 },
  // Left Garage Side Wall
  { name: 'Left Wall', minX: -12.5, maxX: -11.0, minZ: -7.0, maxZ: 14.0 },
  // Right Garage Side Wall
  { name: 'Right Wall', minX: 11.0, maxX: 12.5, minZ: -7.0, maxZ: 14.0 },
  // Entrance Gate Post Left
  { name: 'Gate Post Left', minX: -3.8, maxX: -2.0, minZ: 13.5, maxZ: 14.8 },
  // Entrance Gate Post Right
  { name: 'Gate Post Right', minX: 2.0, maxX: 3.8, minZ: 13.5, maxZ: 14.8 },
];

/** Closed ramp boom — aligned with RAMP_CLIMB_GATE_POS. */
export const RAMP_GATE_OBSTACLE: Obstacle = {
  name: 'Ramp Gate',
  minX: RAMP_CLIMB_GATE_POS[0] - 4.5,
  maxX: RAMP_CLIMB_GATE_POS[0] + 4.5,
  minZ: RAMP_CLIMB_GATE_POS[2] - 1.2,
  maxZ: RAMP_CLIMB_GATE_POS[2] + 0.8,
};

/** Walls only while on the ramp / upper deck — no ground-floor fleet overlap. */
export const RAMP_CLIMB_OBSTACLES: Obstacle[] = [
  { name: 'Rear Garage Wall', minX: -14.0, maxX: 14.0, minZ: -7.5, maxZ: -5.9 },
  { name: 'Left Wall', minX: -12.5, maxX: -11.0, minZ: -7.0, maxZ: 14.0 },
];

export const CAR_PHYSICS: Record<SelectedCar, { halfLen: number; halfWid: number }> = {
  town_car: { halfLen: 2.4, halfWid: 0.95 },
  mini_cooper: { halfLen: 1.9, halfWid: 0.82 },
};

export function getCarFootprintAabb(
  carX: number,
  carZ: number,
  carRotY: number,
  halfLen: number,
  halfWid: number,
): { minX: number; maxX: number; minZ: number; maxZ: number } {
  const sin = Math.sin(carRotY);
  const cos = Math.cos(carRotY);

  const corners = [
    { x: carX + (-halfLen * sin) + (-halfWid * cos), z: carZ + (-halfLen * cos) + (halfWid * sin) },
    { x: carX + (-halfLen * sin) + (halfWid * cos), z: carZ + (-halfLen * cos) + (-halfWid * sin) },
    { x: carX + (halfLen * sin) + (-halfWid * cos), z: carZ + (halfLen * cos) + (halfWid * sin) },
    { x: carX + (halfLen * sin) + (halfWid * cos), z: carZ + (halfLen * cos) + (-halfWid * sin) },
  ];

  const xs = corners.map((c) => c.x);
  const zs = corners.map((c) => c.z);
  return {
    minX: Math.min(...xs),
    maxX: Math.max(...xs),
    minZ: Math.min(...zs),
    maxZ: Math.max(...zs),
  };
}

function aabbsOverlap(
  a: { minX: number; maxX: number; minZ: number; maxZ: number },
  b: { minX: number; maxX: number; minZ: number; maxZ: number },
): boolean {
  return a.minX < b.maxX && a.maxX > b.minX && a.minZ < b.maxZ && a.maxZ > b.minZ;
}

/** No walls/pillars — used for upper-deck rear sensor (car-to-car only). */
export const CAR_ONLY_OBSTACLES: Obstacle[] = [];

export type ObstacleDistanceReading = {
  minDistanceCm: number;
  nearestObstacle: string;
  sideLeftCm: number;
  sideRightCm: number;
  rearDistCm: number;
};

const IDLE_SENSOR_READING = (label: string): ObstacleDistanceReading => ({
  minDistanceCm: FAR_DISTANCE_CM,
  nearestObstacle: label,
  sideLeftCm: FAR_DISTANCE_CM,
  sideRightCm: FAR_DISTANCE_CM,
  rearDistCm: FAR_DISTANCE_CM,
});

/** Live or idle ultrasonic reading — shared by the physics loop. */
export function readParkingSensors(
  x: number,
  z: number,
  rotY: number,
  active: boolean,
  dynamic: Obstacle[],
  carType: SelectedCar,
  staticObs?: Obstacle[],
  idleLabel = 'Clear Path',
): ObstacleDistanceReading {
  if (!active) return IDLE_SENSOR_READING(idleLabel);
  return calculateCarToObstaclesDistance(x, z, rotY, dynamic, carType, staticObs);
}

/** Minimum clearance (cm) from front bumper to nearest obstacle. */
export function getFrontClearanceCm(
  carX: number,
  carZ: number,
  carRotY: number,
  extraObstacles: Obstacle[] = [],
  carType: SelectedCar = 'town_car',
  staticObstacles: Obstacle[] = GARAGE_OBSTACLES,
): number {
  const { halfLen } = CAR_PHYSICS[carType];
  const sin = Math.sin(carRotY);
  const cos = Math.cos(carRotY);
  const frontX = carX - halfLen * sin;
  const frontZ = carZ - halfLen * cos;

  let minDistM = 6.0;
  const allObstacles = extraObstacles.length > 0 ? [...staticObstacles, ...extraObstacles] : staticObstacles;

  for (const obs of allObstacles) {
    const clampedX = Math.max(obs.minX, Math.min(obs.maxX, frontX));
    const clampedZ = Math.max(obs.minZ, Math.min(obs.maxZ, frontZ));
    const dist = Math.hypot(frontX - clampedX, frontZ - clampedZ);
    if (dist < minDistM) minDistM = dist;
  }

  return Math.max(0, Math.round(minDistM * 20));
}

/** Minimum clearance (cm) from rear bumper to nearest obstacle. */
export function getRearClearanceCm(
  carX: number,
  carZ: number,
  carRotY: number,
  extraObstacles: Obstacle[] = [],
  carType: SelectedCar = 'town_car',
  staticObstacles: Obstacle[] = GARAGE_OBSTACLES,
): number {
  const { halfLen } = CAR_PHYSICS[carType];
  const sin = Math.sin(carRotY);
  const cos = Math.cos(carRotY);
  const rearX = carX + halfLen * sin;
  const rearZ = carZ + halfLen * cos;

  let minDistM = 6.0;
  const allObstacles = extraObstacles.length > 0 ? [...staticObstacles, ...extraObstacles] : staticObstacles;

  for (const obs of allObstacles) {
    const clampedX = Math.max(obs.minX, Math.min(obs.maxX, rearX));
    const clampedZ = Math.max(obs.minZ, Math.min(obs.maxZ, rearZ));
    const dist = Math.hypot(rearX - clampedX, rearZ - clampedZ);
    if (dist < minDistM) minDistM = dist;
  }

  return Math.max(0, Math.round(minDistM * 20));
}

/** Returns false if the car body would overlap another car / wall at the next position. */
export function canCarMoveTo(
  nextX: number,
  nextZ: number,
  carRotY: number,
  carType: SelectedCar,
  extraObstacles: Obstacle[] = [],
  minClearanceCm = 0,
  staticObstacles: Obstacle[] = GARAGE_OBSTACLES,
): boolean {
  const { halfLen, halfWid } = CAR_PHYSICS[carType];
  const pad = minClearanceCm / 20;
  const nextBox = getCarFootprintAabb(nextX, nextZ, carRotY, halfLen + pad, halfWid + pad);
  const allObstacles = extraObstacles.length > 0 ? [...staticObstacles, ...extraObstacles] : staticObstacles;

  for (const obs of allObstacles) {
    if (aabbsOverlap(obs, nextBox)) return false;
  }
  return true;
}

/** Computes the real-time distance from any point on the car to the closest obstacle */
export function calculateCarToObstaclesDistance(
  carX: number,
  carZ: number,
  carRotY: number,
  extraObstacles: Obstacle[] = [],
  carType: SelectedCar = 'town_car',
  staticObstacles: Obstacle[] = GARAGE_OBSTACLES,
): {
  minDistanceCm: number;
  nearestObstacle: string;
  sideLeftCm: number;
  sideRightCm: number;
  rearDistCm: number;
} {
  const { halfLen, halfWid } = CAR_PHYSICS[carType];

  const sin = Math.sin(carRotY);
  const cos = Math.cos(carRotY);

  const rearX = carX + halfLen * sin;
  const rearZ = carZ + halfLen * cos;

  const frontX = carX - halfLen * sin;
  const frontZ = carZ - halfLen * cos;

  const leftX = carX - halfWid * cos;
  const leftZ = carZ + halfWid * sin;

  const rightX = carX + halfWid * cos;
  const rightZ = carZ - halfWid * sin;

  const samplePoints = [
    { name: 'Rear Bumper', x: rearX, z: rearZ, isRear: true },
    { name: 'Front Bumper', x: frontX, z: frontZ, isRear: false },
    { name: 'Left Side', x: leftX, z: leftZ, isLeft: true },
    { name: 'Right Side', x: rightX, z: rightZ, isRight: true },
    { name: 'Rear-Left Corner', x: rearX - halfWid * cos, z: rearZ + halfWid * sin, isRear: true, isLeft: true },
    { name: 'Rear-Right Corner', x: rearX + halfWid * cos, z: rearZ - halfWid * sin, isRear: true, isRight: true },
    { name: 'Front-Left Corner', x: frontX - halfWid * cos, z: frontZ + halfWid * sin, isLeft: true },
    { name: 'Front-Right Corner', x: frontX + halfWid * cos, z: frontZ - halfWid * sin, isRight: true },
  ];

  let globalMinDistM = 6.0;
  let nearestObsName = 'Open Space';
  let minRearDistM = 6.0;
  let minLeftDistM = 6.0;
  let minRightDistM = 6.0;

  const allObstacles = extraObstacles.length > 0 ? [...staticObstacles, ...extraObstacles] : staticObstacles;

  for (const obs of allObstacles) {
    for (const pt of samplePoints) {
      const clampedX = Math.max(obs.minX, Math.min(obs.maxX, pt.x));
      const clampedZ = Math.max(obs.minZ, Math.min(obs.maxZ, pt.z));
      const dist = Math.hypot(pt.x - clampedX, pt.z - clampedZ);

      if (dist < globalMinDistM) {
        globalMinDistM = dist;
        nearestObsName = obs.name;
      }
      if (pt.isRear && dist < minRearDistM) {
        minRearDistM = dist;
      }
      if (pt.isLeft && dist < minLeftDistM) {
        minLeftDistM = dist;
      }
      if (pt.isRight && dist < minRightDistM) {
        minRightDistM = dist;
      }
    }
  }

  const minDistanceCm = Math.max(0, Math.round(globalMinDistM * 20));
  const rearDistCm = Math.max(0, Math.round(minRearDistM * 20));
  const sideLeftCm = Math.max(15, Math.round(minLeftDistM * 20));
  const sideRightCm = Math.max(15, Math.round(minRightDistM * 20));

  return {
    minDistanceCm,
    nearestObstacle: nearestObsName,
    sideLeftCm,
    sideRightCm,
    rearDistCm,
  };
}

export function evaluateDistance(
  distanceCm: number,
  dangerThreshold: number = DANGER_DISTANCE_CM,
  cautionThreshold: number = CAUTION_DISTANCE_CM,
  nearestObstacle: string = 'Obstacle',
  sideLeftCm: number = 30,
  sideRightCm: number = 32,
  rearDistCm: number = 30,
): ParkingSensorReading {
  const rounded = Math.max(0, Math.round(distanceCm));

  if (rounded <= dangerThreshold) {
    return {
      distanceCm: rounded,
      nearestObstacle,
      sideLeftCm,
      sideRightCm,
      rearDistCm,
      redLed: true,
      greenLed: false,
      blueLed: false,
      buzzerActive: true,
      oledText: `${rounded} cm\nSTOP`,
      statusText: `Danger! Too close to ${nearestObstacle} (${rounded} cm ≤ ${dangerThreshold} cm) — Red LED ON & continuous buzzer!`,
      beepSpeed: 'fast',
    };
  }

  if (rounded < cautionThreshold) {
    return {
      distanceCm: rounded,
      nearestObstacle,
      sideLeftCm,
      sideRightCm,
      rearDistCm,
      redLed: false,
      greenLed: false,
      blueLed: true,
      buzzerActive: false,
      oledText: `${rounded} cm\nCAUTION`,
      statusText: `Caution near ${nearestObstacle} (${rounded} cm < ${cautionThreshold} cm) — Blue LED ON (slow down)`,
      beepSpeed: 'medium',
    };
  }

  return {
    distanceCm: rounded,
    nearestObstacle,
    sideLeftCm,
    sideRightCm,
    rearDistCm,
    redLed: false,
    greenLed: true,
    blueLed: false,
    buzzerActive: false,
    oledText: `${rounded} cm\nSAFE`,
    statusText: `Safe clearance from ${nearestObstacle} (${rounded} cm) — Green LED ON`,
    beepSpeed: 'none',
  };
}

export function interpolateCarPath(
  t: number,
  carType: SelectedCar = 'town_car',
): {
  position: [number, number, number];
  rotationY: number;
  distanceCm: number;
  brakeLights: boolean;
  isMoving: boolean;
  isReversing: boolean;
} {
  // t: 0.0 -> 0.28: Driving from far down the approach road towards the entrance gate (z: 38 -> 14.2)
  if (t <= 0.28) {
    const localT = t / 0.28;
    const z = 38 - localT * 23.8; // 38 -> 14.2
    return {
      position: [0, 0, z],
      rotationY: 0,
      distanceCm: FAR_DISTANCE_CM + 50,
      brakeLights: false,
      isMoving: true,
      isReversing: false,
    };
  }

  // t: 0.28 -> 0.48: Passes through gate and drives down the garage center aisle (z: 14.2 -> 2.2)
  if (t <= 0.48) {
    const localT = (t - 0.28) / 0.2;
    const z = 14.2 - localT * 12.0; // 14.2 -> 2.2
    return {
      position: [0, 0, z],
      rotationY: 0,
      distanceCm: FAR_DISTANCE_CM + 30,
      brakeLights: false,
      isMoving: true,
      isReversing: false,
    };
  }

  // t: 0.48 -> 0.62: Turnaround maneuver to align for vertical reverse parking (x: 0 -> 2.5, z: 2.2 -> 1.0, rot: 0 -> 180 deg)
  if (t <= 0.62) {
    const localT = (t - 0.48) / 0.14;
    const x = Math.sin(localT * Math.PI * 0.5) * 2.5;
    const z = 2.2 - Math.sin(localT * Math.PI) * 1.2;
    const rot = localT * Math.PI; // 0 -> 180 degrees
    return {
      position: [x, 0, z],
      rotationY: rot,
      distanceCm: FAR_DISTANCE_CM + 20,
      brakeLights: localT > 0.6,
      isMoving: true,
      isReversing: false,
    };
  }

  // t: 0.62 -> 0.92: Reverses smoothly and vertically into Bay 01 (x: 2.5 -> 0, z: 1.0 -> -4.6, rot: 180 deg)
  if (t <= 0.92) {
    const localT = (t - 0.62) / 0.3;
    const x = (1 - localT) * 2.5 * (1 - localT); // smoothly centers to x = 0
    const z = 1.0 - localT * 5.6; // 1.0 -> -4.6

    // Distance countdown smoothly from 65 cm down to 10 cm
    const distanceCm = 65 - localT * 55; // 65 -> 10
    return {
      position: [x, 0, z],
      rotationY: Math.PI,
      distanceCm,
      brakeLights: false,
      isMoving: true,
      isReversing: true,
    };
  }

  // t: 0.92 -> 1.0: Safely stopped vertically in Bay 01 at 10 cm gap
  return {
    position: [0, 0, -4.6],
    rotationY: Math.PI,
    distanceCm: 10,
    brakeLights: true,
    isMoving: false,
    isReversing: false,
  };
}
