'use client';

import { createSimulationLab } from '@/features/diy/class-7/shared/createSimulationLab';
import { IntrusionAlertSimulationFlow } from './IntrusionAlertSimulationFlow';

export default createSimulationLab(IntrusionAlertSimulationFlow, { loadingCover: false });
