'use client';

import { createClass7LabScreen } from '@/features/diy/class-7/shared/createClass7LabScreen';
import { alcoholDetectionConfig } from '@/features/diy/class-7/projects/alcohol-detection-alert/project.config';

export const AlcoholDetectionScreen = createClass7LabScreen({
  config: alcoholDetectionConfig,
  labRoute: 'class7alcohol',
  extraSimulationModelFolders: ['temperature-monitor', 'common'],
  loadAssembly: () => import('@/components/Class7DIY/AlcoholDetectionLab'),
  loadBlockProgramming: () => import('@/features/diy/class-7/projects/alcohol-detection-alert/part-b-block-programming'),
  loadSimulation: () => import('@/features/diy/class-7/projects/alcohol-detection-alert/part-c-simulation'),
  warmupSimulation: () => {
    void import(
      '@/features/diy/class-7/projects/alcohol-detection-alert/part-c-simulation/preloadAlcoholSimulationAssets'
    ).then(({ warmupAlcoholSimulationAssets }) => warmupAlcoholSimulationAssets());
  },
});
