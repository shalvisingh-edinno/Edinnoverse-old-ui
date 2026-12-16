'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useDiyLabNav } from '@/context/DiyLabNavContext';
import {
  SimulationCameraHint,
  SimulationFullscreenButton,
  useSimulationFullscreen,
} from '@/features/diy/shared/simulation/SimulationFullscreenControls';
import { evaluateReading, getActiveThreshold, isProgramReady } from './alcoholFlow';
import { AmbulanceBayCanvas } from './AmbulanceBayEnvironment';
import { AmbulanceBayHud } from './AmbulanceBayHud';
import { SimulationFinale } from './SimulationFinale';
import type { CameraPresetId, CoordinatorMood, DeparturePhase, DriverState, LightingMode } from './ambulanceBayTypes';
import {
  ALERT_READING,
  AMBULANCE_CAB_ENTRY,
  AMBULANCE_DOOR_STAND,
  BREATH_STAND,
  DRIVER_WAITING,
  SAFE_READING,
} from './ambulanceBayTypes';

const DRIVER_WAIT_X = DRIVER_WAITING[0];
const DRIVER_WAIT_Z = DRIVER_WAITING[1];

const DRIVER_ID = 'driver-main';
const BREATH_STAND_X = BREATH_STAND[0];
const BREATH_STAND_Z = BREATH_STAND[1];
const CLEARED_HOLD_MS = 4000;
const WALK_TO_STATION_MS = 3200;
const WALK_TO_AMBULANCE_MS = 3800;
const OPEN_DOOR_MS = 700;
const STEP_TO_CAB_MS = 900;
const SEATED_MS = 1100;
/** Brief pause after headlights/engine, then roll out. */
const ENGINE_START_MS = 550;
const DEPARTURE_MS = 5500;
const CLEARED_SEQUENCE_MS =
  CLEARED_HOLD_MS +
  WALK_TO_AMBULANCE_MS +
  OPEN_DOOR_MS +
  STEP_TO_CAB_MS +
  SEATED_MS +
  ENGINE_START_MS +
  DEPARTURE_MS;
const RETURN_TO_WAIT_MS = 2800;

function createWaitingDriver(): DriverState {
  return {
    id: DRIVER_ID,
    x: DRIVER_WAITING[0],
    z: DRIVER_WAITING[1],
    label: 'Waiting for dispatch',
    status: 'waiting',
  };
}

interface AmbulanceBayArenaProps {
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
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + durationMs / 1000);
    osc.start();
    osc.stop(ctx.currentTime + durationMs / 1000);
  } catch {
    // ignore
  }
}

function playClearChime(enabled: boolean) {
  if (!enabled) return;
  playTone(660, 120, true);
  window.setTimeout(() => playTone(880, 160, true), 130);
}

function playAlertBuzz(enabled: boolean) {
  if (!enabled) return;
  playTone(220, 140, true);
  window.setTimeout(() => playTone(160, 220, true), 160);
  window.setTimeout(() => playTone(140, 180, true), 400);
}

function playDoorThud(enabled: boolean) {
  if (!enabled) return;
  playTone(140, 70, true);
  window.setTimeout(() => playTone(90, 90, true), 60);
}

/** Starter grind + idle rumble — like a vehicle ignition. */
function playEngineStart(enabled: boolean) {
  if (!enabled || typeof window === 'undefined') return;
  try {
    const ctx = new AudioContext();
    const now = ctx.currentTime;

    // Starter crank
    const starter = ctx.createOscillator();
    const starterGain = ctx.createGain();
    starter.type = 'sawtooth';
    starter.frequency.setValueAtTime(95, now);
    starter.frequency.linearRampToValueAtTime(55, now + 0.45);
    starterGain.gain.setValueAtTime(0.11, now);
    starterGain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
    starter.connect(starterGain);
    starterGain.connect(ctx.destination);
    starter.start(now);
    starter.stop(now + 0.5);

    // Engine catch / idle rumble
    const rumble = ctx.createOscillator();
    const rumbleGain = ctx.createGain();
    rumble.type = 'triangle';
    rumble.frequency.setValueAtTime(48, now + 0.4);
    rumble.frequency.linearRampToValueAtTime(62, now + 0.7);
    rumble.frequency.linearRampToValueAtTime(52, now + 1.6);
    rumbleGain.gain.setValueAtTime(0.001, now + 0.4);
    rumbleGain.gain.exponentialRampToValueAtTime(0.12, now + 0.55);
    rumbleGain.gain.exponentialRampToValueAtTime(0.06, now + 1.0);
    rumbleGain.gain.exponentialRampToValueAtTime(0.001, now + 2.0);
    rumble.connect(rumbleGain);
    rumbleGain.connect(ctx.destination);
    rumble.start(now + 0.4);
    rumble.stop(now + 2.05);

    // Soft ignition click
    playTone(320, 40, true);
  } catch {
    // ignore
  }
}

