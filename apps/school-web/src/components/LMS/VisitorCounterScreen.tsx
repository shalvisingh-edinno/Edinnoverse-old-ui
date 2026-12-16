'use client';

import { createClass6LabScreen } from '@/features/diy/class-6/shared/createClass6LabScreen';
import { visitorCounterConfig } from '@/features/diy/class-6/projects/visitor-counter/project.config';

export const VisitorCounterScreen = createClass6LabScreen({
  config: visitorCounterConfig,
  labRoute: 'diylab6',
  loadAssembly: () => import('@/components/Class6DIY/VisitorCounterLab'),
  loadBlockProgramming: () => import('@/features/diy/class-6/projects/visitor-counter/part-b-block-programming'),
  loadSimulation: () => import('@/features/diy/class-6/projects/visitor-counter/part-c-simulation'),
  warmupSimulation: () => {
    void import(
      '@/features/diy/class-6/projects/visitor-counter/part-c-simulation/preloadVisitorSimulationAssets'
    ).then((mod) => mod.warmupVisitorSimulationAssets());
  },
});
