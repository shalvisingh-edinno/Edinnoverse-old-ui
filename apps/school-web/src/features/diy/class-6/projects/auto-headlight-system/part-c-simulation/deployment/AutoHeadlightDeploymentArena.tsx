'use client';

import { useCallback, useEffect, useMemo, useRef, useState, startTransition } from 'react';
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
  executeHeadlightProgram,
  loadHeadlightArenaProgram,
  LDR_READING_BRIGHT,
  LDR_READING_DARK,
} from '../headlightProgramExecution';
import { playSimulationToolClick } from '@/features/diy/shared/simulation/playSimulationToolClick';
import { HeadlightWorldScene3D } from './HeadlightWorldScene3D';
import { useDriveSimulation } from './useDriveSimulation';
import { useHeadlightArenaAudio } from './useHeadlightArenaAudio';

type TimeOfDay = 'day' | 'night';

const SIMULATION_TOOLS = [
  {
    id: 'day',
    label: 'Day',
    emoji: '☀️',
    description: 'Bright daytime — street lights stay off and headlights stay off',
  },
  {
    id: 'night',
    label: 'Night',
    emoji: '🌙',
    description: 'Dark night — use street lights ON/OFF to control headlights',
  },
  {
    id: 'run-car',
    label: 'Run Car',
    emoji: '🚗',
    description: 'Kabir drives along the road',
  },
  {
    id: 'stop-car',
    label: 'Stop Car',
    emoji: '🛑',
    description: 'Stop the car where it is on the road',
  },
] as const;

interface AutoHeadlightDeploymentArenaProps {
  accent: string;
  onMissionComplete?: () => void;
  onRunAgain?: () => void;
}