export function AmbulanceBayArena({ onComplete }: AmbulanceBayArenaProps) {
  const { onBack } = useDiyLabNav();
  const resetTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sequenceTimers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const scenarioLock = useRef(false);
  const pendingReading = useRef(SAFE_READING);
  const activeDriverIdRef = useRef<string | null>(null);
  const flowGeneration = useRef(0);

  const [statusLine, setStatusLine] = useState('Ready for breath check');
  const [statusSub, setStatusSub] = useState('');
  const [sensorReading, setSensorReading] = useState(0);
  const [threshold, setThreshold] = useState(300);
  const [ledOn, setLedOn] = useState(false);
  const [buzzerActive, setBuzzerActive] = useState(false);
  const [testLocked, setTestLocked] = useState(false);
  const [testedSafe, setTestedSafe] = useState(false);
  const [testedAlert, setTestedAlert] = useState(false);
  const [attemptCount, setAttemptCount] = useState(0);
  const [coordinatorMood, setCoordinatorMood] = useState<CoordinatorMood>('idle');
  const [cameraPreset, setCameraPreset] = useState<CameraPresetId>('bay');
  const [lighting, setLighting] = useState<LightingMode>('night');
  const [soundOn, setSoundOn] = useState(true);
  const [scenarioRunning, setScenarioRunning] = useState(false);
  const [drivers, setDrivers] = useState<DriverState[]>(() => [createWaitingDriver()]);
  const [showFinale, setShowFinale] = useState(false);
  const [ambulanceDeparting, setAmbulanceDeparting] = useState(false);
  const [departurePhase, setDeparturePhase] = useState<DeparturePhase>('none');
  const [driverInCab, setDriverInCab] = useState(false);
  const [scenarioStep, setScenarioStep] = useState(-1);
  const [scenarioMode, setScenarioMode] = useState<'sober' | 'impaired' | null>(null);
  const driversRef = useRef(drivers);
  driversRef.current = drivers;
  const { containerRef, isFullscreen, toggleFullscreen } = useSimulationFullscreen();

  const driverBusy = drivers.some((v) => v.status !== 'waiting');
  const driverAtStation = drivers.some((d) => d.status === 'at-station');
  const programReady = isProgramReady();

  useEffect(() => {
    setThreshold(getActiveThreshold(300));
  }, []);

  const clearResetTimer = useCallback(() => {
    if (resetTimer.current) {
      clearTimeout(resetTimer.current);
      resetTimer.current = null;
    }
  }, []);

  const clearSequenceTimers = useCallback(() => {
    sequenceTimers.current.forEach((id) => clearTimeout(id));
    sequenceTimers.current = [];
  }, []);

  const scheduleSequence = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms) as unknown as ReturnType<typeof setTimeout>;
    sequenceTimers.current.push(id);
    return id;
  }, []);

  const prepareScenarioRun = useCallback(() => {
    clearResetTimer();
    clearSequenceTimers();
    flowGeneration.current += 1;
    activeDriverIdRef.current = null;

    setLedOn(false);
    setBuzzerActive(false);
    setTestLocked(false);
    setCoordinatorMood('idle');
    setSensorReading(0);
    setStatusLine('Scenario starting…');
    setStatusSub('');
    setAmbulanceDeparting(false);
    setDeparturePhase('none');
    setDriverInCab(false);
    setDrivers([createWaitingDriver()]);
    setCameraPreset('bay');
    setScenarioStep(-1);
    setScenarioMode(null);
  }, [clearResetTimer, clearSequenceTimers]);

  const resetCheckpoint = useCallback(() => {
    prepareScenarioRun();
    scenarioLock.current = false;
    pendingReading.current = SAFE_READING;

    setScenarioRunning(false);
    setStatusLine('Ready for breath check');
    setStatusSub('');
    setTestedSafe(false);
    setTestedAlert(false);
    setAttemptCount(0);
    setLighting('dawn');
    setSoundOn(true);
    setShowFinale(false);
    setScenarioStep(-1);
    setScenarioMode(null);

    setThreshold(getActiveThreshold(300));
  }, [prepareScenarioRun]);

  const completeDriverDenied = useCallback(() => {
    setDrivers([
      {
        ...createWaitingDriver(),
        label: 'Keys withheld — waiting',
      },
    ]);
    setLedOn(false);
    setBuzzerActive(false);
    setTestLocked(false);
    setCoordinatorMood('idle');
    setSensorReading(0);
    setStatusLine('Driver returned — keys withheld');
    setStatusSub('Alcohol detected — keys withheld');
    setCameraPreset('bay');
    setScenarioStep(6);
    activeDriverIdRef.current = null;
  }, []);

  const runDeniedSequence = useCallback(
    (driverId: string) => {
      setCameraPreset('bay');
      setScenarioStep(3);
      scheduleSequence(() => {
        setScenarioStep(4);
        setBuzzerActive(false);
        setDrivers((prev) =>
          prev.map((d) =>
            d.id === driverId
              ? {
                  ...d,
                  x: DRIVER_WAIT_X,
                  z: DRIVER_WAIT_Z,
                  status: 'returning',
                  label: 'Keys withheld — returning…',
                }
              : d,
          ),
        );
      }, 1400);
      scheduleSequence(() => {
        setScenarioStep(5);
        completeDriverDenied();
      }, 1400 + RETURN_TO_WAIT_MS);
    },
    [completeDriverDenied, scheduleSequence],
  );

  const completeDriverCleared = useCallback(() => {
    setDrivers([createWaitingDriver()]);
    setLedOn(false);
    setBuzzerActive(false);
    setTestLocked(false);
    setCoordinatorMood('idle');
    setSensorReading(0);
    setStatusLine('Ready for breath check');
    setStatusSub('');
    setCameraPreset('bay');
    setAmbulanceDeparting(false);
    setDeparturePhase('none');
    setDriverInCab(false);
    setScenarioStep(6);
    activeDriverIdRef.current = null;
  }, []);

  const runClearedSequence = useCallback(
    (driverId: string) => {
      setCameraPreset('station');
      setScenarioStep(2);
      setStatusLine('✓ DRIVER CLEARED');
      setStatusSub('No alcohol detected — safe to dispatch');
      setDrivers((prev) =>
        prev.map((d) =>
          d.id === driverId
            ? { ...d, status: 'at-station', label: '✓ Cleared — not drunk' }
            : d,
        ),
      );

      scheduleSequence(() => {
        setScenarioStep(3);
        setCameraPreset('bay');
        setDeparturePhase('walking');
        setStatusLine('Driver cleared — walking to ambulance…');
        setStatusSub('Breath check passed');
        setDrivers((prev) =>
          prev.map((d) =>
            d.id === driverId
              ? {
                  ...d,
                  x: AMBULANCE_DOOR_STAND[0],
                  z: AMBULANCE_DOOR_STAND[1],
                  status: 'walking-to-ambulance',
                  label: 'Heading to ambulance…',
                }
              : d,
          ),
        );
      }, CLEARED_HOLD_MS);

      const tAtVan = CLEARED_HOLD_MS + WALK_TO_AMBULANCE_MS;
      scheduleSequence(() => {
        setScenarioStep(4);
        setDeparturePhase('open-door');
        playDoorThud(soundOn);
        setStatusLine('Driver at the ambulance — cab door opening…');
        setStatusSub('Cleared driver can board');
        setDrivers((prev) =>
          prev.map((d) =>
            d.id === driverId
              ? {
                  ...d,
                  x: AMBULANCE_DOOR_STAND[0],
                  z: AMBULANCE_DOOR_STAND[1],
                  status: 'walking-to-ambulance',
                  label: 'Door opening…',
                }
              : d,
          ),
        );
      }, tAtVan);

      const tBoard = tAtVan + OPEN_DOOR_MS;
      scheduleSequence(() => {
        setDeparturePhase('boarding');
        setStatusLine('Driver stepping into the open cab…');
        setStatusSub('Door stays open until seated');
        setDrivers((prev) =>
          prev.map((d) =>
            d.id === driverId
              ? {
                  ...d,
                  x: AMBULANCE_CAB_ENTRY[0],
                  z: AMBULANCE_CAB_ENTRY[1],
                  status: 'boarding',
                  label: 'Boarding…',
                }
              : d,
          ),
        );
      }, tBoard);

      const tSeated = tBoard + STEP_TO_CAB_MS;
      scheduleSequence(() => {
        setDeparturePhase('close-door');
        setDriverInCab(true);
        playDoorThud(soundOn);
        setStatusLine('Driver seated — doors closed');
        setStatusSub('Ready to start');
        setDrivers((prev) =>
          prev.map((d) =>
            d.id === driverId
              ? {
                  ...d,
                  status: 'in-ambulance',
                  label: 'Seated in cab',
                  hidden: true,
                }
              : d,
          ),
        );
      }, tSeated);

      const tStart = tSeated + SEATED_MS;
      scheduleSequence(() => {
        setDeparturePhase('starting');
        setStatusLine('Headlights ON — starting engine…');
        setStatusSub('Ambulance ready to depart');
        playEngineStart(soundOn);
      }, tStart);

      // Leave almost immediately after headlights / ignition.
      const tDrive = tStart + ENGINE_START_MS;
      scheduleSequence(() => {
        setScenarioStep(5);
        setDeparturePhase('driving');
        setAmbulanceDeparting(true);
        setStatusLine('Ambulance departing — emergency call!');
        setStatusSub('Headlights on — rolling out');
      }, tDrive);

      scheduleSequence(() => completeDriverCleared(), CLEARED_SEQUENCE_MS);
    },
    [completeDriverCleared, scheduleSequence, soundOn],
  );

  const runBreathTest = useCallback(
    (reading: number) => {
      if (!isProgramReady()) {
        setStatusLine('Complete Part B block program to run scenarios');
        setStatusSub('Wire logic for MQ3 → LED + buzzer first');
        return;
      }

      const atStation = driversRef.current.some((d) => d.status === 'at-station');
      if (!atStation && !scenarioLock.current) return;

      setAttemptCount((c) => c + 1);
      setSensorReading(reading);
      setTestLocked(true);
      setCameraPreset('station');
      setScenarioStep(1);

      const result = evaluateReading(reading, threshold);
      const driverId = activeDriverIdRef.current ?? undefined;

      setStatusLine(result.status);
      setStatusSub(result.sub);

      if (result.alert) {
        setScenarioStep(2);
        setLedOn(result.ledOn);
        setBuzzerActive(result.buzzer);
        setCoordinatorMood('alert');
        setTestedAlert(true);
        playAlertBuzz(soundOn);
        if (driverId) runDeniedSequence(driverId);
        return;
      }

      setLedOn(false);
      setBuzzerActive(false);
      setCoordinatorMood('cleared');
      setTestedSafe(true);
      playClearChime(soundOn);
      if (driverId) runClearedSequence(driverId);
    },
    [runClearedSequence, runDeniedSequence, soundOn, threshold],
  );

  const sendDriverToStation = useCallback(async (mode: 'sober' | 'impaired') => {
    if (!isProgramReady() || driverBusy || testLocked || scenarioRunning) return;
    const waiting = drivers.find((d) => d.status === 'waiting');
    if (!waiting) return;

    const flow = ++flowGeneration.current;
    activeDriverIdRef.current = waiting.id;
    pendingReading.current = mode === 'impaired' ? ALERT_READING : SAFE_READING;
    setScenarioMode(mode);
    setScenarioStep(0);
    setDrivers([
      {
        ...waiting,
        x: DRIVER_WAIT_X,
        z: DRIVER_WAIT_Z,
        status: 'approaching',
        label: 'Walking to station…',
      },
    ]);
    setCoordinatorMood('watching');
    setCameraPreset('bay');
    setStatusLine(
      mode === 'impaired' ? 'Alcohol driver approaching…' : 'Non-alcoholic driver approaching…',
    );
    setStatusSub('Walking to breath station');

    await delay(40);
    if (flow !== flowGeneration.current) return;
    setDrivers([
      {
        ...waiting,
        x: BREATH_STAND_X,
        z: BREATH_STAND_Z,
        status: 'approaching',
        label: 'Walking to station…',
      },
    ]);

    await delay(WALK_TO_STATION_MS);
    if (flow !== flowGeneration.current) return;
    setDrivers([
      {
        ...waiting,
        x: BREATH_STAND_X,
        z: BREATH_STAND_Z,
        status: 'at-station',
        label: 'At breath station',
      },
    ]);
    setCameraPreset('station');
    setScenarioStep(1);
    setStatusLine('Driver at station — Test breath');
    setStatusSub(
      mode === 'impaired' ? 'Alcohol driver ready for MQ3 check' : 'Non-alcoholic driver ready for MQ3 check',
    );
  }, [driverBusy, drivers, scenarioRunning, testLocked]);

  const runTestBreath = useCallback(() => {
    if (!isProgramReady()) {
      setStatusLine('Complete Part B block program to run scenarios');
      setStatusSub('Wire logic for MQ3 → LED + buzzer first');
      return;
    }
    runBreathTest(pendingReading.current);
  }, [runBreathTest]);

  useEffect(
    () => () => {
      clearResetTimer();
      clearSequenceTimers();
    },
    [clearResetTimer, clearSequenceTimers],
  );

  const missionComplete = testedSafe && testedAlert;

  return (
    <div className="diy-simulation-shell relative flex h-full min-h-0 flex-1 flex-col overflow-hidden">
      {!showFinale ? (
      <div
        ref={containerRef}
        className="relative min-h-0 flex-1 overflow-hidden"
        style={
          isFullscreen
            ? { width: '100vw', height: '100vh', background: 'color-mix(in srgb, var(--color-bg-page) 96%, #05060d)' }
            : undefined
        }
      >
        <AmbulanceBayHud
          isFullscreen={isFullscreen}
          cameraPreset={cameraPreset}
          onCameraPreset={setCameraPreset}
          lighting={lighting}
          onLighting={setLighting}
          soundOn={soundOn}
          onSoundToggle={() => setSoundOn((s) => !s)}
          onSendSoberDriver={() => void sendDriverToStation('sober')}
          onSendAlcoholDriver={() => void sendDriverToStation('impaired')}
          onRunBreathTest={runTestBreath}
          onMissionComplete={() => setShowFinale(true)}
          onReset={resetCheckpoint}
          scenarioRunning={scenarioRunning}
          sendDriverDisabled={driverBusy || testLocked || scenarioRunning}
          runTestDisabled={!driverAtStation || testLocked || scenarioRunning}
          programReady={programReady}
          missionComplete={missionComplete}
          center={
            <>
              <AmbulanceBayCanvas
                statusLine={statusLine}
                statusSub={statusSub}
                sensorReading={sensorReading}
                ledOn={ledOn}
                buzzerActive={buzzerActive}
                drivers={drivers}
                coordinatorMood={coordinatorMood}
                lighting={lighting}
                cameraPreset={cameraPreset}
                ambulanceDeparting={ambulanceDeparting}
                departurePhase={departurePhase}
                driverInCab={driverInCab}
              />
              <SimulationCameraHint />
              <SimulationFullscreenButton isFullscreen={isFullscreen} onToggle={toggleFullscreen} />
              {coordinatorMood === 'cleared' && departurePhase === 'none' && (
                <div
                  className="pointer-events-none absolute inset-x-0 top-4 z-10 flex justify-center px-3"
                >
                  <div
                    className="max-w-md rounded-xl border-2 px-5 py-4 text-center shadow-2xl backdrop-blur-md"
                    style={{
                      borderColor: '#34d399',
                      background: 'color-mix(in srgb, #064e3b 92%, transparent)',
                    }}
                  >
                    <p className="m-0 text-base font-black tracking-wide" style={{ color: '#6ee7b7' }}>
                      ✓ DRIVER CLEARED
                    </p>
                    <p className="m-0 mt-1 text-xs font-semibold" style={{ color: '#d1fae5' }}>
                      Not drunk — reading {sensorReading} (below {threshold})
                    </p>
                    <p className="m-0 mt-2 text-[10px] opacity-80" style={{ color: '#a7f3d0' }}>
                      LED off · Buzzer off · Mr. Arora approves dispatch
                    </p>
                  </div>
                </div>
              )}
              {coordinatorMood === 'alert' && (
                <div
                  className="pointer-events-none absolute inset-x-0 top-4 z-10 flex justify-center px-3"
                >
                  <div
                    className="max-w-md rounded-xl border-2 px-5 py-4 text-center shadow-2xl backdrop-blur-md"
                    style={{
                      borderColor: '#f87171',
                      background: 'color-mix(in srgb, #450a0a 92%, transparent)',
                    }}
                  >
                    <p className="m-0 text-base font-black tracking-wide" style={{ color: '#fca5a5' }}>
                      ⚠ ALCOHOL DETECTED
                    </p>
                    <p className="m-0 mt-1 text-xs font-semibold" style={{ color: '#fecaca' }}>
                      Reading {sensorReading} — above threshold {threshold}
                    </p>
                    <p className="m-0 mt-2 text-[10px] opacity-80" style={{ color: '#fca5a5' }}>
                      Keys withheld — driver cannot leave
                    </p>
                  </div>
                </div>
              )}
              <div
                className={`pointer-events-none absolute left-3 max-w-[260px] rounded-lg border px-2.5 py-2 text-[9px] font-medium leading-snug shadow-lg backdrop-blur-sm ${
                  isFullscreen ? 'bottom-24' : 'bottom-3'
                }`}
                style={{
                  borderColor: 'var(--color-border)',
                  background: 'color-mix(in srgb, var(--color-bg-card) 88%, transparent)',
                }}
              >
                Send an alcohol or non-alcoholic driver, then Test breath
              </div>
              {missionComplete && !showFinale && (
                <div className="pointer-events-none absolute inset-0 z-20">
                  <div className="pointer-events-auto absolute bottom-3 right-3">
                    <button
                      type="button"
                      onClick={() => setShowFinale(true)}
                      className="diy-domain-btn-primary px-4 py-2.5 text-xs font-black shadow-lg"
                    >
                      Mission complete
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
              disabled={driverBusy || testLocked || scenarioRunning || !programReady}
              onClick={() => void sendDriverToStation('impaired')}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-amber-700/90 px-3 py-3 text-xs font-bold text-white disabled:opacity-50 sm:text-sm"
            >
              Send alcohol driver
            </button>
            <button
              type="button"
              disabled={driverBusy || testLocked || scenarioRunning || !programReady}
              onClick={() => void sendDriverToStation('sober')}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-700/90 px-3 py-3 text-xs font-bold text-white disabled:opacity-50 sm:text-sm"
            >
              Send non-alcoholic driver
            </button>
            <button
              type="button"
              onClick={runTestBreath}
              disabled={!driverAtStation || testLocked || scenarioRunning || !programReady}
              className="rounded-xl px-4 py-3 text-xs font-bold text-white disabled:opacity-50 sm:text-sm"
              style={{ background: 'var(--color-primary)' }}
            >
              Test breath
            </button>
            {missionComplete && (
              <button
                type="button"
                onClick={() => setShowFinale(true)}
                className="rounded-xl border border-amber-400/40 bg-amber-600/25 px-4 py-3 text-xs font-bold text-amber-100 sm:text-sm"
              >
                🏆 Complete
              </button>
            )}
            <button
              type="button"
              onClick={toggleFullscreen}
              className="rounded-xl px-4 py-3 text-xs font-semibold text-white sm:text-sm"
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
