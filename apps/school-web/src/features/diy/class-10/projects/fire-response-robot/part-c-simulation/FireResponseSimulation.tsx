'use client';

const FIRE_RESPONSE_SIM_URL = 'https://autonomous-fire-response-robot.vercel.app';

export function FireResponseSimulation({
  onComplete: _onComplete,
  onRunAgain: _onRunAgain,
}: {
  onComplete?: () => void;
  onRunAgain?: () => void;
}) {
  return (
    <iframe
      title="Autonomous Fire Response Robot"
      src={FIRE_RESPONSE_SIM_URL}
      className="h-full min-h-[420px] w-full flex-1 border-0 bg-[#07140c]"
      allow="fullscreen"
    />
  );
}
