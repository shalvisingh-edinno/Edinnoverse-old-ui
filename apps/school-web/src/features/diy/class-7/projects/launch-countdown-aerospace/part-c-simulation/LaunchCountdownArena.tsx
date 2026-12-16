'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useDiyLabNav } from '@/context/DiyLabNavContext';
import {
  SimulationCameraHint,
  SimulationFullscreenButton,
  useSimulationFullscreen,
} from '@/features/diy/shared/simulation/SimulationFullscreenControls';
import { LaunchControlCanvas } from './LaunchControlEnvironment';
import { LaunchControlHud } from './LaunchControlHud';
import { SimulationFinale } from './SimulationFinale';
import type { CameraPresetId, LaunchPhase, LightingMode } from './launchCountdownTypes';

const SIM_TICK_MS = 900;
const SERVO_STEP_MS = 15;

interface LaunchCountdownArenaProps {
  onComplete?: () => void;
}

function delay(ms: number) {
  return new Promise<void>((resolve) => window.setTimeout(resolve, ms));
}

function playTone(freq: number, durationMs: number, enabled: boolean) {
  if (!enabled || typeof window === 'undefined') return;
  try {
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.value = freq;
    osc.connect(gain);
    gain.connect(ctx.destination);
    gain.gain.setValueAtTime(0.07, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + durationMs / 1000);
    osc.start();
    osc.stop(ctx.currentTime + durationMs / 1000);
  } catch {
    // ignore audio errors
  }
}

function playTick(enabled: boolean) {
  playTone(880, 80, enabled);
}

function playLaunchBlast(enabled: boolean) {
  if (!enabled) return;
  playTone(220, 200, true);
  window.setTimeout(() => playTone(160, 280, true), 120);
  window.setTimeout(() => playTone(110, 400, true), 280);
}

