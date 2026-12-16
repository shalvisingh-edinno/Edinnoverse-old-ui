'use client';

import { createSimulationLab } from '@/features/diy/class-7/shared/createSimulationLab';
import { AutoHeadlightSimulationFlow } from './AutoHeadlightSimulationFlow';

export default createSimulationLab(AutoHeadlightSimulationFlow, { loadingCover: false });
