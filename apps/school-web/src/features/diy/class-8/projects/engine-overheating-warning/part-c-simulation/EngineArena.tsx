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
import { useTempAlarmAudio } from '@/features/diy/class-6/projects/temperature-monitor/part-c-simulation/useTempAlarmAudio';
import { playSimulationToolClick } from '@/features/diy/shared/simulation/playSimulationToolClick';
import { EngineViewer3D } from './EngineViewer3D';
import {
  executeEngineProgram,
  loadEngineArenaProgram,
} from './engineProgramExecution';
import { useEngineCarAudio } from './useEngineCarAudio';
import {
  CAR_START,
  ENGINE_HEAT_RATE,
  ENGINE_TEMP_IDLE,
  ENGINE_TEMP_MAX,
  ROAD_SPACING,
  ROAD_TILE_COUNT,
  type EngineCameraMode,
  type EngineStoryStep,
  type EngineTimeOfDay,
} from './engineRuntime';

const SIMULATION_TOOLS = [
  {
    id: 'enter',
    label: 'Enter Car',
    emoji: '🚪',
    description: 'Door opens — Mrs. Kapoor gets in',
  },
  {
    id: 'start',
    label: 'Start Car',
    emoji: '🔑',
    description: 'Drive along the summer highway',
  },
  {
    id: 'stop',
    label: 'Stop Car',
    emoji: '🛑',
    description: 'Pull over safely when the warning fires',
  },
  {
    id: 'exit',
    label: 'Exit Car',
    emoji: '🚶',
    description: 'Step out after stopping',
  },
  {
    id: 'follow',
    label: 'Follow Car',
    emoji: '📷',
    description: 'Camera follows while driving',
  },
  {
    id: 'front',
    label: 'Front View',
    emoji: '🛣️',
    description: 'Highway establishing shot',
  },
] as const;

