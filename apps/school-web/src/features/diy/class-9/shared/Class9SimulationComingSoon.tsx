'use client';

import { createSimulationLab } from '@/features/diy/class-7/shared/createSimulationLab';

interface Class9SimulationComingSoonProps {
  title: string;
  emoji: string;
  onComplete?: () => void;
}

/** Modal-only Part C until project GLBs are ready. */
export function Class9SimulationComingSoon({
  title,
  emoji,
  onComplete,
}: Class9SimulationComingSoonProps) {
  return (
    <div className="relative flex h-full min-h-0 flex-1 flex-col items-center justify-center overflow-hidden bg-[#06080f] p-6">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(52,211,153,0.12),transparent_45%),radial-gradient(circle_at_80%_80%,rgba(251,191,36,0.08),transparent_40%)]" />
      <div className="absolute inset-0 bg-black/55" />

      <div
        role="dialog"
        aria-labelledby="crop-sim-modal-title"
        className="relative z-10 w-full max-w-md rounded-2xl border border-emerald-400/35 px-5 py-5 text-center shadow-2xl"
        style={{ background: 'rgba(6,10,18,0.94)' }}
      >
        <span className="text-4xl" aria-hidden>
          {emoji}
        </span>
        <p id="crop-sim-modal-title" className="m-0 mt-3 text-lg font-black text-emerald-200">
          3D Simulation Coming Soon
        </p>
        <p className="m-0 mt-2 text-sm leading-relaxed text-slate-200">
          The packing-centre simulation for <strong>{title}</strong> needs 3D models that
          are not in the project yet. Assembly and block programming are saved. Use Mission
          Complete to finish this lab.
        </p>
        {onComplete ? (
          <button
            type="button"
            onClick={onComplete}
            className="mt-4 rounded-xl px-5 py-2.5 text-xs font-black text-white shadow-lg"
            style={{ background: 'linear-gradient(135deg,#43a047,#2e7d32)' }}
          >
            🏆 Mission Complete
          </button>
        ) : null}
      </div>
    </div>
  );
}

export function createClass9ComingSoonSimulationLab(title: string, emoji: string) {
  function Simulation({ onComplete }: { onComplete?: () => void; onRunAgain?: () => void }) {
    return <Class9SimulationComingSoon title={title} emoji={emoji} onComplete={onComplete} />;
  }
  Simulation.displayName = 'Class9ComingSoonSimulation';
  return createSimulationLab(Simulation, { loadingCover: false });
}
