/**
 * Flood Level Monitoring — logical `/models/…` paths.
 * ProjectModelsGate + LMS `GET /lms/projects/files?folder=flood-level-monitoring`
 * rewrite these to `/cdn-models/…` after S3 sync (edinnoverse-models).
 * Only assets actually rendered in Part C are listed here.
 */
const BASE = '/models/flood-level-monitoring';
/** Bust browser cache after CDN upload / optimize. */
const V = 'cdn-1';

/** Same photogrammetry rock + flora as Class 7 smart rainwater harvest. */
const RAINWATER = '/models/smart-rainwater-conservation';

export const FLOOD_MODELS = {
  water: `${BASE}/water-surface.glb?v=${V}`,
  /** Outdoor distribution / utility pole for the enclosure circuit. */
  pole: `${BASE}/distribution-pole.glb?v=${V}`,
  /**
   * Beach officer — same Mixamo guard FBX as Class 6 motion-detection-light.
   */
  lifeguard: '/models/motion-detection-light/guard-walking.fbx?v=fixed-2026-08-06b',
  /** Mixamo hand-raise clip — retargeted onto the guard during critical alert. CDN via LMS. */
  handRaising: `${BASE}/hand-raising.fbx?v=${V}`,
  /** Officer / police captain cap worn on the guard's head. CDN via LMS files API. */
  officerCap: `${BASE}/officer-cap.glb?v=${V}`,
  /** Pendant whistle hung on the neck (calm / warning). CDN via LMS files API. */
  whistle: `${BASE}/whistle.glb?v=${V}`,
  /** Blow whistle held at the mouth during critical alert. CDN via LMS files API. */
  whistleBlow: `${BASE}/whistle-blow.glb?v=${V}`,
  /** PSX beach props pack (loungers / chairs). CDN via LMS files API. */
  beachPack: `${BASE}/psx-beach-pack.glb?v=${V}-palm-cutout`,
  /** Bank grass patches — Class 7 smart-rainwater-conservation. */
  cloverGrass: `${RAINWATER}/clover_grass.glb`,
  /** Bank flowers — Class 7 smart-rainwater-conservation. */
  flower: `${RAINWATER}/flower.glb`,
  /** Rain clouds — same GLBs as aircraft B-scope radar. */
  dubaiClouds: '/models/aircraft-b-scope-radar/dubai-clouds.glb?v=cdn-1',
  cloudTest: '/models/aircraft-b-scope-radar/cloud-test.glb?v=cdn-1',
  ledGreen: `${BASE}/led-green.glb?v=${V}`,
  ledYellow: `${BASE}/led-yellow.glb?v=${V}`,
  ledRed: '/models/common/led.glb',
  arduino: '/models/common/arduino-uno.glb',
  buzzer: '/models/common/Buzzer.glb',
} as const;

/** First paint — sea + shore props + station. */
export const FLOOD_WARMUP = [
  FLOOD_MODELS.water,
  FLOOD_MODELS.cloverGrass,
  FLOOD_MODELS.pole,
] as const;

/** After cover — guard props + circuit (not trees/people — those defer further). */
export const FLOOD_REST = [
  FLOOD_MODELS.officerCap,
  FLOOD_MODELS.whistle,
  FLOOD_MODELS.whistleBlow,
  FLOOD_MODELS.arduino,
  FLOOD_MODELS.buzzer,
  FLOOD_MODELS.ledGreen,
  FLOOD_MODELS.ledYellow,
  FLOOD_MODELS.ledRed,
] as const;
