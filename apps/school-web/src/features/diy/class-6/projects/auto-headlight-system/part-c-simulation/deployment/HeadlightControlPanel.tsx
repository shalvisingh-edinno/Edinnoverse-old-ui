'use client';

import { Pause, Play, RotateCcw } from 'lucide-react';

interface HeadlightControlPanelProps {
  accent: string;
  playing: boolean;
  drivePhase: 'idle' | 'driving' | 'done';
  onPlay: () => void;
  onPause: () => void;
  onReset: () => void;
}

export function HeadlightControlPanel({
  accent,
  playing,
  drivePhase,
  onPlay,
  onPause,
  onReset,
}: HeadlightControlPanelProps) {
  const secondaryBtn =
    'flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/8 px-4 py-2.5 text-xs font-bold text-white transition-all hover:bg-white/12 sm:py-3 sm:text-sm';

  if (drivePhase === 'done') {
    return (
      <button
        type="button"
        onClick={onPlay}
        className="flex flex-1 items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold text-white shadow-lg transition-all hover:opacity-95 active:scale-[0.98] sm:py-3 sm:text-sm"
        style={{ background: accent ? `linear-gradient(135deg, ${accent}, #f59e0b)` : '#F5A623' }}
      >
        <Play className="h-4 w-4" />
        ▶ Run Again
      </button>
    );
  }

  return (
    <>
      {drivePhase === 'idle' ? (
        <button
          type="button"
          onClick={onPlay}
          className="flex flex-1 items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold text-white shadow-lg transition-all hover:opacity-95 active:scale-[0.98] sm:py-3 sm:text-sm"
          style={{ background: accent ? `linear-gradient(135deg, ${accent}, #f59e0b)` : '#F5A623' }}
        >
          <Play className="h-4 w-4" />
          ▶ Play Simulation
        </button>
      ) : (
        <button
          type="button"
          onClick={playing ? onPause : onPlay}
          className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#1A2B8C] py-2.5 text-xs font-bold text-white shadow-lg sm:py-3 sm:text-sm"
        >
          {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
          {playing ? 'Pause' : 'Resume'}
        </button>
      )}
      <button type="button" onClick={onReset} className={secondaryBtn}>
        <RotateCcw className="h-4 w-4" />
        Reset
      </button>
    </>
  );
}
