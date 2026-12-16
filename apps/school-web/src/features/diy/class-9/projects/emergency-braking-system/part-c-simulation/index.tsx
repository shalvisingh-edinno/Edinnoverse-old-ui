'use client';

import { createSimulationLab } from '@/features/diy/class-7/shared/createSimulationLab';

const EMERGENCY_BRAKE_SIM_URL = 'https://edinno-simulations.vercel.app/CarStop/index.html';

function EmergencyBrakeSimulation() {
  return (
    <iframe
      title="Emergency Braking System"
      src={EMERGENCY_BRAKE_SIM_URL}
      className="h-full min-h-[420px] w-full flex-1 border-0 bg-[#07140c]"
      allow="fullscreen"
    />
  );
}

export default createSimulationLab(EmergencyBrakeSimulation, { loadingCover: false });
