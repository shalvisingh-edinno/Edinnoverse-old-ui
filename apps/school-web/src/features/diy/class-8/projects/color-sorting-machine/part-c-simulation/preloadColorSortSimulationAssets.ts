'use client';

import { ENV_MODELS } from '@/features/diy/shared/simulation/environment';
import { createSimulationAssetWarmer } from '@/features/diy/shared/simulation/warmupSimulationAssets';
import { HOSPITAL_SHOP_MODELS, FACTORY_YARD_PEOPLE_MODELS } from './colorSortRuntime';
import { COLOR_SORT_REST, COLOR_SORT_WARMUP } from './colorSortAssets';

const FOLDER = 'color-sorting-machine';

const warmer = createSimulationAssetWarmer({
  folder: FOLDER,
  extraFolders: ['temperature-monitor', 'automatic-dustbin', 'common'],
  warmupUrls: [...COLOR_SORT_WARMUP],
  restUrls: [
    ...COLOR_SORT_REST,
    ENV_MODELS.lightPole,
    ENV_MODELS.wallLight,
    ENV_MODELS.stylizedTree,
    ENV_MODELS.mangoTree,
    ENV_MODELS.monsteraTree,
    ENV_MODELS.treeAnimate,
    ENV_MODELS.building06,
    ENV_MODELS.oldBuilding,
    ENV_MODELS.abandonedBuilding,
    ENV_MODELS.realTree,
    ENV_MODELS.realTreeDetail,
    ENV_MODELS.palmTree,
    ENV_MODELS.treeGrove,
    HOSPITAL_SHOP_MODELS.mall,
    HOSPITAL_SHOP_MODELS.shop,
    ...Object.values(FACTORY_YARD_PEOPLE_MODELS),
  ],
  warmupEnvironment: 'sky',
});

export const warmupColorSortSimulationAssets = warmer.warmup;
export const preloadColorSortRestAssets = warmer.preloadRest;
export const releaseColorSortRestAssets = warmer.release;
