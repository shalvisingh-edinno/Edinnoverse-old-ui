'use client';

import { createSimulationLab } from '@/features/diy/class-7/shared/createSimulationLab';
import { WasteSegSimulationFlow } from './WasteSegSimulationFlow';

export default createSimulationLab(WasteSegSimulationFlow, { loadingCover: false });
