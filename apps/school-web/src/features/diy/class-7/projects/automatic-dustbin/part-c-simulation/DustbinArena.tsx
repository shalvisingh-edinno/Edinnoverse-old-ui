'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useDiyLabNav } from '@/context/DiyLabNavContext';
import {
  SimulationCameraHint,
  SimulationFullscreenButton,
  useSimulationFullscreen,
} from '@/features/diy/shared/simulation/SimulationFullscreenControls';
import { defaultResident, patrolResident, type ResidentLivePos, type ResidentState } from './DustbinActors';
import { DustbinCanvas } from './DustbinEnvironment';
import { DustbinHud } from './DustbinHud';
import { SimulationFinale } from './SimulationFinale';
import { evaluateDistance, getActiveThreshold, interpolateApproach, isProgramReady } from './dustbinFlow';
import type { AreaCleanliness, CameraPresetId, DustbinPhase, LightingMode, ResidentMood } from './dustbinTypes';
import {
  FAR_DISTANCE_CM,
  LITTER_PICKUP,
  NEAR_DISTANCE_CM,
  RESIDENT_APPROACH,
  RESIDENT_START,
} from './dustbinTypes';

type ActiveFlow = 'cleanup' | 'disposal' | 'send-resident';

interface DustbinArenaProps {
  onComplete?: () => void;
}

function delay(ms: number) {
  return new Promise<void>((resolve) => window.setTimeout(resolve, ms));
}

function lerpPos(from: [number, number], to: [number, number], t: number): [number, number] {
  return [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t];
}

const WALK_MPS = 1.55;

function walkDurationMs(from: [number, number], to: [number, number]) {
  const dist = Math.hypot(to[0] - from[0], to[1] - from[1]);
  return Math.max(900, (dist / WALK_MPS) * 1000);
}

function animateAlongPath(
  isActive: () => boolean,
  from: [number, number],
  to: [number, number],
  durationMs: number,
  onTick: (x: number, z: number, t: number) => void,
): Promise<boolean> {
  return new Promise((resolve) => {
    const started = performance.now();
    const tick = (now: number) => {
      if (!isActive()) {
        resolve(false);
        return;
      }
      const t = Math.min(1, (now - started) / durationMs);
      const [x, z] = lerpPos(from, to, t);
      onTick(x, z, t);
      if (t < 1) {
        requestAnimationFrame(tick);
      } else {
        resolve(true);
      }
    };
    requestAnimationFrame(tick);
  });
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
    gain.gain.setValueAtTime(0.06, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + durationMs / 1000);
    osc.start();
    osc.stop(ctx.currentTime + durationMs / 1000);
  } catch {
    // ignore
  }
}

function playOpenBeep(enabled: boolean) {
  if (!enabled) return;
  playTone(880, 120, true);
  window.setTimeout(() => playTone(660, 100, true), 130);
}

