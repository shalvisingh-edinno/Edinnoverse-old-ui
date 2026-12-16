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
import { playSimulationToolClick } from '@/features/diy/shared/simulation/playSimulationToolClick';
import { MissionCompleteButton } from '@/features/diy/shared/simulation/MissionCompleteButton';
import { FloodViewer3D } from './FloodViewer3D';
import {
  executeFloodProgram,
  loadFloodArenaProgram,
} from './floodProgramExecution';
import { usePoliceWhistleAudio } from './useOceanWaveAudio';
import {
  FLOOD_ALERT_TIMELINE,
  FLOOD_DISTANCE_MAX,
  FLOOD_DISTANCE_MIN,
  FLOOD_DISTANCE_START,
  floodEaseInOut,
  floodWarningSettleCm,
  type FloodCameraMode,
  type FloodGuardMode,
  type FloodStage,
  type FloodTimeOfDay,
} from './floodRuntime';

type HazardId = 'rain' | 'lowWave' | 'highWave';
type StageToastKind = 'warning' | 'critical' | 'safe' | null;

const SIMULATION_TOOLS = [
  {
    id: 'rain' as const,
    label: 'Heavy Rainfall',
    emoji: '🌧️',
    description: 'Toggle rain — sea level rises while raining',
  },
  {
    id: 'lowWave' as const,
    label: 'Low Wave',
    emoji: '🌊',
    description: 'Single wash — settles at the yellow warning level',
  },
  {
    id: 'highWave' as const,
    label: 'High Wave',
    emoji: '🌊',
    description: 'Sustained tide rise — builds toward critical flood',
  },
  {
    id: 'drain' as const,
    label: 'Lower Down Water Level',
    emoji: '⬇️',
    description: 'Stop rain/wave and lower the sea level',
  },
  {
    id: 'front' as const,
    label: 'Coastal Overview',
    emoji: '🗺️',
    description: 'Beach view — sea & town',
  },
  {
    id: 'sensor' as const,
    label: 'Sensor View',
    emoji: '📡',
    description: 'Close-up of the ultrasonic sensor enclosure',
  },
  {
    id: 'lifeguard' as const,
    label: 'Lifeguard View',
    emoji: '🦺',
    description: 'Close-up of the beach lifeguard & whistle',
  },
] as const;

interface FloodArenaProps {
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

function StagesProvenDots({
  seenSafe,
  seenCaution,
  seenCritical,
}: {
  seenSafe: boolean;
  seenCaution: boolean;
  seenCritical: boolean;
}) {
  const dots = [
    { on: seenSafe, color: '#4ade80', label: 'Safe' },
    { on: seenCaution, color: '#fbbf24', label: 'Warning' },
    { on: seenCritical, color: '#f87171', label: 'Critical' },
  ];
  const count = dots.filter((d) => d.on).length;
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
        Stages proven
      </span>
      <div className="flex items-center gap-1.5" title={`${count}/3 stages proven`}>
        {dots.map((d) => (
          <span
            key={d.label}
            title={d.label}
            className="inline-block h-2.5 w-2.5 rounded-full"
            style={{
              background: d.on ? d.color : 'rgba(148,163,184,0.25)',
              boxShadow: d.on ? `0 0 6px ${d.color}` : 'none',
            }}
          />
        ))}
        <span className="ml-1 text-[10px] font-bold tabular-nums text-slate-300">{count}/3</span>
      </div>
    </div>
  );
}

