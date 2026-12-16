'use client';

import { Suspense, useEffect, useRef, useState, type PointerEvent } from 'react';
import { DiyModelsLoadingCover } from '@/features/diy/shared/DiyModelsLoadingCover';
import { DiyCanvas } from '@/features/diy/shared/simulation/DiyCanvas';
import { SceneReadySignal, useSimulationSceneGate } from '@/features/diy/shared/simulation/useSimulationSceneGate';
import { useSimulationAssetWaves } from '@/features/diy/shared/simulation/useSimulationAssetWaves';
import {
  preloadEmergencyBrakeRestAssets,
  releaseEmergencyBrakeSimulationAssets,
  warmupEmergencyBrakeSimulationAssets,
} from './preloadEmergencyBrakeAssets';
import {
  SimulationCameraHint,
  SimulationViewportActions,
  useSimulationFullscreen,
} from '@/features/diy/shared/simulation/SimulationFullscreenControls';
import { MissionCompleteButton } from '@/features/diy/shared/simulation/MissionCompleteButton';
import { playSimulationToolClick } from '@/features/diy/shared/simulation/playSimulationToolClick';
import { EmergencyBrakeScene, type BrakeCameraMode } from './EmergencyBrakeScene';
import { loadEmergencyBrakeProgram } from './emergencyBrakeProgram';
import {
  DEFAULT_DANGER_CM,
  EMPTY_SHIFT,
  EXPECTED_TIME_S,
  ON_TIME_LIMIT_S,
  PACKAGES_PER_ORDER,
  actualDeliveryTime,
  computePay,
  createRuntime,
  modePay,
  placeInFront,
  removeDebris,
  startPedestrianCrossing,
  type DriveInput,
  type PayResult,
  type Runtime,
  type ShiftStats,
} from './route';

interface EmergencyBrakeArenaProps {
  accent: string;
  onMissionComplete?: () => void;
}

function inr(value: number) {
  return `₹${Math.round(value).toLocaleString('en-IN')}`;
}

function DeliveryCalculation({
  brakes,
  drivingTime,
  result,
}: {
  brakes: number;
  drivingTime: number;
  result: PayResult;
}) {
  const brakeDelay = brakes * 3;
  return (
    <div className="space-y-1 rounded-xl border border-sky-400/30 bg-slate-950/80 px-2.5 py-2 text-[11px] font-semibold text-slate-200">
      <p className="m-0 text-[10px] font-black uppercase tracking-widest text-sky-200">Delivery calculation</p>
      <p className="m-0 flex justify-between gap-2"><span>Emergency brakes</span><span>{brakes}</span></p>
      <p className="m-0 flex justify-between gap-2"><span>Brake delay</span><span>{brakes} × 3 = {brakeDelay}s</span></p>
      <p className="m-0 flex justify-between gap-2"><span>Driving time</span><span>{drivingTime.toFixed(1)}s</span></p>
      <p className="m-0 flex justify-between gap-2"><span>Actual time</span><span>{result.actualTime.toFixed(1)}s</span></p>
      <p className="m-0 text-[10px] leading-snug text-slate-400">Driving {drivingTime.toFixed(1)}s + brake delay {brakeDelay}s</p>
      <p className="m-0 flex justify-between gap-2"><span>On-time limit</span><span>{ON_TIME_LIMIT_S}s</span></p>
      <p className="m-0 flex justify-between gap-2"><span>Late time</span><span>{result.lateTime.toFixed(1)}s</span></p>
      <p className="m-0 flex justify-between gap-2"><span>Late deduction</span><span>{result.lateTime.toFixed(1)} × ₹10 = {inr(result.deduction)}</span></p>
      <p className="m-0 flex justify-between gap-2"><span>Base payment</span><span>{inr(result.base)}</span></p>
      <p className="m-0 flex justify-between gap-2"><span>On-time bonus</span><span>{inr(result.bonus)}</span></p>
      <p className="m-0 flex justify-between gap-2 font-black text-white"><span>Final earnings</span><span>{inr(result.earnings)}</span></p>
      <p className={`m-0 text-[10px] font-bold leading-snug ${result.lostToDelay ? 'text-amber-200' : result.onTime ? 'text-emerald-200' : 'text-amber-200'}`}>
        {result.lostToDelay
          ? 'Severely Delayed — Payment Lost Due to Delay'
          : result.onTime
            ? 'On time'
            : `Late by ${result.lateTime.toFixed(1)}s`}
      </p>
    </div>
  );
}

