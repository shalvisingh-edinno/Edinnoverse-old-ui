'use client';

import { createSimulationLab } from '@/features/diy/class-7/shared/createSimulationLab';
import { ColorSortSimulationFlow } from './ColorSortSimulationFlow';

export default createSimulationLab(ColorSortSimulationFlow, { loadingCover: false });
