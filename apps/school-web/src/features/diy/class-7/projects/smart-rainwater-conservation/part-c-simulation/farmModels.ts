export const RAINWATER_MODELS_DIR = '/models/smart-rainwater-conservation';

/** GLBs actually mounted in the Part C farm simulation. */
export const RAINWATER_FARM_MODELS = {
  riverdell: `${RAINWATER_MODELS_DIR}/riverdell_farm.glb`,
  scarecrow: `${RAINWATER_MODELS_DIR}/scarecrow.glb`,
  windmill: `${RAINWATER_MODELS_DIR}/windmill_pump_farm.glb`,
  lowPolyFarm: `${RAINWATER_MODELS_DIR}/low_poly_diorama_small_farm.glb`,
  waterContainer: `${RAINWATER_MODELS_DIR}/water_container.glb`,
  manholeCover: `${RAINWATER_MODELS_DIR}/water_manhole_cover.glb`,
  groundWater: `${RAINWATER_MODELS_DIR}/water_export.glb`,
  arduino: '/models/common/arduino-uno.glb',
  servo: '/models/common/Servo Motor MG90.glb',
  amlaPlant: `${RAINWATER_MODELS_DIR}/amla_plant.glb`,
  farmer: `${RAINWATER_MODELS_DIR}/turk_koylu.glb`,
  tractor: `${RAINWATER_MODELS_DIR}/tractor_low_poly.glb`,
  marketStall: `${RAINWATER_MODELS_DIR}/village_market_stall.glb`,
  villageHouse: `${RAINWATER_MODELS_DIR}/village_house.glb`,
  fishermansHut: `${RAINWATER_MODELS_DIR}/fishermans_hut.glb`,
  bird: `${RAINWATER_MODELS_DIR}/bird.glb`,
  swing: `${RAINWATER_MODELS_DIR}/swing.glb`,
  swingWithGarland: `${RAINWATER_MODELS_DIR}/swing_with_garland.glb`,
  rock: `${RAINWATER_MODELS_DIR}/rock_photogrammetry_scan.glb`,
  cloverGrass: `${RAINWATER_MODELS_DIR}/clover_grass.glb`,
  flower: `${RAINWATER_MODELS_DIR}/flower.glb`,
  farmerAnimation: `${RAINWATER_MODELS_DIR}/farmer_animation.glb`,
  farmerBullockCart: `${RAINWATER_MODELS_DIR}/farmer_riding_bullock_cart.glb`,
} as const;

/** Critical first-wave loads (tank + farm core). */
export const RAINWATER_WARMUP_URLS = [
  RAINWATER_FARM_MODELS.riverdell,
  RAINWATER_FARM_MODELS.waterContainer,
  RAINWATER_FARM_MODELS.manholeCover,
  RAINWATER_FARM_MODELS.arduino,
  RAINWATER_FARM_MODELS.servo,
  RAINWATER_FARM_MODELS.windmill,
] as const;

/** Deferred scenery loads after first paint. */
export const RAINWATER_REST_URLS = [
  RAINWATER_FARM_MODELS.lowPolyFarm,
  RAINWATER_FARM_MODELS.scarecrow,
  RAINWATER_FARM_MODELS.villageHouse,
  RAINWATER_FARM_MODELS.fishermansHut,
  RAINWATER_FARM_MODELS.bird,
  RAINWATER_FARM_MODELS.amlaPlant,
  RAINWATER_FARM_MODELS.farmer,
  RAINWATER_FARM_MODELS.farmerAnimation,
  RAINWATER_FARM_MODELS.farmerBullockCart,
  RAINWATER_FARM_MODELS.tractor,
  RAINWATER_FARM_MODELS.marketStall,
  RAINWATER_FARM_MODELS.swing,
  RAINWATER_FARM_MODELS.swingWithGarland,
  RAINWATER_FARM_MODELS.rock,
  RAINWATER_FARM_MODELS.cloverGrass,
  RAINWATER_FARM_MODELS.flower,
  RAINWATER_FARM_MODELS.groundWater,
] as const;
