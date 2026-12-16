'use client';

import type { ArenaTimelineEvent } from '../hooks/useArenaTimelineEvents';
import type { SimulationClock } from '../types';

const TONE_STYLES: Record<ArenaTimelineEvent['tone'], string> = {
  neutral: 'text-slate-400',
  warn: 'text-amber-400',
  danger: 'text-red-400',
  success: 'text-emerald-400',
};

export interface ArenaBottomTimelineProps {
  clock: SimulationClock;
  simClock: string;
  simDuration: string;
  events: ArenaTimelineEvent[];
  showPlaybackControls?: boolean;
  onTogglePlay?: () => void;
  onSetSpeed?: (speed: 0.5 | 1 | 2 | 4) => void;
  onRestart?: () => void;
}

export function ArenaBottomTimeline({
  clock,
  simClock,
  simDuration,
  events,
  showPlaybackControls = true,
  onTogglePlay,
  onSetSpeed,
  onRestart,
}: ArenaBottomTimelineProps) {
  return (
    <div
      className="flex shrink-0 flex-col gap-1 border-t border-white/8 px-3 py-2"
      style={{ background: 'rgba(0,0,0,0.55)' }}
    >
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">
          Simulation Timeline
        </span>
        <span className="text-[10px] tabular-nums text-cyan-400">{simClock}</span>
        <span className="text-[10px] tabular-nums text-slate-500">Elapsed: {simDuration}</span>
        {showPlaybackControls && (
        <div className="ml-auto flex flex-wrap items-center gap-1">
          <button
            type="button"
            onClick={onTogglePlay}
            className="rounded border border-white/10 bg-white/5 px-2.5 py-1 text-[10px] font-bold text-white"
          >
            {clock.playing ? '⏸ Pause' : '▶ Play'}
          </button>
          {([0.5, 1, 2, 4] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => onSetSpeed?.(s)}
              className="rounded px-2 py-1 text-[10px] font-bold"
              style={{
                background: clock.speed === s ? 'rgba(76,175,80,0.35)' : 'rgba(255,255,255,0.05)',
                color: clock.speed === s ? '#a5d6a7' : '#94a3b8',
              }}
            >
              {s}×
            </button>
          ))}
          <button
            type="button"
            onClick={onRestart}
            className="rounded border border-white/10 px-2.5 py-1 text-[10px] font-bold text-slate-300"
          >
            ↺ Restart
          </button>
        </div>
        )}
      </div>
      {events.length > 0 && (
        <div className="flex gap-3 overflow-x-auto pb-0.5">
          {events.map((ev) => (
            <div key={ev.id} className="flex shrink-0 items-center gap-1.5 text-[10px]">
              <span>{ev.icon}</span>
              <span className="tabular-nums text-slate-500">{ev.time}</span>
              <span className={TONE_STYLES[ev.tone]}>{ev.label}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
