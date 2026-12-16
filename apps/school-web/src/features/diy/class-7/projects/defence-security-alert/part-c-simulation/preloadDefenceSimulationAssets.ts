'use client';

import { createSimulationAssetWarmer } from '@/features/diy/shared/simulation/warmupSimulationAssets';
import { ENV_MODELS } from '@/features/diy/shared/simulation/environment/gltfFit';

const FOLDER = 'defence-security-alert';

const DEFENCE_WARMUP = [
  '/models/defence-security-alert/cyberpunk-apartment.glb',
  '/models/defence-security-alert/military_base.glb',
  '/models/defence-security-alert/smoke_detector_a5.glb',
  '/models/common/MQ2 sensor (Smoke sensor).glb',
  '/models/defence-security-alert/polish_soldier.glb',
  '/models/defence-security-alert/soldier.glb',
  '/models/common/arduino-uno.glb',
  '/models/common/led.glb',
  '/models/common/Buzzer.glb',
  '/models/common/bearded_man_-_low_poly_animated.glb',
] as const;

const DEFENCE_REST = [
  '/models/defence-security-alert/japanese_type_95_ha-go.glb',
  '/models/defence-security-alert/solider_walk.glb',
  // Escape animations and the smoke actor appear when the alert fires. Absent
  // from both waves they loaded on that click, stalling the first alarm.
  '/models/defence-security-alert/escape_run.glb',
  '/models/defence-security-alert/escape_slow_run.glb',
  '/models/defence-security-alert/tvman_smoke.glb',
  ENV_MODELS.stylizedTree,
  ENV_MODELS.mangoTree,
] as const;

const warmer = createSimulationAssetWarmer({
  folder: FOLDER,
  extraFolders: ['common'],
  warmupUrls: [...DEFENCE_WARMUP],
  restUrls: [...DEFENCE_REST],
  warmupEnvironment: 'sky',
});

export const warmupDefenceSimulationAssets = warmer.warmup;
export const preloadDefenceRestAssets = warmer.preloadRest;
export const releaseDefenceRestAssets = warmer.release;
