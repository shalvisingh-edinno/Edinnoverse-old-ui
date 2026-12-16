'use client';

import type { ComponentType } from 'react';
import { createClass9LabScreen } from '../shared/createClass9LabScreen';
import { createClass9BlockLab } from '../shared/createClass9BlockLab';
import { CLASS_9_DEFAULT_PARTS } from '../shared/defaultParts';
import { CLASS_9_PROJECT_CONTENT } from './class9ProjectContent';
import {
  CLASS_9_DIY_PROJECTS,
  type Class9LabRoute,
} from '@/lib/class9-diy-projects';
import type { DiyProjectConfig } from '@/features/diy/registry/types';
import { setUseOptimizedModels } from '@/features/diy/shared/models';
import { buildWasteSegBlockConfig } from './automated-waste-segregation/part-b-block-programming/blocks';
import { buildCropRipenessBlockConfig } from './crop-ripeness-analyzer/part-b-block-programming/blocks';
import { buildEmergencyBrakeBlockConfig } from './emergency-braking-system/part-b-block-programming/blocks';
import { buildDefenseBlockConfig, DEFENSE_STORAGE_KEY } from './defense-protection-system/part-b-block-programming/blocks';
import { buildSpaceDebrisBlockConfig } from './space-debris-detection/part-b-block-programming/blocks';
import { buildEmployeeLoginBlockConfig, EMPLOYEE_LOGIN_STORAGE_KEY } from './smart-employee-login/part-b-block-programming/blocks';
import {
  buildPatientAssistanceBlockConfig,
  PATIENT_ASSISTANCE_STORAGE_KEY,
} from './patient-assistance-alert/part-b-block-programming/blocks';

// Same as Class 6–8 with optimized models on: the files catalog is not allowed
// to hold the lab. Optimized URLs can start downloading immediately.
setUseOptimizedModels(true);

const ASSEMBLY_LOADERS: Record<
  Class9LabRoute,
  () => Promise<{ default: ComponentType<{ onComplete?: () => void }> }>
> = {
  class9agritech: () => import('@/components/Class9DIY/WiringLabCropRipeness'),
  class9smartinfra: () => import('@/components/Class9DIY/WiringLabWasteSegregation'),
  class9mobility: () => import('@/components/Class9DIY/WiringLabEmergencyBrake'),
  class9defence: () => import('@/components/Class9DIY/WiringLabDefenseProtection'),
  class9aerospace: () => import('@/components/Class9DIY/WiringLabSpaceDebris'),
  class9it: () => import('@/components/Class9DIY/WiringLabEmployeeLogin'),
  class9health: () => import('@/components/Class9DIY/WiringLabPatientAssistance'),
};

const SIMULATION_LOADERS: Record<
  Class9LabRoute,
  () => Promise<{ default: ComponentType<{ onComplete?: () => void; onRunAgain?: () => void }> }>
> = {
  class9agritech: () => import('./crop-ripeness-analyzer/part-c-simulation'),
  class9smartinfra: () => import('./automated-waste-segregation/part-c-simulation'),
  class9mobility: () => import('./emergency-braking-system/part-c-simulation'),
  class9defence: () => import('./defense-protection-system/part-c-simulation'),
  class9aerospace: () => import('./space-debris-detection/part-c-simulation'),
  class9it: () => import('./smart-employee-login/part-c-simulation'),
  class9health: () => import('./patient-assistance-alert/part-c-simulation'),
};

const CONNECTION_COUNTS: Record<Class9LabRoute, number> = {
  class9agritech: 13,
  class9smartinfra: 14,
  class9mobility: 18,
  class9defence: 14,
  class9aerospace: 12,
  class9it: 13,
  class9health: 11,
};

const BLOCK_BUILDERS = {
  class9agritech: buildCropRipenessBlockConfig,
  class9smartinfra: buildWasteSegBlockConfig,
  class9mobility: buildEmergencyBrakeBlockConfig,
  class9defence: buildDefenseBlockConfig,
  class9aerospace: buildSpaceDebrisBlockConfig,
  class9it: buildEmployeeLoginBlockConfig,
  class9health: buildPatientAssistanceBlockConfig,
} as const;

const ASSEMBLY_NEXT_LINE: Record<Class9LabRoute, string> = {
  class9agritech: 'Next, program the Arduino so the color sensor, OLED, and LED work together.',
  class9smartinfra: 'Next, program the Arduino so the sensors, OLED, and servo work together.',
  class9mobility:
    'Next, program the Arduino so the ultrasonic sensor, motor driver, OLED, LED, and buzzer work together.',
  class9defence:
    'Next, program the Arduino so the laser, LDR, OLED, LED, and buzzer work together.',
  class9aerospace:
    'Next, program the Arduino so the ultrasonic sensor, OLED, LED, and buzzer work together.',
  class9it: 'Next, program the Arduino so the RFID reader, OLED, and LED work together.',
  class9health:
    'Next, program the Arduino so the touch sensor, OLED, LED, and buzzer work together.',
};

