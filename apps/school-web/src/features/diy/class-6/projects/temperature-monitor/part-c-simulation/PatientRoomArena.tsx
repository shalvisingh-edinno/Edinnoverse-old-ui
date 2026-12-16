'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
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
  executeTempProgram,
  loadTempArenaProgram,
} from './tempProgramExecution';
import { PatientRoomViewer3D, type HospitalCameraMode } from './PatientRoomViewer3D';
import { playSimulationToolClick } from '@/features/diy/shared/simulation/playSimulationToolClick';
import { preloadHospitalInteriorAssets } from './preloadHospitalSimulationAssets';
import { useTempAlarmAudio } from './useTempAlarmAudio';

const SIMULATION_TOOLS = [
  {
    id: 'heat',
    label: 'Heat Up Room',
    emoji: '☀️',
    description: 'Simulate afternoon sun raising ward temperature',
  },
  {
    id: 'cold',
    label: 'Cool Down Room',
    emoji: '❄️',
    description: 'Cool the ward back to a safe temperature',
  },
  {
    id: 'view-inside',
    label: 'Hospital Inside View',
    emoji: '🏥',
    description: 'Look inside the ward — beds, nurses, and staff',
  },
] as const;

interface PatientRoomArenaProps {
  accent: string;
  onMissionComplete?: () => void;
}

function SensorRow({ label, value, highlight }: { label: string; value: string; highlight?: string }) {
  return (
    <div
      className="flex items-center justify-between rounded-lg px-3 py-2"
      style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)' }}
    >
      <span className="text-[11px] font-semibold text-slate-400">{label}</span>
      <span className="text-xs font-bold tabular-nums" style={{ color: highlight ?? '#fff' }}>
        {value}
      </span>
    </div>
  );
}

function playHeatRiseSound(muted: boolean) {
  if (muted || typeof window === 'undefined') return;
  try {
    const ctx = new (window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(220, ctx.currentTime);
    osc.frequency.linearRampToValueAtTime(320, ctx.currentTime + 0.4);
    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.45);
    setTimeout(() => ctx.close(), 600);
  } catch {
    /* optional */
  }
}

