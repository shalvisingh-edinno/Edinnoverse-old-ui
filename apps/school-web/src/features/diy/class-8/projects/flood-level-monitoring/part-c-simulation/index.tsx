'use client';

import { createSimulationLab } from '@/features/diy/class-7/shared/createSimulationLab';
import { FloodSimulationFlow } from './FloodSimulationFlow';

export default createSimulationLab(FloodSimulationFlow, { loadingCover: false });
