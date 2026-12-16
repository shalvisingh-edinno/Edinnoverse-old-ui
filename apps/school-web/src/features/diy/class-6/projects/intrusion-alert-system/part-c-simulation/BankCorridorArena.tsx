'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import {
  SimulationCameraHint,
  SimulationViewportActions,
  useSimulationFullscreen,
} from '@/features/diy/shared/simulation/SimulationFullscreenControls';
import {
  Class6ArenaAlertSidebar,
  Class6ArenaAlertToast,
} from '@/features/diy/class-6/shared/Class6ArenaAlert';
import {
  Class6ArenaInstructionSidebar,
  Class6ArenaInstructionToast,
} from '@/features/diy/class-6/shared/Class6ArenaInstruction';
import { useArenaAlertPhase } from '@/features/diy/class-6/shared/useArenaAlertPhase';
import {
  executeIntrusionProgram,
  loadIntrusionArenaProgram,
  type IntrusionProgramResult,
} from './intrusionProgramExecution';
import { playSimulationToolClick } from '@/features/diy/shared/simulation/playSimulationToolClick';
import {
  BankCorridorViewer3D,
  type IntrusionCameraMode,
  type IntrusionTimeOfDay,
} from './BankCorridorViewer3D';

type IntruderPhase = 'idle' | 'walking' | 'done';

const SIMULATION_TOOLS = [
  {
    id: 'send-intruder',
    label: 'Send Intruder',
    emoji: '🥷',
    description: 'Walks to the security-room gate; buzzer on → flees back running',
  },
  {
    id: 'gate-view',
    label: 'Gate View',
    emoji: '🏢',
    description: 'Outside the security building — full campus / building overview',
  },
  {
    id: 'sensor-view',
    label: 'Sensor View',
    emoji: '📡',
    description: 'Outside view focused on the Intrusion Alert Panel / PIR sensors',
  },
  {
    id: 'view-security-room',
    label: 'Inside Security Room',
    emoji: '🎥',
    description: 'Inside the hallway looking at the security-room gate / doorway',
  },
] as const;

function playAlarmKlaxon(muted: boolean) {
  if (muted || typeof window === 'undefined') return;
  try {
    const ctx = new (window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.45, ctx.currentTime);
    master.connect(ctx.destination);
    const tone = (freq: number, at: number, dur: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(freq, at);
      gain.gain.setValueAtTime(0.5, at);
      gain.gain.linearRampToValueAtTime(0, at + dur - 0.02);
      osc.connect(gain);
      gain.connect(master);
      osc.start(at);
      osc.stop(at + dur);
    };
    for (let i = 0; i < 5; i++) {
      tone(880, ctx.currentTime + i * 0.22, 0.11);
      tone(660, ctx.currentTime + i * 0.22 + 0.11, 0.11);
    }
    setTimeout(() => ctx.close(), 1600);
  } catch {
    /* audio optional */
  }
}

interface BankCorridorArenaProps {
  accent: string;
  onMissionComplete?: () => void;
}

