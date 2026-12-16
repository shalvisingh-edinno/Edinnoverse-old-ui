'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useOptionalWiringLabSession } from '@/features/diy/shared/assembly';
import { useDiyLabNav } from '@/context/DiyLabNavContext';
import {
  SimulationCameraHint,
  SimulationFullscreenButton,
  useSimulationFullscreen,
} from '@/features/diy/shared/simulation/SimulationFullscreenControls';
import { SmokeAlertCanvas } from './SmokeAlertEnvironment';
import { preloadEscapeRunners } from './SmokeAlertActors';
import { SmokeAlertHud } from './SmokeAlertHud';
import { SimulationFinale } from './SimulationFinale';
import {
  evaluateReading,
  getActiveThreshold,
  interpolateReading,
  isProgramReady,
  smokeBuildIntensity,
} from './smokeAlertFlow';
import type { CameraPresetId, LightingMode, RoomAirStatus, SmokePhase } from './smokeAlertTypes';
import { SCENARIO_STEPS } from './smokeAlertTypes';

interface SmokeAlertArenaProps {
  onComplete?: () => void;
}

function delay(ms: number) {
  return new Promise<void>((resolve) => window.setTimeout(resolve, ms));
}

/** Real fire-alarm bell, looped for as long as the alarm condition holds. */
const FIRE_ALARM_SOUND = '/sounds/defence-security-alert/fire-alarm.mp3';

const SMOKE_BUILD_STEPS = 18;
const SOLDIER_RUN_TO_DOOR_MS = 3200;
const SOLDIER_ENTER_ROOM_MS = 4200;
const CLEAR_FADE_STEPS = 14;

