'use client';

import { resolveModelUrl, useDiyCharacter } from '@/features/diy/shared/models';
import { createSimulationAssetWarmer } from '@/features/diy/shared/simulation/warmupSimulationAssets';
import { ENV_MODELS } from '@/features/diy/shared/simulation/environment/gltfFit';
import { SMART_DRIP_EXTERIOR_WARMUP, SMART_DRIP_MODELS } from './smartDripAssets';

const FOLDER = 'smart-drip-level-monitoring';
const TEMP = '/models/temperature-monitor';

const INTERIOR_GLTF = [
  SMART_DRIP_MODELS.bed,
  SMART_DRIP_MODELS.sleeper,
  SMART_DRIP_MODELS.salineStand,
  SMART_DRIP_MODELS.bedCurtain,
  SMART_DRIP_MODELS.reception,
  SMART_DRIP_MODELS.ukswStation,
] as const;

const EXTERIOR_REST = [
  `${TEMP}/ambulance.glb`,
  `${TEMP}/police_car.glb`,
  `${TEMP}/doctor_in_a_white_coat.glb`,
  `${TEMP}/nurse.glb`,
  `${TEMP}/shopping_mall.glb`,
  `${TEMP}/dagashiya_shop.glb`,
  ENV_MODELS.stylizedTree,
  ENV_MODELS.mangoTree,
  ENV_MODELS.building06,
  ENV_MODELS.oldBuilding,
  ENV_MODELS.abandonedBuilding,
] as const;

function preloadNurseFbx() {
  useDiyCharacter.preload(resolveModelUrl(SMART_DRIP_MODELS.nurseWalking));
  useDiyCharacter.preload(resolveModelUrl(SMART_DRIP_MODELS.nurseStanding));
}

const warmer = createSimulationAssetWarmer({
  folder: FOLDER,
  extraFolders: ['temperature-monitor', 'common'],
  warmupUrls: [...SMART_DRIP_EXTERIOR_WARMUP],
  restUrls: [...EXTERIOR_REST, ...INTERIOR_GLTF],
  warmupEnvironment: 'sky',
  extraRest: preloadNurseFbx,
});

export const warmupSmartDripSimulationAssets = warmer.warmup;
export const preloadSmartDripInteriorAssets = warmer.preloadRest;
export const releaseSmartDripInteriorAssets = warmer.release;

/** Ward interior — call when the student opens Hospital Inside View. */
export function preloadSmartDripWardAssets() {
  warmer.preloadRest();
}
