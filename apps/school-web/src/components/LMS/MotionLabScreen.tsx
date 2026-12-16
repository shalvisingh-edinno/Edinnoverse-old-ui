'use client';

import { createClass6LabScreen } from '@/features/diy/class-6/shared/createClass6LabScreen';
import { motionDetectionConfig } from '@/features/diy/class-6/projects/motion-detection-light/project.config';
import { motionDetectionProblemStory } from '@/features/diy/class-6/projects/motion-detection-light/problem-story/scenes';
import { motionPreAssemblyQuiz } from '@/features/diy/class-6/projects/motion-detection-light/pre-assembly-quiz/quiz';

export const MotionLabScreen = createClass6LabScreen({
  config: motionDetectionConfig,
  labRoute: 'diylab2',
  problemStory: motionDetectionProblemStory,
  preAssemblyQuiz: motionPreAssemblyQuiz,
  loadAssembly: () => import('@/components/Class6DIY/MotionDetectionLab'),
  loadBlockProgramming: () => import('@/features/diy/class-6/projects/motion-detection-light/part-b-block-programming'),
  loadSimulation: () => import('@/features/diy/class-6/projects/motion-detection-light/part-c-simulation'),
  warmupSimulation: () => {
    void import(
      '@/features/diy/class-6/projects/motion-detection-light/part-c-simulation/preloadMotionSimulationAssets'
    ).then((mod) => mod.warmupMotionSimulationAssets());
  },
});
