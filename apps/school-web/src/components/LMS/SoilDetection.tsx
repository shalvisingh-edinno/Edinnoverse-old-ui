'use client';

import { createClass6LabScreen } from '@/features/diy/class-6/shared/createClass6LabScreen';
import { soilDrynessConfig } from '@/features/diy/class-6/projects/soil-dryness-indicator/project.config';

export const DIYLabScreen = createClass6LabScreen({
  config: soilDrynessConfig,
  labRoute: 'diylab',
  loadAssembly: () => import('@/components/Class6DIY/SoilDetection'),
  loadBlockProgramming: () => import('@/features/diy/class-6/projects/soil-dryness-indicator/part-b-block-programming'),
  loadSimulation: () => import('@/features/diy/class-6/projects/soil-dryness-indicator/part-c-simulation'),
  warmupSimulation: () => {
    void import(
      '@/features/diy/class-7/projects/soil-dryness-detection/part-c-simulation/preloadSoilDrynessSimulationAssets'
    ).then((mod) => mod.warmupSoilDrynessSimulationAssets());
  },
});
