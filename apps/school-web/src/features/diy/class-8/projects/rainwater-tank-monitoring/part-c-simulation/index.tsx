'use client';

import { createSimulationLab } from '@/features/diy/class-7/shared/createSimulationLab';
import { TankSimulationFlow } from './TankSimulationFlow';

export default createSimulationLab(TankSimulationFlow, { loadingCover: false });
