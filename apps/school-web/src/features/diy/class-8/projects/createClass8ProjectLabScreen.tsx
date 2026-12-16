'use client';

import type { ComponentType } from 'react';
import { createClass8LabScreen } from '../shared/createClass8LabScreen';
import { createClass8BlockLab } from '../shared/createClass8BlockLab';
import { CLASS8_BLOCK_PROGRAMS } from '../shared/class8BlockPrograms';
import { CLASS_8_DEFAULT_PARTS } from '../shared/defaultParts';
import { CLASS_8_PROJECT_CONTENT } from './class8ProjectContent';
import {
  CLASS_8_DIY_PROJECTS,
  type Class8LabRoute,
} from '@/lib/class8-diy-projects';
import type { DiyProjectConfig } from '@/features/diy/registry/types';

const ASSEMBLY_LOADERS: Record<
  Class8LabRoute,
  () => Promise<{ default: ComponentType<{ onComplete?: () => void }> }>
> = {
  class8agritech: () => import('@/components/Class8DIY/WiringLabRainwaterTank'),
  class8smartinfra: () => import('@/components/Class8DIY/WiringLabSmartDrainage'),
  class8mobility: () => import('@/components/Class8DIY/WiringLabEngineOverheat'),
  class8defence: () => import('@/components/Class8DIY/WiringLabFloodLevel'),
  class8aerospace: () => import('@/components/Class8DIY/WiringLabBScopeRadar'),
  class8it: () => import('@/components/Class8DIY/WiringLabColorSorting'),
  class8health: () => import('@/components/Class8DIY/WiringLabSmartDrip'),
};

const SIMULATION_LOADERS: Record<
  Class8LabRoute,
  () => Promise<{ default: ComponentType<{ onComplete?: () => void; onRunAgain?: () => void }> }>
> = {
  class8agritech: () => import('./rainwater-tank-monitoring/part-c-simulation'),
  class8smartinfra: () => import('./smart-drainage-monitoring/part-c-simulation'),
  class8mobility: () => import('./engine-overheating-warning/part-c-simulation'),
  class8defence: () => import('./flood-level-monitoring/part-c-simulation'),
  class8aerospace: () => import('./aircraft-b-scope-radar/part-c-simulation'),
  class8it: () => import('./color-sorting-machine/part-c-simulation'),
  class8health: () => import('./smart-drip-level-monitoring/part-c-simulation'),
};

/** Class 6-style early GLB warmup while student is still in story / assembly / blocks. */
const WARMUP_LOADERS: Record<Class8LabRoute, () => void> = {
  class8agritech: () => {
    void import('./rainwater-tank-monitoring/part-c-simulation/preloadTankSimulationAssets').then(
      (m) => m.warmupTankSimulationAssets(),
    );
  },
  class8smartinfra: () => {
    void import('./smart-drainage-monitoring/part-c-simulation/preloadDrainSimulationAssets').then(
      (m) => m.warmupDrainSimulationAssets(),
    );
  },
  class8mobility: () => {
    void import('./engine-overheating-warning/part-c-simulation/preloadEngineSimulationAssets').then(
      (m) => m.warmupEngineSimulationAssets(),
    );
  },
  class8defence: () => {
    void import('./flood-level-monitoring/part-c-simulation/preloadFloodSimulationAssets').then(
      (m) => m.warmupFloodSimulationAssets(),
    );
  },
  class8aerospace: () => {
    void import('./aircraft-b-scope-radar/part-c-simulation/preloadRadarSimulationAssets').then(
      (m) => m.warmupRadarSimulationAssets(),
    );
  },
  class8it: () => {
    void import('./color-sorting-machine/part-c-simulation/preloadColorSortSimulationAssets').then(
      (m) => m.warmupColorSortSimulationAssets(),
    );
  },
  class8health: () => {
    void import('./smart-drip-level-monitoring/part-c-simulation/preloadSmartDripSimulationAssets').then(
      (m) => m.warmupSmartDripSimulationAssets(),
    );
  },
};

const CONNECTION_COUNTS: Record<Class8LabRoute, number> = {
  class8agritech: 12,
  class8smartinfra: 9,
  class8mobility: 11,
  class8defence: 12,
  class8aerospace: 13,
  class8it: 14,
  class8health: 12,
};

