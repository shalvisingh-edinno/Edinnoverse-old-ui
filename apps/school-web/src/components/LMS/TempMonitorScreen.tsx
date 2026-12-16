'use client';

import { createClass6LabScreen } from '@/features/diy/class-6/shared/createClass6LabScreen';
import { tempMonitorConfig } from '@/features/diy/class-6/projects/temperature-monitor/project.config';

export const TempMonitorScreen = createClass6LabScreen({
  config: tempMonitorConfig,
  labRoute: 'diylab7',
  loadAssembly: () => import('@/components/Class6DIY/TempMonitorLab'),
  loadBlockProgramming: () => import('@/features/diy/class-6/projects/temperature-monitor/part-b-block-programming'),
  loadSimulation: () => import('@/features/diy/class-6/projects/temperature-monitor/part-c-simulation'),
  warmupSimulation: () => {
    void import(
      '@/features/diy/class-6/projects/temperature-monitor/part-c-simulation/preloadHospitalSimulationAssets'
    ).then((mod) => mod.warmupHospitalSimulationAssets());
  },
});
