/**
 * Engine Overheating Warning — logical `/models/…` paths.
 * ProjectModelsGate + LMS `GET /lms/projects/files?folder=engine-overheating-warning`
 * rewrite these to `/cdn-models/…` after S3 sync (edinnoverse-models).
 */
const BASE = '/models/engine-overheating-warning';
/** Bust browser cache after CDN upload / optimize. */
const V = 'cdn-1';

export const ENGINE_MODELS = {
  car: `${BASE}/opel-gt.glb?v=${V}`,
  road: `${BASE}/road.glb?v=${V}`,
  entering: `${BASE}/entering-car.fbx?v=${V}`,
  exiting: `${BASE}/exiting-car.fbx?v=${V}`,
} as const;

export const ENGINE_COMMON = {
  arduino: '/models/common/arduino-uno.glb',
  led: '/models/common/led.glb',
  buzzer: '/models/common/Buzzer.glb',
} as const;

export const ENGINE_SOUNDS = {
  carRun: '/sounds/display-parking-distance/car-engine.mp3',
} as const;

/** First paint — car + road only (fast). */
export const ENGINE_WARMUP = [ENGINE_MODELS.road, ENGINE_MODELS.car] as const;

/** After cover — circuit parts (enter/exit FBX via warmer extraWarmup). */
export const ENGINE_REST = [
  ENGINE_COMMON.arduino,
  ENGINE_COMMON.led,
  ENGINE_COMMON.buzzer,
] as const;

export const ENGINE_DRIVER_FBX = [ENGINE_MODELS.entering, ENGINE_MODELS.exiting] as const;
