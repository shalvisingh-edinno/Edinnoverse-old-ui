/**
 * Smart Drainage Monitoring — logical `/models/…` paths.
 * ProjectModelsGate + LMS `GET /lms/projects/files?folder=smart-drainage-monitoring`
 * → `/cdn-models/…` after S3 sync.
 */
import { ULTRASONIC_MODEL_URL } from '@/features/diy/shared/assembly/three/models/ultrasonicSensor';

const BASE = '/models/smart-drainage-monitoring';
const V = 'cdn-8';
const DUST = '/models/automatic-dustbin';

export const DRAIN_MODELS = {
  shop: `${BASE}/shop.glb?v=${V}`,
  damagedWall: `${BASE}/damaged-wall.glb?v=${V}`,
  road: `${DUST}/road_straight.glb`,
  apartment: `${DUST}/modern_luxury_apartment_building.glb`,
  mall: '/models/temperature-monitor/shopping_mall.glb',
  snackShop: '/models/temperature-monitor/dagashiya_shop.glb',
  car: `${DUST}/1965_ford_mustang_coupe_289.glb`,
  carAlt: `${DUST}/1967_ford_mustang_shelby_cobra_gt500.glb`,
  plasticWaterBottle: `${BASE}/plastic_water_bottle.glb?v=${V}`,
  whiskeyBottle: `${BASE}/low-poly_whiskey_bottle.glb?v=${V}`,
  plasticBottle: `${BASE}/plastic_bottle.glb?v=${V}`,
  plasticBag: `${BASE}/plastic_bag_rigged.glb?v=${V}`,
  trashBag: `${BASE}/trash_bag.glb?v=${V}`,
  redbull: `${BASE}/redbull_drink.glb?v=${V}`,
  mapleLeaves: `${BASE}/scattered_maple_leaves.glb?v=${V}`,
  /** Morph water surface — LMS/CDN after S3 sync. */
  waterSurface: `${BASE}/water-surface.glb?v=${V}`,
  arduino: '/models/common/arduino-uno.glb',
  ultrasonic: ULTRASONIC_MODEL_URL,
  buzzer: '/models/common/Buzzer.glb',
  tree: '/models/common/environment/tree.glb',
  treeDetail: '/models/common/environment/tree_3d_model_001.glb',
  palmTree: '/models/common/environment/palm_tree_02_lowpoly.glb',
  mangoTree: '/models/common/environment/mango_tree.glb',
} as const;

/**
 * First paint — canal walls + water + road + one shop, plus the sensor rig on
 * the wall: it shares the first view's Suspense boundary, so the cover waits
 * for it, and queued behind the rest wave it held the cover for seconds.
 */
export const DRAIN_WARMUP = [
  DRAIN_MODELS.road,
  DRAIN_MODELS.shop,
  DRAIN_MODELS.damagedWall,
  DRAIN_MODELS.waterSurface,
  DRAIN_MODELS.arduino,
  DRAIN_MODELS.ultrasonic,
  DRAIN_MODELS.buzzer,
] as const;

/** Deferred until scene is visible. */
export const DRAIN_REST = [
  DRAIN_MODELS.apartment,
  DRAIN_MODELS.mall,
  DRAIN_MODELS.snackShop,
  DRAIN_MODELS.car,
  DRAIN_MODELS.carAlt,
  DRAIN_MODELS.plasticWaterBottle,
  DRAIN_MODELS.whiskeyBottle,
  DRAIN_MODELS.plasticBottle,
  DRAIN_MODELS.plasticBag,
  DRAIN_MODELS.trashBag,
  DRAIN_MODELS.redbull,
  DRAIN_MODELS.mapleLeaves,
  DRAIN_MODELS.tree,
  DRAIN_MODELS.treeDetail,
  DRAIN_MODELS.palmTree,
  DRAIN_MODELS.mangoTree,
  `${DUST}/sophia_animated_003_-_animated_3d_woman.glb`,
  `${DUST}/gentleman_reading_news_paper.glb`,
  `${DUST}/low_poly_business_girl_002.glb`,
  `${DUST}/two_people_met.glb`,
  '/models/aircraft-b-scope-radar/dubai-clouds.glb?v=cdn-1',
  '/models/aircraft-b-scope-radar/cloud-test.glb?v=cdn-1',
] as const;
