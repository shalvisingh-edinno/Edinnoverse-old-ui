'use client';

import { createBlockProgrammingLab } from '@/features/diy/class-7/shared/createBlockProgrammingLab';
import { intrusionAlertBlockConfig } from '../../../shared/blockConfigs';
import { clearClass6IntrusionProgram, loadClass6IntrusionProgram, saveClass6IntrusionProgram } from '../programStorage';

export default createBlockProgrammingLab({
  ...intrusionAlertBlockConfig,
  persistProgram: saveClass6IntrusionProgram,
  clearProgram: clearClass6IntrusionProgram,
  loadProgram: () => {
    const saved = loadClass6IntrusionProgram();
    return saved;
  },
});
