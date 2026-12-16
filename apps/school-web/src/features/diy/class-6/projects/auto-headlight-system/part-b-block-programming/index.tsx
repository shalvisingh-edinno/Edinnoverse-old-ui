'use client';

import { createBlockProgrammingLab } from '@/features/diy/class-7/shared/createBlockProgrammingLab';
import { autoHeadlightBlockConfig } from '../../../shared/blockConfigs';
import { clearClass6HeadlightProgram, loadClass6HeadlightProgram, saveClass6HeadlightProgram } from '../programStorage';

export default createBlockProgrammingLab({
  ...autoHeadlightBlockConfig,
  persistProgram: saveClass6HeadlightProgram,
  clearProgram: clearClass6HeadlightProgram,
  loadProgram: () => {
    const saved = loadClass6HeadlightProgram();
    return saved;
  },
});
