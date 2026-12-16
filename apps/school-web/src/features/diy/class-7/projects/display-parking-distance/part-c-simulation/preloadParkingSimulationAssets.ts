'use client';

import { createSimulationAssetWarmer } from '@/features/diy/shared/simulation/warmupSimulationAssets';
import { ENV_MODELS } from '@/features/diy/shared/simulation/environment';
import { LAUNCH_MODELS } from '@/features/diy/class-7/projects/launch-countdown-aerospace/part-c-simulation/launchModels';
import { PARKING_BYSTANDER_MODELS } from './parkingTypes';

/** First wave — garage and player cars (visible immediately). */
const WARMUP_URLS = [
  '/models/display-parking-distance/car_parking_game_ready_assets.glb',
  '/models/display-parking-distance/parking_garage_entrance_gates.glb',
  '/models/display-parking-distance/2003_lincoln_town_car.glb',
  '/models/display-parking-distance/f1_mini_cooper.glb',
] as const;

/** Rest — scenery, guard, bystanders, night galaxy after the scene mounts. */
const REST_URLS = [
  '/models/display-parking-distance/security_guard__rigged_3d_model.glb',
  LAUNCH_MODELS.blackHoleGalaxy,
  ...PARKING_BYSTANDER_MODELS,
  ENV_MODELS.stylizedTree,
  ENV_MODELS.mangoTree,
  ENV_MODELS.building06,
  ENV_MODELS.oldBuilding,
] as const;

export const SIMULATION_MODELS = [...WARMUP_URLS, ...REST_URLS] as const;

const warmer = createSimulationAssetWarmer({
  folder: 'display-parking-distance',
  extraFolders: ['launch-countdown-aerospace', 'automatic-dustbin', 'common'],
  warmupUrls: WARMUP_URLS,
  restUrls: REST_URLS,
  warmupEnvironment: 'sky',
});

export const warmupParkingSimulationAssets = warmer.warmup;
export const preloadParkingRestAssets = warmer.preloadRest;
export const releaseParkingRestAssets = warmer.release;
