'use client';

import { resolveModelUrl, useDiyCharacter } from '@/features/diy/shared/models';
import { createSimulationAssetWarmer } from '@/features/diy/shared/simulation/warmupSimulationAssets';

const FOLDER = 'patient-assistance-alert';
const ROOT = `/models/${FOLDER}`;

/** Props on the beds. Parsed after the hospital exterior is interactive. */
const PATIENT_REST = [
  `${ROOT}/adjustable-bedside-table.glb`,
  `${ROOT}/fire-alarm-panel.glb`,
  `${ROOT}/medicine-box-pack.glb`,
  `${ROOT}/medicine.glb?v=opt2`,
  '/models/common/touch-sensor.glb',
] as const;

export const PATIENT_SLEEP_URL = `${ROOT}/laying-sleeping.glb`;

function preloadSleeper() {
  useDiyCharacter.preload(resolveModelUrl(PATIENT_SLEEP_URL));
}

const warmer = createSimulationAssetWarmer({
  folder: FOLDER,
  warmupUrls: [],
  restUrls: PATIENT_REST,
  prefetchUrls: [PATIENT_SLEEP_URL],
  extraRest: preloadSleeper,
});

/** Byte-prefetch during story and assembly. Parsing waits for the rest wave. */
export function warmupPatientAssistanceSimulationAssets() {
  warmer.warmup();
}

/** Parse the bed props and the sleeping patient once the exterior can draw. */
export function preloadPatientAssistanceRestAssets() {
  warmer.preloadRest();
}

export function releasePatientAssistanceSimulationAssets() {
  warmer.release();
}
