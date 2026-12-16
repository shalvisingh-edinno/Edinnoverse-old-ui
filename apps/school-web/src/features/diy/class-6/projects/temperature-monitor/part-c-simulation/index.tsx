'use client';

import { createSimulationLab } from '@/features/diy/class-7/shared/createSimulationLab';
import { TemperatureMonitorSimulationFlow } from './TemperatureMonitorSimulationFlow';
export default createSimulationLab(TemperatureMonitorSimulationFlow, { loadingCover: false });
