'use client';

import { createSimulationAssetWarmer } from '@/features/diy/shared/simulation/warmupSimulationAssets';
import { ENV_MODELS } from '@/features/diy/shared/simulation/environment';

const FOLDER = 'intrusion-alert-system';

/** App paths `/models/…` → LMS files API → `/cdn-models/…` (S3). */
const WARMUP_URLS = [
  '/models/intrusion-alert-system/fnaf_sb_east_arcade_security_room.glb?v=cdn-s3-1',
  '/models/common/arduino-uno.glb',
  '/models/common/PIR sensor.glb',
  '/models/common/led.glb',
  '/models/common/Buzzer.glb',
  ENV_MODELS.sun,
  ENV_MODELS.moon,
] as const;

const warmer = createSimulationAssetWarmer({
  folder: FOLDER,
  extraFolders: ['common'],
  warmupUrls: WARMUP_URLS,
  restUrls: [
    '/models/intrusion-alert-system/Walking.fbx?v=cdn-s3-1',
    '/models/intrusion-alert-system/Running.fbx?v=cdn-s3-1',
  ],
  warmupEnvironment: 'sky',
});

/** Security room + circuit + sky first; campus scenery after the room is on screen. */
export const warmupIntrusionSimulationAssets = warmer.warmup;
export const preloadIntrusionRestAssets = warmer.preloadRest;
export const releaseIntrusionRestAssets = warmer.release;
