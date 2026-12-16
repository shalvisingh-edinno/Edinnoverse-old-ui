'use client';

import { createBlockProgrammingLab } from '@/features/diy/class-7/shared/createBlockProgrammingLab';
import { tempMonitorBlockConfig } from '../../../shared/blockConfigs';
import { clearClass6TempProgram, loadClass6TempProgram, saveClass6TempProgram } from '../programStorage';

export default createBlockProgrammingLab({
  ...tempMonitorBlockConfig,
  persistProgram: saveClass6TempProgram,
  clearProgram: clearClass6TempProgram,
  loadProgram: () => {
    const saved = loadClass6TempProgram();
    return saved;
  },
});
