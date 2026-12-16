'use client';

import { createSimulationLab } from '@/features/diy/class-7/shared/createSimulationLab';
import { EngineSimulationFlow } from './EngineSimulationFlow';

export default createSimulationLab(EngineSimulationFlow, { loadingCover: false });
