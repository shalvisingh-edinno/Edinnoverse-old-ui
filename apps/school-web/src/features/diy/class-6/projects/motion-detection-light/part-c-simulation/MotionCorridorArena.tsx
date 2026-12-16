'use client';

import { useCallback, useMemo, useRef, useState, startTransition } from 'react';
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
  executeMotionProgram,
  loadMotionArenaProgram,
  type MotionProgramResult,
} from './motionProgramExecution';
import { playSimulationToolClick } from '@/features/diy/shared/simulation/playSimulationToolClick';
import { MotionCorridorViewer3D, type MotionCameraMode } from './MotionCorridorViewer3D';
import { useGuardWalkAudio } from './useGuardWalkAudio';

type GuardPhase = 'idle' | 'walking' | 'done';

const SIMULATION_TOOLS = [
  {
    id: 'send-guard',
    label: 'Send Guard',
    emoji: '🚶',
    description: 'Night guard walks through the school corridor to trigger the PIR sensor',
  },
  {
    id: 'view-corridor',
    label: 'View Corridor',
    emoji: '🎥',
    description: 'Switch camera to eye-level corridor view inside the school',
  },
] as const;

interface MotionCorridorArenaProps {
  accent: string;
  onMissionComplete?: () => void;
}

export function MotionCorridorArena({ onMissionComplete }: MotionCorridorArenaProps) {
  const { loopBlocks } = useMemo(() => loadMotionArenaProgram(), []);
  const [guardPhase, setGuardPhase] = useState<GuardPhase>('idle');
  const [cameraMode, setCameraMode] = useState<MotionCameraMode>('overview');
  const [motionDetected, setMotionDetected] = useState(false);
  const [canComplete, setCanComplete] = useState(false);
  const ledOffTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sawLedOnRef = useRef(false);
  const sawLedOffRef = useRef(false);
  const { containerRef, isFullscreen, toggleFullscreen } = useSimulationFullscreen();
  useGuardWalkAudio(guardPhase === 'walking');

  const program: MotionProgramResult = useMemo(
    () => executeMotionProgram(loopBlocks, motionDetected),
    [loopBlocks, motionDetected],
  );

  const toolHint =
    guardPhase === 'walking'
      ? 'Guard on patrol — watch the corridor lights as he passes the PIR zone.'
      : guardPhase === 'done'
        ? 'Guard finished the walk. Send again or complete the mission.'
        : cameraMode === 'corridor'
          ? 'Corridor view active — send the guard to test the motion light.'
          : 'Select Send Guard for patrol, or View Corridor for hallway camera.';

  const hintPhase = useArenaAlertPhase(Boolean(toolHint));
  const hintActiveTool =
    guardPhase === 'walking' ? 'send-guard' : cameraMode === 'corridor' ? 'view-corridor' : null;

  const clearLedOffTimer = useCallback(() => {
    if (ledOffTimerRef.current) {
      clearTimeout(ledOffTimerRef.current);
      ledOffTimerRef.current = null;
    }
  }, []);

  const resetSimulation = useCallback(() => {
    clearLedOffTimer();
    setGuardPhase('idle');
    setCameraMode('overview');
    setMotionDetected(false);
    setCanComplete(false);
    sawLedOnRef.current = false;
    sawLedOffRef.current = false;
  }, [clearLedOffTimer]);

  const startGuardWalk = useCallback(() => {
    if (guardPhase === 'walking') return;
    clearLedOffTimer();
    setMotionDetected(false);
    setGuardPhase('walking');
    setCameraMode('corridor');
  }, [guardPhase, clearLedOffTimer]);

  const toggleCorridorView = useCallback(() => {
    setCameraMode((mode) => (mode === 'corridor' ? 'overview' : 'corridor'));
  }, []);

  const handleEnterZone = useCallback(() => {
    startTransition(() => {
      setMotionDetected(true);
    });
    const live = executeMotionProgram(loopBlocks, true);
    if (live.programReady && live.ledOn) {
      sawLedOnRef.current = true;
    }
  }, [loopBlocks]);

  const handleLeaveZone = useCallback(() => {
    clearLedOffTimer();
    ledOffTimerRef.current = setTimeout(() => {
      startTransition(() => {
        setMotionDetected(false);
      });
      const off = executeMotionProgram(loopBlocks, false);
      if (off.programReady && !off.ledOn) {
        sawLedOffRef.current = true;
        if (sawLedOnRef.current) setCanComplete(true);
      }
    }, 900);
  }, [loopBlocks, clearLedOffTimer]);

  const handleWalkComplete = useCallback(() => {
    setGuardPhase('done');
    if (sawLedOnRef.current && sawLedOffRef.current) {
      setCanComplete(true);
    }
  }, []);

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
          <p className="m-0 px-1 text-[10px] font-black uppercase tracking-widest text-violet-400">
            Simulation Tools
          </p>

          <Class6ArenaInstructionSidebar
            phase={hintPhase}
            hint={toolHint}
            activeTool={hintActiveTool}
            className="shrink-0"
          />

          {SIMULATION_TOOLS.map((tool) => {
            const walking = guardPhase === 'walking';
            const corridorActive = cameraMode === 'corridor';
            const selected = tool.id === 'send-guard' ? walking : corridorActive;
            const disabled = tool.id === 'send-guard' && walking;
            return (
              <button
                key={tool.id}
                type="button"
                title={tool.description}
                disabled={disabled}
                onClick={() => {
                  playSimulationToolClick();
                  if (tool.id === 'send-guard') startGuardWalk();
                  else toggleCorridorView();
                }}
                className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-bold transition disabled:opacity-50"
                style={{
                  background: selected ? 'rgba(124,77,255,0.25)' : 'rgba(255,255,255,0.04)',
                  border: `1px solid ${selected ? '#a78bfa' : 'rgba(255,255,255,0.08)'}`,
                  color: '#fff',
                }}
              >
                <span>{tool.emoji}</span>
                <span>{tool.id === 'view-corridor' && corridorActive ? 'School View' : tool.label}</span>
              </button>
            );
          })}

          {cameraMode === 'corridor' && guardPhase !== 'walking' && (
            <p className="m-0 rounded-lg bg-sky-950/50 px-2 py-1.5 text-[10px] font-semibold text-sky-200">
              Corridor camera — tap again for school overview.
            </p>
          )}
          {guardPhase === 'walking' && (
            <p className="m-0 rounded-lg bg-violet-950/50 px-2 py-1.5 text-[10px] font-semibold text-violet-200">
              Guard walking through corridor…
            </p>
          )}
          {guardPhase === 'done' && (
            <p className="m-0 rounded-lg bg-slate-800/60 px-2 py-1.5 text-[10px] text-slate-300">
              Walk complete — send again or finish the mission.
            </p>
          )}

          <button
            type="button"
            onClick={resetSimulation}
            disabled={guardPhase === 'walking'}
            className="mt-auto rounded-lg border border-white/20 bg-white/8 px-2.5 py-2 text-[11px] font-bold text-slate-200 transition disabled:opacity-50"
          >
            ↺ Reset experiment
          </button>
        </aside>

        <div className="relative min-h-[280px] min-w-0 flex-1">
          <SimulationCameraHint />
          <Class6ArenaInstructionToast phase={hintPhase} hint={toolHint} activeTool={hintActiveTool} />
          <MotionCorridorViewer3D
            ledOn={program.programReady && program.ledOn}
            motionDetected={motionDetected}
            guardWalking={guardPhase === 'walking'}
            cameraMode={cameraMode}
            onEnterZone={handleEnterZone}
            onLeaveZone={handleLeaveZone}
            onWalkComplete={handleWalkComplete}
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
          Complete Part B: READ_PIR → IF_MOTION → LED_ON → BUZZER_ON → ELSE → LED_OFF → BUZZER_OFF → END_IF
        </div>
      )}
    </div>
  );
}
