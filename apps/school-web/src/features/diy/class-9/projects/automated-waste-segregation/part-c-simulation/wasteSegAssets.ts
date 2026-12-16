/**
 * Automated Waste Segregation — logical `/models/…` paths.
 * Optimized copies are loaded from the API `models-optimized/` tree.
 */
import { setUseOptimizedModels } from '@/features/diy/shared/models';

setUseOptimizedModels(true);

const BASE = '/models/automated-waste-segregation';
const DUST = '/models/automatic-dustbin';

export const WASTE_SEG_MODELS = {
  banana: `${BASE}/peeled_banana_22.glb?v=yellow2`,
  foodGarbage: `${BASE}/food_garbage.glb`,
  trashBox: `${BASE}/simple_trash_box.glb`,
  trashPile: `${BASE}/trash.glb`,
  trashScan: `${BASE}/trash__garbage_002_3d_scan.glb`,
  garbageBag: `${DUST}/garbage_bag.glb`,
  road: `${DUST}/road_straight.glb`,
  dumpTruck: `${BASE}/dump_truck.glb`,
  rustyTruck: `${BASE}/rusty_truck.glb`,
  /** Mixamo pull/throw clip — used when clearing full compartments. */
  pullPlant: `${BASE}/pull_plant.glb`,
  /** Mixamo walk cycle — clearance worker walking to/from truck. */
  walking: `${BASE}/walking.glb`,
  composter: `${BASE}/hay_fruit_composter.glb`,
  dumpsterOpen: `${BASE}/dumpster-open.glb`,
  ultrasonic: '/models/common/Ultrasonic Sensor.glb',
  oled: '/models/common/OLED display.glb',
  arduino: '/models/common/arduino-uno.glb',
  soilModule: '/models/common/Soil Moisture sensor module.glb',
  servo: '/models/common/Servo Motor MG90.glb',
  /** Museum walking men — cycle as society residents bringing waste. */
  visitorBrandon: '/models/visitor-counter/brandon_walking.glb?v=walk-restore-1',
  visitorNathan: '/models/visitor-counter/nathan_walking_man.glb?v=walk-restore-1',
  /** Standing neighbours — not used by the resident or the pickup walker. */
  neighborGirl: '/models/visitor-counter/girl.glb?v=stand-1',
  neighborMan: '/models/visitor-counter/old_russian_men.glb?v=stand-1',
  neighborPhone: '/models/visitor-counter/idle_talking_phone.glb?v=stand-1',
} as const;

/** Two museum walking men — alternate one-by-one on each disposal. */
export const RESIDENT_WALKERS = [
  WASTE_SEG_MODELS.visitorBrandon,
  WASTE_SEG_MODELS.visitorNathan,
] as const;

/** Street, machine, and the resident — everything the first frame needs. */
export const WASTE_SEG_WARMUP = [
  WASTE_SEG_MODELS.ultrasonic,
  WASTE_SEG_MODELS.arduino,
  WASTE_SEG_MODELS.oled,
  WASTE_SEG_MODELS.soilModule,
  WASTE_SEG_MODELS.servo,
  WASTE_SEG_MODELS.road,
  WASTE_SEG_MODELS.visitorBrandon,
] as const;

/**
 * Waste props, pickup crew, and neighbours. Bytes prefetch during warmup;
 * parsing waits until the courtyard is on screen.
 */
export const WASTE_SEG_REST = [
  WASTE_SEG_MODELS.banana,
  WASTE_SEG_MODELS.foodGarbage,
  WASTE_SEG_MODELS.trashBox,
  WASTE_SEG_MODELS.trashPile,
  WASTE_SEG_MODELS.trashScan,
  WASTE_SEG_MODELS.garbageBag,
  WASTE_SEG_MODELS.dumpTruck,
  WASTE_SEG_MODELS.walking,
  WASTE_SEG_MODELS.pullPlant,
  WASTE_SEG_MODELS.visitorNathan,
  WASTE_SEG_MODELS.neighborGirl,
  WASTE_SEG_MODELS.neighborMan,
  WASTE_SEG_MODELS.neighborPhone,
] as const;
