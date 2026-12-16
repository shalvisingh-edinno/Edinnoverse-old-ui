'use client';

import { createSimulationLab } from '@/features/diy/class-7/shared/createSimulationLab';
import { ObstacleSimulationFlow } from './ObstacleSimulationFlow';

export default createSimulationLab(ObstacleSimulationFlow, { loadingCover: false });
