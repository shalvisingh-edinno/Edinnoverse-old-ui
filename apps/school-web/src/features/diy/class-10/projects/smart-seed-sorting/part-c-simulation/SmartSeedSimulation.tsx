'use client';

const SEED_SORTING_SIM_URL = 'https://smart-seed-sorting.vercel.app';

export function SmartSeedSimulation({
  onComplete: _onComplete,
  onRunAgain: _onRunAgain,
}: {
  onComplete?: () => void;
  onRunAgain?: () => void;
}) {
  return (
    <iframe
      title="Smart Seed Sorting"
      src={SEED_SORTING_SIM_URL}
      className="h-full min-h-[420px] w-full flex-1 border-0 bg-[#07140c]"
      allow="fullscreen"
    />
  );
}
