export type CameraPresetId = 'basement_wide' | 'dustbin_close' | 'sensor_view' | 'parking' | 'resident_follow';
export type LightingMode = 'evening' | 'fluorescent' | 'clean';
export type DustbinPhase = 'idle' | 'monitoring' | 'approaching' | 'picking' | 'open' | 'disposing' | 'closing' | 'complete';
export type AreaCleanliness = 'messy' | 'improving' | 'clean';
export type ResidentMood = 'idle' | 'patrolling' | 'picking' | 'disposing' | 'done' | 'clean-corner';

export const FAR_DISTANCE_CM = 55;
export const NEAR_DISTANCE_CM = 12;
export const DEFAULT_THRESHOLD_CM = 20;

/** Open courtyard scene span (metres) — no enclosing room */
export const SCENE_LENGTH = 26;
export const SCENE_WIDTH = 12;

export const DUSTBIN_ORIGIN: [number, number, number] = [4.2, 0, -8];
/** Waiting spot on the grass (right of the asphalt road, which ends ~x 2.5) */
export const RESIDENT_START: [number, number, number] = [5.2, 0, 7.5];
/** Approach the dustbin along the grass strip, not the road */
export const RESIDENT_APPROACH: [number, number, number] = [5.2, 0, -6.4];
/** Litter dropped on the ground near the dustbin */
export const GROUND_LITTER: [number, number, number] = [5.5, 0, -7.1];
export const LITTER_PICKUP: [number, number, number] = [5.2, 0, -6.95];

export const CLEANUP_STEPS = [
  'Aarav walks to the litter spot',
  'Picks up garbage from the ground',
  'Walks to dustbin — lid opens automatically',
  'Throws waste inside the open bin',
  'Walks away — lid closes automatically',
  'Reaches parking area — corner clean',
] as const;

export const DISPOSAL_STEPS = [
  'Resident walks with own garbage bag',
  'Ultrasonic detects bag — lid opens',
  'Garbage thrown inside contactlessly',
  'Walks away — lid closes automatically',
  'Reaches parking area',
] as const;

export const CAMERA_PRESETS: Record<
  CameraPresetId,
  { label: string; icon: string; position: [number, number, number]; target: [number, number, number] }
> = {
  basement_wide: { label: 'Courtyard Wide', icon: '🌆', position: [0, 5.2, 12], target: [2, 1.0, -3] },
  // Side / elevated 3/4 — person + open bin + throw stay in frame (not behind his back)
  dustbin_close: { label: 'Dustbin Close', icon: '🗑️', position: [1.9, 2.85, -6.6], target: [4.7, 1.15, -7.35] },
  sensor_view: { label: 'Sensor View', icon: '📡', position: [4.9, 1.1, -7.2], target: [4.2, 1.0, -7.85] },
  parking: { label: 'Parking Area', icon: '🚗', position: [-5.5, 3.0, 2], target: [-2.5, 0.6, -2] },
  resident_follow: { label: 'Follow Resident', icon: '🚶', position: [3.5, 2.4, 8], target: [5.2, 1.0, -4] },
};
