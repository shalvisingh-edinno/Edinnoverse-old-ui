'use client';

import { createClass7LabScreen } from '@/features/diy/class-7/shared/createClass7LabScreen';
import { displayParkingDistanceConfig } from '@/features/diy/class-7/projects/display-parking-distance/project.config';

export const MobilityLab7Screen = createClass7LabScreen({
  config: displayParkingDistanceConfig,
  labRoute: 'class7mobility',
  loadAssembly: () => import('@/components/Class7DIY/WiringLabMobility'),
  loadBlockProgramming: () =>
    import('@/features/diy/class-7/projects/display-parking-distance/part-b-block-programming'),
  loadSimulation: () =>
    import('@/features/diy/class-7/projects/display-parking-distance/part-c-simulation'),
  extraSimulationModelFolders: ['launch-countdown-aerospace', 'automatic-dustbin', 'common'],
  warmupSimulation: () => {
    void import(
      '@/features/diy/class-7/projects/display-parking-distance/part-c-simulation/preloadParkingSimulationAssets'
    ).then(({ warmupParkingSimulationAssets }) => warmupParkingSimulationAssets());
  },
});
