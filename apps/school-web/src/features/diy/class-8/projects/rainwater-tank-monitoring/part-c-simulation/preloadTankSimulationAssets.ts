'use client';

import { createSimulationAssetWarmer } from '@/features/diy/shared/simulation/warmupSimulationAssets';
import { ENV_MODELS } from '@/features/diy/shared/simulation/environment/gltfFit';
import { TANK_REST, TANK_WARMUP } from './tankAssets';

const warmer = createSimulationAssetWarmer({
  folder: 'rainwater-tank-monitoring',
  extraFolders: [
    'common',
    'automatic-dustbin',
    'smart-rainwater-conservation',
    'aircraft-b-scope-radar',
    'temperature-monitor',
  ],
  warmupUrls: [...TANK_WARMUP],
  restUrls: [...TANK_REST],
  warmupEnvironment: 'sky',
  // Street light poles mount with the first wave but neither list had them.
  prefetchUrls: [ENV_MODELS.lightPole],
});

export const warmupTankSimulationAssets = warmer.warmup;
export const preloadTankRestAssets = warmer.preloadRest;
export const releaseTankRestAssets = warmer.release;