const SIM_MODEL_FOLDERS: Record<Class9LabRoute, readonly string[]> = {
  class9agritech: ['crop-ripeness-analyzer', 'color-sorting-machine', 'automated-waste-segregation', 'common'],
  class9smartinfra: ['automated-waste-segregation', 'soil-dryness-detection', 'automatic-dustbin', 'common'],
  class9mobility: ['emergency-braking-system', 'crop-ripeness-analyzer', 'temperature-monitor', 'common'],
  class9defence: ['laser-protection-system', 'emergency-braking-system', 'automatic-dustbin', 'visitor-counter', 'intrusion-alert-system', 'defence-security-alert', 'common'],
  class9aerospace: ['common'],
  class9it: ['smart-employee-login', 'common'],
  class9health: [
    'patient-assistance-alert',
    'smart-drip-level-monitoring',
    'temperature-monitor',
    'common',
  ],
};

function projectConfigFor(labRoute: Class9LabRoute): DiyProjectConfig {
  const meta = CLASS_9_DIY_PROJECTS.find((p) => p.labRoute === labRoute)!;
  const n = CONNECTION_COUNTS[labRoute];
  return {
    id: meta.id,
    classLevel: 9,
    title: `DIY Lab — ${meta.title}`,
    emoji: meta.emoji,
    subtitle: meta.desc,
    completionTitle: 'Circuit Complete!',
    completionDescription: `All ${n} connections correct. Your ${meta.title} hardware is ready to program.`,
    parts: CLASS_9_DEFAULT_PARTS,
    journey: {
      assembly: {
        emoji: meta.emoji,
        headline: 'Great job, innovator!',
        title: `You have successfully assembled the ${meta.title}.`,
        messageLines: [
          'You’ve placed every component and wired each connection correctly — same rules as Class 6, 7, and 8 assembly labs.',
          ASSEMBLY_NEXT_LINE[labRoute],
        ],
        primaryCta: 'Continue to Block Programming',
      },
      blockProgramming: {
        emoji: '💻',
        headline: 'Amazing job!',
        title: `You have programmed ${meta.title}.`,
        messageLines: [
          'Your Arduino logic is ready.',
          'Open the Simulation, just like Class 6, 7, and 8 labs.',
        ],
        primaryCta: 'Continue to Simulation',
      },
    },
  };
}

function blockLabFor(labRoute: Class9LabRoute) {
  const meta = CLASS_9_DIY_PROJECTS.find((p) => p.labRoute === labRoute)!;
  return createClass9BlockLab({
    accent: '#34d399',
    title: meta.title,
    storageKey:
      labRoute === 'class9defence'
        ? DEFENSE_STORAGE_KEY
        : labRoute === 'class9agritech'
          ? `class9-blocks-${labRoute}-v2`
          : labRoute === 'class9it'
            ? EMPLOYEE_LOGIN_STORAGE_KEY
            : labRoute === 'class9health'
              ? PATIENT_ASSISTANCE_STORAGE_KEY
              : `class9-blocks-${labRoute}`,
    successMessage: `✅ Correct! ${meta.title} program is complete.`,
    buildConfig: BLOCK_BUILDERS[labRoute],
  });
}

export function createClass9ProjectLabScreen(labRoute: Class9LabRoute) {
  const content = CLASS_9_PROJECT_CONTENT[labRoute];
  const Blocks = blockLabFor(labRoute);

  return createClass9LabScreen({
    config: projectConfigFor(labRoute),
    labRoute,
    problemStory: content.story,
    loadAssembly: ASSEMBLY_LOADERS[labRoute],
    loadBlockProgramming: async () => ({ default: Blocks }),
    loadSimulation: SIMULATION_LOADERS[labRoute],
    warmupSimulation:
      labRoute === 'class9agritech'
        ? () => {
            void import('./crop-ripeness-analyzer/part-c-simulation/preloadCropRipenessSimulationAssets').then(
              (m) => m.warmupCropRipenessSimulationAssets(),
            );
          }
        : labRoute === 'class9smartinfra'
          ? () => {
              void import('./automated-waste-segregation/part-c-simulation/preloadWasteSegSimulationAssets').then(
                (m) => m.warmupWasteSegSimulationAssets(),
              );
            }
            : labRoute === 'class9mobility'
            ? () => {
                void import('./emergency-braking-system/part-c-simulation/preloadEmergencyBrakeAssets').then(
                  (m) => m.warmupEmergencyBrakeSimulationAssets(),
                );
              }
            : labRoute === 'class9health'
              ? () => {
                  void import(
                    '@/features/diy/class-8/projects/smart-drip-level-monitoring/part-c-simulation/preloadSmartDripSimulationAssets'
                  ).then((m) => m.warmupSmartDripSimulationAssets());
                  void import('./patient-assistance-alert/part-c-simulation/preloadPatientAssistanceSimulationAssets').then(
                    (m) => m.warmupPatientAssistanceSimulationAssets(),
                  );
                }
              : undefined,
    extraSimulationModelFolders: SIM_MODEL_FOLDERS[labRoute],
  });
}
