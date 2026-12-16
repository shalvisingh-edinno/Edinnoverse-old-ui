'use client';

import { createClass7LabScreen } from '@/features/diy/class-7/shared/createClass7LabScreen';
import { smartRainwaterConfig } from '@/features/diy/class-7/projects/smart-rainwater-conservation/project.config';

export const RainwaterLab7Screen = createClass7LabScreen({
  config: smartRainwaterConfig,
  labRoute: 'class7agritech',
  extraSimulationModelFolders: ['common'],
  loadAssembly: () => import('@/components/Class7DIY/RainwaterConservationLab'),
  loadBlockProgramming: () =>
    import('@/features/diy/class-7/projects/smart-rainwater-conservation/part-b-block-programming'),
  loadSimulation: () =>
    import('@/features/diy/class-7/projects/smart-rainwater-conservation/part-c-simulation'),
  warmupSimulation: () => {
    void import(
      '@/features/diy/class-7/projects/smart-rainwater-conservation/part-c-simulation/preloadRainwaterSimulationAssets'
    ).then((mod) => mod.warmupRainwaterSimulationAssets());
  },
});