export function SmokeAlertArena({ onComplete }: SmokeAlertArenaProps) {
  const wiringSession = useOptionalWiringLabSession();
  const { onBack } = useDiyLabNav();
  const flowGen = useRef(0);
  const scenarioLock = useRef(false);
  const buzzTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const alarmAudio = useRef<HTMLAudioElement | null>(null);
  const { containerRef, isFullscreen, toggleFullscreen } = useSimulationFullscreen();

  const [phase, setPhase] = useState<SmokePhase>('idle');
  const [sensorReading, setSensorReading] = useState(85);
  const [threshold, setThreshold] = useState(300);
  const [smokeIntensity, setSmokeIntensity] = useState(0);
  const [ledOn, setLedOn] = useState(false);
  const [buzzerActive, setBuzzerActive] = useState(false);
  const [running, setRunning] = useState(false);
  const [scenarioRunning, setScenarioRunning] = useState(false);
  const [testedSmoke, setTestedSmoke] = useState(false);
  const [scenarioStep, setScenarioStep] = useState(-1);
  const [statusLine, setStatusLine] = useState('Ready — trigger smoke in the ammunition room');
  const [statusSub, setStatusSub] = useState('');
  const [doorOpen, setDoorOpen] = useState(false);
  const [wireHeat, setWireHeat] = useState(0);
  const [airStatus, setAirStatus] = useState<RoomAirStatus>('clear');
  const [cameraPreset, setCameraPreset] = useState<CameraPresetId>('fob_wide');
  const [lighting, setLighting] = useState<LightingMode>('dusk');
  const [soundOn, setSoundOn] = useState(true);
  const [showFinale, setShowFinale] = useState(false);

  /**
   * Selecting the Smoke Room camera fills the room with the smoke GLBs so the
   * hazard can be examined on its own, outside a timed drill. It is purely a
   * look — the MQ2 reading is untouched, so it never fakes a detection.
   */
  const [previewRoomSmoke, setPreviewRoomSmoke] = useState(false);

  /** Camera only. Stepping into the room must never conjure smoke by itself. */
  const handleCameraPreset = useCallback((id: CameraPresetId) => {
    setCameraPreset(id);
    if (id === 'room_interior') {
      setStatusSub('Smoke Room — standing inside the ammunition room');
    }
  }, []);

  const programReady = isProgramReady();
  // The clear-air drill is gone, so the smoke test alone completes the mission.
  const missionReady = testedSmoke;
  const busy = scenarioRunning || running;

  /** The drill's own smoke always wins over the preview. */
  const showPreviewSmoke = previewRoomSmoke && !busy;
  const visibleSmoke = Math.max(smokeIntensity, showPreviewSmoke ? 0.6 : 0);
  const visibleWireHeat = Math.max(wireHeat, showPreviewSmoke ? 0.45 : 0);

  useEffect(() => {
    setThreshold(getActiveThreshold(300));
  }, []);

  const stopAlarmBuzz = useCallback(() => {
    if (buzzTimeout.current) {
      clearTimeout(buzzTimeout.current);
      buzzTimeout.current = null;
    }
    const bell = alarmAudio.current;
    if (bell) {
      bell.pause();
      bell.currentTime = 0;
    }
  }, []);

  /** Ring the fire-alarm bell for as long as the smoke condition holds. */
  const startAlarmBuzz = useCallback(() => {
    if (!soundOn) return;
    if (!alarmAudio.current) {
      const bell = new Audio(FIRE_ALARM_SOUND);
      bell.loop = true;
      bell.volume = 0.6;
      alarmAudio.current = bell;
    }
    alarmAudio.current.currentTime = 0;
    // Autoplay is only unblocked after a user gesture; every caller is behind a
    // button click, but a rejected promise must not break the drill.
    void alarmAudio.current.play().catch(() => {});
  }, [soundOn]);

  const applyEvaluation = useCallback((reading: number, wire?: number) => {
    const heat = wire ?? wireHeat;
    const result = evaluateReading(reading, threshold);
    setSensorReading(reading);
    setSmokeIntensity(result.smokeIntensity);
    setLedOn(result.ledOn);
    setBuzzerActive(result.buzzerOn);
    setLighting(result.alert ? 'alert' : 'dusk');
    setWireHeat(heat);
    setAirStatus(
      result.alert ? 'smoke' : heat > 0.05 && reading > threshold * 0.45 ? 'checking' : reading <= threshold ? 'clear' : 'smoke',
    );
    setStatusLine(result.status);
    return result;
  }, [threshold, wireHeat]);

  const resetLab = useCallback(() => {
    flowGen.current += 1;
    scenarioLock.current = false;
    stopAlarmBuzz();
    setPhase('idle');
    setSensorReading(85);
    setSmokeIntensity(0);
    setLedOn(false);
    setBuzzerActive(false);
    setRunning(false);
    setScenarioRunning(false);
    setTestedSmoke(false);
    setScenarioStep(-1);
    setStatusLine('Ready — trigger smoke in the ammunition room');
    setStatusSub('');
    setDoorOpen(false);
    setWireHeat(0);
    setAirStatus('clear');
    setCameraPreset('fob_wide');
    setLighting('dusk');
    setPreviewRoomSmoke(false);
    setShowFinale(false);
  }, [stopAlarmBuzz]);

  const finishScenarioRun = useCallback(() => {
    scenarioLock.current = false;
    setScenarioRunning(false);
  }, []);

  /** Smoke builds → soldiers see it → run to door → door opens → enter → clear */
  const runSmokeEmergency = useCallback(
    async (flow: number, markTested: boolean) => {
      stopAlarmBuzz();
      setPreviewRoomSmoke(false);
      setDoorOpen(false);
      setCameraPreset('bunker');
      setPhase('monitoring');
      setScenarioStep(0);
      setStatusLine('Smoke is starting to rise from the ammunition room…');
      setStatusSub('Melted wire behind the equipment crates');
      setLedOn(false);
      setBuzzerActive(false);
      setLighting('dusk');
      setAirStatus('checking');
      setSmokeIntensity(0);
      setWireHeat(0);

      let alarmStarted = false;

      // 1) Smoke builds while soldiers are still outside (door closed)
      for (let i = 0; i <= SMOKE_BUILD_STEPS; i++) {
        if (flow !== flowGen.current) return false;
        const t = i / SMOKE_BUILD_STEPS;
        const reading = interpolateReading(t);
        const heat = smokeBuildIntensity(t);
        setSensorReading(reading);
        setSmokeIntensity(smokeBuildIntensity(t));
        setWireHeat(heat);
        setAirStatus(t > 0.35 ? 'smoke' : 'checking');

        if (i === Math.floor(SMOKE_BUILD_STEPS * 0.35)) {
          setScenarioStep(1);
          setStatusLine('Smoke pouring from the bunker…');
          setStatusSub('Soldiers outside are noticing the haze');
        }

        const preview = evaluateReading(reading, threshold);
        if (preview.alert && !alarmStarted) {
          alarmStarted = true;
          setLedOn(preview.ledOn);
          setBuzzerActive(true);
          setLighting('alert');
          setScenarioStep(2);
          setStatusLine('SMOKE DETECTED — alarm sounding!');
          setStatusSub('LED and buzzer warning the base');
          startAlarmBuzz();
        } else if (!preview.alert) {
          setLedOn(false);
          setBuzzerActive(false);
        }

        await delay(100);
      }

      if (flow !== flowGen.current) return false;

      const alertResult = applyEvaluation(interpolateReading(1));
      if (!alertResult.alert) {
        stopAlarmBuzz();
        setStatusLine('Sensor below threshold — check your program threshold');
        return false;
      }

      setLedOn(alertResult.ledOn);
      setBuzzerActive(true);
      setLighting('alert');
      setSmokeIntensity(Math.max(smokeBuildIntensity(1), 0.55));
      if (!alarmStarted) startAlarmBuzz();

      // 2) Beat: soldiers see the smoke
      setScenarioStep(3);
      setCameraPreset('fob_wide');
      setStatusLine('Soldiers see the smoke coming from the room!');
      setStatusSub('Alarm is on — preparing to respond');
      await delay(1400);
      if (flow !== flowGen.current) return false;

      // 3) Soldiers run/walk toward the smoke — each to their own spot in front of the door
      setPhase('alert');
      setCameraPreset('bunker');
      setStatusLine('Soldiers walk toward the smoke!');
      setStatusSub('Gathering in front of the ammunition room door');

      await delay(SOLDIER_RUN_TO_DOOR_MS);
      if (flow !== flowGen.current) return false;

      // 4) Open door, then enter one by one
      setScenarioStep(4);
      setDoorOpen(true);
      setCameraPreset('bunker');
      setStatusLine('Door opening — soldiers enter the room');
      setStatusSub('Walking through the doorway to check the smoke');

      await delay(900);
      if (flow !== flowGen.current) return false;
      setCameraPreset('room_interior');

      await delay(SOLDIER_ENTER_ROOM_MS);
      if (flow !== flowGen.current) return false;

      stopAlarmBuzz();
      setPhase('cleared');
      setScenarioStep(5);
      setAirStatus('secured');
      setStatusLine('Soldiers secured the room — ventilating smoke');
      setStatusSub('LED and buzzer turning OFF as air clears');

      const clearResult = applyEvaluation(85);
      setLedOn(clearResult.ledOn);
      setBuzzerActive(clearResult.buzzerOn);

      for (let i = CLEAR_FADE_STEPS; i >= 0; i--) {
        if (flow !== flowGen.current) return false;
        const t = i / CLEAR_FADE_STEPS;
        setSensorReading(interpolateReading(t));
        setSmokeIntensity(smokeBuildIntensity(t));
        setWireHeat(smokeBuildIntensity(t));
        await delay(75);
      }

      if (flow !== flowGen.current) return false;
      setPhase('complete');
      setScenarioStep(SCENARIO_STEPS.length);
      applyEvaluation(85, 0);
      setAirStatus('secured');
      setDoorOpen(false);
      if (markTested) setTestedSmoke(true);
      setCameraPreset('fob_wide');
      setStatusLine('Early warning worked — soldiers reached the room before smoke became a fire.');
      setStatusSub('Door closed · Room safe');
      return true;
    },
    [applyEvaluation, startAlarmBuzz, stopAlarmBuzz, threshold],
  );

  const handleScenarioSmoke = useCallback(async () => {
    if (scenarioLock.current || running || !programReady) return;
    scenarioLock.current = true;
    setScenarioRunning(true);
    const flow = ++flowGen.current;
    try {
      await runSmokeEmergency(flow, true);
    } finally {
      if (flow === flowGen.current) finishScenarioRun();
    }
  }, [finishScenarioRun, programReady, runSmokeEmergency, running]);

  /** Run Simulation: smoke occurs → soldiers see it → run toward it */
  const runSimulation = useCallback(async () => {
    if (running || scenarioRunning || !programReady) return;
    const flow = ++flowGen.current;
    setRunning(true);
    try {
      setScenarioStep(-1);
      setDoorOpen(false);
      setPhase('idle');
      setCameraPreset('bunker');
      setStatusLine('Starting live drill — watch for smoke at the ammunition room…');
      setStatusSub('');
      await delay(600);
      if (flow !== flowGen.current) return;

      const ok = await runSmokeEmergency(flow, true);
      if (flow !== flowGen.current) return;

      if (ok) {
        setTestedSmoke(true);
        setStatusLine("Drill complete — soldiers saw the smoke and responded in time!");
      }
    } finally {
      if (flow === flowGen.current) setRunning(false);
    }
  }, [programReady, runSmokeEmergency, running, scenarioRunning]);

  useEffect(() => () => stopAlarmBuzz(), [stopAlarmBuzz]);

  useEffect(
    () => () => {
      flowGen.current += 1;
      stopAlarmBuzz();
    },
    [stopAlarmBuzz],
  );

  /**
   * Fills the ammunition room with smoke and rings the bell. This is the only
   * thing that produces smoke now — the interior camera is a look, nothing more.
   */
  const handleSmokeAlert = useCallback(() => {
    if (busy) return;
    setPreviewRoomSmoke((on) => {
      const next = !on;
      if (next) {
        // Warm the evacuation models now; the door usually opens seconds later.
        preloadEscapeRunners();
        setCameraPreset('room_interior');
        setLighting('alert');
        setPhase('alert');
        setAirStatus('smoke');
        setSensorReading(Math.max(threshold + 180, 480));
        setLedOn(true);
        setBuzzerActive(true);
        setTestedSmoke(true);
        setStatusLine('Smoke detected in the ammunition room — alarm ringing');
        setStatusSub('Open the bunker door to get the soldiers out');
        startAlarmBuzz();
      } else {
        setLighting('dusk');
        setPhase('idle');
        setAirStatus('clear');
        setSensorReading(85);
        setLedOn(false);
        setBuzzerActive(false);
        setStatusLine('Room clear — smoke stopped');
        setStatusSub('');
        stopAlarmBuzz();
      }
      return next;
    });
  }, [busy, startAlarmBuzz, stopAlarmBuzz, threshold]);

  const handleToggleDoor = useCallback(() => {
    if (busy) return;
    setDoorOpen((open) => {
      const next = !open;
      setStatusSub(next ? 'Bunker door opened manually' : 'Bunker door closed');
      // Camera only: the door moves the viewpoint, the Smoke Alert button owns
      // whether there is smoke.
      setCameraPreset(next ? 'room_interior' : 'bunker');
      return next;
    });
  }, [busy]);

  return (
    <div className="diy-simulation-shell relative flex h-full min-h-0 flex-1 flex-col overflow-hidden">
      {!showFinale ? (
      <div
        ref={containerRef}
        className="relative min-h-0 flex-1 overflow-hidden"
        style={isFullscreen ? { width: '100vw', height: '100vh', background: '#1c1917' } : undefined}
      >
        <SimulationFullscreenButton isFullscreen={isFullscreen} onToggle={toggleFullscreen} />
        {isFullscreen && <SimulationCameraHint className="absolute top-12 right-3 z-30" />}

        <SmokeAlertHud
          isFullscreen={isFullscreen}
          cameraPreset={cameraPreset}
          onCameraPreset={handleCameraPreset}
          onMissionComplete={() => setShowFinale(true)}
          onToggleDoor={handleToggleDoor}
          onSmokeAlert={handleSmokeAlert}
          smokeActive={previewRoomSmoke}
          onReset={resetLab}
          scenarioRunning={scenarioRunning}
          running={running}
          missionReady={missionReady}
          phase={phase}
          scenarioStep={scenarioStep}
          doorOpen={doorOpen}
          center={
            <>
              <SmokeAlertCanvas
                sensorReading={sensorReading}
                ledOn={ledOn}
                buzzerActive={buzzerActive}
                smokeIntensity={visibleSmoke}
                phase={phase}
                lighting={lighting}
                cameraPreset={cameraPreset}
                doorOpen={doorOpen}
                wireHeat={visibleWireHeat}
                airStatus={airStatus}
                threshold={threshold}
              />
              {phase === 'inspecting' && (
                <div className={`pointer-events-none absolute inset-x-0 z-10 flex justify-center px-3 ${isFullscreen ? 'top-14' : 'top-4'}`}>
                  <div
                    className="max-w-md rounded-xl border-2 px-5 py-4 text-center shadow-2xl backdrop-blur-md"
                    style={{ borderColor: '#38bdf8', background: 'color-mix(in srgb, #0c4a6e 88%, transparent)' }}
                  >
                    <p className="m-0 text-base font-black text-sky-200">🔦 ROOM INSPECTION</p>
                    <p className="m-0 mt-1 text-xs font-semibold text-sky-100/90">Officer checking air inside — MQ2 reading safe levels</p>
                  </div>
                </div>
              )}
              {phase === 'alert' && (
                <div className={`pointer-events-none absolute inset-x-0 z-10 flex justify-center px-3 ${isFullscreen ? 'top-14' : 'top-4'}`}>
                  <div
                    className="max-w-md rounded-xl border-2 px-5 py-4 text-center shadow-2xl backdrop-blur-md"
                    style={{ borderColor: '#ef4444', background: 'color-mix(in srgb, #450a0a 92%, transparent)' }}
                  >
                    <p className="m-0 text-base font-black text-red-200">🚨 SMOKE DETECTED — ALARM!</p>
                    <p className="m-0 mt-1 text-xs font-semibold text-red-100/90">
                      {doorOpen
                        ? 'Door open — soldiers walking into the room one by one'
                        : 'Soldiers walking toward the door to open it'}
                    </p>
                  </div>
                </div>
              )}
              {!programReady && (
                <div
                  className={`pointer-events-none absolute left-3 max-w-[260px] rounded-lg border px-2.5 py-2 text-[9px] font-medium leading-snug ${isFullscreen ? 'bottom-24' : 'bottom-3'}`}
                  style={{ borderColor: 'var(--color-border)', background: 'color-mix(in srgb, var(--color-bg-card) 88%, transparent)' }}
                >
                  Complete Part B block program (MQ2 → if smoke → LED + buzzer) to unlock scenarios
                </div>
              )}
            </>
          }
        />

        {isFullscreen && (
          <div
            className="absolute bottom-0 left-0 right-0 z-20 flex flex-wrap items-center gap-2 px-4 py-4"
            style={{ background: 'linear-gradient(to top, rgba(5,6,13,0.97), rgba(5,6,13,0.0))', backdropFilter: 'blur(4px)' }}
          >
            <button
              type="button"
              disabled={busy}
              onClick={handleSmokeAlert}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-amber-700/90 px-3 py-3 text-xs font-bold text-white disabled:opacity-50 sm:text-sm"
            >
              {previewRoomSmoke ? '🛑 Stop smoke' : '💨 Smoke in room'}
            </button>
            {missionReady && (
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