function ToolButton({
  label,
  hint,
  onClick,
  disabled,
  active,
  hold,
}: {
  label: string;
  hint?: string;
  onClick?: () => void;
  disabled?: boolean;
  active?: boolean;
  hold?: { down: () => void; up: () => void };
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={hold ? undefined : onClick}
      onPointerDown={
        hold
          ? (event) => {
              if (disabled) return;
              event.currentTarget.setPointerCapture(event.pointerId);
              hold.down();
            }
          : undefined
      }
      onPointerUp={hold ? hold.up : undefined}
      onPointerCancel={hold ? hold.up : undefined}
      className="rounded-xl px-2.5 py-2 text-left text-[11px] font-bold disabled:cursor-not-allowed disabled:opacity-40"
      style={{
        background: active ? 'rgba(56,189,248,0.22)' : 'rgba(255,255,255,0.04)',
        border: `1px solid ${active ? 'rgba(56,189,248,0.7)' : 'rgba(255,255,255,0.12)'}`,
      }}
    >
      {label}
      {hint ? <span className="mt-0.5 block text-[9px] font-semibold text-slate-300/85">{hint}</span> : null}
    </button>
  );
}

function RoadGamePad({
  driving,
  paused,
  forward,
  reverse,
  steer,
  onForwardDown,
  onForwardUp,
  onReverseDown,
  onReverseUp,
  onLeftDown,
  onLeftUp,
  onRightDown,
  onRightUp,
  onPause,
  onResume,
}: {
  driving: boolean;
  paused: boolean;
  forward: boolean;
  reverse: boolean;
  steer: -1 | 0 | 1;
  onForwardDown: () => void;
  onForwardUp: () => void;
  onReverseDown: () => void;
  onReverseUp: () => void;
  onLeftDown: () => void;
  onLeftUp: () => void;
  onRightDown: () => void;
  onRightUp: () => void;
  onPause: () => void;
  onResume: () => void;
}) {
  const hold = (down: () => void, up: () => void) => ({
    onPointerDown: (event: PointerEvent<HTMLButtonElement>) => {
      if (!driving) return;
      event.preventDefault();
      event.currentTarget.setPointerCapture(event.pointerId);
      down();
    },
    onPointerUp: () => up(),
    onPointerCancel: () => up(),
    onContextMenu: (event: { preventDefault: () => void }) => event.preventDefault(),
  });

  return (
    <section className="rounded-xl border border-white/10 bg-white/[0.03] p-2">
      <div className="flex flex-col items-center gap-1.5">
        <button
          type="button"
          disabled={!driving}
          {...hold(onForwardDown, onForwardUp)}
          className={`w-full touch-none select-none rounded-lg border py-2 text-center text-[11px] font-black transition disabled:opacity-40 ${
            forward
              ? 'border-emerald-400 bg-emerald-500 text-white shadow-lg'
              : 'border-white/15 bg-white/10 text-white hover:bg-white/20'
          }`}
        >
          ▲ FORWARD
        </button>
        <div className="flex w-full items-center gap-1.5">
          <button
            type="button"
            disabled={!driving}
            {...hold(onLeftDown, onLeftUp)}
            className={`min-w-0 flex-1 touch-none select-none rounded-lg border py-2 text-center text-[11px] font-black transition disabled:opacity-40 ${
              steer === -1
                ? 'border-cyan-400 bg-cyan-500 text-white shadow-lg'
                : 'border-white/15 bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            ◀ LEFT
          </button>
          <button
            type="button"
            disabled={!driving && !paused}
            onClick={paused ? onResume : onPause}
            className={`min-w-0 flex-1 touch-none select-none rounded-lg border py-2 text-center text-[11px] font-black transition disabled:opacity-40 ${
              paused
                ? 'border-amber-400 bg-amber-500 text-white shadow-lg'
                : 'border-red-500/50 bg-red-950/60 text-red-200 hover:bg-red-900/60'
            }`}
          >
            {paused ? 'RESUME' : 'PAUSE'}
          </button>
          <button
            type="button"
            disabled={!driving}
            {...hold(onRightDown, onRightUp)}
            className={`min-w-0 flex-1 touch-none select-none rounded-lg border py-2 text-center text-[11px] font-black transition disabled:opacity-40 ${
              steer === 1
                ? 'border-cyan-400 bg-cyan-500 text-white shadow-lg'
                : 'border-white/15 bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            RIGHT ▶
          </button>
        </div>
        <button
          type="button"
          disabled={!driving}
          {...hold(onReverseDown, onReverseUp)}
          className={`w-full touch-none select-none rounded-lg border py-2 text-center text-[11px] font-black transition disabled:opacity-40 ${
            reverse
              ? 'border-amber-400 bg-amber-500 text-white shadow-lg'
              : 'border-amber-500/50 bg-amber-950/50 text-amber-200 hover:bg-amber-900/50'
          }`}
        >
          ▼ REVERSE
        </button>
      </div>
    </section>
  );
}

function playHorn() {
  if (typeof window === 'undefined') return;
  try {
    const ctx = new AudioContext();
    void ctx.resume();
    const gain = ctx.createGain();
    gain.connect(ctx.destination);
    const now = ctx.currentTime;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.28, now + 0.03);
    gain.gain.setValueAtTime(0.28, now + 0.38);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.5);
    gain.gain.setValueAtTime(0.0001, now + 0.62);
    gain.gain.exponentialRampToValueAtTime(0.26, now + 0.66);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.15);
    for (const freq of [320, 405]) {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.value = freq;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1800;
      osc.connect(filter);
      filter.connect(gain);
      osc.start(now);
      osc.stop(now + 1.15);
    }
    window.setTimeout(() => void ctx.close(), 1400);
  } catch {
    /* ignore */
  }
}

