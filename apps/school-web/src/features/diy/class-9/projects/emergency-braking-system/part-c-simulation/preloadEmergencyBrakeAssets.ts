'use client';

import { ENV_MODELS } from '@/features/diy/shared/simulation/environment';
import { createSimulationAssetWarmer } from '@/features/diy/shared/simulation/warmupSimulationAssets';
import { EMERGENCY_BRAKE_MODELS, EMERGENCY_BRAKE_REST, EMERGENCY_BRAKE_WARMUP } from './emergencyBrakeAssets';

const warmer = createSimulationAssetWarmer({
  folder: 'emergency-braking-system',
  extraFolders: ['crop-ripeness-analyzer', 'automated-waste-segregation', 'temperature-monitor', 'common'],
  warmupUrls: [...EMERGENCY_BRAKE_WARMUP, ENV_MODELS.sun, ENV_MODELS.moon],
  restUrls: [
    ...EMERGENCY_BRAKE_REST,
    ENV_MODELS.stylizedTree,
    ENV_MODELS.mangoTree,
    ENV_MODELS.monsteraTree,
    ENV_MODELS.treeAnimate,
  ],
  warmupEnvironment: 'sky',
});

export const warmupEmergencyBrakeSimulationAssets = warmer.warmup;
export const preloadEmergencyBrakeRestAssets = warmer.preloadRest;
export const releaseEmergencyBrakeSimulationAssets = warmer.release;
