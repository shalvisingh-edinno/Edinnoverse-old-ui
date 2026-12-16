'use client';

import { createBlockProgrammingLab } from '@/features/diy/class-7/shared/createBlockProgrammingLab';
import { soilDrynessBlockConfig } from '../../../shared/blockConfigs';
import { clearClass6SoilProgram, loadClass6SoilProgram, saveClass6SoilProgram } from '../programStorage';

export default createBlockProgrammingLab({
  ...soilDrynessBlockConfig,
  persistProgram: saveClass6SoilProgram,
  clearProgram: clearClass6SoilProgram,
  loadProgram: () => {
    const saved = loadClass6SoilProgram();
    return saved;
  },
});
