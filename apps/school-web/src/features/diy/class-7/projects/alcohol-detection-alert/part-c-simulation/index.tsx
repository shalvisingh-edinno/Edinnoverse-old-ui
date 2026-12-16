'use client';

import { createSimulationLab } from '@/features/diy/class-7/shared/createSimulationLab';

const ALCOHOL_DETECTION_SIM_URL = 'https://smart-alcohol-detection-system.vercel.app';

function AlcoholDetectionSimulation() {
  return (
    <iframe
      title="Smart Alcohol Detection"
      src={ALCOHOL_DETECTION_SIM_URL}
      className="h-full min-h-[420px] w-full flex-1 border-0 bg-[#07140c]"
      allow="fullscreen"
    />
  );
}

export default createSimulationLab(AlcoholDetectionSimulation, { loadingCover: false });
