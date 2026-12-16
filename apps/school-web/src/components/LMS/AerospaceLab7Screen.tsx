'use client';

import { createClass7LabScreen } from '@/features/diy/class-7/shared/createClass7LabScreen';
import { launchCountdownConfig } from '@/features/diy/class-7/projects/launch-countdown-aerospace/project.config';

export const AerospaceLab7Screen = createClass7LabScreen({
  config: launchCountdownConfig,
  labRoute: 'class7aerospace',
  loadAssembly: () => import('@/components/Class7DIY/WiringLabAerospace'),
  loadBlockProgramming: () => import('@/features/diy/class-7/projects/launch-countdown-aerospace/part-b-block-programming'),
  loadSimulation: () => import('@/features/diy/class-7/projects/launch-countdown-aerospace/part-c-simulation'),
  extraSimulationModelFolders: ['smart-rainwater-conservation', 'common'],
  warmupSimulation: () => {
    void import(
      '@/features/diy/class-7/projects/launch-countdown-aerospace/part-c-simulation/preloadLaunchSimulationAssets'
    ).then(({ warmupLaunchSimulationAssets }) => warmupLaunchSimulationAssets());
  },
});
