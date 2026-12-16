'use client';

import { useCallback, useMemo, useRef, useState } from 'react';
import {
  SimulationCameraHint,
  SimulationViewportActions,
  useSimulationFullscreen,
} from '@/features/diy/shared/simulation/SimulationFullscreenControls';
import {
  Class6ArenaInstructionSidebar,
  Class6ArenaInstructionToast,
} from '@/features/diy/class-6/shared/Class6ArenaInstruction';
import { useArenaAlertPhase } from '@/features/diy/class-6/shared/useArenaAlertPhase';
import {
  executeVisitorEdge,
  lcdDisplayLines,
  loadVisitorArenaProgram,
} from './visitorProgramExecution';
import { playSimulationToolClick } from '@/features/diy/shared/simulation/playSimulationToolClick';
import { MuseumEntranceViewer3D, VISITOR_MODELS } from './MuseumEntranceViewer3D';

const SIMULATION_TOOLS = [
  {
    id: 'send-visitor',
    label: 'Send Visitor',
    emoji: '🚶',
    description: 'A visitor walks through the open main gate IR beam (cycles character GLBs)',
  },
] as const;

function playVisitorEnterSound(muted: boolean) {
  if (muted || typeof window === 'undefined') return;
  try {
    const ctx = new (window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.22, ctx.currentTime);
    master.connect(ctx.destination);

    const chime = (freq: number, at: number, dur: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, at);
      gain.gain.setValueAtTime(0.45, at);
      gain.gain.exponentialRampToValueAtTime(0.001, at + dur);
      osc.connect(gain);
      gain.connect(master);
      osc.start(at);
      osc.stop(at + dur);
    };

    chime(523.25, ctx.currentTime, 0.18);
    chime(659.25, ctx.currentTime + 0.12, 0.22);
    chime(783.99, ctx.currentTime + 0.26, 0.28);
    setTimeout(() => ctx.close(), 700);
  } catch {
    /* audio optional */
  }
}

function playCountSound(muted: boolean) {
  if (muted || typeof window === 'undefined') return;
  try {
    const ctx = new (window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.3, ctx.currentTime);
    master.connect(ctx.destination);

    const beep = (freq: number, at: number, dur: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, at);
      gain.gain.setValueAtTime(0.55, at);
      gain.gain.exponentialRampToValueAtTime(0.001, at + dur);
      osc.connect(gain);
      gain.connect(master);
      osc.start(at);
      osc.stop(at + dur);
    };

    beep(880, ctx.currentTime, 0.09);
    beep(1046.5, ctx.currentTime + 0.1, 0.14);
    setTimeout(() => ctx.close(), 400);
  } catch {
    /* audio optional */
  }
}

interface MuseumEntranceArenaProps {
  accent: string;
  onMissionComplete?: () => void;
}

