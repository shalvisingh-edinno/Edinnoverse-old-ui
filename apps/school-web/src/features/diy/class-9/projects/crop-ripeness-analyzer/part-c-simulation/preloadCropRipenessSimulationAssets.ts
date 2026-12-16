'use client';

import { ENV_MODELS } from '@/features/diy/shared/simulation/environment';
import { createSimulationAssetWarmer } from '@/features/diy/shared/simulation/warmupSimulationAssets';
import { CROP_RIPENESS_REST, CROP_RIPENESS_WARMUP } from './cropRipenessAssets';

const warmer = createSimulationAssetWarmer({
  folder: 'crop-ripeness-analyzer',
  extraFolders: [
    'color-sorting-machine',
    'automated-waste-segregation',
    'emergency-braking-system',
    'temperature-monitor',
    'common',
  ],
  warmupUrls: [...CROP_RIPENESS_WARMUP],
  restUrls: [
    ...CROP_RIPENESS_REST,
    ENV_MODELS.stylizedTree,
    ENV_MODELS.mangoTree,
    ENV_MODELS.monsteraTree,
    ENV_MODELS.treeAnimate,
    ENV_MODELS.building06,
  ],
  warmupEnvironment: 'sky',
});

export const warmupCropRipenessSimulationAssets = warmer.warmup;
export const preloadCropRipenessRestAssets = warmer.preloadRest;
export const releaseCropRipenessSimulationAssets = warmer.release;
