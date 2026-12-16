'use client';

import { createSimulationLab } from '@/features/diy/class-7/shared/createSimulationLab';
import { SpaceDebrisSimulationFlow } from './SpaceDebrisSimulationFlow';

export default createSimulationLab(SpaceDebrisSimulationFlow, { loadingCover: false });
