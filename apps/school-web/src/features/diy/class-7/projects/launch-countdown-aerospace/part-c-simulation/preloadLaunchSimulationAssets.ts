'use client';

import { createSimulationAssetWarmer } from '@/features/diy/shared/simulation/warmupSimulationAssets';
import { LAUNCH_MODEL_FOLDER, LAUNCH_REST_URLS, LAUNCH_WARMUP_URLS } from './launchModels';

/** Rock exhibit lives under smart-rainwater; catalog that folder too. */
const EXTRA_FOLDERS = ['smart-rainwater-conservation', 'common'] as const;

// The warmer preloads the same raw paths useLaunchGltf loads, so one cache
// entry per model. (A second preload of the resolved URL used to parse every
// model twice.)
const warmer = createSimulationAssetWarmer({
  folder: LAUNCH_MODEL_FOLDER,
  extraFolders: EXTRA_FOLDERS,
  warmupUrls: [...LAUNCH_WARMUP_URLS],
  restUrls: [...LAUNCH_REST_URLS],
  warmupEnvironment: 'sky',
});

export const warmupLaunchSimulationAssets = warmer.warmup;
export const preloadLaunchRestAssets = warmer.preloadRest;
export const releaseLaunchRestAssets = warmer.release;