export function MuseumEntranceArena({ onMissionComplete }: MuseumEntranceArenaProps) {
  const { loopBlocks } = useMemo(() => loadVisitorArenaProgram(), []);
  const [visitorWalking, setVisitorWalking] = useState(false);
  const [visitorIndex, setVisitorIndex] = useState(0);
  const [count, setCount] = useState(0);
  const [ledOn, setLedOn] = useState(false);
  const [muted, setMuted] = useState(false);
  const lastIrState = useRef(1);
  const programReady = useMemo(() => executeVisitorEdge(loopBlocks, 0, 1).programReady, [loopBlocks]);

  const lcd = lcdDisplayLines(count);
  const { containerRef, isFullscreen, toggleFullscreen } = useSimulationFullscreen();
  const nextVisitorLabel = VISITOR_MODELS[visitorIndex % VISITOR_MODELS.length]?.label ?? 'visitor';

  const sendLock = useRef(false);

  const resetExperiment = useCallback(() => {
    sendLock.current = false;
    setVisitorWalking(false);
    setVisitorIndex(0);
    setCount(0);
    setLedOn(false);
    lastIrState.current = 1;
  }, []);

  const sendVisitor = useCallback(() => {
    if (visitorWalking || !programReady || sendLock.current) return;
    sendLock.current = true;
    playVisitorEnterSound(muted);
    setVisitorWalking(true);
  }, [visitorWalking, programReady, muted]);

  const handleBeamState = useCallback(
    (blocked: boolean) => {
      const sensorState = blocked ? 0 : 1;
      const result = executeVisitorEdge(loopBlocks, sensorState, lastIrState.current);

      if (result.programReady && result.countedThisFrame) {
        setCount((c) => c + 1);
        setLedOn(true);
        playCountSound(muted);
        setTimeout(() => setLedOn(false), 500);
      }

      lastIrState.current = sensorState;
    },
    [loopBlocks, muted],
  );

  const handleWalkComplete = useCallback(() => {
    setVisitorWalking(false);
    lastIrState.current = 1;
    setVisitorIndex((i) => (i + 1) % VISITOR_MODELS.length);
    sendLock.current = false;
  }, []);

  const missionUnlocked = count >= 1;

  const toolHint =
    visitorWalking
      ? `${nextVisitorLabel} crossing the main-gate IR beam — watch the LCD count.`
      : count > 0
        ? `${count} visitor${count === 1 ? '' : 's'} counted. Next: ${nextVisitorLabel}.`
        : 'Send Visitor — they walk through the open museum gate and break the IR beam.';
  const hintPhase = useArenaAlertPhase(Boolean(toolHint));
  const hintActiveTool = visitorWalking || count === 0 ? 'send-visitor' : null;

  return (
    <div
      ref={containerRef}
      className="flex h-full min-h-0 flex-col overflow-hidden bg-[#06080f] text-white"
      style={isFullscreen ? { width: '100vw', height: '100vh' } : undefined}
    >
      <div className="flex min-h-0 flex-1 overflow-hidden">
        <aside
          className="flex w-44 shrink-0 flex-col gap-2 overflow-y-auto border-r border-white/6 p-2 sm:w-48"
          style={{ background: 'rgba(0,0,0,0.4)' }}
        >
          <p className="m-0 px-1 text-[10px] font-black uppercase tracking-widest text-teal-400">
            Simulation Tools
          </p>
          {SIMULATION_TOOLS.map((tool) => (
            <button
              key={tool.id}
              type="button"
              title={tool.description}
              disabled={visitorWalking || !programReady}
              onClick={() => {
                playSimulationToolClick(muted);
                sendVisitor();
              }}
              className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-bold transition disabled:opacity-50"
              style={{
                background: visitorWalking ? 'rgba(20,184,166,0.25)' : 'rgba(255,255,255,0.04)',
                border: `1px solid ${visitorWalking ? '#2dd4bf' : 'rgba(255,255,255,0.08)'}`,
                color: '#fff',
              }}
            >
              <span>{tool.emoji}</span>
              <span>{tool.label}</span>
            </button>
          ))}

          {programReady && (
            <div className="rounded-lg border border-emerald-500/25 bg-emerald-950/30 px-2 py-2">
              <p className="m-0 mb-1 text-[9px] font-bold uppercase text-emerald-500">LCD</p>
              <p className="m-0 text-[10px] text-emerald-200/80">{lcd.line1}</p>
              <p className="m-0 font-mono text-xl font-black text-emerald-300">{lcd.line2}</p>
            </div>
          )}

          {visitorWalking && (
            <p className="m-0 rounded-lg bg-teal-950/50 px-2 py-1.5 text-[10px] font-semibold text-teal-200">
              Visitor crossing IR beam…
            </p>
          )}
          {!visitorWalking && count > 0 && (
            <p className="m-0 rounded-lg bg-slate-800/60 px-2 py-1.5 text-[10px] text-slate-300">
              {count} counted — send more visitors to test.
            </p>
          )}
          <Class6ArenaInstructionSidebar phase={hintPhase} hint={toolHint} activeTool={hintActiveTool} />

          <button
            type="button"
            onClick={resetExperiment}
            disabled={visitorWalking}
            className="mt-auto rounded-lg border border-white/20 bg-white/8 px-2.5 py-2 text-[11px] font-bold text-slate-200 transition disabled:opacity-50"
          >
            ↺ Reset experiment
          </button>
        </aside>

        <div className="relative min-h-[280px] min-w-0 flex-1">
          <SimulationCameraHint />
          <Class6ArenaInstructionToast phase={hintPhase} hint={toolHint} activeTool={hintActiveTool} />
          <MuseumEntranceViewer3D
            lcdLine1={lcd.line1}
            lcdLine2={lcd.line2}
            ledOn={ledOn}
            visitorWalking={visitorWalking}
            visitorIndex={visitorIndex}
            onBeamState={handleBeamState}
            onWalkComplete={handleWalkComplete}
          />
          <SimulationViewportActions
            isFullscreen={isFullscreen}
            onToggleFullscreen={toggleFullscreen}
            muted={muted}
            onToggleMute={() => setMuted((v) => !v)}
          />

          {missionUnlocked && onMissionComplete && (
            <div className="pointer-events-none absolute inset-0 z-20">
              <div className="pointer-events-auto absolute bottom-3 right-3">
                <button
                  type="button"
                  onClick={onMissionComplete}
                  className="rounded-xl px-4 py-2 text-xs font-black text-white shadow-lg sm:text-sm"
                  style={{ background: 'linear-gradient(135deg,#43a047,#2e7d32)' }}
                >
                  Mission Complete
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {!programReady && (
        <div className="shrink-0 border-t border-amber-500/30 bg-amber-950/40 px-4 py-2 text-center text-xs text-amber-200">
          Part B: READ_IR → IF_VISITOR → COUNT_UP → LED_ON → LCD_SHOW → DELAY_500 → END_IF → LED_OFF
        </div>
      )}
    </div>
  );
}
