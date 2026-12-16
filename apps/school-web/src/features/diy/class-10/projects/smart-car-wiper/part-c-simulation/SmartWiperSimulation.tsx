'use client';

const SMART_WIPER_SIM_URL = 'https://smart-car-wiper.vercel.app';

export function SmartWiperSimulation({
  onComplete: _onComplete,
  onRunAgain: _onRunAgain,
}: {
  onComplete?: () => void;
  onRunAgain?: () => void;
}) {
  return (
    <iframe
      title="Smart Car Wiper"
      src={SMART_WIPER_SIM_URL}
      className="h-full min-h-[420px] w-full flex-1 border-0 bg-[#07140c]"
      allow="fullscreen"
    />
  );
}