function playCoolSound(muted: boolean) {
  if (muted || typeof window === 'undefined') return;
  try {
    const ctx = new (window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(420, ctx.currentTime);
    osc.frequency.linearRampToValueAtTime(280, ctx.currentTime + 0.35);
    gain.gain.setValueAtTime(0.1, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.4);
    setTimeout(() => ctx.close(), 550);
  } catch {
    /* optional */
  }
}

export function PatientRoomArena({ accent, onMissionComplete }: PatientRoomArenaProps) {
  const { loopBlocks, threshold } = useMemo(() => loadTempArenaProgram(), []);
  const [temperature, setTemperature] = useState(24);
  const [muted, setMuted] = useState(false);
  const [activeTool, setActiveTool] = useState<string | null>(null);
  const [alarmSeen, setAlarmSeen] = useState(false);
  const [cameraMode, setCameraMode] = useState<HospitalCameraMode>('exterior');
  const { containerRef, isFullscreen, toggleFullscreen } = useSimulationFullscreen();

  const program = useMemo(
    () => executeTempProgram(loopBlocks, temperature, threshold),
    [loopBlocks, temperature, threshold],
  );

  const alarmActive = program.programReady && program.buzzerOn;
  useTempAlarmAudio(alarmActive, muted);

  useEffect(() => {
    if (alarmActive) setAlarmSeen(true);
  }, [alarmActive]);

  const resetExperiment = useCallback(() => {
    setTemperature(24);
    setActiveTool(null);
    setAlarmSeen(false);
    setCameraMode('exterior');
  }, []);

  const heatUpRoom = useCallback(() => {
    if (!program.programReady || temperature >= 34) return;
    playHeatRiseSound(muted);
    setActiveTool('heat');
    setTemperature((t) => Math.min(34, Math.round((t + 1.5) * 10) / 10));
    setTimeout(() => setActiveTool(null), 1200);
  }, [program.programReady, muted, temperature]);

  const coolDownRoom = useCallback(() => {
    if (!program.programReady || temperature <= 22) return;
    playCoolSound(muted);
    setActiveTool('cold');
    setTemperature((t) => Math.max(22, Math.round((t - 1.5) * 10) / 10));
    setTimeout(() => setActiveTool(null), 1200);
  }, [program.programReady, muted, temperature]);

  const toggleInsideView = useCallback(() => {
    setCameraMode((mode) => {
      const next = mode === 'interior' ? 'exterior' : 'interior';
      if (next === 'interior') preloadHospitalInteriorAssets();
      return next;
    });
  }, []);

  const heatFactor = Math.min(1, Math.max(0, (temperature - 22) / 12));
  const safe = temperature <= threshold;
  const alarmTriggered = alarmActive;
  const tempColor = safe ? '#38bdf8' : '#f87171';
  const buzzerColor = program.buzzerOn ? '#fbbf24' : '#94a3b8';
  const insideActive = cameraMode === 'interior';

  const toolHint = !program.programReady
    ? 'Complete Part B to unlock temperature controls.'
    : insideActive
      ? 'Inside the ward — tap Hospital Inside View again for the exterior front.'
      : alarmTriggered
        ? 'Buzzer ON — nurse alerted! Cool Down Room to restore safe temperature.'
        : temperature >= 34
          ? 'Room at maximum heat. Cool Down Room to test recovery.'
          : temperature <= 22
            ? 'Room cooled. Heat Up Room to simulate afternoon sun on Ward 3.'
            : 'Heat Up Room to raise temperature past the safe limit and trigger the buzzer.';

  const hintPhase = useArenaAlertPhase(Boolean(toolHint));
  const alarmPhase = useArenaAlertPhase(alarmTriggered);
  const missionUnlocked = alarmSeen && program.programReady;
  const hintActiveTool = insideActive
    ? 'view-inside'
    : activeTool;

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
          {SIMULATION_TOOLS.map((tool) => {
            const disabled =
              tool.id === 'view-inside'
                ? false
                : !program.programReady ||
                  (tool.id === 'heat' && temperature >= 34) ||
                  (tool.id === 'cold' && temperature <= 22);
            const isActive =
              tool.id === 'view-inside' ? insideActive : activeTool === tool.id;

            const onClick =
              tool.id === 'heat'
                ? heatUpRoom
                : tool.id === 'cold'
                  ? coolDownRoom
                  : toggleInsideView;

            return (
              <button
                key={tool.id}
                type="button"
                title={tool.description}
                disabled={disabled}
                onClick={() => {
                  playSimulationToolClick(muted);
                  onClick();
                }}
                className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-bold transition disabled:opacity-50"
                style={{
                  background: isActive
                    ? tool.id === 'heat'
                      ? 'rgba(234,179,8,0.25)'
                      : tool.id === 'cold'
                        ? 'rgba(56,189,248,0.25)'
                        : 'rgba(20,184,166,0.25)'
                    : 'rgba(255,255,255,0.04)',
                  border: `1px solid ${
                    isActive
                      ? tool.id === 'heat'
                        ? '#facc15'
                        : tool.id === 'cold'
                          ? '#38bdf8'
                          : '#2dd4bf'
                      : 'rgba(255,255,255,0.08)'
                  }`,
                  color: '#fff',
                }}
              >
                <span>{tool.emoji}</span>
                <span>
                  {tool.id === 'view-inside' && insideActive ? 'Exterior View' : tool.label}
                </span>
              </button>
            );
          })}
          {activeTool === 'heat' && (
            <p className="m-0 rounded-lg bg-amber-950/50 px-2 py-1.5 text-[10px] font-semibold text-amber-200">
              Afternoon sun heating the ward…
            </p>
          )}
          {activeTool === 'cold' && (
            <p className="m-0 rounded-lg bg-sky-950/50 px-2 py-1.5 text-[10px] font-semibold text-sky-200">
              Cooling system lowering temperature…
            </p>
          )}
          {insideActive && (
            <p className="m-0 rounded-lg bg-teal-950/50 px-2 py-1.5 text-[10px] font-semibold text-teal-200">
              Inside ward camera — beds & nurses.
            </p>
          )}

          <SensorRow label="DHT11 D2" value={`${temperature.toFixed(1)}°C`} highlight={tempColor} />
          <SensorRow
            label="Safe Limit"
            value={`${threshold}°C`}
            highlight={safe ? '#34d399' : '#f87171'}
          />
          <SensorRow
            label="LED D7"
            value={program.ledOn ? 'ON — red alert!' : 'OFF — safe'}
            highlight={program.ledOn ? '#ff1744' : '#94a3b8'}
          />
          <SensorRow
            label="Buzzer D8"
            value={program.buzzerOn ? 'ON — alert!' : 'OFF — safe'}
            highlight={buzzerColor}
          />
          <SensorRow
            label="Logic"
            value={program.programReady ? `IF temp > ${threshold}°C` : 'Awaiting program'}
            highlight={program.programReady ? accent : '#fbbf24'}
          />
          <SensorRow
            label="Ward Status"
            value={alarmTriggered ? 'Nurse alerted' : safe ? 'Normal range' : 'Heating up'}
            highlight={alarmTriggered ? '#f87171' : safe ? '#34d399' : '#fbbf24'}
          />
          {program.programReady && (
            <div className="rounded-lg border border-teal-500/25 bg-teal-950/30 px-2 py-2">
              <p className="m-0 mb-1 text-[9px] font-bold uppercase text-teal-500">LCD</p>
              <p className="m-0 text-[10px] text-teal-200/80">{program.lcdLine1}</p>
              <p className="m-0 font-mono text-lg font-black text-emerald-300">{program.lcdLine2}</p>
            </div>
          )}

          <Class6ArenaAlertSidebar
            phase={alarmPhase}
            variant="alarm"
            title="High Temperature Alert"
            message="Red LED + buzzer ON — cool the ward to restore safe temperature."
          />
          <Class6ArenaInstructionSidebar phase={hintPhase} hint={toolHint} activeTool={hintActiveTool} />

          <button
            type="button"
            onClick={resetExperiment}
            className="mt-auto rounded-lg border border-white/20 bg-white/8 px-2.5 py-2 text-[11px] font-bold text-slate-200 transition disabled:opacity-50"
          >
            ↺ Reset experiment
          </button>
        </aside>

        <div
          className={`relative min-h-[280px] min-w-0 flex-1 transition-colors duration-500 ${
            alarmTriggered ? 'bg-[#2a0a0a]' : 'bg-[#0f172a]'
          }`}
        >
          <SimulationCameraHint />
          <Class6ArenaInstructionToast phase={hintPhase} hint={toolHint} activeTool={hintActiveTool} />
          <Class6ArenaAlertToast
            phase={alarmPhase}
            variant="alarm"
            title="High Temperature Alert"
            message="Red LED + buzzer ON — cool the ward to restore safe temperature."
          />

          <PatientRoomViewer3D
            buzzerOn={program.buzzerOn}
            ledOn={program.ledOn}
            temperature={temperature}
            heatFactor={heatFactor}
            cameraMode={cameraMode}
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

      {!program.programReady && (
        <div className="shrink-0 border-t border-amber-500/30 bg-amber-950/40 px-4 py-2 text-center text-xs text-amber-200">
          Complete Part B: READ_TEMP → LCD_SHOW_TEMP → LCD_SHOW_HUMID → IF_HOT → BUZZER_ON → ELSE → BUZZER_OFF → END_IF → DELAY_2000
        </div>
      )}
    </div>
  );
}
