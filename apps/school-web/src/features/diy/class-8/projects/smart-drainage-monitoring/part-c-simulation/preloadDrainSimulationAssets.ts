'use client';

import { createSimulationAssetWarmer } from '@/features/diy/shared/simulation/warmupSimulationAssets';
import { ENV_MODELS } from '@/features/diy/shared/simulation/environment';
import { DRAIN_REST, DRAIN_WARMUP } from './drainAssets';

const warmer = createSimulationAssetWarmer({
  folder: 'smart-drainage-monitoring',
  extraFolders: [
    'common',
    'automatic-dustbin',
    'temperature-monitor',
    'aircraft-b-scope-radar',
  ],
  warmupUrls: [...DRAIN_WARMUP],
  restUrls: [...DRAIN_REST, ENV_MODELS.lightPole],
  warmupEnvironment: 'sky',
});

export const warmupDrainSimulationAssets = warmer.warmup;
export const preloadDrainRestAssets = warmer.preloadRest;
export const releaseDrainRestAssets = warmer.release;
