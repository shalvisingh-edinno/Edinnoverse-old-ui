'use client';

import { createClass7LabScreen } from '@/features/diy/class-7/shared/createClass7LabScreen';
import { secureAccessConfig } from '@/features/diy/class-7/projects/secure-access-it/project.config';

export const ITLab7Screen = createClass7LabScreen({
  config: secureAccessConfig,
  labRoute: 'class7it',
  loadAssembly: () => import('@/components/Class7DIY/WiringLabIT'),
  loadBlockProgramming: () => import('@/features/diy/class-7/projects/secure-access-it/part-b-block-programming'),
  loadSimulation: () => import('@/features/diy/class-7/projects/secure-access-it/part-c-simulation'),
  extraSimulationModelFolders: ['motion-detection-light', 'secure-access-it', 'common', 'auto-headlight-system'],
  warmupSimulation: () => {
    void import('@/features/diy/class-7/projects/secure-access-it/part-c-simulation/preloadSecureAccessSimulationAssets').then(
      ({ warmupSecureAccessSimulationAssets }) => warmupSecureAccessSimulationAssets(),
    );
  },
});
