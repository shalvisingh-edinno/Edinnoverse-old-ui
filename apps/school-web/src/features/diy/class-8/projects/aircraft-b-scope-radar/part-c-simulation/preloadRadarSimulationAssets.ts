'use client';

import {
  createSimulationAssetWarmer,
  preloadGltfUrls,
} from '@/features/diy/shared/simulation/warmupSimulationAssets';
import { ENV_MODELS } from '@/features/diy/shared/simulation/environment';
import { RADAR_DEFERRED_VISITORS, RADAR_REST, RADAR_WARMUP } from './radarAssets';

/** LMS folder — matches S3 `models/aircraft-b-scope-radar/`. */
const FOLDER = 'aircraft-b-scope-radar';

/**
 * Catalog LMS folders first (so `/models/…` → `/cdn-models/…`), then preload.
 * Do not call useGLTF.preload at module scope — that races before the catalog.
 */
const warmer = createSimulationAssetWarmer({
  folder: FOLDER,
  extraFolders: ['automatic-dustbin', 'common'],
  warmupUrls: [...RADAR_WARMUP],
  restUrls: [
    ...RADAR_REST,
    ENV_MODELS.stylizedTree,
    ENV_MODELS.mangoTree,
    ENV_MODELS.monsteraTree,
    ENV_MODELS.treeAnimate,
    ENV_MODELS.building06,
    ENV_MODELS.oldBuilding,
    ENV_MODELS.abandonedBuilding,
  ],
  warmupEnvironment: 'sky',
  extraRest: () => {
    const kick = () => preloadGltfUrls(RADAR_DEFERRED_VISITORS);
    const ric = typeof window !== 'undefined' ? window.requestIdleCallback?.bind(window) : undefined;
    if (ric) {
      ric(kick, { timeout: 2500 });
    } else if (typeof window !== 'undefined') {
      window.setTimeout(kick, 1200);
    }
  },
});

export const warmupRadarSimulationAssets = warmer.warmup;
export const preloadRadarRestAssets = warmer.preloadRest;
export const releaseRadarRestAssets = warmer.release;