export function BankCorridorArena({ onMissionComplete }: BankCorridorArenaProps) {
  const { loopBlocks } = useMemo(() => loadIntrusionArenaProgram(), []);
  const [intruderPhase, setIntruderPhase] = useState<IntruderPhase>('idle');
  const [intruderRunId, setIntruderRunId] = useState(0);
  const [cameraMode, setCameraMode] = useState<IntrusionCameraMode>('gate');
  const [timeOfDay, setTimeOfDay] = useState<IntrusionTimeOfDay>('day');
  const [motionDetected, setMotionDetected] = useState(false);
  const [canComplete, setCanComplete] = useState(false);
  const [muted, setMuted] = useState(false);
  const alarmPlayedRef = useRef(false);
  const { containerRef, isFullscreen, toggleFullscreen } = useSimulationFullscreen();
  const isDay = timeOfDay === 'day';

  const program: IntrusionProgramResult = useMemo(
    () => executeIntrusionProgram(loopBlocks, motionDetected),
    [loopBlocks, motionDetected],
  );

  // Alarm klaxon when the intruder trips the gate PIR (always — demo needs the sound).
  // LED / buzzer props still follow the Part B program for the panel + mission.
  useEffect(() => {
    if (motionDetected && !alarmPlayedRef.current) {
      alarmPlayedRef.current = true;
      playAlarmKlaxon(muted);
    }
    if (!motionDetected) {
      alarmPlayedRef.current = false;
    }
  }, [motionDetected, muted]);

  const resetExperiment = useCallback(() => {
    setIntruderPhase('idle');
    setCameraMode('gate');
    setMotionDetected(false);
    setCanComplete(false);
    alarmPlayedRef.current = false;
  }, []);

  const startIntruder = useCallback(() => {
    if (intruderPhase === 'walking') return;
    setMotionDetected(false);
    setCanComplete(false);
    alarmPlayedRef.current = false;
    setIntruderRunId((n) => n + 1);
    // Inside doorway framing so the walk to the gate is visible.
    setCameraMode('security-room');
    setIntruderPhase('walking');
  }, [intruderPhase]);

  const selectGateView = useCallback(() => {
    setCameraMode('gate');
  }, []);

  const selectSensorView = useCallback(() => {
    setCameraMode('sensor');
  }, []);

  const selectInsideSecurityRoom = useCallback(() => {
    setCameraMode('security-room');
  }, []);

  const handleEnterZone = useCallback(() => {
    setMotionDetected(true);
    const live = executeIntrusionProgram(loopBlocks, true);
    if (live.programReady && live.ledOn && live.buzzerOn) {
      setCanComplete(true);
    }
  }, [loopBlocks]);

  const handleLeaveZone = useCallback(() => {
    setMotionDetected(false);
    alarmPlayedRef.current = false;
  }, []);

  const handleWalkComplete = useCallback(() => {
    setMotionDetected(false);
    alarmPlayedRef.current = false;
    setIntruderPhase('done');
  }, []);

  const toolHint =
    intruderPhase === 'walking'
      ? 'Intruder walking toward the security-room gate — buzzer on, then they flee back.'
      : intruderPhase === 'done'
        ? 'Intruder fled back from the gate. Send again or reset experiment.'
        : cameraMode === 'security-room'
          ? 'Inside Security Room — hallway view of the gate / doorway.'
          : cameraMode === 'sensor'
            ? 'Sensor View — Intrusion Alert Panel / PIR outside the booth.'
            : 'Gate View — outside overview of the security building and campus.';

  const hintPhase = useArenaAlertPhase(Boolean(toolHint));
  const alarmActive = motionDetected;
  const alarmPhase = useArenaAlertPhase(alarmActive);
  const activeTool =
    intruderPhase === 'walking'
      ? 'send-intruder'
      : cameraMode === 'security-room'
        ? 'view-security-room'
        : cameraMode === 'sensor'
          ? 'sensor-view'
          : 'gate-view';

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
          <p className="m-0 px-1 text-[10px] font-black uppercase tracking-widest text-red-400">
            Simulation Tools
          </p>

          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => {
                playSimulationToolClick(muted);
                setTimeOfDay('day');
              }}
              className="flex flex-1 items-center justify-center gap-1 rounded-lg px-2 py-2 text-[11px] font-bold"
              style={{
                background: isDay ? 'rgba(251,191,36,0.28)' : 'rgba(255,255,255,0.04)',
                border: `1px solid ${isDay ? 'rgba(251,191,36,0.55)' : 'rgba(255,255,255,0.1)'}`,
                color: '#fff',
              }}
            >
              <Sun className="h-3.5 w-3.5" /> Day
            </button>
            <button
              type="button"
              onClick={() => {
                playSimulationToolClick(muted);
                setTimeOfDay('night');
              }}
              className="flex flex-1 items-center justify-center gap-1 rounded-lg px-2 py-2 text-[11px] font-bold"
              style={{
                background: !isDay ? 'rgba(129,140,248,0.28)' : 'rgba(255,255,255,0.04)',
                border: `1px solid ${!isDay ? 'rgba(165,180,252,0.55)' : 'rgba(255,255,255,0.1)'}`,
                color: '#fff',
              }}
            >
              <Moon className="h-3.5 w-3.5" /> Night
            </button>
          </div>

          {SIMULATION_TOOLS.map((tool) => {
            const walking = intruderPhase === 'walking';
            const selected =
              tool.id === 'send-intruder'
                ? walking
                : tool.id === 'gate-view'
                  ? cameraMode === 'gate'
                  : tool.id === 'sensor-view'
                    ? cameraMode === 'sensor'
                    : tool.id === 'view-security-room'
                      ? cameraMode === 'security-room'
                      : false;
            const disabled = tool.id === 'send-intruder' && walking;
            return (
              <button
                key={tool.id}
                type="button"
                title={tool.description}
                disabled={disabled}
                onClick={() => {
                  playSimulationToolClick(muted);
                  if (tool.id === 'send-intruder') startIntruder();
                  else if (tool.id === 'gate-view') selectGateView();
                  else if (tool.id === 'sensor-view') selectSensorView();
                  else if (tool.id === 'view-security-room') selectInsideSecurityRoom();
                }}
                className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-bold transition disabled:opacity-50"
                style={{
                  background: selected ? 'rgba(239,68,68,0.25)' : 'rgba(255,255,255,0.04)',
                  border: `1px solid ${selected ? '#f87171' : 'rgba(255,255,255,0.08)'}`,
                  color: '#fff',
                }}
              >
                <span>{tool.emoji}</span>
                <span>{tool.label}</span>
              </button>
            );
          })}
          {cameraMode === 'gate' && (
            <p className="m-0 rounded-lg bg-slate-800/60 px-2 py-1.5 text-[10px] text-slate-200">
              Outside overview — full building and campus.
            </p>
          )}
          {cameraMode === 'sensor' && (
            <p className="m-0 rounded-lg bg-emerald-950/50 px-2 py-1.5 text-[10px] font-semibold text-emerald-100">
              Sensor View — alert panel / PIR outside the booth.
            </p>
          )}
          {cameraMode === 'security-room' && (
            <p className="m-0 rounded-lg bg-sky-950/50 px-2 py-1.5 text-[10px] font-semibold text-sky-200">
              Inside Security Room — doorway / gate framing.
            </p>
          )}
          {intruderPhase === 'walking' && (
            <p className="m-0 rounded-lg bg-red-950/50 px-2 py-1.5 text-[10px] font-semibold text-red-200">
              Walking to the security-room gate… then flees back.
            </p>
          )}
          {intruderPhase === 'done' && (
            <p className="m-0 rounded-lg bg-slate-800/60 px-2 py-1.5 text-[10px] text-slate-300">
              Fled back from the gate — send again or reset.
            </p>
          )}
          <Class6ArenaAlertSidebar
            phase={alarmPhase}
            variant="alarm"
            title="Intrusion Alert"
            message="Alarm triggered — guard has been alerted."
          />
          <Class6ArenaInstructionSidebar phase={hintPhase} hint={toolHint} activeTool={activeTool} />

          <button
            type="button"
            onClick={resetExperiment}
            disabled={intruderPhase === 'walking'}
            className="mt-auto rounded-lg border border-white/20 bg-white/8 px-2.5 py-2 text-[11px] font-bold text-slate-200 transition disabled:opacity-50"
          >
            ↺ Reset experiment
          </button>
        </aside>

        <div className="relative min-h-[280px] min-w-0 flex-1">
          <SimulationCameraHint />
          <Class6ArenaInstructionToast phase={hintPhase} hint={toolHint} activeTool={activeTool} />
          <Class6ArenaAlertToast
            phase={alarmPhase}
            variant="alarm"
            title="Intrusion Alert"
            message="Alarm triggered — guard has been alerted."
          />
          <BankCorridorViewer3D
            ledOn={program.programReady && program.ledOn}
            buzzerOn={program.programReady && program.buzzerOn}
            motionDetected={motionDetected}
            // Only while Send Intruder is active — hidden before send and after flee.
            intruderVisible={intruderPhase === 'walking'}
            intruderWalking={intruderPhase === 'walking'}
            intruderRunId={intruderRunId}
            cameraMode={cameraMode}
            timeOfDay={timeOfDay}
            onEnterZone={handleEnterZone}
            onLeaveZone={handleLeaveZone}
            onWalkComplete={handleWalkComplete}
          />
          <SimulationViewportActions
            isFullscreen={isFullscreen}
            onToggleFullscreen={toggleFullscreen}
            muted={muted}
            onToggleMute={() => setMuted((v) => !v)}
          />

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
