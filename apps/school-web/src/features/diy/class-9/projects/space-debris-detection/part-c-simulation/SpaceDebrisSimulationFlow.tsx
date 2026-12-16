'use client';

const SPACE_DEBRIS_SIM_URL = 'https://space-debris-detection-rho.vercel.app';

export function SpaceDebrisSimulationFlow({
  onComplete: _onComplete,
  onRunAgain: _onRunAgain,
}: {
  onComplete?: () => void;
  onRunAgain?: () => void;
}) {
  return (
    <iframe
      title="Space Debris Detection"
      src={SPACE_DEBRIS_SIM_URL}
      className="h-full min-h-[420px] w-full flex-1 border-0 bg-[#07140c]"
      allow="fullscreen"
    />
  );
}
