'use client';

import { createClass7LabScreen } from '@/features/diy/class-7/shared/createClass7LabScreen';
import { defenceSecurityConfig } from '@/features/diy/class-7/projects/defence-security-alert/project.config';

export const DefenceLab7Screen = createClass7LabScreen({
  config: defenceSecurityConfig,
  labRoute: 'class7defence',
  extraSimulationModelFolders: ['common'],
  loadAssembly: () => import('@/components/Class7DIY/WiringLabDefence'),
  loadBlockProgramming: () => import('@/features/diy/class-7/projects/defence-security-alert/part-b-block-programming'),
  loadSimulation: () => import('@/features/diy/class-7/projects/defence-security-alert/part-c-simulation'),
  warmupSimulation: () => {
    void import(
      '@/features/diy/class-7/projects/defence-security-alert/part-c-simulation/preloadDefenceSimulationAssets'
    ).then((mod) => mod.warmupDefenceSimulationAssets());
  },
});
