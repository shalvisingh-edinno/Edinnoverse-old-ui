export type CameraPresetId = 'bay' | 'station' | 'sensor' | 'arduino' | 'led' | 'buzzer';

export type CoordinatorMood = 'idle' | 'watching' | 'cleared' | 'alert';

export type LightingMode = 'night' | 'dawn';

export type DriverStatus =
  | 'waiting'
  | 'approaching'
  | 'at-station'
  | 'walking-to-ambulance'
  | 'boarding'
  | 'in-ambulance'
  | 'cleared'
  | 'denied'
  | 'returning';

export type DeparturePhase =
  | 'none'
  | 'walking'
  | 'open-door'
  | 'boarding'
  | 'close-door'
  | 'starting'
  | 'driving';

export interface DriverState {
  id: string;
  x: number;
  z: number;
  label: string;
  status: DriverStatus;
  hidden?: boolean;
}

export const STATION_ORIGIN: [number, number, number] = [2.2, 0.82, 4.35];
/** Panel faces +Z (the plaza / camera) so the approaching driver sees the MQ3. */
export const STATION_YAW = 0;

export const MR_ARORA_POS: [number, number, number] = [0.35, 0, 4.9];
export const DRIVER_WAITING: [number, number] = [-2.5, 6.4];
export const BREATH_STAND: [number, number] = [2.0, 5.25];

/** Primary dispatch ambulance on the plaza, facing +Z (toward the camera / exit). */
export const PRIMARY_AMBULANCE_POS: [number, number, number] = [7.4, 0, 4.6];
/** Where the driver stands beside the closed cab. */
export const AMBULANCE_DOOR_STAND: [number, number] = [5.85, 4.6];
/** Last step before sitting — next to the closed door, then they disappear into the cab. */
export const AMBULANCE_CAB_ENTRY: [number, number] = [6.55, 4.6];

const T = {
  station: STATION_ORIGIN,
  sensor: [2.2, 0.94, 4.48] as [number, number, number],
  arduino: [2.05, 0.86, 4.48] as [number, number, number],
  led: [2.42, 0.9, 4.5] as [number, number, number],
  buzzer: [1.98, 0.9, 4.5] as [number, number, number],
  ambulance: PRIMARY_AMBULANCE_POS,
};

/** Same default framing as Class 6 Patient Temperature exterior. */
export const HOSPITAL_EXTERIOR_CAMERA = {
  position: [0, 6.0, 24] as [number, number, number],
  target: [0, 3.4, -1.5] as [number, number, number],
  fov: 36,
};

export const CAMERA_PRESETS: Record<
  CameraPresetId,
  { label: string; icon: string; position: [number, number, number]; target: [number, number, number] }
> = {
  bay: {
    label: 'Hospital',
    icon: '🏥',
    position: HOSPITAL_EXTERIOR_CAMERA.position,
    target: HOSPITAL_EXTERIOR_CAMERA.target,
  },
  station: { label: 'Breath table', icon: '🪑', position: [2.2, 1.75, 6.55], target: T.station },
  sensor: { label: 'MQ3', icon: '🍷', position: [1.95, 1.25, 5.55], target: T.sensor },
  arduino: { label: 'Arduino', icon: '🤖', position: [1.8, 1.15, 5.55], target: T.arduino },
  led: { label: 'LED', icon: '💡', position: [2.15, 1.28, 5.6], target: T.led },
  buzzer: { label: 'Buzzer', icon: '🔔', position: [1.72, 1.28, 5.6], target: T.buzzer },
};

export const SAFE_READING = 180;
export const ALERT_READING = 720;

export const REQUIRED_CIRCUIT_CONNECTIONS = 7;

export const SOBER_STEPS = [
  'Driver walks to the breath station',
  'Blows into MQ3 sensor at the checkpoint',
  'Reading stays below threshold — system stays quiet',
  'Mr. Arora clears the driver for duty',
  'Driver walks to the ambulance — cab door opens',
  'Driver boards, doors close, ambulance departs',
] as const;

export const IMPAIRED_STEPS = [
  'Driver walks to the breath station',
  'Blows into MQ3 sensor at the checkpoint',
  'Reading crosses threshold — alcohol detected',
  'LED turns ON and buzzer sounds alert',
  'Mr. Arora withholds the ambulance keys',
  'Driver returns to the waiting area',
] as const;
