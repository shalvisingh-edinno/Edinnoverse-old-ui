'use client';

import { createBlockProgrammingLab } from '@/features/diy/class-7/shared/createBlockProgrammingLab';
import { motionDetectionBlockConfig } from '../../../shared/blockConfigs';
import { clearClass6MotionProgram, loadClass6MotionProgram, saveClass6MotionProgram } from '../programStorage';

export default createBlockProgrammingLab({
  ...motionDetectionBlockConfig,
  persistProgram: saveClass6MotionProgram,
  clearProgram: clearClass6MotionProgram,
  loadProgram: () => {
    const saved = loadClass6MotionProgram();
    return saved;
  },
});
