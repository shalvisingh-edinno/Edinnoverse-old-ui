'use client';

'use client';

import { createBlockProgrammingLab } from '@/features/diy/class-7/shared/createBlockProgrammingLab';
import { visitorCounterBlockConfig } from '../../../shared/blockConfigs';
import { clearClass6VisitorProgram, loadClass6VisitorProgram, saveClass6VisitorProgram } from '../programStorage';

export default createBlockProgrammingLab({
  ...visitorCounterBlockConfig,
  persistProgram: saveClass6VisitorProgram,
  clearProgram: clearClass6VisitorProgram,
  loadProgram: () => {
    const saved = loadClass6VisitorProgram();
    return saved;
  },
});
