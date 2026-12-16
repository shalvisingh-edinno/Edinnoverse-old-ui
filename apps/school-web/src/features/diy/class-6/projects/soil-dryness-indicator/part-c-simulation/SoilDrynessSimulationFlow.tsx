'use client';

const SOIL_DRYNESS_SIM_URL = 'https://soil-dryness-detection.vercel.app';

export function SoilDrynessSimulationFlow({
  onComplete: _onComplete,
  onRunAgain: _onRunAgain,
}: {
  onComplete?: () => void;
  onRunAgain?: () => void;
}) {
  return (
    <iframe
      title="Soil Dryness Detection"
      src={SOIL_DRYNESS_SIM_URL}
      className="h-full min-h-[420px] w-full flex-1 border-0 bg-[#07140c]"
      allow="fullscreen"
    />
  );
}
