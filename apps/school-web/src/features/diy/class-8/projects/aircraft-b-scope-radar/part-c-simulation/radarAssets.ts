/**
 * Aircraft B-Scope Radar — logical `/models/…` paths.
 * ProjectModelsGate + LMS `GET /lms/projects/files?folder=aircraft-b-scope-radar`
 * rewrite these to `/cdn-models/…` after S3 sync (edinnoverse-models).
 */
const BASE = '/models/aircraft-b-scope-radar';
/** Bust browser cache after CDN upload. */
const V = 'cdn-1';

export const RADAR_MODELS = {
  airfield: `${BASE}/airfield.glb?v=${V}`,
  controlTower: `${BASE}/control-tower.glb?v=${V}`,
  aircraft: `${BASE}/aircraft.glb?v=${V}`,
  aircraftCessna: `${BASE}/aircraft-cessna.glb?v=${V}`,
  aircraftCrj900: `${BASE}/aircraft-crj900.glb?v=${V}`,
  dubaiClouds: `${BASE}/dubai-clouds.glb?v=${V}`,
  cloudTest: `${BASE}/cloud-test.glb?v=${V}`,
  xwingCockpit: `${BASE}/xwing-cockpit.glb?v=${V}`,
  pilot: `${BASE}/pilot.glb?v=${V}`,
  road: `${BASE}/road.glb?v=${V}`,
} as const;

/** First wave — must resolve via LMS before cover drops. */
export const RADAR_WARMUP = [
  RADAR_MODELS.airfield,
  RADAR_MODELS.road,
  RADAR_MODELS.controlTower,
] as const;

/** Travellers — LMS folder `automatic-dustbin` (deferred after first paint). */
export const RADAR_DEFERRED_VISITORS = [
  '/models/automatic-dustbin/sophia_animated_003_-_animated_3d_woman.glb',
  '/models/automatic-dustbin/two_people_met.glb',
  '/models/automatic-dustbin/gentleman_reading_news_paper.glb',
  '/models/automatic-dustbin/low_poly_business_girl_002.glb',
  '/models/automatic-dustbin/kid_maps_people_omg.glb',
] as const;

/** Second wave after cover — still from aircraft-b-scope-radar CDN folder. */
export const RADAR_REST = [
  // Cockpit DIY kit renders this; it was in neither wave.
  '/models/common/arduino-uno.glb',
  RADAR_MODELS.aircraft,
  RADAR_MODELS.aircraftCessna,
  RADAR_MODELS.aircraftCrj900,
  RADAR_MODELS.dubaiClouds,
  RADAR_MODELS.cloudTest,
  RADAR_MODELS.xwingCockpit,
  RADAR_MODELS.pilot,
] as const;
