'use client';

import { createSimulationLab } from '@/features/diy/class-7/shared/createSimulationLab';
import { SmartDripSimulationFlow } from './SmartDripSimulationFlow';

export default createSimulationLab(SmartDripSimulationFlow, { loadingCover: false });
