'use client';

import { Suspense, useEffect, useRef, useState } from 'react';
import { DiyCanvas } from '@/features/diy/shared/simulation/DiyCanvas';
import { MissionCompleteButton } from '@/features/diy/shared/simulation/MissionCompleteButton';
import {
  SimulationCameraHint,
  SimulationViewportActions,
  useSimulationFullscreen,
} from '@/features/diy/shared/simulation/SimulationFullscreenControls';
import { spaceDebrisProgramReady, spaceDebrisSafeDistanceCm } from '../part-b-block-programming/blocks';
import { SpaceDebrisScene } from './SpaceDebrisScene';
import {
  DEBRIS_LABEL,
  POINTS_PER_AVOID,
  missionScore,
  ORBIT_SPEED,
  ORBIT_SPEED_MAX,
  changeOrbitSpeed,
  createState,
  satelliteIsOrbiting,
  endMission,
  isMissionPhase,
  moveSatellite,
  retryEncounter,
  stabiliseSatellite,
  startMission,
  startNewMission,
  testClearOrbit,
  testNearbyDebris,
  type SimState,
  type ViewMode,
} from './spaceDebrisRuntime';

const ORBIT_SOUND = '/sounds/space-debris-detection/orbit-strings.mp3';

function beep() {
  if (typeof window === 'undefined') return;
  try {
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.value = 740;
    osc.connect(gain);
    gain.connect(ctx.destination);
    const now = ctx.currentTime;
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.start(now);
    osc.stop(now + 0.14);
    window.setTimeout(() => void ctx.close(), 240);
  } catch {
    /* ignore */
  }
}

function ToolButton({
  label,
  hint,
  disabled,
  active,
  onClick,
  accent,
}: {
  label: string;
  hint?: string;
  disabled?: boolean;
  active?: boolean;
  onClick: () => void;
  accent?: string;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="rounded-xl px-2.5 py-2 text-left text-[11px] font-bold text-white transition disabled:cursor-not-allowed disabled:opacity-40"
      style={{
        background: active ? `${accent ?? '#38bdf8'}33` : 'rgba(255,255,255,0.04)',
        border: `1px solid ${active ? accent ?? '#38bdf8' : 'rgba(255,255,255,0.08)'}`,
      }}
    >
      {label}
      {hint ? <span className="mt-0.5 block text-[9px] font-semibold leading-snug text-slate-300">{hint}</span> : null}
    </button>
  );
}

function oledStatus(state: SimState) {
  const tracking = state.phase === 'test-nearby' || state.phase === 'encounter' || state.phase === 'impact';
  if (tracking && state.distanceCm <= state.dangerCm && !state.programReady) return 'STANDBY';
  if (state.alert) return 'DEBRIS ALERT';
  return 'SAFE';
}

