'use client';

const AIRCRAFT_RADAR_SIM_URL = 'https://aircraft-bscope-radar.vercel.app';

export function RadarSimulationFlow({
  onComplete: _onComplete,
  onRunAgain: _onRunAgain,
}: {
  onComplete?: () => void;
  onRunAgain?: () => void;
}) {
  return (
    <iframe
      title="Aircraft B-Scope Radar"
      src={AIRCRAFT_RADAR_SIM_URL}
      className="h-full min-h-[420px] w-full flex-1 border-0 bg-[#07140c]"
      allow="fullscreen"
    />
  );
}
