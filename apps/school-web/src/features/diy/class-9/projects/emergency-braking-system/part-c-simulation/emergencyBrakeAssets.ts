/**
 * Emergency Braking System — logical `/models/…` paths.
 * Every GLB is loaded from the CDN `models-optimized/` tree (via `/cdn-optimized/`),
 * not from a local public file and not from the unoptimized `/models/` CDN.
 */
import { registerCdnOptimizedModels, setUseOptimizedModels } from '@/features/diy/shared/models';

setUseOptimizedModels(true);

const BASE = '/models/emergency-braking-system';

export const EMERGENCY_BRAKE_MODELS = {
  truck: '/models/crop-ripeness-analyzer/pickup-truck.glb',
  floorStones: `${BASE}/floor-stones.glb`,
  streetCurve: `${BASE}/street-curve.glb`,
  sideWarehouse: `${BASE}/side-warehouse.glb`,
  sideWarehouses: `${BASE}/side-warehouses.glb`,
  psxWarehouse: `${BASE}/psx-old-warehouse.glb`,
  psxHouse: `${BASE}/psx-old-house.glb`,
  shop: '/models/temperature-monitor/dagashiya_shop.glb',
  mall: '/models/temperature-monitor/shopping_mall.glb',
  streetLight: '/models/common/environment/street-light.glb',
  cone: `${BASE}/traffic-cone.glb`,
  barrier: `${BASE}/barrier.glb`,
  rocks: `${BASE}/rocks.glb`,
  workers: `${BASE}/workers.glb`,
  workersDuo: `${BASE}/workers-duo.glb`,
  cardboardBox: `${BASE}/cardboard-box.glb`,
  cardboardBoxSet: `${BASE}/cardboard-box-set.glb`,
  walkCharacters: `${BASE}/walk-characters-a.glb`,
  thumbsUp: `${BASE}/standing-thumbs-up.glb`,
  walking: '/models/automated-waste-segregation/walking.glb',
  blood: `${BASE}/blood-splatter.glb`,
  pedestrianHit: `${BASE}/pedestrian-hit.glb`,
  arduino: '/models/common/arduino-uno.glb',
  ultrasonic: '/models/common/Ultrasonic Sensor.glb',
  led: '/models/common/led.glb',
  buzzer: '/models/common/Buzzer.glb',
  oled: '/models/common/OLED display.glb',
} as const;

const ENV = '/models/common/environment';

registerCdnOptimizedModels([
  ...Object.values(EMERGENCY_BRAKE_MODELS).filter((url) => !url.toLowerCase().includes('/crop-ripeness-analyzer/')),
  `${ENV}/sun_with_2k_textures.glb`,
  `${ENV}/the_moon.glb`,
  `${ENV}/stylized_tree.glb`,
  `${ENV}/monstera_tree.glb`,
  `${ENV}/mango_tree.glb`,
  `${ENV}/tree_animate.glb`,
  `${ENV}/building_06.glb`,
]);

/** Road, buildings, and the truck — everything the route view shows first. */
export const EMERGENCY_BRAKE_WARMUP = [
  EMERGENCY_BRAKE_MODELS.truck,
  EMERGENCY_BRAKE_MODELS.floorStones,
  EMERGENCY_BRAKE_MODELS.streetCurve,
  EMERGENCY_BRAKE_MODELS.sideWarehouse,
  EMERGENCY_BRAKE_MODELS.sideWarehouses,
  EMERGENCY_BRAKE_MODELS.psxWarehouse,
  EMERGENCY_BRAKE_MODELS.psxHouse,
  EMERGENCY_BRAKE_MODELS.shop,
  EMERGENCY_BRAKE_MODELS.mall,
  EMERGENCY_BRAKE_MODELS.streetLight,
] as const;

/**
 * Debris, people, and the crash clip. Bytes prefetch during warmup;
 * parsing waits until the road is on screen.
 */
export const EMERGENCY_BRAKE_REST = [
  EMERGENCY_BRAKE_MODELS.cone,
  EMERGENCY_BRAKE_MODELS.barrier,
  EMERGENCY_BRAKE_MODELS.rocks,
  EMERGENCY_BRAKE_MODELS.workers,
  EMERGENCY_BRAKE_MODELS.workersDuo,
  EMERGENCY_BRAKE_MODELS.cardboardBox,
  EMERGENCY_BRAKE_MODELS.cardboardBoxSet,
  EMERGENCY_BRAKE_MODELS.walkCharacters,
  EMERGENCY_BRAKE_MODELS.thumbsUp,
  EMERGENCY_BRAKE_MODELS.walking,
  EMERGENCY_BRAKE_MODELS.blood,
  EMERGENCY_BRAKE_MODELS.pedestrianHit,
  EMERGENCY_BRAKE_MODELS.arduino,
  EMERGENCY_BRAKE_MODELS.ultrasonic,
  EMERGENCY_BRAKE_MODELS.led,
  EMERGENCY_BRAKE_MODELS.buzzer,
  EMERGENCY_BRAKE_MODELS.oled,
] as const;
