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
import { TankViewer3D } from './TankViewer3D';
import {
  executeTankProgram,
  loadTankArenaProgram,
} from './tankProgramExecution';
import {
  TANK_DISTANCE_MAX,
  TANK_DISTANCE_MIN,
  TANK_DISTANCE_START,
  type TankCameraMode,
  type TankTimeOfDay,
} from './tankRuntime';

const SIMULATION_TOOLS = [
  {
    id: 'rain',
    label: 'Heavy Rain',
    emoji: '🌧️',
    description: 'Rain fills the roof tank — watch the level rise',
  },
  {
    id: 'drain',
    label: 'Drain Tank',
    emoji: '⬇️',
    description: 'Stop rain and empty the tank',
  },
  {
    id: 'tank',
    label: 'Tank Close-Up',
    emoji: '🛢️',
    description: 'See the roof tank, sensor & OLED',
  },
  {
    id: 'front',
    label: 'Courtyard View',
    emoji: '🏫',
    description: 'School street — road center, houses L/R, roof tank',
  },
] as const;

interface TankArenaProps {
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
  warningLevel,
  fullLevel,
}: {
  distanceCm: number;
  warningLevel: number;
  fullLevel: number;
}) {
  const pct = Math.min(
    100,
    Math.max(
      0,
      ((TANK_DISTANCE_MAX - distanceCm) / (TANK_DISTANCE_MAX - TANK_DISTANCE_MIN)) * 100,
    ),
  );
  const warnPct = Math.min(
    100,
    Math.max(
      0,
      ((TANK_DISTANCE_MAX - warningLevel) / (TANK_DISTANCE_MAX - TANK_DISTANCE_MIN)) * 100,
    ),
  );
  const fullPct = Math.min(
    100,
    Math.max(
      0,
      ((TANK_DISTANCE_MAX - fullLevel) / (TANK_DISTANCE_MAX - TANK_DISTANCE_MIN)) * 100,
    ),
  );
  const stage =
    distanceCm <= fullLevel ? 'full' : distanceCm <= warningLevel ? 'warn' : 'ok';

  return (
    <div
      className="rounded-xl p-3"
      style={{ background: 'rgba(15,23,42,0.55)', border: '1px solid rgba(148,163,184,0.2)' }}
    >
      <div className="mb-2 text-[11px] font-bold uppercase tracking-wide text-emerald-300">
        Roof tank level
      </div>
      <div className="relative mx-auto h-36 w-10 overflow-hidden rounded-full bg-slate-800">
        <div
          className="absolute bottom-0 left-0 right-0 transition-all duration-200"
          style={{
            height: `${pct}%`,
            background:
              stage === 'full'
                ? 'linear-gradient(180deg,#ef4444,#f97316)'
                : stage === 'warn'
                  ? 'linear-gradient(180deg,#fbbf24,#f59e0b)'
                  : 'linear-gradient(180deg,#38bdf8,#22c55e)',
          }}
        />
        <div
          className="absolute left-0 right-0 border-t-2 border-dashed border-yellow-400/70"
          style={{ bottom: `${warnPct}%` }}
        />
        <div
          className="absolute left-0 right-0 border-t-2 border-dashed border-red-400/80"
          style={{ bottom: `${fullPct}%` }}
        />
      </div>
      <div className="mt-2 text-center text-lg font-black tabular-nums text-white">
        {distanceCm.toFixed(0)} cm
      </div>
      <div className="text-center text-[10px] text-slate-400">
        Ultrasonic → water (lower = fuller)
      </div>
    </div>
  );
}

