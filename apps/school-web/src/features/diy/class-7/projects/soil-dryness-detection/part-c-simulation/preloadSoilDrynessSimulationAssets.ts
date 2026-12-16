'use client';

import { createSimulationAssetWarmer } from '@/features/diy/shared/simulation/warmupSimulationAssets';
import {
  SOIL_DRYNESS_REST_PLAYER_URLS,
  SOIL_DRYNESS_SCENE_MODELS,
  SOIL_DRYNESS_WARMUP_URLS,
} from '../soilDrynessAssets';
import { PITCH_SKY_CLOUD_URLS } from './PitchSkyClouds';

const STATUS_BOARD_URLS = [
  SOIL_DRYNESS_SCENE_MODELS.lightPole,
  SOIL_DRYNESS_SCENE_MODELS.tvScreen,
] as const;

const SOIL_FOLDER = 'soil-dryness-detection';
const CLOUD_FOLDER = 'aircraft-b-scope-radar';

const warmer = createSimulationAssetWarmer({
  folder: SOIL_FOLDER,
  extraFolders: [CLOUD_FOLDER, 'common'],
  warmupUrls: [...SOIL_DRYNESS_WARMUP_URLS, ...STATUS_BOARD_URLS],
  restUrls: [...SOIL_DRYNESS_REST_PLAYER_URLS, ...PITCH_SKY_CLOUD_URLS],
  warmupEnvironment: 'sky',
});

/** Stadium + GK/groundsman/ball + first 2 unique player clips. */
export const warmupSoilDrynessSimulationAssets = warmer.warmup;

/** Remaining Mixamo clips + clouds — start after the pitch is on screen. */
export const preloadSoilDrynessRestPlayers = warmer.preloadRest;
export const releaseSoilDrynessRestPlayers = warmer.release;
