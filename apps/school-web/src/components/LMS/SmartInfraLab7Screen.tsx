'use client';

import { createClass7LabScreen } from '@/features/diy/class-7/shared/createClass7LabScreen';
import { automaticDustbinConfig } from '@/features/diy/class-7/projects/automatic-dustbin/project.config';

export const SmartInfraLab7Screen = createClass7LabScreen({
  config: automaticDustbinConfig,
  labRoute: 'class7smartinfra',
  extraSimulationModelFolders: ['common'],
  loadAssembly: () => import('@/components/Class7DIY/WiringLabSmartInfra'),
  loadBlockProgramming: () => import('@/features/diy/class-7/projects/automatic-dustbin/part-b-block-programming'),
  loadSimulation: () => import('@/features/diy/class-7/projects/automatic-dustbin/part-c-simulation'),
  warmupSimulation: () => {
    void import(
      '@/features/diy/class-7/projects/automatic-dustbin/part-c-simulation/preloadDustbinSimulationAssets'
    ).then((mod) => mod.warmupDustbinSimulationAssets());
  },
});
