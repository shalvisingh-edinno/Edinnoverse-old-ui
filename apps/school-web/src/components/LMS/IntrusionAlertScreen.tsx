'use client';

import { createClass6LabScreen } from '@/features/diy/class-6/shared/createClass6LabScreen';
import { intrusionAlertConfig } from '@/features/diy/class-6/projects/intrusion-alert-system/project.config';

export const IntrusionAlertScreen = createClass6LabScreen({
  config: intrusionAlertConfig,
  labRoute: 'diylab4',
  loadAssembly: () => import('@/components/Class6DIY/IntrusionAlertLab'),
  loadBlockProgramming: () => import('@/features/diy/class-6/projects/intrusion-alert-system/part-b-block-programming'),
  loadSimulation: () => import('@/features/diy/class-6/projects/intrusion-alert-system/part-c-simulation'),
  warmupSimulation: () => {
    void import(
      '@/features/diy/class-6/projects/intrusion-alert-system/part-c-simulation/preloadIntrusionSimulationAssets'
    ).then((mod) => mod.warmupIntrusionSimulationAssets());
  },
});
