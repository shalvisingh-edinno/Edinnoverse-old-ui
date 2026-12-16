'use client';

const OBSTACLE_ALERT_SIM_URL = 'https://obstacle-alert-system.vercel.app';

export function ObstacleSimulationFlow({
  onComplete: _onComplete,
  onRunAgain: _onRunAgain,
}: {
  onComplete?: () => void;
  onRunAgain?: () => void;
}) {
  return (
    <iframe
      title="Obstacle Alert System"
      src={OBSTACLE_ALERT_SIM_URL}
      className="h-full min-h-[420px] w-full flex-1 border-0 bg-[#07140c]"
      allow="fullscreen"
    />
  );
}
