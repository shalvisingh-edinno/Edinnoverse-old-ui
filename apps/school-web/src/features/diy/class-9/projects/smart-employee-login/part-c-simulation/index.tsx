'use client';

import { createSimulationLab } from '@/features/diy/class-7/shared/createSimulationLab';
import { EmployeeLoginSimulationFlow } from './EmployeeLoginFlow';

export default createSimulationLab(EmployeeLoginSimulationFlow, { loadingCover: false });