const CRASH_URL = '/assets/emergency-braking/car-crash.mp3';
const SCREAM_URL = '/assets/emergency-braking/man-scream.mp3';
const ENGINE_URL = '/sounds/display-parking-distance/car-engine.mp3';

function playClip(url: string, volume = 0.8) {
  if (typeof window === 'undefined') return;
  const audio = new Audio(url);
  audio.volume = volume;
  void audio.play().catch(() => undefined);
}

function playBrakeTone() {
  if (typeof window === 'undefined') return;
  try {
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.value = 620;
    osc.connect(gain);
    gain.connect(ctx.destination);
    const now = ctx.currentTime;
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.setValueAtTime(0.02, now + 0.08);
    gain.gain.setValueAtTime(0.12, now + 0.14);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
    osc.start(now);
    osc.stop(now + 0.32);
    window.setTimeout(() => void ctx.close(), 420);
  } catch {
    /* ignore */
  }
}

export function EmergencyBrakeArena({ accent, onMissionComplete }: EmergencyBrakeArenaProps) {
  const { containerRef, isFullscreen, toggleFullscreen } = useSimulationFullscreen();
  const runtime = useRef<Runtime>(createRuntime('easy', 1));
  const input = useRef<DriveInput>({ accelerate: false, reverse: false, steer: 0 });
  const seed = useRef(1);
  const mode = 'easy' as const;
  const [cameraMode, setCameraMode] = useState<BrakeCameraMode>('route');
  const [lighting, setLighting] = useState<'day' | 'night'>('day');
  const [sensorOn, setSensorOn] = useState(true);
  const { coverVisible, markSceneReady, markFirstWaveReady } = useSimulationSceneGate({
    firstWaveTimeoutMs: 12000,
  });
  useSimulationAssetWaves(
    warmupEmergencyBrakeSimulationAssets,
    preloadEmergencyBrakeRestAssets,
    true,
    releaseEmergencyBrakeSimulationAssets,
  );
  const [layoutVersion, setLayoutVersion] = useState(1);
  const [shift, setShift] = useState<ShiftStats>(EMPTY_SHIFT);
  const [note, setNote] = useState('Choose Easy or Difficult, then start the delivery.');
  const [hudTick, setHudTick] = useState(0);
  const live = runtime.current;
  const actual = actualDeliveryTime(live);
  const pay = modePay(live.mode);
  const circuitViewsOn = sensorOn && (live.phase === 'driving' || live.phase === 'paused' || live.phase === 'arrived');
  const awaitingStart = live.phase === 'ready';
  const rolling = live.phase === 'driving' && live.motors !== 'stopped';
  const deliveryPay = live.phase === 'arrived' ? computePay(live.mode, actual) : null;
  const braking =
    (live.phase === 'driving' || live.phase === 'paused') &&
    live.alert === 'brake' &&
    live.distanceCm <= DEFAULT_DANGER_CM;

  const refreshProgram = () => {
    const program = loadEmergencyBrakeProgram();
    runtime.current.programReady = program.programReady;
    runtime.current.dangerCm = DEFAULT_DANGER_CM;
  };

  useEffect(() => {
    refreshProgram();
  }, []);

  useEffect(() => {
    if (live.phase === 'ready') {
      setCameraMode('route');
      return;
    }
    if (circuitViewsOn) return;
    setCameraMode((current) => (current === 'circuit' ? 'vehicle' : current));
  }, [circuitViewsOn, live.phase, layoutVersion]);

  useEffect(() => {
    if (live.phase !== 'driving') return;
    const down = (event: KeyboardEvent) => {
      if (event.repeat) return;
      if (event.code === 'ArrowUp' || event.code === 'KeyW') {
        event.preventDefault();
        input.current.accelerate = true;
        input.current.reverse = false;
      } else if (event.code === 'ArrowDown' || event.code === 'KeyS') {
        event.preventDefault();
        input.current.reverse = true;
        input.current.accelerate = false;
      } else if (event.code === 'ArrowLeft' || event.code === 'KeyA') {
        event.preventDefault();
        input.current.steer = -1;
      } else if (event.code === 'ArrowRight' || event.code === 'KeyD') {
        event.preventDefault();
        input.current.steer = 1;
      } else if (event.code === 'Space') {
        event.preventDefault();
        input.current.accelerate = false;
        input.current.reverse = false;
      }
    };
    const up = (event: KeyboardEvent) => {
      if (event.code === 'ArrowUp' || event.code === 'KeyW') input.current.accelerate = false;
      else if (event.code === 'ArrowDown' || event.code === 'KeyS') input.current.reverse = false;
      else if ((event.code === 'ArrowLeft' || event.code === 'KeyA') && input.current.steer === -1) input.current.steer = 0;
      else if ((event.code === 'ArrowRight' || event.code === 'KeyD') && input.current.steer === 1) input.current.steer = 0;
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', releaseDrive);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', releaseDrive);
      releaseDrive();
    };
  }, [live.phase]);

  const horned = useRef(false);
  useEffect(() => {
    if (live.phase !== 'arrived') {
      horned.current = false;
      return;
    }
    if (horned.current) return;
    horned.current = true;
    playHorn();
    setNote('The truck reached the delivery point. A man walks out, then the driver walks from the truck and gives a thumbs-up.');
  }, [live.phase]);

  useEffect(() => {
    if (!braking || !sensorOn) return;
    playBrakeTone();
    const id = window.setInterval(playBrakeTone, 340);
    return () => window.clearInterval(id);
  }, [braking, sensorOn]);

  const engineRef = useRef<HTMLAudioElement | null>(null);
  useEffect(() => {
    const audio = new Audio(ENGINE_URL);
    audio.loop = true;
    audio.preload = 'auto';
    audio.volume = 0.62;
    audio.playbackRate = 0.84;
    engineRef.current = audio;
    return () => {
      audio.pause();
      audio.src = '';
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    const audio = engineRef.current;
    if (!audio) return;
    if (rolling) {
      if (audio.paused) void audio.play().catch(() => undefined);
    } else {
      audio.pause();
      audio.currentTime = 0;
    }
  }, [rolling]);

  const heardCrash = useRef(0);
  const heardScream = useRef(0);
  useEffect(() => {
    if (live.crashSeq !== heardCrash.current) {
      heardCrash.current = live.crashSeq;
      if (live.crashSeq > 0) playClip(CRASH_URL, 0.75);
    }
    if (live.screamSeq !== heardScream.current) {
      heardScream.current = live.screamSeq;
      if (live.screamSeq > 0) playClip(SCREAM_URL, 0.9);
    }
  }, [hudTick, live.crashSeq, live.screamSeq]);

  const releaseDrive = () => {
    input.current = { accelerate: false, reverse: false, steer: 0 };
  };

  const beginOrder = () => {
    seed.current += 1;
    const next = createRuntime(mode, seed.current);
    next.phase = 'driving';
    const program = loadEmergencyBrakeProgram();
    next.programReady = program.programReady;
    next.dangerCm = DEFAULT_DANGER_CM;
    next.sensorOn = sensorOn;
    if (!sensorOn) next.debrisIn = 0.8;
    runtime.current = next;
    releaseDrive();
    setCameraMode('vehicle');
    setNote('The truck is on the road. Use the game pad to drive. Remove Debris clears stones, barriers, and boxes.');
    setHudTick((tick) => tick + 1);
  };

  const collectPayment = () => {
    const current = runtime.current;
    const result = computePay(current.mode, actualDeliveryTime(current));
    setShift((prev) => ({
      deliveries: prev.deliveries + 1,
      packages: prev.packages + PACKAGES_PER_ORDER,
      safePassed: prev.safePassed + current.safePassed,
      brakes: prev.brakes + current.brakeCount,
      onTime: prev.onTime + (result.onTime ? 1 : 0),
      delayed: prev.delayed + (result.onTime ? 0 : 1),
      totalTime: prev.totalTime + result.actualTime,
      earnings: prev.earnings + result.earnings,
    }));
    setNote(
      result.lostToDelay
        ? `Severely Delayed — Payment Lost Due to Delay. ${result.actualTime.toFixed(0)}s, brakes ${current.brakeCount}.`
        : `Payment ${inr(result.earnings)} collected. ${result.onTime ? 'On time' : `Late ${result.lateTime.toFixed(0)}s`}. Next order is loaded.`,
    );
    seed.current += 1;
    const next = createRuntime(current.mode, seed.current);
    next.programReady = current.programReady;
    next.dangerCm = current.dangerCm;
    next.sensorOn = current.sensorOn;
    runtime.current = next;
    releaseDrive();
    setLayoutVersion((version) => version + 1);
    setHudTick((tick) => tick + 1);
  };

  const endShift = () => {
    releaseDrive();
    runtime.current.phase = 'shift-end';
    runtime.current.motors = 'stopped';
    setNote('Shift closed. Review the results, start a new shift, or submit the project.');
    setHudTick((tick) => tick + 1);
  };

  const newShift = () => {
    seed.current += 1;
    runtime.current = createRuntime(mode, seed.current);
    runtime.current.sensorOn = sensorOn;
    refreshProgram();
    releaseDrive();
    setShift(EMPTY_SHIFT);
    setLayoutVersion((version) => version + 1);
    setNote('New shift. Start the delivery.');
    setHudTick((tick) => tick + 1);
  };

  const oled = !sensorOn
    ? 'NO EBS'
    : live.phase === 'ready' || live.phase === 'shift-end'
      ? 'EMERGENCY BRAKING'
      : live.alert === 'brake'
        ? 'BRAKE!'
        : 'SAFE';

  return (
    <div
      ref={containerRef}
      className="flex h-full min-h-0 flex-col overflow-hidden bg-[#06080f] text-white"
      style={isFullscreen ? { width: '100vw', height: '100vh' } : undefined}
    >
      <div className="flex min-h-0 flex-1 overflow-hidden">
        <aside
          className="flex w-56 shrink-0 flex-col gap-1.5 overflow-y-auto border-r border-white/6 p-2 sm:w-60"
          style={{ background: 'rgba(0,0,0,0.45)' }}
        >
          <p className="m-0 px-1 text-[10px] font-black uppercase tracking-widest" style={{ color: accent }}>
            Simulation Tools
          </p>
          <div className="flex gap-1">
            <ToolButton
              label="Day"
              active={lighting === 'day'}
              onClick={() => {
                playSimulationToolClick();
                setLighting('day');
              }}
            />
            <ToolButton
              label="Night"
              active={lighting === 'night'}
              onClick={() => {
                playSimulationToolClick();
                setLighting('night');
              }}
            />
          </div>
          <div className="flex gap-1">
            <ToolButton
              label="WITH EBS"
              hint="Circuit stays on the truck and stops it at 20 cm"
              active={sensorOn}
              onClick={() => {
                playSimulationToolClick();
                setSensorOn(true);
                runtime.current.sensorOn = true;
              }}
            />
            <ToolButton
              label="WITHOUT EBS"
              hint="No circuit and no distance detection. The truck drives through"
              active={!sensorOn}
              onClick={() => {
                playSimulationToolClick();
                setSensorOn(false);
                runtime.current.sensorOn = false;
                runtime.current.debrisIn = 0.4;
                setCameraMode((current) => (current === 'circuit' ? (awaitingStart ? 'route' : 'vehicle') : current));
              }}
            />
          </div>
          <ToolButton
            label="Route Overview"
            active={cameraMode === 'route'}
            onClick={() => { playSimulationToolClick(); setCameraMode('route'); }}
          />
          <ToolButton
            label="Vehicle View"
            disabled={awaitingStart}
            active={cameraMode === 'vehicle'}
            onClick={() => { playSimulationToolClick(); setCameraMode('vehicle'); }}
          />
          <ToolButton
            label="Delivery Point"
            hint="The delivery point at the end of the curve road"
            active={cameraMode === 'house'}
            onClick={() => { playSimulationToolClick(); setCameraMode('house'); }}
          />
          <ToolButton
            label="Circuit View"
            hint="The whole wired board. Drag to look around it."
            disabled={!circuitViewsOn}
            active={cameraMode === 'circuit'}
            onClick={() => { playSimulationToolClick(); setCameraMode('circuit'); }}
          />
          <ToolButton
            label="Start Delivery"
            hint="Workers load the trolley and the timer starts"
            disabled={live.phase !== 'ready'}
            onClick={() => { playSimulationToolClick(); beginOrder(); }}
          />
          <RoadGamePad
            driving={live.phase === 'driving'}
            paused={live.phase === 'paused'}
            forward={input.current.accelerate}
            reverse={input.current.reverse}
            steer={input.current.steer}
            onForwardDown={() => {
              input.current.accelerate = true;
              input.current.reverse = false;
              setHudTick((tick) => tick + 1);
            }}
            onForwardUp={() => {
              input.current.accelerate = false;
              setHudTick((tick) => tick + 1);
            }}
            onReverseDown={() => {
              input.current.reverse = true;
              input.current.accelerate = false;
              setHudTick((tick) => tick + 1);
            }}
            onReverseUp={() => {
              input.current.reverse = false;
              setHudTick((tick) => tick + 1);
            }}
            onLeftDown={() => {
              input.current.steer = -1;
              setHudTick((tick) => tick + 1);
            }}
            onLeftUp={() => {
              if (input.current.steer === -1) input.current.steer = 0;
              setHudTick((tick) => tick + 1);
            }}
            onRightDown={() => {
              input.current.steer = 1;
              setHudTick((tick) => tick + 1);
            }}
            onRightUp={() => {
              if (input.current.steer === 1) input.current.steer = 0;
              setHudTick((tick) => tick + 1);
            }}
            onPause={() => {
              playSimulationToolClick();
              releaseDrive();
              runtime.current.phase = 'paused';
              setHudTick((tick) => tick + 1);
            }}
            onResume={() => {
              playSimulationToolClick();
              runtime.current.phase = 'driving';
              setHudTick((tick) => tick + 1);
            }}
          />
          <ToolButton
            label="Pedestrians crossing road"
            hint="The walker crosses from one side of the road to the other"
            disabled={live.phase !== 'driving' && live.phase !== 'paused' && live.phase !== 'ready'}
            onClick={() => { playSimulationToolClick(); startPedestrianCrossing(runtime.current); }}
          />
          <ToolButton
            label="Add Debris"
            hint="Drops a barrier in front of the truck"
            disabled={live.phase !== 'driving' && live.phase !== 'paused'}
            onClick={() => { playSimulationToolClick(); placeInFront(runtime.current, 'barrier'); setLayoutVersion((version) => version + 1); }}
          />
          <ToolButton
            label="Remove Debris"
            hint="Clears stones, barriers, boxes, and cones"
            disabled={live.phase !== 'driving' && live.phase !== 'paused'}
            onClick={() => { playSimulationToolClick(); removeDebris(runtime.current); setLayoutVersion((version) => version + 1); }}
          />
          <ToolButton
            label="Add Stone"
            hint="Drops rocks in front of the truck"
            disabled={live.phase !== 'driving' && live.phase !== 'paused'}
            onClick={() => { playSimulationToolClick(); placeInFront(runtime.current, 'rocks'); setLayoutVersion((version) => version + 1); }}
          />
          <ToolButton
            label="Add Box"
            hint="Drops a cardboard box in front of the truck"
            disabled={live.phase !== 'driving' && live.phase !== 'paused'}
            onClick={() => { playSimulationToolClick(); placeInFront(runtime.current, 'package'); setLayoutVersion((version) => version + 1); }}
          />
          <ToolButton
            label="Collect Payment and Load Next Order"
            hint="Active at the destination warehouse"
            disabled={live.phase !== 'arrived'}
            onClick={() => { playSimulationToolClick(); collectPayment(); }}
          />
          <ToolButton
            label="End Delivery Shift"
            disabled={live.phase === 'shift-end' || (live.phase === 'ready' && shift.deliveries === 0)}
            onClick={() => { playSimulationToolClick(); endShift(); }}
          />
          <ToolButton label="Start New Shift" disabled={live.phase !== 'shift-end'} onClick={() => { playSimulationToolClick(); newShift(); }} />
          <ToolButton
            label="Submit Project"
            disabled={live.phase !== 'shift-end' || !onMissionComplete}
            onClick={() => { playSimulationToolClick(); onMissionComplete?.(); }}
          />

          <div className="mt-1 rounded-xl border border-emerald-400/30 bg-slate-950/80 px-2.5 py-2">
            <p className="m-0 text-[10px] font-black tracking-wide text-emerald-200">OLED</p>
            <p className="m-0 mt-1 text-sm font-black text-white">{oled}</p>
            <p className="m-0 text-[11px] font-semibold text-slate-200">
              Distance: {sensorOn && (live.phase === 'driving' || live.phase === 'paused') ? `${live.distanceCm} cm` : '—'}
            </p>
            <p className="m-0 text-[11px] font-semibold text-slate-300">
              LED {sensorOn && braking ? 'ON' : 'OFF'} · Buzzer {sensorOn && braking ? 'ON' : 'OFF'}
            </p>
            <p className="m-0 text-[11px] font-semibold text-slate-300">Motors {live.motors.toUpperCase()}</p>
          </div>

          {deliveryPay ? (
            <DeliveryCalculation brakes={live.brakeCount} drivingTime={live.drivingTime} result={deliveryPay} />
          ) : (
            <div className="space-y-1 text-[11px] font-semibold text-slate-200">
              <p className="m-0 flex justify-between gap-2"><span>Mode</span><span>{pay.label}</span></p>
              <p className="m-0 flex justify-between gap-2"><span>Delivery time</span><span>{actual.toFixed(1)}s</span></p>
              <p className="m-0 flex justify-between gap-2"><span>Brake delay</span><span>{live.brakeCount * 3}s</span></p>
              <p className="m-0 flex justify-between gap-2"><span>Target / limit</span><span>{EXPECTED_TIME_S}s / {ON_TIME_LIMIT_S}s</span></p>
              <p className="m-0 flex justify-between gap-2"><span>Shift earnings</span><span>{inr(shift.earnings)}</span></p>
            </div>
          )}
          <p className="m-0 rounded-lg bg-slate-950/80 px-2 py-1.5 text-[10px] font-semibold text-slate-300">
            {sensorOn
              ? 'Danger distance is 20 cm. The truck stops and the buzzer sounds.'
              : 'Without EBS there is no circuit and no distance reading. Debris breaks, the bumper dents, and a person in the road is hit.'}
          </p>
          <p className="mt-auto rounded-lg border border-sky-500/30 bg-slate-900/80 px-2.5 py-2 text-[10px] leading-snug text-slate-200">
            {note} Arrow keys or WASD drive the truck. Space stops.
          </p>
        </aside>

        <div className="relative min-h-0 flex-1 overflow-hidden">
          <DiyCanvas
            shadows
            camera={{ position: [0, 3.4, 19.5], fov: 46, near: 0.1, far: 400 }}
            style={{ width: '100%', height: '100%', background: lighting === 'day' ? '#87ceeb' : '#243656' }}
          >
            <Suspense fallback={null}>
              <EmergencyBrakeScene
                runtime={runtime}
                input={input}
                cameraMode={cameraMode}
                layoutVersion={layoutVersion}
                isDay={lighting === 'day'}
                onChange={() => setHudTick((tick) => tick + 1)}
              />
              <SceneReadySignal onReady={markSceneReady} />
              <SceneReadySignal onReady={markFirstWaveReady} />
            </Suspense>
          </DiyCanvas>
          <DiyModelsLoadingCover visible={coverVisible} accent={accent} />
          <SimulationViewportActions isFullscreen={isFullscreen} onToggleFullscreen={toggleFullscreen} />
          <SimulationCameraHint />
          {live.missionReady && onMissionComplete ? (
            <MissionCompleteButton
              onClick={() => {
                playSimulationToolClick();
                onMissionComplete();
              }}
            />
          ) : null}
          {live.phase === 'shift-end' ? (
            <div className="absolute inset-0 z-20 flex items-center justify-center bg-slate-950/55 p-4">
              <div className="w-full max-w-md rounded-2xl border border-sky-400/40 bg-slate-950/95 p-4 shadow-2xl">
                <p className="m-0 text-sm font-black text-white">End-of-Shift Result</p>
                <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1.5 text-[12px] text-slate-200">
                  <div className="flex justify-between gap-2"><dt>Deliveries Completed</dt><dd className="m-0 font-bold">{shift.deliveries}</dd></div>
                  <div className="flex justify-between gap-2"><dt>Packages Delivered</dt><dd className="m-0 font-bold">{shift.packages}</dd></div>
                  <div className="flex justify-between gap-2"><dt>Obstacles Safely Passed</dt><dd className="m-0 font-bold">{shift.safePassed}</dd></div>
                  <div className="flex justify-between gap-2"><dt>Emergency Brakes</dt><dd className="m-0 font-bold">{shift.brakes}</dd></div>
                  <div className="flex justify-between gap-2"><dt>On-Time Deliveries</dt><dd className="m-0 font-bold">{shift.onTime}</dd></div>
                  <div className="flex justify-between gap-2"><dt>Delayed Deliveries</dt><dd className="m-0 font-bold">{shift.delayed}</dd></div>
                  <div className="flex justify-between gap-2"><dt>Total Delivery Time</dt><dd className="m-0 font-bold">{shift.totalTime.toFixed(0)}s</dd></div>
                  <div className="flex justify-between gap-2"><dt>Total Earnings</dt><dd className="m-0 font-bold">{inr(shift.earnings)}</dd></div>
                </dl>
              </div>
            </div>
          ) : null}
        </div>
      </div>
      <span className="sr-only">{hudTick}</span>
    </div>
  );
}
