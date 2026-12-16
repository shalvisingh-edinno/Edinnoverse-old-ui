'use client';

import { createSimulationLab } from '@/features/diy/class-7/shared/createSimulationLab';
import { MotionDetectionSimulationFlow } from './MotionDetectionSimulationFlow';

export default createSimulationLab(MotionDetectionSimulationFlow, { loadingCover: false });
