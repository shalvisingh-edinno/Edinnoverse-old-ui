export type CameraPresetId =
  | 'parking_wide'
  | 'entrance_gate'
  | 'car_follow';

export type LightingMode = 'day' | 'night';

export type ParkingLevel = 'ground_floor' | 'second_floor';

/** Student-facing labels — upper deck is the building's first floor above ground. */
export const PARKING_LEVEL_UI: Record<
  ParkingLevel,
  { label: string; parkAction: string; hint: string; climbing: string }
> = {
  ground_floor: {
    label: 'Ground Floor',
    parkAction: 'Park on Ground Floor',
    hint: 'Park in the ground-floor bays inside the garage.',
    climbing: '',
  },
  second_floor: {
    label: 'First Floor',
    parkAction: 'Park on First Floor',
    hint: 'Drive up the right-side ramp, then reverse into an upper bay.',
    climbing: 'Climbing to First Floor',
  },
};

/** Elevation of the upper parking deck (metres) — tuned to the scaled parking GLB. */
export const SECOND_FLOOR_Y_DEFAULT = 4.35;

let runtimeSecondFloorY: number | null = null;

export function setRuntimeSecondFloorY(y: number) {
  runtimeSecondFloorY = Math.max(4.0, Math.min(5.0, y));
}

export function getSecondFloorY(): number {
  return runtimeSecondFloorY ?? SECOND_FLOOR_Y_DEFAULT;
}

/** @deprecated use getSecondFloorY() */
export const SECOND_FLOOR_Y = SECOND_FLOOR_Y_DEFAULT;

export type ParkingPhase =
  | 'idle'
  | 'approaching'
  | 'turning'
  | 'reversing'
  | 'parked'
  | 'complete';

export type SelectedCar = 'town_car' | 'mini_cooper';

export const FAR_DISTANCE_CM = 60;
export const CAUTION_DISTANCE_CM = 20;
export const DANGER_DISTANCE_CM = 10;
export const DEFAULT_THRESHOLD_CM = 10;

/** Shared with automatic-dustbin — animated courtyard residents. */
export const PARKING_BYSTANDER_MODELS = [
  '/models/automatic-dustbin/sophia_animated_003_-_animated_3d_woman.glb',
  '/models/automatic-dustbin/two_people_met.glb',
  '/models/automatic-dustbin/kid_maps_people_omg.glb',
  '/models/automatic-dustbin/gentleman_reading_news_paper.glb',
  '/models/automatic-dustbin/low_poly_business_girl_002.glb',
] as const;

/** Main entrance boom gates (ground-floor road). */
export const ENTRANCE_GATE_POS: [number, number, number] = [0, 0, 14.2];

/** Same boom gate model — in front of the right-side ramp climb road (first floor). */
export const RAMP_CLIMB_GATE_POS: [number, number, number] = [12.5, 0, 14.0];

export const PARKING_GATE_SCALE = 7.5;

/** Target bay parking center (ground) */
export const TARGET_BAY_CENTER: [number, number, number] = [0, 0, -4.5];

/** Car spawn / approach start — far end of the entrance road */
export const CAR_APPROACH_START_Z = 38;

/** Waypoints for the car path */
export const CAR_WAYPOINTS = {
  outsideStart: [0, 0, CAR_APPROACH_START_Z] as [number, number, number],
  gateEntrance: [0, 0, 13] as [number, number, number],
  drivewayTurnPoint: [0, 0, 2] as [number, number, number],
  maneuverPullForward: [2.8, 0, 0.5] as [number, number, number],
  reversingBayEntrance: [0, 0, -1.5] as [number, number, number],
  reversingFar: [0, 0, -3.2] as [number, number, number],
  reversingCaution: [0, 0, -4.0] as [number, number, number],
  reversingSafeParked: [0, 0, -4.6] as [number, number, number],
};

/** Default front camera field of view — wide enough for buildings + approach road */
export const FRONT_CAMERA_FOV = 56;

/** Orbit zoom — default wide shot is ~40 units; block zooming out to the terrain edge. */
export const ORBIT_MIN_DISTANCE = 3;
export const ORBIT_MAX_DISTANCE = 48;

export const CAMERA_PRESETS: Record<
  CameraPresetId,
  {
    label: string;
    icon: string;
    position: [number, number, number];
    target: [number, number, number];
  }
> = {
  parking_wide: {
    label: 'Front View',
    icon: '🏢',
    position: [0, 9.0, 44.0],
    target: [0, 2.0, 5.0],
  },
  entrance_gate: {
    label: 'Entrance Gate',
    icon: '🚪',
    position: [0, 4.6, 26.0],
    target: [0, 1.6, 14.0],
  },
  car_follow: {
    label: 'Follow Car',
    icon: '🎥',
    position: [0, 9.0, 44.0],
    target: [0, 2.0, 5.0],
  },
};
