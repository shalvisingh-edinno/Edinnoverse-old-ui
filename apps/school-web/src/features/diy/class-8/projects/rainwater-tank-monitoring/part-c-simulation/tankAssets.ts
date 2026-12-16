/**
 * Rainwater Tank Monitoring — logical `/models/…` paths.
 * ProjectModelsGate + LMS `GET /lms/projects/files?folder=rainwater-tank-monitoring`
 * rewrite these to `/cdn-models/…` after S3 sync (edinnoverse-models).
 * Extra folders (dustbin / temp-monitor / radar / rainwater / common) cataloged via
 * `extraSimulationModelFolders` + warmer `extraFolders`.
 */
import { OLED_MODEL_URL } from '@/features/diy/shared/assembly/three/models/oledDisplay';
import { ULTRASONIC_MODEL_URL } from '@/features/diy/shared/assembly/three/models/ultrasonicSensor';

const BASE = '/models/rainwater-tank-monitoring';
/** Bust browser cache after CDN upload / optimize (stripped on catalog hit). */
const V = 'cdn-4';
const DUST = '/models/automatic-dustbin';

export const TANK_MODELS = {
  brickHouse: `${BASE}/brick-house.glb?v=${V}`,
  house: `${BASE}/house.glb?v=${V}`,
  waterTank: `${BASE}/water-tank.glb?v=${V}`,
  dirtyDustbin: `${DUST}/dirty_dustbin.glb`,
  arduino: '/models/common/arduino-uno.glb',
  ultrasonic: ULTRASONIC_MODEL_URL,
  oled: OLED_MODEL_URL,
  led: '/models/common/led.glb',
  buzzer: '/models/common/Buzzer.glb',
} as const;

/** First paint — street shell only (fast cover drop). */
export const TANK_WARMUP = [
  '/models/automatic-dustbin/road_straight.glb',
  '/models/automatic-dustbin/modern_luxury_apartment_building.glb',
  TANK_MODELS.brickHouse,
  TANK_MODELS.house,
  TANK_MODELS.waterTank,
  TANK_MODELS.dirtyDustbin,
] as const;

/** After first frame — decor, cars, people, sky extras, roof circuit. */
export const TANK_REST = [
  // Street cars the scene renders; neither wave listed them.
  '/models/automatic-dustbin/1965_ford_mustang_coupe_289.glb',
  '/models/automatic-dustbin/1967_ford_mustang_shelby_cobra_gt500.glb',
  '/models/common/environment/tree.glb',
  '/models/temperature-monitor/shopping_mall.glb',
  '/models/temperature-monitor/dagashiya_shop.glb',
  '/models/smart-rainwater-conservation/rock_photogrammetry_scan.glb',
  '/models/aircraft-b-scope-radar/dubai-clouds.glb?v=cdn-1',
  '/models/aircraft-b-scope-radar/cloud-test.glb?v=cdn-1',
  `${DUST}/1965_ford_mustang_coupe_289.glb`,
  `${DUST}/1967_ford_mustang_shelby_cobra_gt500.glb`,
  `${DUST}/sophia_animated_003_-_animated_3d_woman.glb`,
  `${DUST}/two_people_met.glb`,
  `${DUST}/gentleman_reading_news_paper.glb`,
  `${DUST}/low_poly_business_girl_002.glb`,
  '/models/smart-rainwater-conservation/bird.glb',
  TANK_MODELS.arduino,
  TANK_MODELS.ultrasonic,
  TANK_MODELS.oled,
  TANK_MODELS.led,
  TANK_MODELS.buzzer,
] as const;
