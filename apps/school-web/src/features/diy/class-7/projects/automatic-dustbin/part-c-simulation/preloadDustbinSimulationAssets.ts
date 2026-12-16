'use client';

import { createSimulationAssetWarmer } from '@/features/diy/shared/simulation/warmupSimulationAssets';
import { ENV_MODELS } from '@/features/diy/shared/simulation/environment/gltfFit';

const FOLDER = 'automatic-dustbin';

/** First wave — courtyard, bin, circuit, resident (visible immediately). */
const WARMUP_URLS = [
  '/models/automatic-dustbin/dirty_dustbin.glb',
  '/models/automatic-dustbin/plastic_trash_bin.glb',
  '/models/automatic-dustbin/garbage_bag.glb',
  '/models/automatic-dustbin/road_straight.glb',
  ENV_MODELS.building06,
  ENV_MODELS.oldBuilding,
  ENV_MODELS.abandonedBuilding,
  ENV_MODELS.sun,
  ENV_MODELS.moon,
  '/models/common/arduino-uno.glb',
  '/models/common/Ultrasonic Sensor.glb',
  '/models/common/Servo Motor MG90.glb',
  '/models/common/Buzzer.glb',
  '/models/common/bearded_man_-_low_poly_animated.glb',
] as const;

/** Rest — extra apartments, cars, people, and foliage after first paint. */
const REST_URLS = [
  // Rendered by the courtyard scenery but absent from both waves.
  '/models/common/environment/low_poly_trees_free.glb',
  '/models/common/environment/tree.glb',
  '/models/automatic-dustbin/1965_ford_mustang_coupe_289.glb',
  '/models/automatic-dustbin/1965_ford_mustang_shelby_gt350.glb',
  '/models/automatic-dustbin/1967_ford_mustang_shelby_cobra_gt500.glb',
  '/models/automatic-dustbin/sophia_animated_003_-_animated_3d_woman.glb',
  '/models/automatic-dustbin/two_people_met.glb',
  '/models/automatic-dustbin/kid_maps_people_omg.glb',
  ENV_MODELS.realTree,
  ENV_MODELS.treeGrove,
  ENV_MODELS.palmTree,
  ENV_MODELS.realTreeDetail,
  '/models/common/environment/street-light.glb',
] as const;

const warmer = createSimulationAssetWarmer({
  folder: FOLDER,
  extraFolders: ['common'],
  warmupUrls: WARMUP_URLS,
  restUrls: REST_URLS,
  warmupEnvironment: 'sky',
});

export const warmupDustbinSimulationAssets = warmer.warmup;
export const preloadDustbinRestAssets = warmer.preloadRest;
export const releaseDustbinRestAssets = warmer.release;
