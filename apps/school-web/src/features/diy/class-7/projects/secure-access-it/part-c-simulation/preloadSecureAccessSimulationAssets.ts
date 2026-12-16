'use client';

import { ENV_MODELS } from '@/features/diy/shared/simulation/environment';
import { createSimulationAssetWarmer } from '@/features/diy/shared/simulation/warmupSimulationAssets';
import { SECURE_ACCESS_MODELS } from './secureAccessAssets';
import { preloadKeypadClickSound } from './playKeypadClickSound';
import { useDiyCharacter } from '@/features/diy/shared/models';

const FOLDER = 'password-authentication';

const WARMUP_URLS = [
  SECURE_ACCESS_MODELS.school,
  SECURE_ACCESS_MODELS.classroomDoor,
  SECURE_ACCESS_MODELS.doorLock,
  SECURE_ACCESS_MODELS.teacher,
  SECURE_ACCESS_MODELS.classroom,
  SECURE_ACCESS_MODELS.arduino,
  SECURE_ACCESS_MODELS.keypadPanel,
  SECURE_ACCESS_MODELS.lcd,
  SECURE_ACCESS_MODELS.led,
  SECURE_ACCESS_MODELS.buzzer,
] as const;

const REST_URLS = [
  SECURE_ACCESS_MODELS.studentSolo,
  SECURE_ACCESS_MODELS.studentPair,
  SECURE_ACCESS_MODELS.studentGroup,
  SECURE_ACCESS_MODELS.ps1Student,
  SECURE_ACCESS_MODELS.schoolBus,
  '/models/auto-headlight-system/road.glb?v=fixed-2026-08-06b',
  ENV_MODELS.stylizedTree,
  ENV_MODELS.monsteraTree,
  ENV_MODELS.mangoTree,
  ENV_MODELS.treeAnimate,
  ENV_MODELS.building06,
  ENV_MODELS.oldBuilding,
  ENV_MODELS.abandonedBuilding,
] as const;

const warmer = createSimulationAssetWarmer({
  folder: FOLDER,
  extraFolders: ['motion-detection-light', 'secure-access-it', 'common', 'auto-headlight-system'],
  warmupUrls: WARMUP_URLS,
  restUrls: REST_URLS,
  warmupEnvironment: 'sky',
  extraWarmup: () => {
    // First student is always the girl — warm her pair first.
    useDiyCharacter.preload(SECURE_ACCESS_MODELS.walkGirl);
    useDiyCharacter.preload(SECURE_ACCESS_MODELS.pushGirl);
    preloadKeypadClickSound();
  },
  extraRest: () => {
    useDiyCharacter.preload(SECURE_ACCESS_MODELS.walkBoy);
    useDiyCharacter.preload(SECURE_ACCESS_MODELS.pushBoy);
  },
});

export const warmupSecureAccessSimulationAssets = warmer.warmup;
export const preloadSecureAccessRestAssets = warmer.preloadRest;
export const releaseSecureAccessRestAssets = warmer.release;
