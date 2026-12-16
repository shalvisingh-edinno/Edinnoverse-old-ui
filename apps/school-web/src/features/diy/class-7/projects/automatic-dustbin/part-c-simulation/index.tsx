'use client';

import { createSimulationLab } from '@/features/diy/class-7/shared/createSimulationLab';
import { DustbinArena } from './DustbinArena';

export default createSimulationLab(DustbinArena, { loadingCover: false });
