'use client';

import { resolveModelUrl, useDiyCharacter } from '@/features/diy/shared/models';
import { createSimulationAssetWarmer } from '@/features/diy/shared/simulation/warmupSimulationAssets';
import { ENV_MODELS } from '@/features/diy/shared/simulation/environment/gltfFit';
import { ALCOHOL_MODELS } from './alcoholAssets';

const FOLDER = 'alcohol-detection-alert';

const WARMUP_URLS = [
  ALCOHOL_MODELS.hospital,
  ALCOHOL_MODELS.stand,
  ALCOHOL_MODELS.fleetAmbulance,
  ALCOHOL_MODELS.clipboardMedic,
  ALCOHOL_MODELS.mq3,
  ALCOHOL_MODELS.arduino,
  ALCOHOL_MODELS.led,
  ALCOHOL_MODELS.buzzer,
] as const;

const REST_URLS = [
  ALCOHOL_MODELS.stretcher,
  ALCOHOL_MODELS.vomiting,
  ENV_MODELS.building06,
  ENV_MODELS.oldBuilding,
  ENV_MODELS.abandonedBuilding,
  ENV_MODELS.stylizedTree,
  ENV_MODELS.mangoTree,
  ENV_MODELS.monsteraTree,
  ENV_MODELS.treeAnimate,
] as const;

const warmer = createSimulationAssetWarmer({
  folder: FOLDER,
  extraFolders: ['temperature-monitor', 'common', 'smart-drip-level-monitoring'],
  warmupUrls: WARMUP_URLS,
  restUrls: REST_URLS,
  warmupEnvironment: 'sky',
  extraWarmup: () => {
    useDiyCharacter.preload(resolveModelUrl(ALCOHOL_MODELS.driverWalk));
  },
});

export const warmupAlcoholSimulationAssets = warmer.warmup;
export const preloadAlcoholRestAssets = warmer.preloadRest;
export const releaseAlcoholRestAssets = warmer.release;
