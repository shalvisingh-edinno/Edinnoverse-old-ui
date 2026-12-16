'use client';

import { createSimulationAssetWarmer } from '@/features/diy/shared/simulation/warmupSimulationAssets';

const FOLDER = 'visitor-counter';

const WARMUP_URLS = [
  '/models/visitor-counter/museum_interior.glb?v=interior-1',
  '/models/visitor-counter/shrimple_stair.glb?v=gate-1',
  '/models/visitor-counter/monumental_portal.glb?v=gate-1',
  '/models/common/arduino-uno.glb',
  '/models/common/led.glb',
  '/models/common/IR sensor.glb',
] as const;

const REST_URLS = [
  '/models/visitor-counter/kyiv_motherland_monument_ukraine.glb?v=gate-1',
  '/models/visitor-counter/scp_guard.glb?v=gate-1',
  '/models/visitor-counter/girl.glb?v=stand-1',
  '/models/visitor-counter/idle_talking_phone.glb?v=stand-1',
  '/models/visitor-counter/cyberpunk_women.glb?v=stand-1',
  '/models/visitor-counter/old_russian_men.glb?v=stand-1',
  '/models/common/low-poly_cars.glb?v=cars-1',
  '/models/common/cyberpunk_car.glb?v=cars-1',
  '/models/visitor-counter/walking_2.glb?v=walk-1',
  '/models/visitor-counter/brandon_walking.glb?v=walk-restore-1',
  '/models/visitor-counter/walk-japanese-man.glb?v=walk-restore-1',
  '/models/visitor-counter/nathan_walking_man.glb?v=walk-restore-1',
] as const;

const warmer = createSimulationAssetWarmer({
  folder: FOLDER,
  extraFolders: ['common'],
  warmupUrls: WARMUP_URLS,
  restUrls: REST_URLS,
  warmupEnvironment: 'sky',
});

export const warmupVisitorSimulationAssets = warmer.warmup;
export const preloadVisitorRestAssets = warmer.preloadRest;
export const releaseVisitorRestAssets = warmer.release;
