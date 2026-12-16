'use client';

import { createSimulationAssetWarmer } from '@/features/diy/shared/simulation/warmupSimulationAssets';
import { ENV_MODELS, ENV_SCENERY_URLS } from '@/features/diy/shared/simulation/environment/gltfFit';
import { useDiyCharacter } from '@/features/diy/shared/models';

const HOSPITAL_URL = '/models/temperature-monitor/hospital.glb?v=front-yaw-p90';
const GUARD_FBX_URL = '/models/motion-detection-light/guard-walking.fbx?v=fixed-2026-08-06b';

const WARMUP_URLS = [
  HOSPITAL_URL,
  '/models/temperature-monitor/ambulance.glb',
  '/models/temperature-monitor/police_car.glb',
  ENV_MODELS.sun,
] as const;

const REST_URLS = [
  '/models/temperature-monitor/doctor_in_a_white_coat.glb',
  '/models/temperature-monitor/nurse_in_light_blue_scrubs.glb',
  '/models/temperature-monitor/nurse.glb',
  '/models/temperature-monitor/shopping_mall.glb',
  '/models/temperature-monitor/dagashiya_shop.glb',
  ...ENV_SCENERY_URLS,
  '/models/temperature-monitor/hospital_bed.glb',
  '/models/temperature-monitor/patient_hurt_holding_his_stomach.glb',
  '/models/temperature-monitor/white_coat_physician_with_stethoscope.glb',
  '/models/temperature-monitor/medical_professional_with_clipboard.glb',
  '/models/temperature-monitor/wheelchair.glb',
  '/models/temperature-monitor/hospital_bench.glb',
  '/models/temperature-monitor/heart_rate_monitor.glb',
  '/models/temperature-monitor/sci_fi_lab_machine.glb',
  '/models/temperature-monitor/hoda_sleeping.glb',
  '/models/temperature-monitor/hospital_reception.glb',
  '/models/temperature-monitor/rumah_sakit_uksw.glb?v=opt-webp-1',
  '/models/temperature-monitor/hospital_curtain_hanging.glb',
  '/models/temperature-monitor/bed_curtain_vital_monitor.glb',
  '/models/common/arduino-uno.glb',
  '/models/common/DHT  Sensor.glb',
  '/models/common/16x2 LCD display.glb',
  '/models/common/Buzzer.glb',
  '/models/common/led.glb',
] as const;

const warmer = createSimulationAssetWarmer({
  folder: 'temperature-monitor',
  extraFolders: ['common'],
  warmupUrls: WARMUP_URLS,
  restUrls: REST_URLS,
  warmupEnvironment: 'sky',
  extraRest: () => useDiyCharacter.preload(GUARD_FBX_URL),
});

export const warmupHospitalSimulationAssets = warmer.warmup;
export const preloadHospitalInteriorAssets = warmer.preloadRest;
export const releaseHospitalInteriorAssets = warmer.release;
export const preloadHospitalExteriorAssets = warmer.warmup;
