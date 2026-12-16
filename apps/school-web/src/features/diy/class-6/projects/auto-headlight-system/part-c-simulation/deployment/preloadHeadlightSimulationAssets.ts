'use client';

import { ENV_MODELS } from '@/features/diy/shared/simulation/environment';
import { createSimulationAssetWarmer } from '@/features/diy/shared/simulation/warmupSimulationAssets';

const FOLDER = 'auto-headlight-system';

/** First paint: car + roads + lamps + moon only (no unused circuit GLBs). */
const WARMUP_URLS = [
  '/models/auto-headlight-system/lamborghini-countach-lpi-800-4.glb?v=fixed-2026-08-06b',
  '/models/auto-headlight-system/road.glb?v=fixed-2026-08-06b',
  '/models/auto-headlight-system/street-road.glb?v=fixed-2026-08-06b',
  '/models/common/environment/street-light.glb',
  ENV_MODELS.moon,
] as const;

/** RoadsideScenery only — avoid preloading sun_2k / palm / unused env GLBs. */
const REST_URLS = [
  ENV_MODELS.stylizedTree,
  ENV_MODELS.monsteraTree,
  ENV_MODELS.mangoTree,
  ENV_MODELS.treeAnimate,
  ENV_MODELS.building06,
  // These are NOT unused, despite the note above: headlightSceneShared renders
  // all three (ArduinoModel, LdrModel, LedModel). Left out of both waves they
  // were fetched, parsed and transcoded the moment the circuit first appeared,
  // which is a visible stall on that step.
  '/models/common/arduino-uno.glb',
  '/models/common/LDR sensor.glb',
  '/models/common/led.glb',
] as const;

const warmer = createSimulationAssetWarmer({
  folder: FOLDER,
  extraFolders: ['common'],
  warmupUrls: WARMUP_URLS,
  restUrls: REST_URLS,
  warmupEnvironment: 'sky',
});

export const warmupHeadlightSimulationAssets = warmer.warmup;
export const preloadHeadlightRestAssets = warmer.preloadRest;
export const releaseHeadlightRestAssets = warmer.release;