export function SpaceDebrisArena({
  accent,
  onMissionComplete,
}: {
  accent: string;
  onMissionComplete?: () => void;
}) {
  const sim = useRef<SimState>(createState());
  const [view, setView] = useState<ViewMode>('orbit');
  const [frame, setFrame] = useState(0);
  const [muted, setMuted] = useState(false);
  const { containerRef, isFullscreen, toggleFullscreen } = useSimulationFullscreen();
  const orbitAudio = useRef<HTMLAudioElement | null>(null);
  const state = sim.current;
  const orbiting = satelliteIsOrbiting(state.phase);

  useEffect(() => {
    const audio = new Audio(ORBIT_SOUND);
    audio.loop = true;
    audio.preload = 'auto';
    audio.volume = 0.42;
    orbitAudio.current = audio;
    const unlock = () => {
      const el = orbitAudio.current;
      if (el && !el.muted && satelliteIsOrbiting(sim.current.phase) && el.paused) {
        void el.play().catch(() => undefined);
      }
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
      orbitAudio.current = null;
    };
  }, []);

  useEffect(() => {
    const audio = orbitAudio.current;
    if (!audio) return;
    audio.muted = muted;
    if (orbiting && !muted) {
      if (audio.paused) void audio.play().catch(() => undefined);
    } else if (!orbiting) {
      audio.pause();
    }
  }, [orbiting, muted]);

  useEffect(() => {
    const paint = window.setInterval(() => {
      sim.current.programReady = spaceDebrisProgramReady();
      sim.current.dangerCm = spaceDebrisSafeDistanceCm();
      setFrame((value) => value + 1);
    }, 120);
    const warn = window.setInterval(() => {
      if (sim.current.alert) beep();
    }, 560);
    return () => {
      window.clearInterval(paint);
      window.clearInterval(warn);
    };
  }, []);

  const status = oledStatus(state);
  const mission = isMissionPhase(state.phase);
  const canTest = !mission && state.phase !== 'results';
  const clearOrbitRunning = state.phase === 'test-clear' && !state.clearLapDone;
  const canNearby = canTest && !clearOrbitRunning;
  const canStart = state.testedClear && state.debrisPassed && !mission && state.phase !== 'results';
  const lapPercent = state.clearLapDone ? 100 : Math.min(99, Math.round((state.clearLap / (Math.PI * 2)) * 100));
  const clearHint = state.testedClear
    ? 'One full circle around Earth is complete'
    : state.phase === 'test-clear'
      ? `Measured around Earth, ${lapPercent}%`
      : 'Fly one full circle with no debris';
  const startHint = canStart
    ? 'Orbit, data collection and debris events'
    : !state.testedClear
      ? 'Complete one clear orbit around Earth first'
      : 'Pass 1 debris with Test Nearby Debris';
  const offPath = Math.hypot(state.offsetUp, state.offsetSide) > 0.04;
  const canStabilise = offPath && !state.stabilising && state.phase !== 'impact' && state.phase !== 'results';
  const firstDebrisPassed = state.avoided >= 1;
  const canEnd = (mission || firstDebrisPassed) && state.phase !== 'results';
  const canRetry = state.phase === 'impact';
  const canNew = state.phase === 'results' || firstDebrisPassed;
  const zoneRed = state.alert;
  const debrisName = state.debrisKind ? DEBRIS_LABEL[state.debrisKind] : 'None';

  const run = (action: (current: SimState) => void) => {
    action(sim.current);
    setFrame((value) => value + 1);
  };

  return (
    <div className="flex h-full min-h-0 w-full text-white">
      <aside className="flex w-[248px] shrink-0 flex-col gap-2 overflow-auto border-r border-white/10 bg-[#07101f] p-2.5">
        <p className="m-0 text-[11px] font-black uppercase tracking-wide text-sky-200">Earth-Watch</p>
        <section className="grid grid-cols-1 gap-1">
          <ToolButton label="Satellite View" hint="Follow the satellite around Earth" active={view === 'satellite'} accent={accent} onClick={() => setView('satellite')} />
          <ToolButton label="Detection System View" hint="Sensor, OLED, LED and buzzer" active={view === 'detection'} accent={accent} onClick={() => setView('detection')} />
          <ToolButton label="Orbit Overview" hint="Earth, path, satellite and debris" active={view === 'orbit'} accent={accent} onClick={() => setView('orbit')} />
        </section>
        <section className="grid grid-cols-1 gap-1">
          <ToolButton label="Test Clear Orbit" hint={clearHint} disabled={!canTest || state.clearLapDone} onClick={() => run(testClearOrbit)} accent={accent} />
          <ToolButton
            label="Test Nearby Debris"
            hint={clearOrbitRunning ? 'Clear orbit is in progress' : 'Pass 1 debris'}
            disabled={!canNearby}
            onClick={() => run(testNearbyDebris)}
            accent={accent}
          />
          <ToolButton
            label="Start Earth-Watch Mission"
            hint={startHint}
            disabled={!canStart}
            onClick={() => run(startMission)}
            accent={accent}
          />
        </section>
        <section className="grid grid-cols-2 gap-1">
          <ToolButton
            label="Slower"
            hint={`${Math.round(state.orbitSpeed / ORBIT_SPEED)}× orbit`}
            disabled={state.orbitSpeed <= ORBIT_SPEED}
            onClick={() => run((s) => changeOrbitSpeed(s, 'slower'))}
            accent={accent}
          />
          <ToolButton
            label="Faster"
            hint={`${Math.round(state.orbitSpeed / ORBIT_SPEED)}× orbit`}
            disabled={state.orbitSpeed >= ORBIT_SPEED_MAX}
            onClick={() => run((s) => changeOrbitSpeed(s, 'faster'))}
            accent={accent}
          />
          <ToolButton label="Move Up" hint="A small thrust above the path" onClick={() => run((s) => moveSatellite(s, 'up'))} accent={accent} />
          <ToolButton label="Move Down" hint="A small thrust below the path" onClick={() => run((s) => moveSatellite(s, 'down'))} accent={accent} />
          <ToolButton label="Move Left" hint="Farther from Earth" onClick={() => run((s) => moveSatellite(s, 'left'))} accent={accent} />
          <ToolButton label="Move Right" hint="Nearer to Earth. Too close breaks the satellite." onClick={() => run((s) => moveSatellite(s, 'right'))} accent={accent} />
        </section>
        <section className="grid grid-cols-1 gap-1">
          <ToolButton label="Stabilise Satellite" hint="Returns the satellite to its original orbit." disabled={!canStabilise} onClick={() => run(stabiliseSatellite)} accent={accent} />
          <ToolButton label="End Monitoring Mission" hint="Stop and show the final result" disabled={!canEnd} onClick={() => run(endMission)} accent={accent} />
          <ToolButton label="Retry Current Encounter" hint="Restart this debris event after an impact" disabled={!canRetry} onClick={() => run(retryEncounter)} accent={accent} />
          <ToolButton label="Start New Mission" hint="Clear records and monitor again" disabled={!canNew} onClick={() => run(startNewMission)} accent={accent} />
        </section>
        <p className="m-0 text-[10px] leading-snug text-slate-300">{state.message}</p>
        {!state.programReady ? (
          <p className="m-0 text-[10px] leading-snug text-amber-200">
            Finish the block program. The OLED, LED and buzzer stay off until that code is complete.
          </p>
        ) : (
          <p className="m-0 text-[10px] leading-snug text-slate-400">
            Safe distance from the block program: {state.dangerCm} cm. Farther than that stays SAFE.
          </p>
        )}
      </aside>
      <div ref={containerRef} className="relative min-h-0 flex-1 overflow-hidden">
        <DiyCanvas
          camera={{ position: [4.6, 2.45, 4.6], fov: 32, near: 0.05, far: 400 }}
          style={{ width: '100%', height: '100%', background: '#020814' }}
          onCreated={({ camera }) => camera.lookAt(0, 0.15, 0)}
        >
          <Suspense fallback={null}>
            <SpaceDebrisScene state={state} view={view} />
          </Suspense>
        </DiyCanvas>
        <SimulationViewportActions
          isFullscreen={isFullscreen}
          onToggleFullscreen={toggleFullscreen}
          muted={muted}
          onToggleMute={() => setMuted((value) => !value)}
        />
        <SimulationCameraHint />
        {state.phase === 'results' && onMissionComplete ? (
          <MissionCompleteButton onClick={onMissionComplete} />
        ) : null}
        <div
          className="pointer-events-none absolute inset-0 transition-opacity duration-150"
          style={{ background: '#fecaca', opacity: state.flash > 0 ? 0.45 : 0 }}
        />
        <div className="pointer-events-none absolute left-3 top-3 flex max-w-[280px] flex-col gap-2">
          <div
            className="rounded-lg border px-2.5 py-2 font-mono text-[11px] leading-snug"
            style={{
              borderColor: zoneRed ? '#ef4444' : '#166534',
              background: '#020617',
              color: zoneRed ? '#fecaca' : '#86efac',
            }}
          >
            <div>SPACE MONITOR</div>
            <div className="mt-1">Distance: {state.distanceCm} cm</div>
            <div className="mt-1 text-sm font-black">{status}</div>
            <div className="mt-1 text-[10px]">LED {zoneRed ? 'ON' : 'OFF'} · Buzzer {zoneRed ? 'ON' : 'OFF'}</div>
          </div>
          <div className="rounded-lg border border-white/10 bg-slate-950/85 px-2.5 py-2 text-[10px] font-semibold leading-snug text-slate-200">
            <p className="m-0">Satellite health {state.health}%</p>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/10">
              <div className="h-full rounded-full" style={{ width: `${state.health}%`, background: state.health > 50 ? '#22c55e' : '#f59e0b' }} />
            </div>
            <p className="m-0 mt-1">
              Environmental data {state.collecting ? 'collecting' : 'paused'}
            </p>
            <p className="m-0">Land temperature {state.envTemp.toFixed(1)}°C</p>
            <p className="m-0">Vegetation cover {state.envVeg.toFixed(0)}%</p>
            <p className="m-0">Fire watch {state.envFire.toFixed(0)}%</p>
            <p className="m-0 mt-1">Debris in view: {debrisName}</p>
            <p className="m-0">Detected {state.detected} · Avoided {state.avoided} · Impacts {state.impacts}</p>
            <p className="m-0 font-black">Score = {state.avoided} × {POINTS_PER_AVOID} = {missionScore(state.avoided)}</p>
          </div>
        </div>
        {state.phase === 'results' ? (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-6">
            <div className="w-full max-w-md rounded-xl border border-sky-300/50 bg-slate-950/95 px-5 py-4 text-sm leading-relaxed text-slate-100 shadow-xl">
              <p className="m-0 text-lg font-black text-sky-100">Earth-Watch Mission Completed</p>
              <p className="m-0 mt-3">Total Debris Objects Detected: {state.detected}</p>
              <p className="m-0">Debris Objects Avoided: {state.avoided}</p>
              <p className="m-0">Impact Events: {state.impacts}</p>
              <p className="m-0 mt-3 font-black">
                Total Mission Score = {state.avoided} × {POINTS_PER_AVOID} = {missionScore(state.avoided)}
              </p>
              <p className="m-0 mt-3 text-[13px] text-slate-300">
                Debris successfully avoided: {state.avoided} × {POINTS_PER_AVOID} = {missionScore(state.avoided)}
              </p>
              <p className="m-0 text-[13px] text-slate-300">Impact event: {state.impacts} × 0 = 0</p>
            </div>
          </div>
        ) : null}
        <span className="sr-only">{frame}</span>
      </div>
    </div>
  );
}