function LevelMeter({
  distanceCm,
  threshold,
  stage,
  seenSafe,
  seenCaution,
  seenCritical,
}: {
  distanceCm: number;
  threshold: number;
  stage: FloodStage;
  seenSafe: boolean;
  seenCaution: boolean;
  seenCritical: boolean;
}) {
  const pct = Math.min(
    100,
    Math.max(
      0,
      ((FLOOD_DISTANCE_MAX - distanceCm) / (FLOOD_DISTANCE_MAX - FLOOD_DISTANCE_MIN)) * 100,
    ),
  );
  const warnPct = Math.min(
    100,
    Math.max(0, ((FLOOD_DISTANCE_MAX - (threshold + 20)) / (FLOOD_DISTANCE_MAX - FLOOD_DISTANCE_MIN)) * 100),
  );
  const critPct = Math.min(
    100,
    Math.max(0, ((FLOOD_DISTANCE_MAX - threshold) / (FLOOD_DISTANCE_MAX - FLOOD_DISTANCE_MIN)) * 100),
  );

  return (
    <div
      className="rounded-xl p-3"
      style={{ background: 'rgba(15,23,42,0.55)', border: '1px solid rgba(148,163,184,0.2)' }}
    >
      <div className="mb-2 flex items-start justify-between gap-2">
        <div className="text-[11px] font-bold uppercase tracking-wide text-sky-300">
          Sea water level
        </div>
      </div>
      <StagesProvenDots
        seenSafe={seenSafe}
        seenCaution={seenCaution}
        seenCritical={seenCritical}
      />
      <div className="relative mx-auto mt-2 h-36 w-10 overflow-hidden rounded-full bg-slate-800">
        <div
          className="absolute bottom-0 left-0 right-0 transition-all duration-200"
          style={{
            height: `${pct}%`,
            background:
              stage === 'critical'
                ? 'linear-gradient(180deg,#ef4444,#f97316)'
                : stage === 'caution'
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
          style={{ bottom: `${critPct}%` }}
        />
      </div>
      <div className="mt-2 text-center text-lg font-black tabular-nums text-white">
        {distanceCm.toFixed(0)} cm
      </div>
      <div className="text-center text-[10px] text-slate-400">
        Ultrasonic → water (lower = higher flood)
      </div>
    </div>
  );
}

function disabledReason(
  toolId: string,
  hazard: HazardId | null,
  draining: boolean,
  programReady: boolean,
): string | null {
  if (!programReady && toolId !== 'front' && toolId !== 'sensor' && toolId !== 'lifeguard') {
    return 'Finish Part B blocks first';
  }
  if (draining && (toolId === 'rain' || toolId === 'lowWave' || toolId === 'highWave')) {
    return 'Wait — sea level is lowering';
  }
  if (!hazard) return null;
  if (toolId === hazard) return null;
  if (toolId === 'rain' || toolId === 'lowWave' || toolId === 'highWave') {
    return 'Lower the water level first';
  }
  return null;
}

export function FloodArena({ accent, onMissionComplete }: FloodArenaProps) {
  const { isFullscreen, toggleFullscreen } = useSimulationFullscreen();
  const [muted, setMuted] = useState(false);
  const [cameraMode, setCameraMode] = useState<FloodCameraMode>('front');
  const [timeOfDay, setTimeOfDay] = useState<FloodTimeOfDay>('day');
  const [activeTool, setActiveTool] = useState<string | null>(null);
  const [hazard, setHazard] = useState<HazardId | null>(null);
  const [draining, setDraining] = useState(false);
  const [distanceCm, setDistanceCm] = useState(FLOOD_DISTANCE_START);
  const [seenSafe, setSeenSafe] = useState(false);
  const [seenCaution, setSeenCaution] = useState(false);
  const [seenCritical, setSeenCritical] = useState(false);
  const [missionDone, setMissionDone] = useState(false);
  const [floodCoverage, setFloodCoverage] = useState(0);
  const [guardMode, setGuardMode] = useState<FloodGuardMode>('patrol');
  const [whistleSoundOn, setWhistleSoundOn] = useState(false);
  const [peopleFlee, setPeopleFlee] = useState(false);
  const [peopleRunHard, setPeopleRunHard] = useState(false);
  const [cameraShake, setCameraShake] = useState(0);
  const [stageToast, setStageToast] = useState<StageToastKind>(null);
  const [disableTip, setDisableTip] = useState<string | null>(null);
  const [edibotTip, setEdibotTip] = useState<string | null>(null);
  const [sirenOn, setSirenOn] = useState(false);
  const [usage, setUsage] = useState({ rain: 0, lowWave: 0, highWave: 0, drain: 0 });
  const [stormSeed] = useState(() => Math.random());
  const runStartedAt = useRef(performance.now());
  const alertReachedAt = useRef<number | null>(null);
  const alertSeqStarted = useRef(false);
  const warnedToast = useRef(false);
  const safeToastReady = useRef(false);
  const ledTipShown = useRef(false);
  const buzzerTipShown = useRef(false);
  const prevStage = useRef<FloodStage>('safe');
  const rainRate = 0.55 + stormSeed * 0.45;
  const highWaveRate = 1.4 + stormSeed * 0.9;
  const isDay = timeOfDay === 'day';
  const raining = hazard === 'rain';
  const lowWave = hazard === 'lowWave';
  const highWave = hazard === 'highWave';

  const program = useMemo(() => loadFloodArenaProgram(), []);
  const warningTarget = floodWarningSettleCm(program.threshold);
  const effective = useMemo(
    () => executeFloodProgram(program.loopBlocks, distanceCm, program.threshold),
    [program.loopBlocks, program.threshold, distanceCm],
  );

  // Police whistle: critical walk + short run-with-whistle, then stop.
  usePoliceWhistleAudio(whistleSoundOn && !sirenOn, muted);

  /** Heavy Rainfall — gradual rise through Yellow into Red. */
  useEffect(() => {
    if (hazard !== 'rain' || draining) return;
    const id = window.setInterval(() => {
      setDistanceCm((d) => Math.max(FLOOD_DISTANCE_MIN, d - rainRate));
    }, 900);
    return () => window.clearInterval(id);
  }, [hazard, draining, rainRate]);

  /** Low Wave — wash then settle at yellow warning level. */
  useEffect(() => {
    if (hazard !== 'lowWave' || draining) return;
    const id = window.setInterval(() => {
      setDistanceCm((d) => {
        if (d <= warningTarget + 0.3) {
          setHazard(null);
          return warningTarget;
        }
        return Math.max(warningTarget, d - 1.6);
      });
    }, 480);
    return () => window.clearInterval(id);
  }, [hazard, draining, warningTarget]);

  /** High Wave — sustained gradual tide into Critical. */
  useEffect(() => {
    if (hazard !== 'highWave' || draining) return;
    const id = window.setInterval(() => {
      setDistanceCm((d) => {
        const next = Math.max(FLOOD_DISTANCE_MIN, d - highWaveRate);
        if (next < program.threshold) {
          // PHASE 4 HOOK — critical alert sequence starts from LED stage watchers.
          setHazard(null);
        }
        return next;
      });
    }, 520);
    return () => window.clearInterval(id);
  }, [hazard, draining, highWaveRate, program.threshold]);

  /** Lower Down Water Level — ease sea back to Safe. */
  useEffect(() => {
    if (!draining) return;
    setHazard(null);
    setPeopleFlee(false);
    setPeopleRunHard(false);
    setSirenOn(false);
    setGuardMode('safeReturn');
    const startCover = floodCoverage;
    const startDist = distanceCm;
    const t0 = performance.now();
    const dur = 2800;
    let raf = 0;
    const tick = (now: number) => {
      const u = floodEaseInOut(Math.min(1, (now - t0) / dur));
      setFloodCoverage(startCover * (1 - u));
      setDistanceCm(startDist + (FLOOD_DISTANCE_START - startDist) * u);
      if (u < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        setDraining(false);
        setDistanceCm(FLOOD_DISTANCE_START);
        setFloodCoverage(0);
        setGuardMode('patrol');
        setWhistleSoundOn(false);
        setPeopleFlee(false);
        setPeopleRunHard(false);
        setSirenOn(false);
        setHazard(null);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // intentionally snapshot start values on drain begin
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draining]);

  useEffect(() => {
    if (!effective.programReady) return;
    if (effective.stage === 'safe') setSeenSafe(true);
    if (effective.stage === 'caution') setSeenCaution(true);
    if (effective.stage === 'critical') setSeenCritical(true);
  }, [effective.programReady, effective.stage]);

  useEffect(() => {
    if (missionDone) return;
    if (seenSafe && seenCaution && seenCritical) setMissionDone(true);
  }, [seenSafe, seenCaution, seenCritical, missionDone]);

  /** Stage toasts + Edibot call-outs (LED stage driven). */
  useEffect(() => {
    if (!effective.programReady) return;
    const stage = effective.stage;
    const prev = prevStage.current;

    if (stage === 'caution' && prev === 'safe' && !warnedToast.current) {
      warnedToast.current = true;
      safeToastReady.current = true;
      setStageToast('warning');
      // Stop and face the circuit enclosure while Yellow LED is on.
      setGuardMode('warning');
      window.setTimeout(() => setStageToast(null), 3200);
      if (!ledTipShown.current) {
        ledTipShown.current = true;
        setEdibotTip('Yellow LED — the ultrasonic reading entered the warning band.');
        window.setTimeout(() => setEdibotTip(null), 4500);
      }
    } else if (stage === 'caution' && prev !== 'caution' && prev !== 'critical') {
      setGuardMode('warning');
    }

    if (stage === 'critical' && prev !== 'critical') {
      setStageToast('critical');
      safeToastReady.current = true;
      if (!buzzerTipShown.current) {
        buzzerTipShown.current = true;
        setEdibotTip('Buzzer + red LED — distance crossed the critical threshold.');
        window.setTimeout(() => setEdibotTip(null), 4500);
      }
      if (!alertSeqStarted.current) {
        alertSeqStarted.current = true;
        alertReachedAt.current = performance.now();
        const t = FLOOD_ALERT_TIMELINE;
        // Stay put: people flee; guard raises hand + whistle (no camera shake / no sudden turn).
        setPeopleFlee(true);
        setPeopleRunHard(true);
        setGuardMode('critical');
        setWhistleSoundOn(true);
        // 2) After the hand-raise / clear beat — guard runs inland.
        window.setTimeout(() => {
          setGuardMode('evac');
        }, t.signalSeconds * 1000);
        // 3) Stop whistle sound after a short run-with-whistle beat.
        window.setTimeout(() => {
          setWhistleSoundOn(false);
        }, (t.signalSeconds + t.guardLeaveAfterClearSeconds) * 1000);
        // 4) Flood coverage + siren after empty beach pause.
        window.setTimeout(() => {
          const coverT0 = performance.now();
          const coverDur = t.floodCoverSeconds * 1000;
          setSirenOn(true);
          const step = (now: number) => {
            const u = floodEaseInOut(Math.min(1, (now - coverT0) / coverDur));
            setFloodCoverage(u);
            if (u < 1) requestAnimationFrame(step);
          };
          requestAnimationFrame(step);
        }, (t.signalSeconds + t.guardLeaveAfterClearSeconds + t.emptyBeachPauseSeconds) * 1000);
      }
      window.setTimeout(() => setStageToast(null), 3600);
    }

    if (stage === 'safe' && prev !== 'safe' && safeToastReady.current && (prev === 'caution' || prev === 'critical')) {
      setStageToast('safe');
      window.setTimeout(() => setStageToast(null), 3000);
      alertSeqStarted.current = false;
      setSirenOn(false);
      setWhistleSoundOn(false);
      if (prev === 'caution') setGuardMode('patrol');
    }

    prevStage.current = stage;
  }, [effective.programReady, effective.stage]);

  const click = useCallback(
    (id: string) => {
      playSimulationToolClick(muted);
      setActiveTool(id);
      window.setTimeout(() => setActiveTool(null), 700);
    },
    [muted],
  );

  const selectDay = useCallback(() => {
    playSimulationToolClick(muted);
    setTimeOfDay('day');
  }, [muted]);

  const selectNight = useCallback(() => {
    playSimulationToolClick(muted);
    setTimeOfDay('night');
  }, [muted]);

  const bumpUsage = useCallback((key: keyof typeof usage) => {
    setUsage((u) => ({ ...u, [key]: u[key] + 1 }));
  }, []);

  const tryHazard = useCallback(
    (id: HazardId) => {
      if (hazard && hazard !== id) {
        setDisableTip('Lower the water level first');
        window.setTimeout(() => setDisableTip(null), 2200);
        return;
      }
      if (draining) {
        setDisableTip('Wait — sea level is lowering');
        window.setTimeout(() => setDisableTip(null), 2200);
        return;
      }
      playSimulationToolClick(muted);
      if (id === 'rain') {
        setHazard((h) => {
          const next = h === 'rain' ? null : 'rain';
          if (next === 'rain') bumpUsage('rain');
          setActiveTool(next ? 'rain' : null);
          return next;
        });
        return;
      }
      bumpUsage(id);
      click(id);
      setHazard(id);
    },
    [hazard, draining, muted, bumpUsage, click],
  );

  const toolHint = !effective.programReady
    ? 'Finish Part B — READ_DISTANCE → UPDATE_LEDS → IF_CRITICAL_BUZZER.'
    : !seenSafe
      ? 'Safe stretch — green LED should be ON. Use Lower Down Water Level if water is high.'
      : !seenCaution
        ? 'Try Low Wave or Heavy Rainfall — watch the yellow LED caution stage.'
        : !seenCritical
          ? 'Keep rain or High Wave going until critical — red LED + buzzer.'
          : missionDone
            ? 'All stages proven — open the end-of-run summary to continue.'
            : 'Keep testing rain, waves, and lower the sea level along the coast.';

  const hintPhase = useArenaAlertPhase(Boolean(toolHint));
  const alertPhase = useArenaAlertPhase(Boolean(effective.buzzerOn) || stageToast === 'critical');
  const warnPhase = useArenaAlertPhase(stageToast === 'warning');
  const safePhase = useArenaAlertPhase(stageToast === 'safe');

  const alertSeconds =
    alertReachedAt.current != null
      ? Math.max(0, Math.round((alertReachedAt.current - runStartedAt.current) / 1000))
      : null;

  return (
    <div className="relative flex h-full min-h-0 w-full flex-1 overflow-hidden bg-slate-950">
      <aside
        className="flex w-[270px] shrink-0 flex-col gap-3 overflow-y-auto border-r border-white/10 p-3"
        style={{ background: 'linear-gradient(180deg,#0f172a,#111827)' }}
      >
        <div>
          <div className="text-xs font-bold uppercase tracking-wide text-sky-300">Simulation Tools</div>
          <p className="mt-1 text-[11px] leading-snug text-slate-400">
            Send a wave or rainfall — watch LEDs as the sea rises and people hurry inland.
          </p>
        </div>

        <LevelMeter
          distanceCm={distanceCm}
          threshold={program.threshold}
          stage={effective.stage}
          seenSafe={seenSafe}
          seenCaution={seenCaution}
          seenCritical={seenCritical}
        />

        <div className="flex flex-col gap-2">
          <button
            type="button"
            title="Day Watch — bright daytime"
            onClick={selectDay}
            className="inline-flex items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-white"
            style={{
              background: isDay ? 'rgba(251,191,36,0.28)' : 'rgba(255,255,255,0.04)',
              border: `1px solid ${isDay ? 'rgba(251,191,36,0.55)' : 'rgba(255,255,255,0.1)'}`,
            }}
          >
            <Sun size={14} />
            Day Watch
          </button>
          <button
            type="button"
            title="Night Watch — street lights on"
            onClick={selectNight}
            className="inline-flex items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-white"
            style={{
              background: !isDay ? 'rgba(129,140,248,0.28)' : 'rgba(255,255,255,0.04)',
              border: `1px solid ${!isDay ? 'rgba(165,180,252,0.55)' : 'rgba(255,255,255,0.1)'}`,
            }}
          >
            <Moon size={14} />
            Night Watch
          </button>

          {SIMULATION_TOOLS.map((tool) => {
            const selected =
              (tool.id === 'rain' && raining) ||
              (tool.id === 'lowWave' && lowWave) ||
              (tool.id === 'highWave' && highWave) ||
              (tool.id === 'front' && cameraMode === 'front') ||
              (tool.id === 'sensor' && cameraMode === 'sensor') ||
              (tool.id === 'lifeguard' && cameraMode === 'lifeguard') ||
              (tool.id === 'drain' && (draining || activeTool === 'drain'));
            const reason = disabledReason(tool.id, hazard, draining, effective.programReady);
            const disabled = Boolean(reason) && tool.id !== hazard;
            return (
              <button
                key={tool.id}
                type="button"
                disabled={false}
                title={disabled ? reason ?? undefined : tool.description}
                onClick={() => {
                  if (disabled && reason) {
                    setDisableTip(reason);
                    window.setTimeout(() => setDisableTip(null), 2200);
                    return;
                  }
                  if (tool.id === 'rain' || tool.id === 'lowWave' || tool.id === 'highWave') {
                    tryHazard(tool.id);
                  } else if (tool.id === 'drain') {
                    click('drain');
                    bumpUsage('drain');
                    setDraining(true);
                  } else if (tool.id === 'front') {
                    click('front');
                    setCameraMode('front');
                  } else if (tool.id === 'sensor') {
                    click('sensor');
                    setCameraMode('sensor');
                  } else if (tool.id === 'lifeguard') {
                    click('lifeguard');
                    setCameraMode('lifeguard');
                  }
                }}
                className="rounded-xl px-3 py-2.5 text-left transition"
                style={{
                  background: selected ? `${accent}33` : 'rgba(255,255,255,0.04)',
                  border: `1px solid ${selected ? accent : 'rgba(255,255,255,0.08)'}`,
                  opacity: disabled ? 0.45 : 1,
                  cursor: disabled ? 'not-allowed' : 'pointer',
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
          <SensorRow
            label="Stage"
            value={effective.oledLine2}
            highlight={
              effective.stage === 'critical'
                ? '#f87171'
                : effective.stage === 'caution'
                  ? '#fbbf24'
                  : '#4ade80'
            }
          />
          <SensorRow
            label="Green LED"
            value={effective.greenOn ? 'ON' : 'OFF'}
            highlight={effective.greenOn ? '#4ade80' : undefined}
          />
          <SensorRow
            label="Yellow LED"
            value={effective.yellowOn ? 'ON' : 'OFF'}
            highlight={effective.yellowOn ? '#fbbf24' : undefined}
          />
          <SensorRow
            label="Red LED"
            value={effective.redOn ? 'ON (blink)' : 'OFF'}
            highlight={effective.redOn ? '#f87171' : undefined}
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
        <FloodViewer3D
          distanceCm={distanceCm}
          greenOn={effective.greenOn}
          yellowOn={effective.yellowOn}
          redOn={effective.redOn}
          buzzerOn={effective.buzzerOn}
          cameraMode={cameraMode}
          timeOfDay={timeOfDay}
          raining={raining}
          lowWave={lowWave}
          highWave={highWave}
          floodCoverage={floodCoverage}
          peopleFlee={peopleFlee}
          peopleRunHard={peopleRunHard}
          guardMode={guardMode}
          cameraShake={cameraShake}
          sirenOn={sirenOn}
          muted={muted}
          stormSeed={stormSeed}
          missionBurst={missionDone}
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

        {stageToast === 'warning' || warnPhase === 'toast' ? (
          <Class6ArenaAlertToast
            phase="toast"
            variant="dry"
            title="Warning!"
            message="Yellow LED — sea level entering the caution band"
          />
        ) : null}
        {effective.buzzerOn || stageToast === 'critical' ? (
          <>
            <Class6ArenaAlertSidebar
              phase={alertPhase}
              variant="alarm"
              title="Flood Alert"
              message="Critical level — warn residents now!"
            />
            <Class6ArenaAlertToast
              phase={alertPhase}
              variant="alarm"
              title="Critical!"
              message="Red LED + buzzer — stretch reporting itself"
            />
          </>
        ) : null}
        {stageToast === 'safe' || safePhase === 'toast' ? (
          <Class6ArenaAlertToast
            phase="toast"
            variant="dry"
            title="Recovered"
            message="Sea level back to Safe — green LED on"
          />
        ) : null}

        {disableTip ? (
          <div className="pointer-events-none absolute left-1/2 top-16 z-30 -translate-x-1/2 rounded-lg bg-slate-900/90 px-3 py-2 text-xs font-semibold text-amber-200 shadow-lg ring-1 ring-amber-400/40">
            {disableTip}
          </div>
        ) : null}

        {edibotTip ? (
          <div className="pointer-events-none absolute bottom-16 left-3 z-30 max-w-xs rounded-xl border border-sky-400/40 bg-slate-950/90 px-3 py-2 shadow-lg">
            <div className="text-[10px] font-black uppercase tracking-wide text-sky-300">Edibot</div>
            <p className="m-0 mt-0.5 text-xs leading-snug text-slate-100">{edibotTip}</p>
          </div>
        ) : null}

        {missionDone && onMissionComplete ? (
          <MissionCompleteButton onClick={() => onMissionComplete()} />
        ) : null}
      </div>
    </div>
  );
}
