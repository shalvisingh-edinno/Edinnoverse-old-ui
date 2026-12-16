'use client';

const FLOOR_CLEANING_SIM_URL = 'https://smart-floor-cleaning-robot.vercel.app';

export function SmartFloorSimulation({
  onComplete: _onComplete,
  onRunAgain: _onRunAgain,
}: {
  onComplete?: () => void;
  onRunAgain?: () => void;
}) {
  return (
    <iframe
      title="Smart Floor Cleaning Robot"
      src={FLOOR_CLEANING_SIM_URL}
      className="h-full min-h-[420px] w-full flex-1 border-0 bg-[#07140c]"
      allow="fullscreen"
    />
  );
}
