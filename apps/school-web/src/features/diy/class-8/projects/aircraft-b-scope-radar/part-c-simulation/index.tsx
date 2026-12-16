'use client';

import { createSimulationLab } from '@/features/diy/class-7/shared/createSimulationLab';
import { RadarSimulationFlow } from './RadarSimulationFlow';

export default createSimulationLab(RadarSimulationFlow, { loadingCover: false });
