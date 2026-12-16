'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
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
import { useTempAlarmAudio } from '@/features/diy/class-6/projects/temperature-monitor/part-c-simulation/useTempAlarmAudio';
import { playSimulationToolClick } from '@/features/diy/shared/simulation/playSimulationToolClick';
import { MissionCompleteButton } from '@/features/diy/shared/simulation/MissionCompleteButton';
import { DrainViewer3D } from './DrainViewer3D';
import {
  executeDrainProgram,
  loadDrainArenaProgram,
} from './drainProgramExecution';
import {
  DRAIN_DISTANCE_MAX,
  DRAIN_DISTANCE_MIN,
  DRAIN_DISTANCE_START,
  type DrainCameraMode,
  type DrainTimeOfDay,
} from './drainRuntime';

const SIMULATION_TOOLS = [
  {
    id: 'rain',
    label: 'Heavy Rain',
    emoji: '🌧️',
    description: 'Monsoon rain — rain sensor wet + nala water rises',
  },
  {
    id: 'clear',
    label: 'Clear Drain',
    emoji: '🧹',
    description: 'Stop rain & lower water (maintenance clears debris)',
  },
  {
    id: 'drain',
    label: 'Sensor Close-Up',
    emoji: '📡',
    description: 'Ultrasonic over the nala + Arduino buzzer box',
  },
  {
    id: 'front',
    label: 'Street View',
    emoji: '🏘️',
    description: 'Society road, shops, and roadside drainage channel',
  },
] as const;

interface DrainArenaProps {
  accent: string;
  onMissionComplete?: () => void;
}

