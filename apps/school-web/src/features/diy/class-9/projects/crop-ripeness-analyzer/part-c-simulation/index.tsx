'use client';

import { createSimulationLab } from '@/features/diy/class-7/shared/createSimulationLab';
import { CropRipenessSimulationFlow } from './CropRipenessSimulationFlow';

export default createSimulationLab(CropRipenessSimulationFlow, { loadingCover: false });
