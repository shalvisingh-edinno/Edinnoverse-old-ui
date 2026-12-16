/**
 * Crop Ripeness Analyzer.
 * Project GLBs are logical `/models/crop-ripeness-analyzer/…` paths.
 * ProjectModelsGate loads them from `GET /lms/projects/files`, then serves
 * the optimized bytes from `models-optimized/`.
 */
import { registerCdnOptimizedModels, setUseOptimizedModels } from '@/features/diy/shared/models';
import { ENV_MODELS } from '@/features/diy/shared/simulation/environment';

setUseOptimizedModels(true);

const BASE = '/models/crop-ripeness-analyzer';
const COLOR_SORT = '/models/color-sorting-machine';
const WASTE_SEG = '/models/automated-waste-segregation';
const BRAKE = '/models/emergency-braking-system';

export const CROP_RIPENESS_MODELS = {
  /** One black warehouse from the emergency-braking yard. */
  blackWarehouse: `${BRAKE}/side-warehouse.glb`,
  complex: '/models/temperature-monitor/shopping_mall.glb',
  shop: '/models/temperature-monitor/dagashiya_shop.glb',
  yardWorkerDuo: `${BRAKE}/workers-duo.glb`,
  cardboardBox: `${BRAKE}/cardboard-box.glb`,
  cardboardBoxSet: `${BRAKE}/cardboard-box-set.glb`,
  fruitSeller: `${BASE}/fruit-seller-set.glb`,
  storageShelves: `${BASE}/storage-shelves.glb`,
  woodenCrates: `${BASE}/wooden-crates.glb`,
  tomato: `${BASE}/tomato.glb`,
  pickupTruck: `${BASE}/pickup-truck.glb`,
  conveyor: `${COLOR_SORT}/conveyor-machine.glb`,
  workerBeta: `${COLOR_SORT}/worker-beta.glb`,
  colorSensor: '/models/common/color-sensor-tcs3200.glb',
  oled: '/models/common/OLED display.glb',
  arduino: '/models/common/arduino-uno.glb',
  walking: `${WASTE_SEG}/walking.glb`,
  pullPlant: `${WASTE_SEG}/pull_plant.glb`,
  watering: `${BASE}/watering.fbx`,
  pickingUp: `${BASE}/picking-up-object.fbx`,
  aimingArm: `${BASE}/aiming-gun.fbx`,
} as const;

registerCdnOptimizedModels([
  ...Object.values(CROP_RIPENESS_MODELS).filter(
    (url) =>
      url.toLowerCase().endsWith('.glb') &&
      !url.toLowerCase().includes('arduino-uno') &&
      !url.toLowerCase().includes('/crop-ripeness-analyzer/'),
  ),
  ENV_MODELS.sun,
  ENV_MODELS.moon,
  ENV_MODELS.stylizedTree,
  ENV_MODELS.mangoTree,
  ENV_MODELS.monsteraTree,
  ENV_MODELS.treeAnimate,
  ENV_MODELS.building06,
]);

export const CROP_RIPENESS_WARMUP = [
  CROP_RIPENESS_MODELS.blackWarehouse,
  CROP_RIPENESS_MODELS.complex,
  CROP_RIPENESS_MODELS.shop,
  CROP_RIPENESS_MODELS.conveyor,
  CROP_RIPENESS_MODELS.tomato,
  CROP_RIPENESS_MODELS.woodenCrates,
  CROP_RIPENESS_MODELS.colorSensor,
] as const;

export const CROP_RIPENESS_REST = [
  CROP_RIPENESS_MODELS.pickupTruck,
  CROP_RIPENESS_MODELS.workerBeta,
  CROP_RIPENESS_MODELS.oled,
  CROP_RIPENESS_MODELS.arduino,
  CROP_RIPENESS_MODELS.walking,
  CROP_RIPENESS_MODELS.pullPlant,
  CROP_RIPENESS_MODELS.watering,
  CROP_RIPENESS_MODELS.pickingUp,
  CROP_RIPENESS_MODELS.aimingArm,
  CROP_RIPENESS_MODELS.yardWorkerDuo,
  CROP_RIPENESS_MODELS.fruitSeller,
  CROP_RIPENESS_MODELS.cardboardBox,
  CROP_RIPENESS_MODELS.cardboardBoxSet,
  CROP_RIPENESS_MODELS.storageShelves,
] as const;
