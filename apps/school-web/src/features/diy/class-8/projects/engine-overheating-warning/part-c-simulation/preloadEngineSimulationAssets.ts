'use client';

import { ENV_MODELS } from '@/features/diy/shared/simulation/environment';
import { createSimulationAssetWarmer } from '@/features/diy/shared/simulation/warmupSimulationAssets';
import { ENGINE_DRIVER_FBX, ENGINE_REST, ENGINE_WARMUP } from './engineAssets';
import { HIGHWAY_PEOPLE_MODELS } from './engineRuntime';
import { useDiyCharacter } from '@/features/diy/shared/models';

const FOLDER = 'engine-overheating-warning';

/** Enter/exit FBX after LMS catalog — keeps “Enter Car” from hitching. */
function preloadDriverFbx() {
  for (const url of ENGINE_DRIVER_FBX) {
    try {
      useDiyCharacter.preload(url);
    } catch {
      /* preload best-effort */
    }
  }
}

const warmer = createSimulationAssetWarmer({
  folder: FOLDER,
  extraFolders: ['automatic-dustbin', 'common'],
  warmupUrls: [...ENGINE_WARMUP],
  restUrls: [
    ...ENGINE_REST,
    ENV_MODELS.lightPole,
    ENV_MODELS.stylizedTree,
    ENV_MODELS.mangoTree,
    ENV_MODELS.monsteraTree,
    ENV_MODELS.treeAnimate,
    ENV_MODELS.building06,
    ENV_MODELS.oldBuilding,
    HIGHWAY_PEOPLE_MODELS.girl,
    HIGHWAY_PEOPLE_MODELS.gentleman,
    HIGHWAY_PEOPLE_MODELS.bearded,
  ],
  warmupEnvironment: 'sky',
  extraWarmup: preloadDriverFbx,
});

export const warmupEngineSimulationAssets = warmer.warmup;
export const preloadEngineRestAssets = warmer.preloadRest;
export const releaseEngineRestAssets = warmer.release;