function projectConfigFor(labRoute: Class8LabRoute): DiyProjectConfig {
  const meta = CLASS_8_DIY_PROJECTS.find((p) => p.labRoute === labRoute)!;
  const n = CONNECTION_COUNTS[labRoute];
  return {
    id: meta.id,
    classLevel: 8,
    title: `DIY Lab — ${meta.title}`,
    emoji: meta.emoji,
    subtitle: meta.desc,
    completionTitle: 'Circuit Complete!',
    completionDescription: `All ${n} connections correct. Your ${meta.title} hardware is ready to program.`,
    parts: CLASS_8_DEFAULT_PARTS,
    journey: {
      assembly: {
        emoji: meta.emoji,
        headline: 'Great job, innovator!',
        title: `You have successfully assembled the ${meta.title}.`,
        messageLines: [
          'You’ve placed every component and wired each connection correctly — same rules as Class 6 and Class 7 assembly labs.',
          'Next, program the Arduino so the sensors and alerts work together.',
        ],
        primaryCta: 'Continue to Block Programming',
      },
      blockProgramming: {
        emoji: '💻',
        headline: 'Amazing job!',
        title: `You have programmed ${meta.title}.`,
        messageLines: [
          'Your Arduino logic is ready.',
          'Open the Simulation, just like Class 6 and Class 7 labs.',
        ],
        primaryCta: 'Continue to Simulation',
      },
    },
  };
}

function blockLabFor(labRoute: Class8LabRoute) {
  const meta = CLASS_8_DIY_PROJECTS.find((p) => p.labRoute === labRoute)!;
  return createClass8BlockLab({
    accent: '#34d399',
    title: meta.title,
    storageKey: `class8-blocks-${labRoute}`,
    successMessage: `✅ Correct! ${meta.title} program is complete.`,
    program: CLASS8_BLOCK_PROGRAMS[labRoute],
  });
}

export function createClass8ProjectLabScreen(labRoute: Class8LabRoute) {
  const content = CLASS_8_PROJECT_CONTENT[labRoute];
  const Blocks = blockLabFor(labRoute);

  /** LMS alsoFolders for shared GLBs — keep all labs that need them. */
  const simulationExtras =
    labRoute === 'class8health'
      ? {
          extraSimulationModelFolders: ['temperature-monitor', 'common'] as const,
        }
      : labRoute === 'class8it'
        ? {
            extraSimulationModelFolders: [
              'temperature-monitor',
              'automatic-dustbin',
              'common',
            ] as const,
          }
        : labRoute === 'class8mobility'
          ? {
              extraSimulationModelFolders: [
                'automatic-dustbin',
                'common',
              ] as const,
            }
          : labRoute === 'class8defence'
            ? {
                extraSimulationModelFolders: [
                  'common',
                  'smart-rainwater-conservation',
                  'aircraft-b-scope-radar',
                  'visitor-counter',
                  'motion-detection-light',
                ] as const,
              }
            : labRoute === 'class8agritech'
              ? {
                  extraSimulationModelFolders: [
                    'common',
                    'automatic-dustbin',
                    'smart-rainwater-conservation',
                    'aircraft-b-scope-radar',
                    'temperature-monitor',
                  ] as const,
                }
              : labRoute === 'class8smartinfra'
                ? {
                    extraSimulationModelFolders: [
                      'common',
                      'automatic-dustbin',
                      'temperature-monitor',
                      'aircraft-b-scope-radar',
                    ] as const,
                  }
                : labRoute === 'class8aerospace'
                  ? {
                      /** Visitors reuse automatic-dustbin LMS folder (same as color-sort). */
                      extraSimulationModelFolders: ['automatic-dustbin', 'common'] as const,
                    }
                  : {};

  return createClass8LabScreen({
    config: projectConfigFor(labRoute),
    labRoute,
    problemStory: content.story,
    loadAssembly: ASSEMBLY_LOADERS[labRoute],
    loadBlockProgramming: async () => ({ default: Blocks }),
    loadSimulation: SIMULATION_LOADERS[labRoute],
    /** Early GLB warmup (covers pull’s `simulationWarmup: true` for every lab). */
    warmupSimulation: WARMUP_LOADERS[labRoute],
    ...simulationExtras,
  });
}
