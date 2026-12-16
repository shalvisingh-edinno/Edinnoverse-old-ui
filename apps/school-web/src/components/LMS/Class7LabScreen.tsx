'use client';

import { createClass7LabScreen } from '@/features/diy/class-7/shared/createClass7LabScreen';
import { soilDrynessDetectionConfig } from '@/features/diy/class-7/projects/soil-dryness-detection/project.config';

export const Class7LabScreen = createClass7LabScreen({
  config: soilDrynessDetectionConfig,
  labRoute: 'class7agritech',
  modelsFolder: 'soil-dryness-detection',
  extraSimulationModelFolders: ['aircraft-b-scope-radar', 'common'],
  loadAssembly: () => import('@/components/Class7DIY/WiringLabClass7'),
  loadBlockProgramming: () => import('@/features/diy/class-7/projects/soil-dryness-detection/part-b-block-programming'),
  loadSimulation: () => import('@/components/LMS/loaders/Class7SoilSimulation'),
  loadBlockAchievementVisual: () => import('@/features/diy/class-7/projects/soil-dryness-detection/part-b-block-programming/SoilDrynessBlockAchievementVisual'),
  warmupSimulation: () => {
    void import(
      '@/features/diy/class-7/projects/soil-dryness-detection/part-c-simulation/preloadSoilDrynessSimulationAssets'
    ).then((mod) => mod.warmupSoilDrynessSimulationAssets());
  },
});
