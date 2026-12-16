'use client';

import { createSimulationLab } from '@/features/diy/class-7/shared/createSimulationLab';

const DRAINAGE_MONITORING_SIM_URL = 'https://smart-drainage-monitoring-system.vercel.app';

function DrainageMonitoringSimulation() {
  return (
    <iframe
      title="Smart Drainage Monitoring"
      src={DRAINAGE_MONITORING_SIM_URL}
      className="h-full min-h-[420px] w-full flex-1 border-0 bg-[#07140c]"
      allow="fullscreen"
    />
  );
}

export default createSimulationLab(DrainageMonitoringSimulation, { loadingCover: false });
