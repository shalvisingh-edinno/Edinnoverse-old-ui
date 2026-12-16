'use client';

const SMART_PULSE_SIM_URL = 'https://smart-pulse-monitor.vercel.app';

export function PulseRateSimulation({
  onComplete: _onComplete,
  onRunAgain: _onRunAgain,
}: {
  onComplete?: () => void;
  onRunAgain?: () => void;
}) {
  return (
    <iframe
      title="Smart Pulse Monitor"
      src={SMART_PULSE_SIM_URL}
      className="h-full min-h-[420px] w-full flex-1 border-0 bg-[#07140c]"
      allow="fullscreen"
    />
  );
}