export function TankArena({ accent, onMissionComplete }: TankArenaProps) {
  const { isFullscreen, toggleFullscreen } = useSimulationFullscreen();
  const [muted, setMuted] = useState(false);
  const [cameraMode, setCameraMode] = useState<TankCameraMode>('front');
  const [timeOfDay, setTimeOfDay] = useState<TankTimeOfDay>('day');
  const [activeTool, setActiveTool] = useState<string | null>(null);
  const [raining, setRaining] = useState(false);
  const [distanceCm, setDistanceCm] = useState(TANK_DISTANCE_START);
  const [seenOk, setSeenOk] = useState(false);
  const [seenWarn, setSeenWarn] = useState(false);
  const [seenFull, setSeenFull] = useState(false);
  const [missionDone, setMissionDone] = useState(false);
  const isDay = timeOfDay === 'day';

  const program = useMemo(() => loadTankArenaProgram(), []);
  const effective = useMemo(
    () => executeTankProgram(program.loopBlocks, distanceCm, program.threshold),
    [program.loopBlocks, program.threshold, distanceCm],
  );

  useTempAlarmAudio(Boolean(effective.buzzerOn), muted);

  useEffect(() => {
    if (!effective.programReady) return;
    if (!effective.ledOn && !effective.buzzerOn) setSeenOk(true);
    if (effective.ledOn) setSeenWarn(true);
    if (effective.buzzerOn) setSeenFull(true);
  }, [effective.programReady, effective.ledOn, effective.buzzerOn]);

  useEffect(() => {
    if (missionDone || !effective.programReady) return;
    if (seenOk && seenWarn && seenFull) setMissionDone(true);
  }, [missionDone, effective.programReady, seenOk, seenWarn, seenFull]);

  useEffect(() => {
    if (!raining) return;
    // Slightly faster fill on Heavy Rain (~1 min from start to full).
    const id = window.setInterval(() => {
      setDistanceCm((d) => Math.max(TANK_DISTANCE_MIN, d - 0.55));
    }, 480);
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
        setRaining((v) => !v);
        flashTool('rain');
        return;
      }
      if (id === 'drain') {
        setRaining(false);
        setDistanceCm(TANK_DISTANCE_MAX);
        flashTool('drain');
        return;
      }
      if (id === 'tank') {
        setCameraMode('tank');
        flashTool('tank');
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
    ? 'Finish the Part B block program so the OLED, LED, and buzzer can run.'
    : missionDone
      ? 'All stages proven — click Mission Complete to continue.'
      : raining
        ? 'Heavy rain is filling the roof tank — watch the OLED as the level rises.'
        : distanceCm <= effective.fullLevel
          ? 'FULL LEVEL — buzzer is beeping and the LED is off. Drain the tank.'
          : distanceCm <= effective.warningLevel
            ? 'WARNING LEVEL — LED is on and the buzzer is off.'
            : 'Toggle Heavy Rain to fill the tank slowly, or Drain Tank to empty it.';

  const hintPhase = useArenaAlertPhase(Boolean(toolHint));
  const alertPhase = useArenaAlertPhase(Boolean(effective.buzzerOn));

  return (
    <div className="relative flex h-full min-h-0 w-full overflow-hidden rounded-2xl bg-slate-950 text-white">
      <aside
        className="flex w-[270px] shrink-0 flex-col gap-3 overflow-y-auto border-r border-white/10 p-3"
        style={{ background: 'rgba(2,6,23,0.92)' }}
      >
        <div className="text-[11px] font-bold uppercase tracking-wide text-emerald-300">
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
              (tool.id === 'tank' && cameraMode === 'tank') ||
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
          warningLevel={effective.warningLevel}
          fullLevel={effective.fullLevel}
        />

        <div className="flex flex-col gap-1.5">
          <SensorRow label="OLED" value={effective.oledLine1} highlight="#86efac" />
          <SensorRow
            label="Status"
            value={effective.oledLine2 || '—'}
            highlight={
              effective.buzzerOn ? '#f87171' : effective.ledOn ? '#fbbf24' : '#94a3b8'
            }
          />
          <SensorRow
            label="LED"
            value={effective.ledOn ? 'ON' : 'OFF'}
            highlight={effective.ledOn ? '#fbbf24' : undefined}
          />
          <SensorRow
            label="Buzzer"
            value={effective.buzzerOn ? 'ON' : 'OFF'}
            highlight={effective.buzzerOn ? '#f87171' : undefined}
          />
        </div>
      </aside>

      <div className="relative min-h-0 min-w-0 flex-1">
        <TankViewer3D
          distanceCm={distanceCm}
          ledOn={effective.ledOn}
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
        {effective.buzzerOn ? (
          <>
            <Class6ArenaAlertSidebar
              phase={alertPhase}
              variant="alarm"
              title="Tank Full Alert"
              message="FULL LEVEL — buzzer beeping, LED off"
            />
            <Class6ArenaAlertToast
              phase={alertPhase}
              variant="alarm"
              title="Full!"
              message="Buzzer beeping — LED stays off"
            />
          </>
        ) : null}

        {missionDone && onMissionComplete ? (
          <div className="pointer-events-none absolute inset-0 z-20">
            <div className="pointer-events-auto absolute bottom-3 right-3">
              <button
                type="button"
                onClick={onMissionComplete}
                className="rounded-xl px-4 py-2 text-xs font-black text-white shadow-lg sm:text-sm"
                style={{ background: 'linear-gradient(135deg,#059669,#047857)' }}
              >
                Mission Complete
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
