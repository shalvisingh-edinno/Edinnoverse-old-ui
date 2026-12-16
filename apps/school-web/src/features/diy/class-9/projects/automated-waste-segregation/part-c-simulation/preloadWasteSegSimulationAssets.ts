'use client';

import { ENV_MODELS } from '@/features/diy/shared/simulation/environment';
import { createSimulationAssetWarmer } from '@/features/diy/shared/simulation/warmupSimulationAssets';
import { WASTE_SEG_REST, WASTE_SEG_WARMUP } from './wasteSegAssets';

const FOLDER = 'automated-waste-segregation';

const warmer = createSimulationAssetWarmer({
  folder: FOLDER,
  extraFolders: [
    'soil-dryness-detection',
    'automatic-dustbin',
    'visitor-counter',
    'common',
  ],
  warmupUrls: [
    ...WASTE_SEG_WARMUP,
    ENV_MODELS.building06,
    ENV_MODELS.abandonedBuilding,
  ],
  restUrls: [
    ...WASTE_SEG_REST,
    ENV_MODELS.lightPole,
    ENV_MODELS.palmTree,
    ENV_MODELS.realTreeDetail,
  ],
  warmupEnvironment: 'sky',
});

export const warmupWasteSegSimulationAssets = warmer.warmup;
export const preloadWasteSegRestAssets = warmer.preloadRest;
export const releaseWasteSegSimulationAssets = warmer.release;
