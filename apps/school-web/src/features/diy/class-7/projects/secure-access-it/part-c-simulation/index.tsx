'use client';

import { createSimulationLab } from '@/features/diy/class-7/shared/createSimulationLab';
import { PasswordAuthSimulationFlow } from './PasswordAuthSimulationFlow';

export default createSimulationLab(PasswordAuthSimulationFlow, { loadingCover: false });