export function DustbinArena({ onComplete }: DustbinArenaProps) {
  const { onBack } = useDiyLabNav();
  const flowGen = useRef(0);
  const activeFlowRef = useRef<ActiveFlow | null>(null);
  const buzzInterval = useRef<ReturnType<typeof setInterval> | null>(null);
  const { containerRef, isFullscreen, toggleFullscreen } = useSimulationFullscreen();

  const [activeFlow, setActiveFlow] = useState<ActiveFlow | null>(null);
  const [phase, setPhase] = useState<DustbinPhase>('idle');
  const [distanceCm, setDistanceCm] = useState(FAR_DISTANCE_CM);
  const [threshold, setThreshold] = useState(20);
  const [lidOpen, setLidOpen] = useState(false);
  const [ledOn, setLedOn] = useState(false);
  const [buzzerActive, setBuzzerActive] = useState(false);
  const [groundGarbage, setGroundGarbage] = useState(false);
  const [testedCleanup, setTestedCleanup] = useState(false);
  const [testedDisposal, setTestedDisposal] = useState(false);
  const [scenarioStep, setScenarioStep] = useState(-1);
  const [scenarioMode, setScenarioMode] = useState<'cleanup' | 'disposal' | null>(null);
  const [residentMood, setResidentMood] = useState<ResidentMood>('idle');
  const [statusLine, setStatusLine] = useState('Add litter near the bin, then test cleanup or resident disposal');
  const [statusSub, setStatusSub] = useState('');
  const [cameraPreset, setCameraPreset] = useState<CameraPresetId>('basement_wide');
  const [lighting, setLighting] = useState<LightingMode>('fluorescent');
  const [cleanliness, setCleanliness] = useState<AreaCleanliness>('clean');
  const [soundOn, setSoundOn] = useState(true);
  const [showFinale, setShowFinale] = useState(false);
  const [resident, setResident] = useState<ResidentState>(defaultResident);
  const livePos = useRef<ResidentLivePos>({ x: RESIDENT_START[0], z: RESIDENT_START[2] });

  const placeResident = useCallback((next: ResidentState) => {
    livePos.current = { x: next.x, z: next.z };
    setResident(next);
  }, []);

  const programReady = isProgramReady();
  const scenarioRunning = activeFlow !== null;
  const missionComplete = testedCleanup && testedDisposal;

  useEffect(() => {
    setThreshold(getActiveThreshold(20));
  }, []);

  const stopBuzz = useCallback(() => {
    if (buzzInterval.current) {
      clearInterval(buzzInterval.current);
      buzzInterval.current = null;
    }
  }, []);

  const startBuzz = useCallback(() => {
    stopBuzz();
    playOpenBeep(soundOn);
    buzzInterval.current = setInterval(() => playOpenBeep(soundOn), 800);
  }, [soundOn, stopBuzz]);

  const applyEvaluation = useCallback(
    (distance: number) => {
      const result = evaluateDistance(distance, threshold);
      setDistanceCm(distance);
      setLidOpen(result.lidOpen);
      setLedOn(result.ledOn);
      setBuzzerActive(result.buzzerOn);
      if (result.buzzerOn) {
        if (!buzzInterval.current) startBuzz();
      } else {
        stopBuzz();
      }
      return result;
    },
    [startBuzz, stopBuzz, threshold],
  );

  const startFlow = useCallback((kind: ActiveFlow) => {
    if (activeFlowRef.current !== null) return null;
    stopBuzz();
    const flow = ++flowGen.current;
    activeFlowRef.current = kind;
    setActiveFlow(kind);
    return flow;
  }, [stopBuzz]);

  const endFlow = useCallback((flow: number) => {
    if (flow !== flowGen.current) return;
    activeFlowRef.current = null;
    setActiveFlow(null);
    setScenarioStep(-1);
    setScenarioMode(null);
    stopBuzz();
  }, [stopBuzz]);

  const isFlowActive = useCallback((flow: number) => flow === flowGen.current, []);

  const animateWalkBetween = useCallback(
    async (flow: number, from: [number, number], to: [number, number], hasBag: boolean, distance: number) => {
      placeResident({ x: from[0], z: from[1], hasBag, walking: true });
      applyEvaluation(distance);
      let lastEval = 0;
      const ok = await animateAlongPath(
        () => isFlowActive(flow),
        from,
        to,
        walkDurationMs(from, to),
        (x, z) => {
          livePos.current = { x, z };
          const now = performance.now();
          if (now - lastEval > 90) {
            applyEvaluation(distance);
            lastEval = now;
          }
        },
      );
      if (!ok) return false;
      placeResident({ x: to[0], z: to[1], hasBag, walking: false });
      applyEvaluation(distance);
      return true;
    },
    [applyEvaluation, isFlowActive, placeResident],
  );

  const animateWalkToBin = useCallback(
    async (flow: number, from: [number, number], hasBag: boolean, onNear?: () => void) => {
      const to: [number, number] = [RESIDENT_APPROACH[0], RESIDENT_APPROACH[2]];
      placeResident({ x: from[0], z: from[1], hasBag, walking: true });
      let lastEval = 0;
      let signaledNear = false;
      const ok = await animateAlongPath(
        () => isFlowActive(flow),
        from,
        to,
        walkDurationMs(from, to),
        (x, z, t) => {
          livePos.current = { x, z };
          const now = performance.now();
          if (now - lastEval > 90) {
            const result = applyEvaluation(interpolateApproach(t));
            lastEval = now;
            if (result.objectNear && t >= 0.82 && !signaledNear) {
              signaledNear = true;
              setCameraPreset('dustbin_close');
              setPhase('open');
              onNear?.();
            }
          }
        },
      );
      if (!ok) return false;
      placeResident({ x: to[0], z: to[1], hasBag, walking: false });
      applyEvaluation(NEAR_DISTANCE_CM);
      setPhase('open');
      setCameraPreset('dustbin_close');
      return true;
    },
    [applyEvaluation, isFlowActive, placeResident],
  );

  const animatePickup = useCallback(
    async (flow: number) => {
      setPhase('picking');
      setResidentMood('picking');
      placeResident({
        x: LITTER_PICKUP[0],
        z: LITTER_PICKUP[2],
        hasBag: false,
        walking: false,
        pickingUp: true,
      });
      setStatusLine('Aarav picks up litter from the ground…');
      setStatusSub('Bending down — garbage bag moving into his hand');
      // Let the picking_up clip reach the grab, then keep holding through the stand-up.
      await delay(1600);
      if (!isFlowActive(flow)) return false;
      setGroundGarbage(false);
      setCleanliness('clean');
      placeResident({
        x: LITTER_PICKUP[0],
        z: LITTER_PICKUP[2],
        hasBag: true,
        walking: false,
        pickingUp: false,
      });
      await delay(450);
      return true;
    },
    [isFlowActive],
  );

  const animateThrowGarbage = useCallback(
    async (flow: number) => {
      setCameraPreset('dustbin_close');
      setPhase('disposing');
      setResidentMood('disposing');
      setStatusLine('Throwing garbage into the open dustbin…');
      setStatusSub('Contactless disposal — no need to touch the lid');
      // Keep ultrasonic "near" so the lid stays open for the whole throw
      applyEvaluation(NEAR_DISTANCE_CM);
      const STEPS = 16;
      for (let i = 0; i <= STEPS; i++) {
        if (!isFlowActive(flow)) return false;
        const t = i / STEPS;
        applyEvaluation(NEAR_DISTANCE_CM);
        placeResident({
          x: RESIDENT_APPROACH[0],
          z: RESIDENT_APPROACH[2],
          hasBag: t < 0.38,
          walking: false,
          throwProgress: t,
        });
        await delay(85);
      }
      placeResident({
        x: RESIDENT_APPROACH[0],
        z: RESIDENT_APPROACH[2],
        hasBag: false,
        walking: false,
        throwProgress: undefined,
      });
      applyEvaluation(NEAR_DISTANCE_CM);
      await delay(500);
      return true;
    },
    [applyEvaluation, isFlowActive],
  );

  const animateWalkAway = useCallback(
    async (flow: number) => {
      setPhase('closing');
      setCameraPreset('basement_wide');
      setResidentMood('done');
      setStatusLine('Aarav walks away — lid closing automatically');
      setStatusSub('Watch him return to the parking area');
      const from: [number, number] = [RESIDENT_APPROACH[0], RESIDENT_APPROACH[2]];
      const to: [number, number] = [RESIDENT_START[0], RESIDENT_START[2]];
      placeResident({ x: from[0], z: from[1], hasBag: false, walking: true });
      let lastEval = 0;
      const ok = await animateAlongPath(
        () => isFlowActive(flow),
        from,
        to,
        walkDurationMs(from, to),
        (x, z, t) => {
          livePos.current = { x, z };
          const now = performance.now();
          if (now - lastEval > 90) {
            applyEvaluation(Math.round(FAR_DISTANCE_CM * (0.15 + t * 0.85)));
            lastEval = now;
          }
        },
      );
      if (!ok) return false;
      applyEvaluation(FAR_DISTANCE_CM);
      placeResident({ x: to[0], z: to[1], hasBag: false, walking: true });
      setStatusSub('Resident reached the parking area — lid fully closed');
      await delay(1400);
      if (!isFlowActive(flow)) return false;
      placeResident({ x: RESIDENT_START[0], z: RESIDENT_START[2], hasBag: false, walking: false });
      setPhase('idle');
      await delay(500);
      return true;
    },
    [applyEvaluation, isFlowActive],
  );

  const runCleanupCycle = useCallback(
    async (flow: number, markTest: boolean) => {
      setScenarioMode('cleanup');
      setResidentMood('patrolling');
      setCameraPreset('resident_follow');
      setPhase('approaching');
      placeResident({ ...patrolResident(), walking: true });
      applyEvaluation(FAR_DISTANCE_CM);

      setScenarioStep(0);
      setStatusLine('Aarav walks to the litter near the dustbin…');
      const toLitter: [number, number] = [LITTER_PICKUP[0], LITTER_PICKUP[2]];
      const fromStart: [number, number] = [RESIDENT_START[0], RESIDENT_START[2]];
      const walkedToLitter = await animateWalkBetween(flow, fromStart, toLitter, false, FAR_DISTANCE_CM);
      if (!walkedToLitter || !isFlowActive(flow)) return false;

      setScenarioStep(1);
      const picked = await animatePickup(flow);
      if (!picked || !isFlowActive(flow)) return false;

      setScenarioStep(2);
      setStatusLine('Walking to dustbin — ultrasonic will open the lid');
      const fromLitter: [number, number] = [LITTER_PICKUP[0], LITTER_PICKUP[2]];
      const walkedToBin = await animateWalkToBin(flow, fromLitter, true, () => {
        setStatusSub('Lid OPEN — LED ON · Buzzer active');
      });
      if (!walkedToBin || !isFlowActive(flow)) return false;

      await delay(700);
      if (!isFlowActive(flow)) return false;

      setScenarioStep(3);
      const threw = await animateThrowGarbage(flow);
      if (!threw || !isFlowActive(flow)) return false;

      setScenarioStep(4);
      const walkedAway = await animateWalkAway(flow);
      if (!walkedAway || !isFlowActive(flow)) return false;

      setScenarioStep(5);
      if (markTest) setTestedCleanup(true);
      setStatusLine('✓ Cleanup complete — litter removed contactlessly');
      setStatusSub('Corner is clean · smart dustbin working correctly');
      await delay(1500);
      return true;
    },
    [animatePickup, animateThrowGarbage, animateWalkAway, animateWalkBetween, animateWalkToBin, applyEvaluation, isFlowActive],
  );

  const runDisposalCycle = useCallback(
    async (flow: number, markTest: boolean) => {
      setScenarioMode('disposal');
      setResidentMood('patrolling');
      setCameraPreset('resident_follow');
      setPhase('approaching');
      placeResident({ ...defaultResident(), walking: true });
      applyEvaluation(FAR_DISTANCE_CM);

      setScenarioStep(0);
      setStatusLine('Resident walks to the dustbin with own garbage bag…');
      const fromStart: [number, number] = [RESIDENT_START[0], RESIDENT_START[2]];
      const walked = await animateWalkToBin(flow, fromStart, true, () => {
        setScenarioStep(1);
        setStatusSub('Ultrasonic detected bag — lid opening automatically');
      });
      if (!walked || !isFlowActive(flow)) return false;

      setScenarioStep(2);
      await delay(700);
      if (!isFlowActive(flow)) return false;

      const threw = await animateThrowGarbage(flow);
      if (!threw || !isFlowActive(flow)) return false;

      setScenarioStep(3);
      const walkedAway = await animateWalkAway(flow);
      if (!walkedAway || !isFlowActive(flow)) return false;

      setScenarioStep(4);
      if (markTest) setTestedDisposal(true);
      setStatusLine('✓ Disposal complete — lid closed after resident left');
      setStatusSub('Contactless throw · no touching the dirty lid');
      await delay(1500);
      return true;
    },
    [animateThrowGarbage, animateWalkAway, animateWalkToBin, applyEvaluation, isFlowActive],
  );

  const handleAddGarbage = useCallback(() => {
    if (scenarioRunning || groundGarbage) return;
    setGroundGarbage(true);
    setResidentMood('idle');
    setStatusLine('Litter placed near the dustbin');
    setStatusSub('Send Aarav to the corner or run the cleanup patrol test');
    setCameraPreset('dustbin_close');
  }, [groundGarbage, scenarioRunning]);

  const handleSendResident = useCallback(async () => {
    if (scenarioRunning || !programReady) return;
    const flow = startFlow('send-resident');
    if (flow == null) return;

    try {
      if (!groundGarbage) {
        setResidentMood('clean-corner');
        setCameraPreset('resident_follow');
        setStatusLine('Aarav checks the corner — the ground is already clean');
        setStatusSub('Nothing to pick up. Use "Add garbage near bin" first.');
        placeResident({ ...patrolResident(), walking: true });
        const corner: [number, number] = [LITTER_PICKUP[0], LITTER_PICKUP[2]];
        const start: [number, number] = [RESIDENT_START[0], RESIDENT_START[2]];
        await animateWalkBetween(flow, start, corner, false, FAR_DISTANCE_CM);
        if (!isFlowActive(flow)) return;
        await delay(800);
        if (!isFlowActive(flow)) return;
        await animateWalkBetween(flow, corner, start, false, FAR_DISTANCE_CM);
        return;
      }

      await runCleanupCycle(flow, false);
    } finally {
      endFlow(flow);
    }
  }, [animateWalkBetween, endFlow, groundGarbage, isFlowActive, programReady, runCleanupCycle, scenarioRunning, startFlow]);

  const handleScenarioCleanup = useCallback(async () => {
    if (scenarioRunning || !programReady) return;
    const flow = startFlow('cleanup');
    if (flow == null) return;

    try {
      if (!groundGarbage) {
        setGroundGarbage(true);
        await delay(400);
      }
      await runCleanupCycle(flow, true);
    } finally {
      endFlow(flow);
    }
  }, [endFlow, groundGarbage, programReady, runCleanupCycle, scenarioRunning, startFlow]);

  const handleScenarioDisposal = useCallback(async () => {
    if (scenarioRunning || !programReady) return;
    const flow = startFlow('disposal');
    if (flow == null) return;

    try {
      await runDisposalCycle(flow, true);
    } finally {
      endFlow(flow);
    }
  }, [endFlow, programReady, runDisposalCycle, scenarioRunning, startFlow]);

  useEffect(() => () => stopBuzz(), [stopBuzz]);

  useEffect(
    () => () => {
      flowGen.current += 1;
      activeFlowRef.current = null;
      stopBuzz();
    },
    [stopBuzz],
  );

  const handleReset = useCallback(() => {
    flowGen.current += 1;
    activeFlowRef.current = null;
    stopBuzz();
    setActiveFlow(null);
    setPhase('idle');
    setDistanceCm(FAR_DISTANCE_CM);
    setLidOpen(false);
    setLedOn(false);
    setBuzzerActive(false);
    setGroundGarbage(false);
    setScenarioStep(-1);
    setScenarioMode(null);
    setTestedCleanup(false);
    setTestedDisposal(false);
    setResidentMood('idle');
    setStatusLine('Add litter near the bin, then test cleanup or resident disposal');
    setStatusSub('');
    setCameraPreset('basement_wide');
    setLighting('fluorescent');
    setCleanliness('clean');
    setShowFinale(false);
    placeResident(defaultResident());
  }, [stopBuzz]);

  return (
    <div className="diy-simulation-shell relative flex h-full min-h-0 flex-1 flex-col overflow-hidden">
      {!showFinale ? (
      <div ref={containerRef} className="relative min-h-0 flex-1 overflow-hidden">
        <DustbinHud
          cameraPreset={cameraPreset}
          onCameraPreset={setCameraPreset}
          onScenarioCleanup={handleScenarioCleanup}
          onScenarioDisposal={handleScenarioDisposal}
          onAddGarbage={handleAddGarbage}
          onSendResident={handleSendResident}
          onReset={handleReset}
          isNight={lighting === 'evening'}
          onToggleNight={() => setLighting((mode) => (mode === 'evening' ? 'fluorescent' : 'evening'))}
          scenarioRunning={scenarioRunning}
          groundGarbage={groundGarbage}
          addGarbageDisabled={scenarioRunning || groundGarbage}
          sendResidentDisabled={scenarioRunning || !programReady || !groundGarbage}
          programReady={programReady}
          isFullscreen={isFullscreen}
          center={
            <>
              <DustbinCanvas
                distanceCm={distanceCm}
                threshold={threshold}
                lidOpen={lidOpen}
                ledOn={ledOn}
                buzzerActive={buzzerActive}
                phase={phase}
                lighting={lighting}
                cleanliness={cleanliness}
                groundGarbage={groundGarbage}
                cameraPreset={cameraPreset}
                resident={resident}
                livePos={livePos}
              />
              <SimulationCameraHint />
              <SimulationFullscreenButton isFullscreen={isFullscreen} onToggle={toggleFullscreen} />
              {missionComplete ? (
                <div className="pointer-events-none absolute inset-0 z-20">
                  <div className="pointer-events-auto absolute bottom-3 right-3">
                    <button
                      type="button"
                      onClick={() => setShowFinale(true)}
                      className="diy-domain-btn-primary px-4 py-2.5 text-xs font-black shadow-lg"
                    >
                      🏆 Mission Complete
                    </button>
                  </div>
                </div>
              ) : null}
            </>
          }
        />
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
