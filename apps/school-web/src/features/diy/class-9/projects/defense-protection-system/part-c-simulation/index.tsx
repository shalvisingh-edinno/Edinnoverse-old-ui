'use client';

import { createSimulationLab } from '@/features/diy/class-7/shared/createSimulationLab';
import { DefenseSimulationFlow } from './DefenseSimulationFlow';

export default createSimulationLab(DefenseSimulationFlow, { loadingCover: false });