export function AutoHeadlightDeploymentArena({
  onMissionComplete,
  onRunAgain,
}: AutoHeadlightDeploymentArenaProps) {
  const { loopBlocks, threshold } = useMemo(() => loadHeadlightArenaProgram(), []);
  const [sawHeadlightsOn, setSawHeadlightsOn] = useState(false);
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>('day');
  const [streetLightsOn, setStreetLightsOn] = useState(false);
  const prevLedRef = useRef(false);
  const { containerRef, isFullscreen, toggleFullscreen } = useSimulationFullscreen();

  const {
    driveRef,
    drivePhase,
    drivePlaying,
    startDrive,
    pauseDrive,
    resumeDrive,
    resetDrive,
  } = useDriveSimulation();

  const driving = drivePlaying;
  const carStopped = drivePhase === 'driving' && !drivePlaying;

  const lightValue =
    timeOfDay === 'day' || streetLightsOn ? LDR_READING_BRIGHT : LDR_READING_DARK;

  const program = useMemo(
    () => executeHeadlightProgram(loopBlocks, lightValue, threshold),
    [loopBlocks, lightValue, threshold],
  );

  const headlightsOn =
    timeOfDay === 'night' &&
    !streetLightsOn &&
    (program.programReady ? program.ledOn : true);

  useHeadlightArenaAudio({
    isDark: program.isDark,
    playing: driving,
    headlightsOn,
    prevHeadlightsOn: prevLedRef.current,
  });

  useEffect(() => {
    prevLedRef.current = program.ledOn;
  }, [program.ledOn]);

  useEffect(() => {
    if (headlightsOn && timeOfDay === 'night' && !streetLightsOn) {
      setSawHeadlightsOn(true);
    }
  }, [headlightsOn, timeOfDay, streetLightsOn]);

  const resetSimulation = useCallback(() => {
    resetDrive();
    setSawHeadlightsOn(false);
    setTimeOfDay('day');
    setStreetLightsOn(false);
    onRunAgain?.();
  }, [onRunAgain, resetDrive]);

  const startCarDrive = useCallback(() => {
    if (drivePlaying) return;
    if (carStopped) {
      resumeDrive();
      return;
    }
    if (drivePhase === 'done') {
      resetDrive();
      setSawHeadlightsOn(false);
    }
    startDrive();
  }, [carStopped, drivePhase, drivePlaying, resetDrive, resumeDrive, startDrive]);

  const stopCarDrive = useCallback(() => {
    if (!drivePlaying) return;
    pauseDrive();
  }, [drivePlaying, pauseDrive]);

  const selectDay = useCallback(() => {
    // Keep toolbar responsive — defer heavy night/day scene work.
    startTransition(() => {
      setTimeOfDay('day');
      setStreetLightsOn(false);
    });
  }, []);

  const selectNight = useCallback(() => {
    startTransition(() => {
      setTimeOfDay('night');
      setStreetLightsOn(false);
    });
  }, []);

  const canComplete = sawHeadlightsOn && program.programReady;

  const toolHint =
    timeOfDay === 'day'
      ? 'Day mode — bright road. Switch to Night to control street lights and headlights.'
      : streetLightsOn
        ? 'Street lights ON — road is bright, so car headlights stay OFF.'
        : 'Street lights OFF — road is dark, so car headlights turn ON.';

  const hintPhase = useArenaAlertPhase(Boolean(toolHint));
  const hintActiveTool = timeOfDay === 'day' ? 'day' : 'night';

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
          <p className="m-0 px-1 text-[10px] font-black uppercase tracking-widest text-amber-400">
            Simulation Tools
          </p>

          <Class6ArenaInstructionSidebar
            phase={hintPhase}
            hint={toolHint}
            activeTool={hintActiveTool}
            className="shrink-0"
          />

          {SIMULATION_TOOLS.map((tool) => {
            const selected =
              tool.id === 'day'
                ? timeOfDay === 'day'
                : tool.id === 'night'
                  ? timeOfDay === 'night'
                  : tool.id === 'run-car'
                    ? driving
                    : carStopped;
            const disabled =
              tool.id === 'run-car'
                ? drivePlaying
                : tool.id === 'stop-car'
                  ? !drivePlaying
                  : false;
            return (
              <button
                key={tool.id}
                type="button"
                title={tool.description}
                disabled={disabled}
                onClick={() => {
                  playSimulationToolClick();
                  if (tool.id === 'day') selectDay();
                  else if (tool.id === 'night') selectNight();
                  else if (tool.id === 'stop-car') stopCarDrive();
                  else startCarDrive();
                }}
                className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-bold transition disabled:opacity-50"
                style={{
                  background: selected
                    ? tool.id === 'stop-car'
                      ? 'rgba(239,68,68,0.25)'
                      : 'rgba(245,158,11,0.25)'
                    : 'rgba(255,255,255,0.04)',
                  border: `1px solid ${
                    selected
                      ? tool.id === 'stop-car'
                        ? '#f87171'
                        : '#fbbf24'
                      : 'rgba(255,255,255,0.08)'
                  }`,
                  color: '#fff',
                }}
              >
                <span>{tool.emoji}</span>
                <span>{tool.label}</span>
              </button>
            );
          })}

          {timeOfDay === 'night' && (
            <div className="mt-1 space-y-1.5 rounded-lg border border-indigo-400/25 bg-indigo-950/40 p-2">
              <p className="m-0 text-[10px] font-black uppercase tracking-widest text-indigo-300">
                Street Light
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    playSimulationToolClick();
                    startTransition(() => setStreetLightsOn(true));
                  }}
                  className="rounded-md px-2 py-1.5 text-[11px] font-bold transition"
                  style={{
                    background: streetLightsOn ? 'rgba(251,191,36,0.3)' : 'rgba(255,255,255,0.06)',
                    border: `1px solid ${streetLightsOn ? '#fbbf24' : 'rgba(255,255,255,0.1)'}`,
                    color: streetLightsOn ? '#fcd34d' : '#cbd5e1',
                  }}
                >
                  ON
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playSimulationToolClick();
                    startTransition(() => setStreetLightsOn(false));
                  }}
                  className="rounded-md px-2 py-1.5 text-[11px] font-bold transition"
                  style={{
                    background: !streetLightsOn ? 'rgba(129,140,248,0.35)' : 'rgba(255,255,255,0.06)',
                    border: `1px solid ${!streetLightsOn ? '#a5b4fc' : 'rgba(255,255,255,0.1)'}`,
                    color: !streetLightsOn ? '#c7d2fe' : '#cbd5e1',
                  }}
                >
                  OFF
                </button>
              </div>
              <p className="m-0 text-[10px] leading-snug text-slate-400">
                {streetLightsOn
                  ? 'Street lights ON → headlights OFF'
                  : 'Street lights OFF → headlights ON'}
              </p>
            </div>
          )}

          {driving && (
            <p className="m-0 rounded-lg bg-amber-950/50 px-2 py-1.5 text-[10px] font-semibold text-amber-200">
              Car driving — tap Stop Car to halt.
            </p>
          )}
          {carStopped && (
            <p className="m-0 rounded-lg bg-rose-950/50 px-2 py-1.5 text-[10px] font-semibold text-rose-200">
              Car stopped — tap Run Car to continue.
            </p>
          )}
          {drivePhase === 'done' && (
            <p className="m-0 rounded-lg bg-slate-800/60 px-2 py-1.5 text-[10px] text-slate-300">
              Drive complete.
            </p>
          )}

          <button
            type="button"
            onClick={resetSimulation}
            disabled={driving}
            className="mt-auto rounded-lg border border-white/20 bg-white/8 px-2.5 py-2 text-[11px] font-bold text-slate-200 transition disabled:opacity-50"
          >
            ↺ Reset experiment
          </button>
        </aside>

        <div className="relative min-h-[280px] min-w-0 flex-1">
          <SimulationCameraHint />
          <Class6ArenaInstructionToast phase={hintPhase} hint={toolHint} activeTool={hintActiveTool} />
          <HeadlightWorldScene3D
            driveRef={driveRef}
            drivePhase={drivePhase}
            headlightsOn={headlightsOn}
            driving={driving}
            timeOfDay={timeOfDay}
            streetLightsOn={streetLightsOn}
          />
          <SimulationViewportActions isFullscreen={isFullscreen} onToggleFullscreen={toggleFullscreen} />

          {canComplete && onMissionComplete && (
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

      {!program.programReady && (
        <div className="shrink-0 border-t border-amber-500/30 bg-amber-950/40 px-4 py-2 text-center text-xs text-amber-200">
          Complete Part B: READ_LDR → SERIAL_PRINT → IF_BRIGHT → LED_ON → ELSE → LED_OFF → END_IF → DELAY_200
        </div>
      )}
    </div>
  );
}
