'use client';

import { createSimulationLab } from '@/features/diy/class-7/shared/createSimulationLab';
import { PatientAssistanceSimulationFlow } from './PatientAssistanceWard';

export default createSimulationLab(PatientAssistanceSimulationFlow, { loadingCover: false });
