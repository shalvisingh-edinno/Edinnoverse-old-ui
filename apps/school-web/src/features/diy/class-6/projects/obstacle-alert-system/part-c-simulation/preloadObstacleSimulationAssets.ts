'use client';

import { createSimulationAssetWarmer } from '@/features/diy/shared/simulation/warmupSimulationAssets';

const FOLDER = 'obstacle-alert-system';

const WARMUP_URLS = [
  '/models/obstacle-alert-system/moon-giordano-bruno-crater.glb',
  '/models/obstacle-alert-system/curiosity_rover_clean.glb',
  '/models/common/arduino-uno.glb',
  '/models/common/Ultrasonic Sensor.glb',
  '/models/common/led.glb',
  '/models/common/Buzzer.glb',
] as const;

const REST_URLS = [
  '/models/obstacle-alert-system/rock_10.glb',
  '/models/obstacle-alert-system/boulder.glb',
  '/models/obstacle-alert-system/debris-rocks.glb',
  '/models/obstacle-alert-system/animated_floating_astronaut_in_space_suit_loop.glb?v=fixed-2026-08-06b',
] as const;

const warmer = createSimulationAssetWarmer({
  folder: FOLDER,
  extraFolders: ['common'],
  warmupUrls: WARMUP_URLS,
  restUrls: REST_URLS,
});

export const warmupObstacleSimulationAssets = warmer.warmup;
export const preloadObstacleRestAssets = warmer.preloadRest;
export const releaseObstacleRestAssets = warmer.release;
