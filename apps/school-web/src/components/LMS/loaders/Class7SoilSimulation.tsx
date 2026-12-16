'use client';

import { createSimulationLab } from '@/features/diy/class-7/shared/createSimulationLab';
import { Class7SmartSoilArena } from '@/features/diy/class-7/projects/soil-dryness-detection/part-c-simulation/Class7SmartSoilArena';

/** Class 7 smart soil display — circuit + village simulation with OLED. */
export default createSimulationLab(Class7SmartSoilArena, { loadingCover: false });