interface EngineArenaProps {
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

function TempMeter({
  temperature,
  threshold,
  overheating,
}: {
  temperature: number;
  threshold: number;
  overheating: boolean;
}) {
  const pct = Math.min(100, Math.max(0, (temperature / ENGINE_TEMP_MAX) * 100));
  const limitPct = Math.min(100, Math.max(0, (threshold / ENGINE_TEMP_MAX) * 100));

  return (
    <div
      className="rounded-xl p-3"
      style={{ background: 'rgba(15,23,42,0.55)', border: '1px solid rgba(148,163,184,0.2)' }}
    >
      <div className="mb-2 text-[11px] font-bold uppercase tracking-wide text-orange-300">
        Engine temp meter
      </div>
      <div className="relative mx-auto h-36 w-10 overflow-hidden rounded-full bg-slate-800">
        <div
          className="absolute bottom-0 left-0 right-0 transition-all duration-200"
          style={{
            height: `${pct}%`,
            background: overheating
              ? 'linear-gradient(180deg,#ef4444,#f97316)'
              : 'linear-gradient(180deg,#fbbf24,#22c55e)',
          }}
        />
        <div
          className="absolute left-0 right-0 border-t-2 border-dashed border-red-400/80"
          style={{ bottom: `${limitPct}%` }}
          title={`Limit ${threshold}°C`}
        />
      </div>
      <div className="mt-2 text-center text-lg font-black tabular-nums text-white">
        {temperature.toFixed(1)}°C
      </div>
      <div className="text-center text-[10px] text-slate-400">Limit {threshold}°C</div>
    </div>
  );
}

export function EngineArena({ accent, onMissionComplete }: EngineArenaProps) {
  const { isFullscreen, toggleFullscreen } = useSimulationFullscreen();
  const [muted, setMuted] = useState(false);
  const [storyStep, setStoryStep] = useState<EngineStoryStep>('outside');
  const [cameraMode, setCameraMode] = useState<EngineCameraMode>('front');
  const [timeOfDay, setTimeOfDay] = useState<EngineTimeOfDay>('day');
  const [activeTool, setActiveTool] = useState<string | null>(null);
  const isDay = timeOfDay === 'day';
  const [temperature, setTemperature] = useState(ENGINE_TEMP_IDLE);
  const [carZ, setCarZ] = useState(CAR_START.position[2]);
  const [missionDone, setMissionDone] = useState(false);
  const [alertHandled, setAlertHandled] = useState(false);
  const [doorOpen, setDoorOpen] = useState(false);
  const [personAnimating, setPersonAnimating] = useState(false);

  const program = useMemo(() => loadEngineArenaProgram(), []);
  const effective = useMemo(
    () => executeEngineProgram(program.loopBlocks, temperature, program.threshold),
    [program.loopBlocks, program.threshold, temperature],
  );

  const driving = storyStep === 'driving';
  useEngineCarAudio(driving, muted);
  useTempAlarmAudio(Boolean(effective.buzzerOn), muted);

  const carPosition = useMemo(
    () => [CAR_START.position[0], CAR_START.position[1], carZ] as [number, number, number],
    [carZ],
  );

  const roadEndZ = -(ROAD_TILE_COUNT - 1) * ROAD_SPACING + 4;

  /** Cool from whatever temp you had when you stopped → toward 0°C. */
  useEffect(() => {
    if (storyStep !== 'stopped' && storyStep !== 'exiting' && storyStep !== 'cooldown') return;
    const id = window.setInterval(() => {
      setTemperature((t) => Math.max(ENGINE_TEMP_IDLE, t - 1.5));
    }, 400);
    return () => window.clearInterval(id);
  }, [storyStep]);

  useEffect(() => {
    if (!driving) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      // Drive along the road; clamp at the end (no teleport back to start).
      setCarZ((z) => Math.max(roadEndZ, z - 7.5 * dt));
      setTemperature((t) => Math.min(ENGINE_TEMP_MAX, t + ENGINE_HEAT_RATE * dt));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [driving, roadEndZ]);

  const click = useCallback(
    (id: string) => {
      playSimulationToolClick(muted);
      setActiveTool(id);
      window.setTimeout(() => setActiveTool(null), 700);
    },
    [muted],
  );

  const onEnter = useCallback(() => {
    if (storyStep !== 'outside' && storyStep !== 'cooldown') return;
    if (!effective.programReady) return;
    click('enter');
    // Girl walks up first; Opel gate opens when her clip reaches for the door.
    setDoorOpen(false);
    setTemperature(ENGINE_TEMP_IDLE);
    setStoryStep('entering');
    setPersonAnimating(true);
  }, [storyStep, effective.programReady, click]);

  const onStart = useCallback(() => {
    if (storyStep !== 'ready') return;
    click('start');
    setDoorOpen(false);
    setPersonAnimating(false);
    setCameraMode('follow');
    setStoryStep('driving');
    // Engine starts cold; heat climbs automatically while driving
    setTemperature(ENGINE_TEMP_IDLE);
  }, [storyStep, click]);

  const onStop = useCallback(() => {
    if (storyStep !== 'driving') return;
    click('stop');
    // Freeze car where it is; keep camera on the car (follow). Auto-cool begins.
    setStoryStep('stopped');
    setCameraMode('follow');
    setDoorOpen(false);
    if (effective.overheating) setAlertHandled(true);
  }, [storyStep, click, effective.overheating]);

  const onExit = useCallback(() => {
    if (storyStep !== 'stopped' && storyStep !== 'ready') return;
    click('exit');
    // Open gate; girl starts seated inside and Exiting Car FBX steps out.
    setDoorOpen(true);
    setStoryStep('exiting');
    setPersonAnimating(true);
  }, [storyStep, click]);

  const selectDay = useCallback(() => {
    playSimulationToolClick(muted);
    setTimeOfDay('day');
  }, [muted]);

  const selectNight = useCallback(() => {
    playSimulationToolClick(muted);
    setTimeOfDay('night');
  }, [muted]);

  /** Open Opel gate when Mrs. Kapoor reaches for it; close as soon as she is out. */
  const onPersonProgress = useCallback(
    (t: number) => {
      if (storyStep === 'entering' && t >= 0.14) {
        setDoorOpen(true);
      }
      if (storyStep === 'exiting') {
        if (t >= 0.08 && t < 0.7) setDoorOpen(true);
        // Close the moment she has cleared the door (don't wait for clip end)
        if (t >= 0.7) setDoorOpen(false);
      }
    },
    [storyStep],
  );

  const onEnterComplete = useCallback(() => {
    setPersonAnimating(false);
    setStoryStep('ready');
    // Keep door open until she is fully seated, then close and leave it closed.
    window.setTimeout(() => setDoorOpen(false), 320);
  }, []);

  const onExitComplete = useCallback(() => {
    setPersonAnimating(false);
    setDoorOpen(false);
    setStoryStep('cooldown');
  }, []);

  const missionArmed = useRef(false);
  useEffect(() => {
    if (missionDone || missionArmed.current) return;
    if (alertHandled && storyStep === 'cooldown' && temperature <= program.threshold) {
      missionArmed.current = true;
      setMissionDone(true);
    }
  }, [alertHandled, storyStep, temperature, program.threshold, missionDone]);

  const toolHint = !effective.programReady
    ? 'Finish Part B — DHT read, OLED, IF overheating → LED + buzzer.'
    : storyStep === 'outside' || storyStep === 'cooldown'
      ? 'Enter Car — Mrs. Kapoor stands by the Opel on the highway.'
      : storyStep === 'entering'
        ? doorOpen
          ? 'Gate open — Mrs. Kapoor is getting in…'
          : 'Mrs. Kapoor walks up and opens the car gate…'
        : storyStep === 'ready'
          ? 'Start Car — begin the summer highway drive.'
          : storyStep === 'driving'
            ? effective.overheating
              ? 'Overheating! LED + buzzer ON — Stop Car now.'
              : 'Driving — temp rises automatically. Watch the meter.'
            : storyStep === 'stopped'
              ? 'Engine cooling automatically. Exit Car when ready.'
              : storyStep === 'exiting'
                ? 'Door open — stepping out of the car…'
                : missionDone
                  ? 'Mission ready — click Mission Complete to continue.'
                  : 'Cool the engine, then Enter Car again.';

  const hintPhase = useArenaAlertPhase(Boolean(toolHint));
  const alertPhase = useArenaAlertPhase(Boolean(effective.buzzerOn));

  const toolDisabled = (id: string) => {
    if (!effective.programReady && id !== 'front' && id !== 'follow') return true;
    if (id === 'enter') return storyStep !== 'outside' && storyStep !== 'cooldown';
    if (id === 'start') return storyStep !== 'ready';
    if (id === 'stop') return storyStep !== 'driving';
    if (id === 'exit') return storyStep !== 'stopped' && storyStep !== 'ready';
    if (id === 'follow') return false;
    if (id === 'front') return false;
    return false;
  };

  return (
    <div className="relative flex h-full min-h-0 w-full flex-1 overflow-hidden bg-slate-950">
      <aside
        className="flex w-[270px] shrink-0 flex-col gap-3 overflow-y-auto border-r border-white/10 p-3"
        style={{ background: 'linear-gradient(180deg,#0f172a,#111827)' }}
      >
        <div>
          <div className="text-xs font-bold uppercase tracking-wide text-orange-300">Simulation Tools</div>
          <p className="mt-1 text-[11px] leading-snug text-slate-400">
            Highway trip — enter, drive, watch the engine, stop safely.
          </p>
        </div>

        <TempMeter
          temperature={temperature}
          threshold={program.threshold}
          overheating={effective.overheating}
        />

        <div className="flex flex-col gap-2">
          <button
            type="button"
            title="Bright daytime — sun in the sky"
            onClick={selectDay}
            className="inline-flex items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-white"
            style={{
              background: isDay ? 'rgba(251,191,36,0.28)' : 'rgba(255,255,255,0.04)',
              border: `1px solid ${isDay ? 'rgba(251,191,36,0.55)' : 'rgba(255,255,255,0.1)'}`,
            }}
          >
            <Sun size={14} />
            Day
          </button>
          <button
            type="button"
            title="Dark night — moon, stars, and street lights"
            onClick={selectNight}
            className="inline-flex items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-white"
            style={{
              background: !isDay ? 'rgba(129,140,248,0.28)' : 'rgba(255,255,255,0.04)',
              border: `1px solid ${!isDay ? 'rgba(165,180,252,0.55)' : 'rgba(255,255,255,0.1)'}`,
            }}
          >
            <Moon size={14} />
            Night
          </button>
          {SIMULATION_TOOLS.map((tool) => {
            const selected =
              activeTool === tool.id ||
              (tool.id === 'follow' && cameraMode === 'follow') ||
              (tool.id === 'front' && cameraMode === 'front');
            const disabled = toolDisabled(tool.id);
            return (
              <button
                key={tool.id}
                type="button"
                disabled={disabled}
                onClick={() => {
                  if (tool.id === 'enter') onEnter();
                  else if (tool.id === 'start') onStart();
                  else if (tool.id === 'stop') onStop();
                  else if (tool.id === 'exit') onExit();
                  else if (tool.id === 'follow') {
                    click('follow');
                    setCameraMode('follow');
                  } else if (tool.id === 'front') {
                    click('front');
                    setCameraMode('front');
                  }
                }}
                className="rounded-xl px-3 py-2.5 text-left transition disabled:cursor-not-allowed disabled:opacity-40"
                style={{
                  background: selected ? `${accent}33` : 'rgba(255,255,255,0.04)',
                  border: `1px solid ${selected ? accent : 'rgba(255,255,255,0.08)'}`,
                }}
              >
                <div className="flex items-center gap-2 text-sm font-semibold text-white">
                  <span>{tool.emoji}</span>
                  <span>{tool.label}</span>
                </div>
                <div className="mt-0.5 text-[10px] leading-snug text-slate-400">{tool.description}</div>
              </button>
            );
          })}
        </div>

        <div className="mt-auto space-y-2">
          <SensorRow label="OLED" value={effective.oledLine1} />
          <SensorRow
            label="Status"
            value={effective.oledLine2}
            highlight={effective.overheating ? '#f87171' : '#4ade80'}
          />
          <SensorRow
            label="LED"
            value={effective.ledOn ? 'ON (blink)' : 'OFF'}
            highlight={effective.ledOn ? '#f87171' : undefined}
          />
          <SensorRow
            label="Buzzer"
            value={effective.buzzerOn ? 'ON' : 'OFF'}
            highlight={effective.buzzerOn ? '#fbbf24' : undefined}
          />
          <SensorRow label="Logic" value={effective.decision} />
        </div>
      </aside>

      <div className="relative min-h-0 min-w-0 flex-1">
        <EngineViewer3D
          storyStep={storyStep}
          carPosition={carPosition}
          carYaw={CAR_START.yaw}
          overheating={effective.overheating}
          ledOn={effective.ledOn}
          buzzerOn={effective.buzzerOn}
          cameraMode={cameraMode}
          timeOfDay={timeOfDay}
          doorOpen={doorOpen}
          personAnimating={personAnimating}
          onEnterComplete={onEnterComplete}
          onExitComplete={onExitComplete}
          onPersonProgress={onPersonProgress}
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
              title="Engine Alert"
              message="Engine overheating — stop safely!"
            />
            <Class6ArenaAlertToast
              phase={alertPhase}
              variant="alarm"
              title="Overheating!"
              message="LED + buzzer ON — Stop Car now"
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
                style={{ background: 'linear-gradient(135deg,#43a047,#2e7d32)' }}
              >
                Mission Complete
              </button>
            </div>
          </div>
        ) : null}

        {effective.ledOn ? (
          <div
            className="absolute left-4 top-4 h-4 w-4 animate-pulse rounded-full"
            style={{ background: '#ef4444', boxShadow: '0 0 12px #ff5252' }}
            title="Warning LED"
          />
        ) : null}
      </div>
    </div>
  );
}
