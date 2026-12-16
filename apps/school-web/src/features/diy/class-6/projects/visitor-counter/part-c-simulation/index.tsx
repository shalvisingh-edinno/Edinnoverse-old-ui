'use client';

import { createSimulationLab } from '@/features/diy/class-7/shared/createSimulationLab';
import { VisitorCounterSimulationFlow } from './VisitorCounterSimulationFlow';

export default createSimulationLab(VisitorCounterSimulationFlow, { loadingCover: false });
