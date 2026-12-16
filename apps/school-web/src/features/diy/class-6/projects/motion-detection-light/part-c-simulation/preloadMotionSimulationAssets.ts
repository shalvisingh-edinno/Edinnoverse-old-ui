'use client';

import { ENV_MODELS } from '@/features/diy/shared/simulation/environment';
import { createSimulationAssetWarmer } from '@/features/diy/shared/simulation/warmupSimulationAssets';
import { GUARD_MODEL_URL } from './MotionCorridorActors';
import { useDiyCharacter } from '@/features/diy/shared/models';

const FOLDER = 'motion-detection-light';

const WARMUP_URLS = [
  '/models/motion-detection-light/high_school.glb',
  ENV_MODELS.moon,
  '/models/common/arduino-uno.glb',
  '/models/common/PIR sensor.glb',
  '/models/common/led.glb',
] as const;

const REST_URLS = [
  '/models/motion-detection-light/sprog3_dcc_command_station_programmer_cradle.glb',
  '/models/motion-detection-light/banana_plant_with_pot.glb',
  '/models/motion-detection-light/free_pothos_potted_plant_-_money_plant.glb',
] as const;

const warmer = createSimulationAssetWarmer({
  folder: FOLDER,
  extraFolders: ['common'],
  warmupUrls: WARMUP_URLS,
  restUrls: REST_URLS,
  warmupEnvironment: 'sky',
  extraRest: () => useDiyCharacter.preload(GUARD_MODEL_URL),
});

export const warmupMotionSimulationAssets = warmer.warmup;
export const preloadMotionRestAssets = warmer.preloadRest;
export const releaseMotionRestAssets = warmer.release;
