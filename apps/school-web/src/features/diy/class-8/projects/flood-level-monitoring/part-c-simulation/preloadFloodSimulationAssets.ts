'use client';

import { createSimulationAssetWarmer } from '@/features/diy/shared/simulation/warmupSimulationAssets';
import { ENV_MODELS } from '@/features/diy/shared/simulation/environment';
import { FLOOD_MODELS, FLOOD_REST, FLOOD_WARMUP } from './floodAssets';
import { FLOOD_RIVER_PEOPLE_MODELS } from './floodRuntime';
import { useDiyCharacter } from '@/features/diy/shared/models';

/**
 * Fast first paint: sea / shore / pole + sky.
 * Trees, people, beach pack, clouds load after the cover lifts.
 */
const warmer = createSimulationAssetWarmer({
  folder: 'flood-level-monitoring',
  extraFolders: [
    'common',
    'motion-detection-light',
    'aircraft-b-scope-radar',
    'smart-rainwater-conservation',
  ],
  warmupUrls: [...FLOOD_WARMUP],
  restUrls: [
    ...FLOOD_REST,
    ENV_MODELS.stylizedTree,
    ENV_MODELS.mangoTree,
    ENV_MODELS.realTree,
    ENV_MODELS.palmTree,
    ENV_MODELS.building06,
    ENV_MODELS.oldBuilding,
    FLOOD_MODELS.beachPack,
    FLOOD_MODELS.dubaiClouds,
    FLOOD_MODELS.cloudTest,
    FLOOD_MODELS.flower,
  ],
  warmupEnvironment: 'sky',
  // Loaded by the scene but in neither wave: staggered scenery and beach
  // people used to start downloading only as each piece mounted.
  prefetchUrls: [
    ...Object.values(FLOOD_RIVER_PEOPLE_MODELS),
    ENV_MODELS.realTreeDetail,
    ENV_MODELS.treeGrove,
    ENV_MODELS.monsteraTree,
    ENV_MODELS.treeAnimate,
    ENV_MODELS.lightPole,
    FLOOD_MODELS.lifeguard,
    FLOOD_MODELS.handRaising,
  ],
  extraRest: () => {
    useDiyCharacter.preload(FLOOD_MODELS.lifeguard);
  },
});

export const warmupFloodSimulationAssets = warmer.warmup;
export const preloadFloodRestAssets = warmer.preloadRest;
export const releaseFloodRestAssets = warmer.release;