function SensorRow({
  label,
  value,
  highlight,
}: {
  label: string;
  value: string;
  highlight?: string;
}) {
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

function LevelMeter({
  distanceCm,
  threshold,
  stage,
}: {
  distanceCm: number;
  threshold: number;
  stage: string;
}) {
  const pct = Math.min(
    100,
    Math.max(
      0,
      ((DRAIN_DISTANCE_MAX - distanceCm) / (DRAIN_DISTANCE_MAX - DRAIN_DISTANCE_MIN)) * 100,
    ),
  );
  const critPct = Math.min(
    100,
    Math.max(0, ((DRAIN_DISTANCE_MAX - threshold) / (DRAIN_DISTANCE_MAX - DRAIN_DISTANCE_MIN)) * 100),
  );

  return (
    <div
      className="rounded-xl p-3"
      style={{ background: 'rgba(15,23,42,0.55)', border: '1px solid rgba(148,163,184,0.2)' }}
    >
      <div className="mb-2 text-[11px] font-bold uppercase tracking-wide text-sky-300">
        Nala water level
      </div>
      <div className="relative h-3 overflow-hidden rounded-full bg-slate-800">
        <div
          className="absolute inset-y-0 left-0 rounded-full"
          style={{
            width: `${pct}%`,
            background:
              stage === 'alert'
                ? 'linear-gradient(90deg,#f87171,#ef4444)'
                : stage === 'rising'
                  ? 'linear-gradient(90deg,#fbbf24,#f59e0b)'
                  : 'linear-gradient(90deg,#34d399,#10b981)',
          }}
        />
        <div
          className="absolute top-0 h-full w-0.5 bg-white/70"
          style={{ left: `${critPct}%` }}
          title="Alert limit"
        />
      </div>
      <div className="mt-2 text-center text-lg font-black tabular-nums text-white">
        {distanceCm.toFixed(0)} cm
      </div>
      <div className="text-center text-[10px] text-slate-400">
        Ultrasonic → water (lower = fuller nala)
      </div>
    </div>
  );
}

export function DrainArena({ accent, onMissionComplete }: DrainArenaProps) {
  const { isFullscreen, toggleFullscreen } = useSimulationFullscreen();
  const [muted, setMuted] = useState(false);
  const [cameraMode, setCameraMode] = useState<DrainCameraMode>('front');
  const [timeOfDay, setTimeOfDay] = useState<DrainTimeOfDay>('day');
  const [activeTool, setActiveTool] = useState<string | null>(null);
  const [raining, setRaining] = useState(false);
  const [distanceCm, setDistanceCm] = useState(DRAIN_DISTANCE_START);
  const [seenSafe, setSeenSafe] = useState(false);
  const [seenAlert, setSeenAlert] = useState(false);
  const [seenClear, setSeenClear] = useState(false);
  const [missionDone, setMissionDone] = useState(false);
  const isDay = timeOfDay === 'day';

  const program = useMemo(() => loadDrainArenaProgram(), []);
  const effective = useMemo(
    () => executeDrainProgram(program.loopBlocks, distanceCm, program.threshold, raining),
    [program.loopBlocks, program.threshold, distanceCm, raining],
  );

  useTempAlarmAudio(Boolean(effective.buzzerOn), muted);

  useEffect(() => {
    if (!effective.programReady) return;
    if (!effective.buzzerOn && !raining) setSeenSafe(true);
    if (effective.buzzerOn) setSeenAlert(true);
    if (seenAlert && !raining && distanceCm > program.threshold + 10) setSeenClear(true);
  }, [
    effective.programReady,
    effective.buzzerOn,
    raining,
    seenAlert,
    distanceCm,
    program.threshold,
  ]);

  useEffect(() => {
    if (missionDone || !effective.programReady) return;
    if (seenSafe && seenAlert && seenClear) setMissionDone(true);
  }, [missionDone, effective.programReady, seenSafe, seenAlert, seenClear]);

  useEffect(() => {
    if (!raining) return;
    // Noticeable monsoon rise while Heavy Rain is on
    const id = window.setInterval(() => {
      setDistanceCm((d) => Math.max(DRAIN_DISTANCE_MIN, d - 1.15));
    }, 420);
    return () => window.clearInterval(id);
  }, [raining]);

  const flashTool = useCallback((id: string) => {
    setActiveTool(id);
    window.setTimeout(() => setActiveTool(null), 900);
  }, []);

  const onTool = useCallback(
    (id: string) => {
      playSimulationToolClick(muted);
      if (id === 'rain') {
        setRaining((v) => {
          const next = !v;
          if (next) {
            // Instant bump so the level rise is obvious on click
            setDistanceCm((d) => Math.max(DRAIN_DISTANCE_MIN, d - 6));
          }
          return next;
        });
        flashTool('rain');
        return;
      }
      if (id === 'clear') {
        setRaining(false);
        setDistanceCm(DRAIN_DISTANCE_MAX);
        flashTool('clear');
        return;
      }
      if (id === 'drain') {
        setCameraMode('drain');
        flashTool('drain');
        return;
      }
      if (id === 'front') {
        setCameraMode('front');
        flashTool('front');
      }
    },
    [muted, flashTool],
  );

  const toolHint = !effective.programReady
    ? 'Finish the Part B program (rain + distance → buzzer) so the drain can warn Mr. Verma.'
    : missionDone
      ? 'Alert proven and drain cleared — click Mission Complete.'
      : raining
        ? 'Heavy rain is wetting the sensor and filling the nala — watch for the buzzer.'
        : effective.buzzerOn
          ? 'Drain alert! Clear the drain before the road floods.'
          : 'Toggle Heavy Rain to fill the nala, then Clear Drain after the buzzer warns.';

  const hintPhase = useArenaAlertPhase(Boolean(toolHint));
  const alertPhase = useArenaAlertPhase(Boolean(effective.buzzerOn));

  return (
    <div className="relative flex h-full min-h-0 w-full overflow-hidden rounded-2xl bg-slate-950 text-white">
      <aside
        className="flex w-[270px] shrink-0 flex-col gap-3 overflow-y-auto border-r border-white/10 p-3"
        style={{ background: 'rgba(2,6,23,0.92)' }}
      >
        <div className="text-[11px] font-bold uppercase tracking-wide text-sky-300">
          Simulation Tools
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTimeOfDay('day')}
            className="flex flex-1 items-center justify-center gap-1 rounded-lg px-2 py-2 text-xs font-semibold"
            style={{
              background: isDay ? 'rgba(251,191,36,0.28)' : 'rgba(255,255,255,0.04)',
              border: `1px solid ${isDay ? 'rgba(251,191,36,0.55)' : 'rgba(255,255,255,0.1)'}`,
            }}
          >
            <Sun className="h-3.5 w-3.5" /> Day
          </button>
          <button
            type="button"
            onClick={() => setTimeOfDay('night')}
            className="flex flex-1 items-center justify-center gap-1 rounded-lg px-2 py-2 text-xs font-semibold"
            style={{
              background: !isDay ? 'rgba(129,140,248,0.28)' : 'rgba(255,255,255,0.04)',
              border: `1px solid ${!isDay ? 'rgba(165,180,252,0.55)' : 'rgba(255,255,255,0.1)'}`,
            }}
          >
            <Moon className="h-3.5 w-3.5" /> Night
          </button>
        </div>

        <div className="flex flex-col gap-2">
          {SIMULATION_TOOLS.map((tool) => {
            const on =
              (tool.id === 'rain' && raining) ||
              (tool.id === 'drain' && cameraMode === 'drain') ||
              (tool.id === 'front' && cameraMode === 'front') ||
              activeTool === tool.id;
            return (
              <button
                key={tool.id}
                type="button"
                onClick={() => onTool(tool.id)}
                className="rounded-xl px-3 py-2.5 text-left transition"
                style={{
                  background: on ? `${accent}33` : 'rgba(255,255,255,0.04)',
                  border: `1px solid ${on ? accent : 'rgba(255,255,255,0.08)'}`,
                }}
              >
                <div className="text-sm font-bold">
                  {tool.emoji} {tool.label}
                </div>
                <div className="mt-0.5 text-[10px] leading-snug text-slate-400">
                  {tool.description}
                </div>
              </button>
            );
          })}
        </div>

        <LevelMeter
          distanceCm={distanceCm}
          threshold={effective.threshold}
          stage={effective.stage}
        />

        <div className="flex flex-col gap-1.5">
          <SensorRow label="Rain" value={effective.rainValue < 500 ? 'WET' : 'DRY'} highlight={effective.rainValue < 500 ? '#38bdf8' : '#94a3b8'} />
          <SensorRow label="Ultrasonic" value={effective.line1} highlight="#86efac" />
          <SensorRow
            label="Status"
            value={effective.line2 || '—'}
            highlight={
              effective.buzzerOn ? '#f87171' : effective.stage === 'rising' ? '#fbbf24' : '#94a3b8'
            }
          />
          <SensorRow
            label="Buzzer"
            value={effective.buzzerOn ? 'ON' : 'OFF'}
            highlight={effective.buzzerOn ? '#f87171' : undefined}
          />
        </div>

        {missionDone ? (
          <button
            type="button"
            onClick={() => onMissionComplete?.()}
            className="mt-auto rounded-xl px-3 py-3 text-sm font-bold text-slate-950"
            style={{ background: accent }}
          >
            Mission Complete
          </button>
        ) : null}
      </aside>

      <div className="relative min-h-0 min-w-0 flex-1">
        <DrainViewer3D
          distanceCm={distanceCm}
          buzzerOn={effective.buzzerOn}
          cameraMode={cameraMode}
          timeOfDay={timeOfDay}
          raining={raining}
          muted={muted}
        />
        <SimulationViewportActions
          muted={muted}
          onToggleMute={() => setMuted((m) => !m)}
          isFullscreen={isFullscreen}
          onToggleFullscreen={toggleFullscreen}
        />
        <SimulationCameraHint />
        <Class6ArenaInstructionSidebar phase={hintPhase} hint={toolHint} activeTool={activeTool} />
        <Class6ArenaInstructionToast phase={hintPhase} hint={toolHint} activeTool={activeTool} />
        {missionDone && onMissionComplete ? (
          <MissionCompleteButton onClick={() => onMissionComplete()} />
        ) : null}
        {effective.buzzerOn ? (
          <>
            <Class6ArenaAlertSidebar
              phase={alertPhase}
              variant="alarm"
              title="Drain Overflow Alert"
              message="Rain + rising nala — warn Mr. Verma's team now!"
            />
            <Class6ArenaAlertToast
              phase={alertPhase}
              variant="alarm"
              title="Drain Overflow Alert"
              message="Rain + rising nala — warn Mr. Verma's team now!"
            />
          </>
        ) : null}
      </div>
    </div>
  );
}
