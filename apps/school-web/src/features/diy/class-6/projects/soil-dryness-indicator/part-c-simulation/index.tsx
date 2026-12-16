'use client';

import { createSimulationLab } from '@/features/diy/class-7/shared/createSimulationLab';
import { SoilDrynessSimulationFlow } from './SoilDrynessSimulationFlow';

export default createSimulationLab(SoilDrynessSimulationFlow, { loadingCover: false });
