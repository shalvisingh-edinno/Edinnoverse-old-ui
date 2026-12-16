'use client';

import { createSimulationLab } from '@/features/diy/class-7/shared/createSimulationLab';

const PARKING_DISTANCE_SIM_URL = 'https://display-parking-distance.vercel.app';

function ParkingDistanceSimulation() {
  return (
    <iframe
      title="Display Parking Distance"
      src={PARKING_DISTANCE_SIM_URL}
      className="h-full min-h-[420px] w-full flex-1 border-0 bg-[#07140c]"
      allow="fullscreen"
    />
  );
}

export default createSimulationLab(ParkingDistanceSimulation, { loadingCover: false });
