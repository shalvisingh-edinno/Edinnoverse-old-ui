'use client';

import { createClass6LabScreen } from '@/features/diy/class-6/shared/createClass6LabScreen';
import { autoHeadlightConfig } from '@/features/diy/class-6/projects/auto-headlight-system/project.config';

export const AutoHeadlightScreen = createClass6LabScreen({
  config: autoHeadlightConfig,
  labRoute: 'diylab3',
  loadAssembly: () => import('@/components/Class6DIY/AutoHeadlightLab'),
  loadBlockProgramming: () => import('@/features/diy/class-6/projects/auto-headlight-system/part-b-block-programming'),
  loadSimulation: () => import('@/features/diy/class-6/projects/auto-headlight-system/part-c-simulation'),
  warmupSimulation: () => {
    void import(
      '@/features/diy/class-6/projects/auto-headlight-system/part-c-simulation/deployment/preloadHeadlightSimulationAssets'
    ).then((mod) => mod.warmupHeadlightSimulationAssets());
  },
});
