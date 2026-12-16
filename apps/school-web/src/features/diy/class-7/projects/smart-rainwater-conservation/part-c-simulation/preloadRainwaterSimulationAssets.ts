'use client';

import { createSimulationAssetWarmer } from '@/features/diy/shared/simulation/warmupSimulationAssets';
import { ENV_MODELS } from '@/features/diy/shared/simulation/environment/gltfFit';
import { RAINWATER_REST_URLS, RAINWATER_WARMUP_URLS } from './farmModels';

const FOLDER = 'smart-rainwater-conservation';

const warmer = createSimulationAssetWarmer({
  folder: FOLDER,
  extraFolders: ['common'],
  warmupUrls: [...RAINWATER_WARMUP_URLS],
  restUrls: [
    ...RAINWATER_REST_URLS,
    ENV_MODELS.stylizedTree,
    ENV_MODELS.mangoTree,
    ENV_MODELS.monsteraTree,
  ],
  warmupEnvironment: 'sky',
});

export const warmupRainwaterSimulationAssets = warmer.warmup;
export const preloadRainwaterRestAssets = warmer.preloadRest;
export const releaseRainwaterRestAssets = warmer.release;
