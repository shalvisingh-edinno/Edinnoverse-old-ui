'use client';

import { createClass6LabScreen } from '@/features/diy/class-6/shared/createClass6LabScreen';
import { obstacleAlertConfig } from '@/features/diy/class-6/projects/obstacle-alert-system/project.config';

export const ObstacleAlertScreen = createClass6LabScreen({
  config: obstacleAlertConfig,
  labRoute: 'diylab5',
  loadAssembly: () => import('@/components/Class6DIY/ObstacleAlertLab'),
  loadBlockProgramming: () => import('@/features/diy/class-6/projects/obstacle-alert-system/part-b-block-programming'),
  loadSimulation: () => import('@/features/diy/class-6/projects/obstacle-alert-system/part-c-simulation'),
  warmupSimulation: () => {
    void import(
      '@/features/diy/class-6/projects/obstacle-alert-system/part-c-simulation/preloadObstacleSimulationAssets'
    ).then((mod) => mod.warmupObstacleSimulationAssets());
  },
});
