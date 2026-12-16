'use client';

const LASER_SECURITY_SIM_URL = 'https://laser-security-system.vercel.app';

export function DefenseSimulationFlow({
  onComplete: _onComplete,
  onRunAgain: _onRunAgain,
}: {
  onComplete?: () => void;
  onRunAgain?: () => void;
}) {
  return (
    <iframe
      title="Laser Security System"
      src={LASER_SECURITY_SIM_URL}
      className="h-full min-h-[420px] w-full flex-1 border-0 bg-[#07140c]"
      allow="fullscreen"
    />
  );
}