export function LaunchCountdownArena({ onComplete }: LaunchCountdownArenaProps) {
  const { onBack } = useDiyLabNav();
  const flowGen = useRef(0);
  const { containerRef, isFullscreen, toggleFullscreen } = useSimulationFullscreen();

  const [phase, setPhase] = useState<LaunchPhase>('idle');
  const [countdown, setCountdown] = useState<number | null>(null);
  const [ledOn, setLedOn] = useState(false);
  const [buzzerActive, setBuzzerActive] = useState(false);
  const [servoAngle, setServoAngle] = useState(0);
  const [padLift, setPadLift] = useState(0);
  const [padFiring, setPadFiring] = useState(false);
  const [running, setRunning] = useState(false);
  const [missionReady, setMissionReady] = useState(false);
  const [statusLine, setStatusLine] = useState('Ready — press Launch Rocket');
  const [cameraPreset, setCameraPreset] = useState<CameraPresetId>('room');
  const [lighting, setLighting] = useState<LightingMode>('lab');
  const [showFinale, setShowFinale] = useState(false);

  const resetLab = useCallback(() => {
    flowGen.current += 1;
    setPhase('idle');
    setCountdown(null);
    setLedOn(false);
    setBuzzerActive(false);
    setServoAngle(0);
    setPadLift(0);
    setPadFiring(false);
    setRunning(false);
    setMissionReady(false);
    setStatusLine('Ready — press Launch Rocket');
    setCameraPreset('room');
    setLighting('lab');
    setShowFinale(false);
  }, []);

  /**
   * Launch Rocket — countdown 9→0, then rocket animates and climbs into the sky.
   * Available in Part C even if Part B is incomplete (visual launch demo).
   */
  const launchRocket = useCallback(async () => {
    if (running) return;
    const flow = ++flowGen.current;

    setRunning(true);
    setMissionReady(false);
    setLedOn(false);
    setBuzzerActive(false);
    setServoAngle(0);
    setPadLift(0);
    setPadFiring(false);
    // Stay in daytime lab lighting — do not switch to night.
    setLighting('lab');
    setPhase('counting');
    // Camera on the wall 7‑segment countdown for the whole T‑minus.
    setCameraPreset('countdown');
    setStatusLine('Launch Rocket — watch the 7‑segment countdown');

    for (let n = 9; n >= 0; n--) {
      if (flow !== flowGen.current) return;
      setCountdown(n);
      setCameraPreset('countdown');
      setStatusLine(n > 0 ? `T-minus ${n}` : 'T-0 — ignition!');
      playTick(true);
      await delay(n > 0 ? SIM_TICK_MS : 500);
    }

    if (flow !== flowGen.current) return;
    setLedOn(true);
    setBuzzerActive(true);
    playLaunchBlast(true);
    await delay(280);

    if (flow !== flowGen.current) return;
    setPhase('launch');
    // Cut to rocket / pad — ignition hold with smoke + fire before leaving the pad.
    setCameraPreset('pad');
    setPadFiring(true);
    setPadLift(0);
    setStatusLine('Ignition — engines lighting, smoke on the pad');
    await delay(1400);

    if (flow !== flowGen.current) return;
    setStatusLine('Liftoff — rocket clearing the tower');

    // Smooth push off the pad
    for (let angle = 0; angle <= 90; angle++) {
      if (flow !== flowGen.current) return;
      setServoAngle(angle);
      const t = angle / 90;
      setPadLift(t * t * (3 - 2 * t) * 0.85);
      await delay(SERVO_STEP_MS);
    }

    // Keep climbing into the sky (no mid-air hang)
    if (flow !== flowGen.current) return;
    setStatusLine('Rocket climbing — leaving the launch complex');
    for (let step = 0; step <= 140; step++) {
      if (flow !== flowGen.current) return;
      const t = step / 140;
      // Ease-in acceleration so it accelerates away instead of freezing
      const accel = t * t;
      setPadLift(0.85 + accel * 16.5);
      await delay(22);
    }

    if (flow !== flowGen.current) return;
    setBuzzerActive(false);
    setPadFiring(false);
    setPhase('complete');
    setMissionReady(true);
    setRunning(false);
    setStatusLine('Launch complete — rocket is airborne');
  }, [running]);

  useEffect(
    () => () => {
      flowGen.current += 1;
    },
    [],
  );

  return (
    <div className="diy-simulation-shell relative flex h-full min-h-0 flex-1 flex-col overflow-hidden">
      {!showFinale ? (
      <div
        ref={containerRef}
        className="relative min-h-0 flex-1 overflow-hidden"
        style={isFullscreen ? { width: '100vw', height: '100vh', background: '#05060d' } : undefined}
      >
        <SimulationFullscreenButton isFullscreen={isFullscreen} onToggle={toggleFullscreen} />
        {isFullscreen && <SimulationCameraHint className="absolute top-12 right-3 z-30" />}

        <LaunchControlHud
          isFullscreen={isFullscreen}
          cameraPreset={cameraPreset}
          onCameraPreset={setCameraPreset}
          lighting={lighting}
          onLighting={setLighting}
          onLaunchRocket={() => void launchRocket()}
          onReset={resetLab}
          running={running}
          countdown={countdown}
          phase={phase}
          statusLine={statusLine}
          center={
            <>
              <LaunchControlCanvas
                countdown={countdown}
                ledOn={ledOn}
                buzzerActive={buzzerActive}
                servoAngle={servoAngle}
                padLift={padLift}
                padFiring={padFiring}
                phase={phase}
                lighting={lighting}
                cameraPreset={cameraPreset}
              />
              {phase === 'launch' && (
                <div
                  className={`pointer-events-none absolute inset-x-0 z-10 flex justify-center px-3 ${isFullscreen ? 'top-14' : 'top-4'}`}
                >
                  <div
                    className="max-w-md rounded-xl border-2 px-5 py-4 text-center shadow-2xl backdrop-blur-md"
                    style={{
                      borderColor: '#f97316',
                      background: 'color-mix(in srgb, #431407 92%, transparent)',
                    }}
                  >
                    <p className="m-0 text-base font-black" style={{ color: '#fdba74' }}>
                      🚀 LAUNCH!
                    </p>
                    <p className="m-0 mt-1 text-xs font-semibold" style={{ color: '#fed7aa' }}>
                      Shared zero — LED · Buzzer · Rocket climbing
                    </p>
                  </div>
                </div>
              )}
              {/* Class 6 style — green Mission Complete on the 3D viewport */}
              {missionReady && !showFinale && (
                <div className="pointer-events-none absolute inset-0 z-20">
                  <div
                    className={`pointer-events-auto absolute right-3 ${isFullscreen ? 'bottom-24' : 'bottom-3'}`}
                  >
                    <button
                      type="button"
                      onClick={() => setShowFinale(true)}
                      className="rounded-xl px-4 py-2 text-xs font-black text-white shadow-lg sm:text-sm"
                      style={{ background: 'linear-gradient(135deg,#43a047,#2e7d32)' }}
                    >
                      Mission Complete
                    </button>
                  </div>
                </div>
              )}
            </>
          }
        />

        {isFullscreen && (
          <div
            className="absolute bottom-0 left-0 right-0 z-20 flex flex-wrap items-center gap-2 px-4 py-4"
            style={{
              background: 'linear-gradient(to top, rgba(5,6,13,0.97), rgba(5,6,13,0.0))',
              backdropFilter: 'blur(4px)',
            }}
          >
            <button
              type="button"
              onClick={() => void launchRocket()}
              disabled={running}
              className="flex flex-1 items-center justify-center rounded-xl px-4 py-3 text-sm font-bold text-white disabled:opacity-50"
              style={{ background: 'var(--color-primary)' }}
            >
              {running ? '⏳ Countdown…' : '🚀 Launch Rocket'}
            </button>
            <button
              type="button"
              onClick={toggleFullscreen}
              className="rounded-xl px-4 py-3 text-sm font-semibold text-white"
              style={{ background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.15)' }}
            >
              ✕ Exit
            </button>
          </div>
        )}
      </div>
      ) : null}

      <SimulationFinale
        visible={showFinale}
        onFinish={() => {
          setShowFinale(false);
          onComplete?.();
          onBack?.();
        }}
      />
    </div>
  );
}
