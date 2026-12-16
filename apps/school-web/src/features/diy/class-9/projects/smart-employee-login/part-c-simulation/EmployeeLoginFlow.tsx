'use client';

const SMART_LOGIN_SIM_URL = 'https://smart-login-system-puce.vercel.app';

export function EmployeeLoginSimulationFlow({
  onComplete: _onComplete,
  onRunAgain: _onRunAgain,
}: {
  onComplete?: () => void;
  onRunAgain?: () => void;
}) {
  return (
    <iframe
      title="Smart Login System"
      src={SMART_LOGIN_SIM_URL}
      className="h-full min-h-[420px] w-full flex-1 border-0 bg-[#07140c]"
      allow="fullscreen"
    />
  );
}
