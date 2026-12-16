'use client';

import { createSimulationLab } from '@/features/diy/class-7/shared/createSimulationLab';

interface Class8SimulationComingSoonProps {
  title: string;
  emoji: string;
  onComplete?: () => void;
}

export function Class8SimulationComingSoon({
  title,
  emoji,
  onComplete,
}: Class8SimulationComingSoonProps) {
  return (
    <div className="relative flex h-full min-h-0 flex-1 flex-col items-center justify-center gap-3 overflow-hidden bg-[color-mix(in_srgb,var(--color-bg-page)_96%,#0a1a12)] p-6 text-center">
      <span className="text-4xl" aria-hidden>
        {emoji}
      </span>
      <p className="m-0 text-lg font-black text-[var(--color-text-primary)]">
        Simulation — Coming Soon
      </p>
      <p className="m-0 max-w-md text-sm leading-relaxed text-[var(--color-text-secondary)]">
        The 3D simulation for <strong>{title}</strong> is being built — same Part C step as
        Class 6 and Class 7. Assembly and block programming progress is saved.
      </p>
      {onComplete && (
        <button
          type="button"
          onClick={onComplete}
          className="diy-domain-btn-primary mt-3 px-5 py-2.5 text-xs font-black"
        >
          🏆 Mission Complete
        </button>
      )}
    </div>
  );
}

export function createClass8ComingSoonSimulationLab(title: string, emoji: string) {
  function Simulation({ onComplete }: { onComplete?: () => void; onRunAgain?: () => void }) {
    return <Class8SimulationComingSoon title={title} emoji={emoji} onComplete={onComplete} />;
  }
  Simulation.displayName = 'Class8ComingSoonSimulation';
  return createSimulationLab(Simulation, { loadingCover: false });
}
