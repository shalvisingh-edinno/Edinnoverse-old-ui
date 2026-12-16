'use client';

const SATELLITE_LANDING_SIM_URL = 'https://smart-satellite-landing-guidance.vercel.app';

export function SatelliteLandingSimulation({
  onComplete: _onComplete,
  onRunAgain: _onRunAgain,
}: {
  onComplete?: () => void;
  onRunAgain?: () => void;
}) {
  return (
    <iframe
      title="Smart Satellite Landing Guidance"
      src={SATELLITE_LANDING_SIM_URL}
      className="h-full min-h-[420px] w-full flex-1 border-0 bg-[#07140c]"
      allow="fullscreen"
    />
  );
}
