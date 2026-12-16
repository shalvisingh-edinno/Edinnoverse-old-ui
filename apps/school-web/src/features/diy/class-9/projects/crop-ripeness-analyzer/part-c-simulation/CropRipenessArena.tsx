'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import {
  SimulationCameraHint,
  SimulationViewportActions,
  useSimulationFullscreen,
} from '@/features/diy/shared/simulation/SimulationFullscreenControls';
import { MissionCompleteButton } from '@/features/diy/shared/simulation/MissionCompleteButton';
import { playSimulationToolClick } from '@/features/diy/shared/simulation/playSimulationToolClick';
import { CropRipenessViewer3D } from './CropRipenessViewer3D';
import {
  executeCropRipenessProgram,
  loadCropRipenessArenaProgram,
} from './cropRipenessProgramExecution';
import {
  CRATE_SPOTS,
  CRATE_STAND,
  FILL_PER_ITEM,
  LAYOUT,
  PICKUP_THRESHOLD,
  RIPENESS_HEX,
  RIPENESS_LABEL,
  emptyCrateFills,
  emptyShiftStats,
  tomatoFor,
  nextShiftTomato,
  type CropCameraMode,
  type CropLighting,
  type CropSessionMode,
  type CropShiftStats,
  type CropStoryStep,
  type CrateFills,
  type RipenessKind,
  type TomatoSample,
} from './cropRipenessRuntime';

interface CropRipenessArenaProps {
  accent: string;
  onMissionComplete?: () => void;
}

function delay(ms: number) {
  return new Promise<void>((resolve) => window.setTimeout(resolve, ms));
}

function startScanSound() {
  stopScanSound();
  if (typeof window === 'undefined') return;
  try {
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.value = 1480;
    gain.gain.value = 0.0001;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    const pulse = () => {
      const now = ctx.currentTime;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.04, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);
    };
    pulse();
    const timer = window.setInterval(pulse, 170);
    scanSound = { ctx, osc, timer };
  } catch {
    /* optional */
  }
}

function stopScanSound() {
  if (!scanSound) return;
  window.clearInterval(scanSound.timer);
  try {
    scanSound.osc.stop();
    void scanSound.ctx.close();
  } catch {
    /* optional */
  }
  scanSound = null;
}

let scanSound: { ctx: AudioContext; osc: OscillatorNode; timer: number } | null = null;

function playTone(freq: number, durationMs: number, volume = 0.05) {
  if (typeof window === 'undefined') return;
  try {
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    osc.connect(gain);
    gain.connect(ctx.destination);
    const now = ctx.currentTime;
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + durationMs / 1000);
    osc.start(now);
    osc.stop(now + durationMs / 1000);
    window.setTimeout(() => void ctx.close(), durationMs + 80);
  } catch {
    /* optional */
  }
}

function lerp2(from: [number, number], to: [number, number], t: number): [number, number] {
  return [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t];
}

function easeInOut(t: number) {
  return t * t * (3 - 2 * t);
}

async function animateXZ(
  from: [number, number],
  to: [number, number],
  durationMs: number,
  onTick: (x: number, z: number) => void,
  alive: () => boolean,
  ease = true,
) {
  const start = performance.now();
  return new Promise<boolean>((resolve) => {
    const tick = (now: number) => {
      if (!alive()) {
        resolve(false);
        return;
      }
      const t = Math.min(1, (now - start) / durationMs);
      const [x, z] = lerp2(from, to, ease ? easeInOut(t) : t);
      onTick(x, z);
      if (t < 1) requestAnimationFrame(tick);
      else resolve(true);
    };
    requestAnimationFrame(tick);
  });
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

function ToolButton({
  label,
  hint,
  onClick,
  disabled,
  active,
  tone = 'neutral',
}: {
  label: string;
  hint?: string;
  onClick: () => void;
  disabled?: boolean;
  active?: boolean;
  tone?: 'neutral' | 'unripe' | 'partly' | 'ripe' | 'warn' | 'go' | 'accent';
}) {
  const tones: Record<string, { bg: string; border: string }> = {
    neutral: { bg: 'rgba(255,255,255,0.04)', border: 'rgba(255,255,255,0.12)' },
    unripe: { bg: 'rgba(34,197,94,0.14)', border: 'rgba(34,197,94,0.5)' },
    partly: { bg: 'rgba(249,115,22,0.16)', border: 'rgba(249,115,22,0.55)' },
    ripe: { bg: 'rgba(239,68,68,0.16)', border: 'rgba(239,68,68,0.55)' },
    warn: { bg: 'rgba(251,191,36,0.16)', border: 'rgba(251,191,36,0.55)' },
    go: { bg: 'rgba(16,185,129,0.18)', border: 'rgba(16,185,129,0.55)' },
    accent: { bg: 'rgba(96,165,250,0.16)', border: 'rgba(96,165,250,0.5)' },
  };
  const t = tones[tone] ?? tones.neutral!;
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="rounded-xl px-2.5 py-2 text-left text-[11px] font-bold disabled:cursor-not-allowed disabled:opacity-40"
      style={{
        background: active ? 'rgba(52,211,153,0.22)' : t.bg,
        border: `1px solid ${active ? 'rgba(52,211,153,0.7)' : t.border}`,
      }}
    >
      {label}
      {hint ? (
        <span className="mt-0.5 block text-[9px] font-semibold text-slate-300/85">{hint}</span>
      ) : null}
    </button>
  );
}

export function CropRipenessArena({ accent, onMissionComplete }: CropRipenessArenaProps) {
  const { containerRef, isFullscreen, toggleFullscreen } = useSimulationFullscreen();
  const genRef = useRef(0);
  const beginFlow = useCallback(() => {
    genRef.current += 1;
    const token = genRef.current;
    return () => genRef.current === token;
  }, []);

  const program = useMemo(() => loadCropRipenessArenaProgram(), []);

  const [sessionMode, setSessionMode] = useState<CropSessionMode>('ready');
  const [cameraMode, setCameraMode] = useState<CropCameraMode>('packing');
  const [lighting, setLighting] = useState<CropLighting>('day');
  const [storyStep, setStoryStep] = useState<CropStoryStep>('idle');
  const [scanIndex, setScanIndex] = useState(0);
  const [sample, setSample] = useState<TomatoSample | null>(null);
  const [feedToken, setFeedToken] = useState(0);
  const [fills, setFills] = useState<CrateFills>(() => emptyCrateFills());
  const [stats, setStats] = useState<CropShiftStats>(() => emptyShiftStats());
  const [ripeningCount, setRipeningCount] = useState(0);
  const [holdingCount, setHoldingCount] = useState(0);
  const [dispatchCount, setDispatchCount] = useState(0);
  const [packedRipeReady, setPackedRipeReady] = useState(0);
  const [missionReady, setMissionReady] = useState(false);
  const [statusLine, setStatusLine] = useState(
    'Test Unripe, Partly Ripe, and Ripe tomatoes, then start the sorting shift.',
  );
  const [sceneBanner, setSceneBanner] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const [shiftIndex, setShiftIndex] = useState(0);

  const [bedLoads, setBedLoads] = useState<Array<Exclude<RipenessKind, 'recheck'>>>([]);
  const [truckVisible, setTruckVisible] = useState(false);
  const [truckYaw, setTruckYaw] = useState(Math.PI / 2);
  const [truckX, setTruckX] = useState(LAYOUT.truckOff[0]);
  const [truckZ, setTruckZ] = useState(LAYOUT.truckOff[2]);
  const [clearanceVisible, setClearanceVisible] = useState(false);
  const [clearanceX, setClearanceX] = useState(LAYOUT.truckGate[0]);
  const [clearanceZ, setClearanceZ] = useState(LAYOUT.truckGate[2]);
  const [clearancePlayKey, setClearancePlayKey] = useState(0);
  const [clearanceYaw, setClearanceYaw] = useState(Math.PI);
  const [clearancePose, setClearancePose] = useState<'walk' | 'pick' | 'place' | 'idle' | 'throw'>('idle');
  const [flyingCrateKind, setFlyingCrateKind] = useState<Exclude<RipenessKind, 'recheck'>>('ripe');
  const [flyingCratePhase, setFlyingCratePhase] = useState<'ground' | 'carry' | 'released'>('ground');
  const [flyingCrateVisible, setFlyingCrateVisible] = useState(false);
  const [flyingCrateGround, setFlyingCrateGround] = useState<[number, number, number]>([
    CRATE_SPOTS.ripe.x,
    0,
    CRATE_SPOTS.ripe.z,
  ]);
  const [flyingCrateTarget, setFlyingCrateTarget] = useState<[number, number, number]>(LAYOUT.dispatch);

  const sessionRef = useRef(sessionMode);
  const pauseRef = useRef(false);
  const endShiftRef = useRef(false);
  const fillsRef = useRef(fills);
  const collectingLoopRef = useRef(false);
  const runningRef = useRef(false);
  const handlingLockRef = useRef(false);
  const dropResolver = useRef<((kind: RipenessKind) => void) | null>(null);

  useEffect(() => {
    sessionRef.current = sessionMode;
  }, [sessionMode]);
  useEffect(() => {
    fillsRef.current = fills;
  }, [fills]);

  const probe = useMemo(() => executeCropRipenessProgram(program, sample), [program, sample]);
  const display = useMemo(
    () =>
      executeCropRipenessProgram(
        program,
        storyStep === 'sensing' || storyStep === 'sorting' || storyStep === 'dropped'
          ? sample
          : null,
      ),
    [program, sample, storyStep],
  );

  useEffect(() => {
    return () => {
      genRef.current += 1;
    };
  }, []);

  const applySort = useCallback((classification: RipenessKind) => {
    setStats((s) => ({
      ...s,
      scanned: s.scanned + 1,
      unripe: s.unripe + (classification === 'unripe' ? 1 : 0),
      partly: s.partly + (classification === 'partly' ? 1 : 0),
      ripe: s.ripe + (classification === 'ripe' ? 1 : 0),
      rechecked: s.rechecked + (classification === 'recheck' ? 1 : 0),
    }));
    if (classification === 'recheck') return;
    const next = {
      ...fillsRef.current,
      [classification]: Math.min(100, fillsRef.current[classification] + FILL_PER_ITEM),
    };
    fillsRef.current = next;
    setFills(next);
  }, []);

  const maybeRequireHandling = useCallback(() => {
    if (fillsRef.current.ripe < PICKUP_THRESHOLD) return false;
    setSessionMode('handling_needed');
    sessionRef.current = 'handling_needed';
    setSceneBanner('Ripe Crate Full — Handling Required');
    setStatusLine(`Ripe crate reached ${PICKUP_THRESHOLD}%. Call Crate Handling Team.`);
    return true;
  }, []);

  const waitForDrop = useCallback((kind: RipenessKind) => {
    return new Promise<RipenessKind>((resolve) => {
      dropResolver.current = resolve;
      flushSync(() => {
        setSample(tomatoFor(kind));
        setFeedToken((t) => t + 1);
        setScanIndex(0);
        setStoryStep('feeding');
        setCameraMode('analyzer');
      });
    });
  }, []);

  const handlePhaseComplete = useCallback(
    (phase: CropStoryStep) => {
      if (phase === 'feeding') {
        setStoryStep('sensing');
        startScanSound();
        setStatusLine('Scanning at the color sensor…');
        return;
      }
      if (phase === 'sensing') {
        stopScanSound();
        setStoryStep('sorting');
        playTone(1180, 90, 0.045);
        setStatusLine('Color detected. The worker is taking this tomato to its crate.');
        return;
      }
      if (phase === 'sorting') {
        setStoryStep('dropped');
        return;
      }
      if (phase === 'dropped') {
        const result = executeCropRipenessProgram(program, sample);
        if (result.classification) {
          applySort(result.classification);
          playTone(result.ledOn ? 880 : 620, 120, 0.05);
          const crateFull = maybeRequireHandling();
          if (!crateFull) {
            setStatusLine(
              result.classification === 'recheck'
                ? 'CHECK AGAIN — tomato moved to the recheck tray.'
                : `Worker sorted tomato into the ${RIPENESS_LABEL[result.classification]} crate.`,
            );
          }
        }
        setStoryStep('idle');
        const kind = result.classification ?? sample?.kind ?? 'unripe';
        dropResolver.current?.(kind);
        dropResolver.current = null;
        setSample(null);
      }
    },
    [applySort, maybeRequireHandling, program, sample],
  );

  const runScan = useCallback(
    async (chosen: TomatoSample) => {
      if (!probe.programReady || runningRef.current) return false;
      const isAlive = beginFlow();
      runningRef.current = true;
      setRunning(true);
      setStatusLine(`Worker scans a ${RIPENESS_LABEL[chosen.kind].toLowerCase()} tomato…`);
      await waitForDrop(chosen.kind);
      if (!isAlive()) {
        runningRef.current = false;
        setRunning(false);
        return false;
      }
      runningRef.current = false;
      setRunning(false);
      return true;
    },
    [beginFlow, probe.programReady, waitForDrop],
  );

  const runShiftLoop = useCallback(async () => {
    if (collectingLoopRef.current) return;
    collectingLoopRef.current = true;
    let idx = shiftIndex;

    while (sessionRef.current === 'collecting') {
      if (endShiftRef.current) {
        endShiftRef.current = false;
        setSessionMode('shift_done');
        sessionRef.current = 'shift_done';
        setStatusLine('Sorting shift completed.');
        setSceneBanner(null);
        break;
      }
      if (pauseRef.current) {
        pauseRef.current = false;
        setSessionMode('paused');
        sessionRef.current = 'paused';
        setStatusLine('Sorting line paused. No new tomatoes reach the scanner.');
        break;
      }
      if (maybeRequireHandling()) break;

      const next = nextShiftTomato(idx);
      idx += 1;
      setShiftIndex(idx);
      setStatusLine('Workers load tomatoes onto the roller line…');
      setCameraMode('analyzer');
      await delay(350);
      const ok = await runScan(next);
      if (!ok) break;
      await delay(80);
      if (maybeRequireHandling()) break;
    }

    collectingLoopRef.current = false;
  }, [maybeRequireHandling, runScan, shiftIndex]);

  const canTest =
    probe.programReady &&
    !running &&
    sessionMode !== 'collecting' &&
    sessionMode !== 'handling' &&
    sessionMode !== 'dispatching' &&
    sessionMode !== 'handling_needed' &&
    sessionMode !== 'shift_done';

  const testTomato = useCallback(
    (kind: Exclude<RipenessKind, 'recheck'>) => {
      if (!canTest) return;
      playSimulationToolClick();
      void (async () => {
        await runScan(tomatoFor(kind));
        maybeRequireHandling();
      })();
    },
    [canTest, maybeRequireHandling, runScan],
  );

  const startShift = useCallback(() => {
    if (!probe.programReady || running) return;
    if (sessionMode !== 'ready' && sessionMode !== 'paused' && sessionMode !== 'handled') return;
    playSimulationToolClick();
    pauseRef.current = false;
    endShiftRef.current = false;
    setSessionMode('collecting');
    sessionRef.current = 'collecting';
    setSceneBanner(null);
    setStatusLine(
      sessionMode === 'handled'
        ? 'Resume Sorting Line — tomatoes continue through the analyzer.'
        : 'Start Sorting Shift — workers pour tomatoes onto the roller tray.',
    );
    setCameraMode('analyzer');
    void runShiftLoop();
  }, [probe.programReady, runShiftLoop, running, sessionMode]);

  const pauseLine = useCallback(() => {
    if (sessionMode !== 'collecting') return;
    playSimulationToolClick();
    pauseRef.current = true;
    setStatusLine('Pausing after the current tomato…');
  }, [sessionMode]);

  const faceToward = (from: [number, number], to: [number, number]) =>
    Math.atan2(to[0] - from[0], to[1] - from[1]);

  const walkMs = (from: [number, number], to: [number, number]) => {
    const dist = Math.hypot(to[0] - from[0], to[1] - from[1]);
    return Math.round(Math.max(900, (dist / 0.95) * 1000));
  };

  const ripeCrateFull = fills.ripe >= PICKUP_THRESHOLD;

  const callHandling = useCallback(() => {
    if (handlingLockRef.current || running) return;
    if (fillsRef.current.ripe < PICKUP_THRESHOLD) return;
    if (
      sessionMode === 'handling' ||
      sessionMode === 'dispatching' ||
      sessionMode === 'collecting' ||
      sessionMode === 'shift_done'
    ) {
      return;
    }
    const kind = 'ripe' as const;
    handlingLockRef.current = true;

    playSimulationToolClick();
    setMissionReady(true);
    void (async () => {
      const isAlive = beginFlow();
      setRunning(true);
      runningRef.current = true;
      setSessionMode('handling');
      sessionRef.current = 'handling';
      setSceneBanner('Crate Handling in Progress — Please Wait');
      setStatusLine('Calling the crate handling team…');
      setCameraMode('handling');
      setClearanceVisible(false);
      await delay(400);
      if (!isAlive()) {
        setRunning(false);
        runningRef.current = false;
        handlingLockRef.current = false;
        return;
      }

      setTruckVisible(true);
      setTruckYaw(Math.PI / 2);
      setTruckX(LAYOUT.truckOff[0]);
      setTruckZ(LAYOUT.truckOff[2]);
      setStatusLine('Delivery truck arriving outside…');
      await animateXZ(
        [LAYOUT.truckOff[0], LAYOUT.truckOff[2]],
        [LAYOUT.truckPark[0], LAYOUT.truckPark[2]],
        3200,
        (x, z) => {
          setTruckX(x);
          setTruckZ(z);
        },
        isAlive,
      );
      if (!isAlive()) {
        setRunning(false);
        runningRef.current = false;
        handlingLockRef.current = false;
        return;
      }
      setStatusLine('Truck turning toward the gate…');
      await animateXZ(
        [Math.PI / 2, 0],
        [Math.PI, 0],
        1000,
        (yaw) => setTruckYaw(yaw),
        isAlive,
      );

      const gate: [number, number] = [LAYOUT.mainGate[0], LAYOUT.mainGate[2]];
      const bedStand: [number, number] = [LAYOUT.truckPark[0], LAYOUT.truckBed[2] + 0.85];
      /** Open floor past the crate row, so the handler never cuts through a bucket. */
      const clearLane: [number, number] = [gate[0], -2.05];
      const besideCrate: [number, number] = [CRATE_SPOTS.ripe.x, -2.05];

      const stand: [number, number] = [CRATE_STAND[kind][0], CRATE_STAND[kind][2]];
      const cratePos: [number, number, number] = [CRATE_SPOTS[kind].x, 0, CRATE_SPOTS[kind].z];
      flushSync(() => {
        setClearanceVisible(true);
        setClearanceX(gate[0]);
        setClearanceZ(gate[1]);
        setClearancePose('walk');
        setClearancePlayKey((k) => k + 1);
        setClearanceYaw(faceToward(gate, stand));
      });
      setCameraMode('handling');
      setStatusLine('Handler at the main gate…');
      await delay(280);
      if (!isAlive()) {
        setRunning(false);
        runningRef.current = false;
        handlingLockRef.current = false;
        return;
      }

      const walkPath = async (
        points: [number, number][],
        status: string,
        arrive: 'pick' | 'place',
      ) => {
        setStatusLine(status);
        flushSync(() => {
          setClearanceVisible(true);
          setClearancePose('walk');
          setClearancePlayKey((k) => k + 1);
          setClearanceX(points[0][0]);
          setClearanceZ(points[0][1]);
          setClearanceYaw(faceToward(points[0], points[1]));
        });
        for (let i = 0; i < points.length - 1; i += 1) {
          const from = points[i];
          const to = points[i + 1];
          const ok = await animateXZ(
            from,
            to,
            walkMs(from, to),
            (x, z) => {
              setClearanceX(x);
              setClearanceZ(z);
              setClearanceYaw(faceToward([x, z], to));
            },
            isAlive,
            false,
          );
          if (!ok) return false;
        }
        const end = points[points.length - 1];
        flushSync(() => {
          setClearanceX(end[0]);
          setClearanceZ(end[1]);
          setClearancePose(arrive);
          setClearancePlayKey((k) => k + 1);
        });
        return isAlive();
      };

      setFlyingCrateKind(kind);
      setFlyingCrateGround(cratePos);
      setFlyingCrateTarget([LAYOUT.truckBed[0], LAYOUT.truckBed[1], LAYOUT.truckBed[2]]);
      setFlyingCratePhase('ground');
      setFlyingCrateVisible(false);

      if (!(await walkPath([gate, clearLane, besideCrate, stand], 'Walking in for the ripe crate…', 'pick'))) {
        setRunning(false);
        runningRef.current = false;
        handlingLockRef.current = false;
        return;
      }

      setStatusLine('Picking up the full ripe crate…');
      flushSync(() => {
        setClearancePose('pick');
        setClearanceYaw(faceToward(stand, [cratePos[0], cratePos[2]]));
      });
      await delay(1100);
      if (!isAlive()) {
        setRunning(false);
        runningRef.current = false;
        handlingLockRef.current = false;
        return;
      }
      setFills((prev) => {
        const next = { ...prev, ripe: 0 };
        fillsRef.current = next;
        return next;
      });
      setFlyingCrateVisible(true);
      setFlyingCratePhase('carry');

      if (!(await walkPath([stand, besideCrate, clearLane, gate, bedStand], 'Carrying the crate out to the truck…', 'place'))) {
        setRunning(false);
        runningRef.current = false;
        handlingLockRef.current = false;
        return;
      }

      flushSync(() => {
        setClearancePose('place');
        setClearanceYaw(faceToward(bedStand, [LAYOUT.truckPark[0], LAYOUT.truckPark[2]]));
      });
      setStatusLine('Setting the crate into the truck…');
      setFlyingCratePhase('released');
      await delay(1100);
      if (!isAlive()) {
        setRunning(false);
        runningRef.current = false;
        handlingLockRef.current = false;
        return;
      }
      setFlyingCrateVisible(false);
      setBedLoads((prev) => [...prev, kind]);
      setStats((s) => ({ ...s, ripeCratesDispatched: s.ripeCratesDispatched + 1 }));
      setClearanceVisible(false);

      if (!isAlive()) {
        setRunning(false);
        runningRef.current = false;
        handlingLockRef.current = false;
        return;
      }

      await delay(200);
      setClearanceVisible(false);
      setStatusLine('Truck turning to leave…');
      await animateXZ([Math.PI, 0], [Math.PI + Math.PI / 2, 0], 1100, (yaw) => setTruckYaw(yaw), isAlive);
      setStatusLine('Truck leaving with the full crate…');
      await animateXZ(
        [LAYOUT.truckPark[0], LAYOUT.truckPark[2]],
        [LAYOUT.truckExit[0], LAYOUT.truckExit[2]],
        2200,
        (x, z) => {
          setTruckX(x);
          setTruckZ(z);
        },
        isAlive,
      );
      setTruckVisible(false);
      setTruckX(LAYOUT.truckOff[0]);
      setTruckZ(LAYOUT.truckOff[2]);
      setStats((s) => ({ ...s, handlingsCompleted: s.handlingsCompleted + 1 }));
      setSceneBanner(null);
      setStatusLine('Crate is in the truck. Select Resume Sorting Line.');
      setSessionMode('handled');
      sessionRef.current = 'handled';
      setCameraMode('packing');
      setRunning(false);
      runningRef.current = false;
      handlingLockRef.current = false;
    })();
  }, [beginFlow, running, sessionMode]);

  const sendDispatch = useCallback(() => {
    if (packedRipeReady < 1 || running || sessionMode === 'collecting' || sessionMode === 'handling') return;
    playSimulationToolClick();
    void (async () => {
      const isAlive = beginFlow();
      setRunning(true);
      runningRef.current = true;
      setSessionMode('dispatching');
      sessionRef.current = 'dispatching';
      setSceneBanner('Send Order for Dispatch');
      setStatusLine('Calling the delivery vehicle for ripe crates…');
      setCameraMode('truck');

      setTruckVisible(true);
      setTruckYaw(Math.PI / 2);
      setTruckX(LAYOUT.truckOff[0]);
      setTruckZ(LAYOUT.truckOff[2]);
      await animateXZ(
        [LAYOUT.truckOff[0], LAYOUT.truckOff[2]],
        [LAYOUT.truckPark[0], LAYOUT.truckPark[2]],
        2200,
        (x, z) => {
          setTruckX(x);
          setTruckZ(z);
        },
        isAlive,
      );
      if (!isAlive()) {
        setRunning(false);
        runningRef.current = false;
        return;
      }
      setTruckYaw(Math.PI);

      const from: [number, number] = [LAYOUT.standDispatch[0], -2.05];
      const gate: [number, number] = [LAYOUT.truckGate[0], LAYOUT.truckGate[2]];
      flushSync(() => {
        setClearanceVisible(true);
        setClearanceX(from[0]);
        setClearanceZ(from[1]);
        setClearancePose('walk');
        setClearancePlayKey((k) => k + 1);
        setFlyingCrateKind('ripe');
        setFlyingCrateGround([LAYOUT.dispatch[0], 0, LAYOUT.dispatch[2]]);
        setFlyingCrateTarget([LAYOUT.truckBed[0], LAYOUT.truckBed[1], LAYOUT.truckBed[2]]);
        setFlyingCrateVisible(true);
        setFlyingCratePhase('carry');
      });
      setStatusLine('Workers load packed ripe crates into the delivery vehicle.');

      const ok = await animateXZ(
        from,
        gate,
        walkMs(from, gate),
        (x, z) => {
          setClearanceX(x);
          setClearanceZ(z);
          setClearanceYaw(faceToward([x, z], gate));
        },
        isAlive,
        false,
      );
      if (!ok) {
        setRunning(false);
        runningRef.current = false;
        return;
      }

      flushSync(() => {
        setClearancePose('place');
        setClearancePlayKey((k) => k + 1);
      });
      await delay(900);
      if (!isAlive()) {
        setRunning(false);
        runningRef.current = false;
        return;
      }
      setFlyingCratePhase('released');
      await delay(500);
      setFlyingCrateVisible(false);
      setBedLoads((prev) => [...prev, 'ripe']);
      setDispatchCount((n) => Math.max(0, n - 1));
      setPackedRipeReady((n) => Math.max(0, n - 1));
      setStats((s) => ({ ...s, ripeCratesDispatched: s.ripeCratesDispatched + 1 }));
      setClearanceVisible(false);

      setStatusLine('Delivery vehicle turning to leave…');
      await animateXZ([Math.PI, 0], [Math.PI + Math.PI / 2, 0], 1100, (yaw) => setTruckYaw(yaw), isAlive);
      setStatusLine('Delivery vehicle leaving with the order…');
      await animateXZ(
        [LAYOUT.truckPark[0], LAYOUT.truckPark[2]],
        [LAYOUT.truckExit[0], LAYOUT.truckExit[2]],
        1800,
        (x, z) => {
          setTruckX(x);
          setTruckZ(z);
        },
        isAlive,
      );
      setTruckVisible(false);
      setTruckX(LAYOUT.truckOff[0]);
      setTruckZ(LAYOUT.truckOff[2]);
      setSceneBanner(null);
      setStatusLine('Ripe crate order dispatched.');
      setSessionMode('handled');
      sessionRef.current = 'handled';
      setRunning(false);
      runningRef.current = false;
    })();
  }, [beginFlow, packedRipeReady, running, sessionMode]);

  const endShift = useCallback(() => {
    if (sessionMode === 'collecting') {
      playSimulationToolClick();
      endShiftRef.current = true;
      setStatusLine('Ending shift after the current tomato…');
      return;
    }
    if (sessionMode === 'paused' || sessionMode === 'handled' || sessionMode === 'ready') {
      playSimulationToolClick();
      setSessionMode('shift_done');
      sessionRef.current = 'shift_done';
      setSceneBanner(null);
      setStatusLine('Sorting Shift Completed.');
    }
  }, [sessionMode]);

  const startNewShift = useCallback(() => {
    playSimulationToolClick();
    genRef.current += 1;
    setSessionMode('ready');
    sessionRef.current = 'ready';
    setFills(emptyCrateFills());
    fillsRef.current = emptyCrateFills();
    setStats(emptyShiftStats());
    setRipeningCount(0);
    setHoldingCount(0);
    setDispatchCount(0);
    setPackedRipeReady(0);
    setShiftIndex(0);
    setStoryStep('idle');
    setSample(null);
    setSceneBanner(null);
    setRunning(false);
    runningRef.current = false;
    handlingLockRef.current = false;
    setClearanceVisible(false);
    setBedLoads([]);
    setTruckVisible(false);
    setTruckYaw(Math.PI / 2);
    setTruckX(LAYOUT.truckOff[0]);
    setTruckZ(LAYOUT.truckOff[2]);
    setStatusLine('New tomato-sorting session ready.');
    setCameraMode('packing');
  }, []);

  const submitProject = useCallback(() => {
    if (!onMissionComplete) return;
    playSimulationToolClick();
    onMissionComplete();
  }, [onMissionComplete]);

  const sessionLabel: Record<CropSessionMode, string> = {
    ready: 'Ready',
    collecting: 'Sorting',
    paused: 'Line paused',
    handling_needed: 'Crate handling needed',
    handling: 'Handling crates',
    handled: 'Ready to resume',
    dispatching: 'Dispatching',
    shift_done: 'Shift done',
  };

  const toolHint = !probe.programReady
    ? 'Complete Part B so the analyzer can classify Unripe / Partly Ripe / Ripe.'
    : sessionMode === 'handling_needed'
      ? 'The ripe crate is full. Call Crate Handling Team.'
      : sessionMode === 'handled'
        ? packedRipeReady > 0
          ? 'Resume the line, send ripe crates for dispatch, or end the shift.'
          : 'Resume Sorting Line or End Sorting Shift.'
        : sessionMode === 'shift_done'
          ? 'Start New Shift or Submit Project.'
          : statusLine;

  return (
    <div
      ref={containerRef}
      className="flex h-full min-h-0 flex-col overflow-hidden bg-[#06080f] text-white"
      style={isFullscreen ? { width: '100vw', height: '100vh' } : undefined}
    >
      <div className="flex min-h-0 flex-1 overflow-hidden">
        <aside
          className="flex w-52 shrink-0 flex-col gap-1.5 overflow-y-auto border-r border-white/6 p-2 sm:w-56"
          style={{ background: 'rgba(0,0,0,0.45)' }}
        >
          <p className="m-0 px-1 text-[10px] font-black uppercase tracking-widest" style={{ color: accent }}>
            Simulation Tools
          </p>

          <div className="flex gap-1">
            <ToolButton
              label="Day"
              active={lighting === 'day'}
              tone="warn"
              onClick={() => {
                playSimulationToolClick();
                setLighting('day');
              }}
            />
            <ToolButton
              label="Night"
              active={lighting === 'night'}
              tone="accent"
              onClick={() => {
                playSimulationToolClick();
                setLighting('night');
              }}
            />
          </div>

          {(
            [
              ['packing', 'Packing Centre View'],
              ['inside', 'Inside Warehouse'],
              ['analyzer', 'Analyzer View'],
              ['crate', 'Crate View'],
            ] as const
          ).map(([id, label]) => (
            <ToolButton
              key={id}
              label={label}
              hint={
                id === 'packing'
                  ? 'Full yard look — warehouse, grass & trees'
                  : id === 'inside'
                    ? 'Step inside the hall — machine & worker only'
                    : undefined
              }
              active={cameraMode === id}
              tone={id === 'inside' ? 'go' : 'neutral'}
              onClick={() => {
                playSimulationToolClick();
                setCameraMode(id);
              }}
            />
          ))}

          <p className="m-0 mt-1 px-1 text-[9px] font-black uppercase tracking-widest text-emerald-400">
            Tomato Tests
          </p>
          <ToolButton
            label="Test Unripe Tomato"
            hint="Green tomato → Unripe crate"
            tone="unripe"
            disabled={!canTest}
            onClick={() => testTomato('unripe')}
          />
          <ToolButton
            label="Test Partly Ripe Tomato"
            hint="Orange-red tomato → Partly Ripe crate"
            tone="partly"
            disabled={!canTest}
            onClick={() => testTomato('partly')}
          />
          <ToolButton
            label="Test Ripe Tomato"
            hint="Red tomato — LED ON if ripe"
            tone="ripe"
            disabled={!canTest}
            onClick={() => testTomato('ripe')}
          />

          <p className="m-0 mt-1 px-1 text-[9px] font-black uppercase tracking-widest text-sky-300">
            Sorting Shift
          </p>
          <ToolButton
            label={sessionMode === 'handled' ? 'Resume Sorting Line' : 'Start Sorting Shift'}
            hint="Tomatoes pass the analyzer one at a time"
            tone="go"
            disabled={
              !probe.programReady ||
              running ||
              (sessionMode !== 'ready' && sessionMode !== 'paused' && sessionMode !== 'handled')
            }
            onClick={startShift}
          />
          <ToolButton
            label="Pause Sorting Line"
            hint="Stops new tomatoes at the scanner"
            disabled={sessionMode !== 'collecting'}
            onClick={pauseLine}
          />
          <ToolButton
            label="Call Crate Handling Team"
            hint={
              ripeCrateFull
                ? 'Ripe crate is full — truck arrives'
                : `Turns on when the ripe crate is full (${PICKUP_THRESHOLD}%)`
            }
            tone="warn"
            disabled={
              !ripeCrateFull ||
              running ||
              sessionMode === 'handling' ||
              sessionMode === 'dispatching' ||
              sessionMode === 'collecting' ||
              sessionMode === 'shift_done'
            }
            onClick={callHandling}
          />
          <ToolButton
            label="Send Order for Dispatch"
            hint="Load packed ripe crates into the truck"
            tone="accent"
            disabled={packedRipeReady < 1 || running || sessionMode === 'collecting' || sessionMode === 'handling'}
            onClick={sendDispatch}
          />
          <ToolButton
            label="End Sorting Shift"
            disabled={
              sessionMode !== 'collecting' &&
              sessionMode !== 'paused' &&
              sessionMode !== 'handled' &&
              sessionMode !== 'ready'
            }
            onClick={endShift}
          />

          <p className="m-0 mt-1 px-1 text-[9px] font-black uppercase tracking-widest text-violet-300">
            Session
          </p>
          <ToolButton
            label="Start New Shift"
            tone="accent"
            disabled={sessionMode !== 'shift_done'}
            onClick={startNewShift}
          />
          <ToolButton
            label="Submit Project"
            hint="Open happy ending"
            tone="go"
            disabled={sessionMode !== 'shift_done' || !onMissionComplete}
            onClick={submitProject}
          />

          {!probe.programReady ? (
            <p className="m-0 rounded-lg bg-amber-950/50 px-2 py-1.5 text-[10px] font-semibold text-amber-200">
              Complete Part B to unlock tomato tests and the sorting shift.
            </p>
          ) : null}

          <div className="mt-1 space-y-1.5">
            <SensorRow label="Session" value={sessionLabel[sessionMode]} highlight={accent} />
            <SensorRow label="OLED" value={display.oledLine} highlight={display.ledOn ? '#facc15' : '#86efac'} />
            <SensorRow label="LED" value={display.ledOn ? 'ON' : 'OFF'} highlight={display.ledOn ? '#facc15' : '#94a3b8'} />
            <SensorRow label="Unripe crate" value={`${fills.unripe}%`} highlight={RIPENESS_HEX.unripe} />
            <SensorRow label="Partly Ripe crate" value={`${fills.partly}%`} highlight={RIPENESS_HEX.partly} />
            <SensorRow label="Ripe crate" value={`${fills.ripe}%`} highlight={RIPENESS_HEX.ripe} />
          </div>

          <p className="m-0 mt-1 px-1 text-[9px] font-black uppercase tracking-widest text-amber-300">
            {sessionMode === 'shift_done' ? 'Final Shift Result' : 'Shift Result (Live)'}
          </p>
          <div className="space-y-1.5">
            <SensorRow label="Total Tomatoes Scanned" value={`${stats.scanned}`} />
            <SensorRow label="Unripe Tomatoes" value={`${stats.unripe}`} highlight="#86efac" />
            <SensorRow label="Partly Ripe Tomatoes" value={`${stats.partly}`} highlight="#fdba74" />
            <SensorRow label="Ripe Tomatoes" value={`${stats.ripe}`} highlight="#fca5a5" />
            <SensorRow label="Tomatoes Rechecked" value={`${stats.rechecked}`} highlight="#fde68a" />
            <SensorRow label="Ripe Crates Dispatched" value={`${stats.ripeCratesDispatched}`} highlight="#7dd3fc" />
          </div>

          <p className="mt-auto rounded-lg border border-cyan-500/30 bg-slate-900/80 px-2.5 py-2 text-[10px] leading-snug text-slate-200">
            {toolHint}
          </p>
        </aside>

        <div className="relative min-h-0 flex-1 overflow-hidden">
          <div className="pointer-events-none absolute inset-x-0 top-3 z-30 flex justify-center px-3">
            <div
              className="flex max-w-xl flex-col items-center gap-1 rounded-2xl border px-4 py-2.5 shadow-2xl backdrop-blur-md"
              style={{
                background: 'linear-gradient(135deg, rgba(15,23,42,0.92), rgba(30,41,59,0.88))',
                borderColor: sceneBanner
                  ? 'rgba(251,191,36,0.45)'
                  : 'rgba(56,189,248,0.35)',
                boxShadow: '0 8px 32px rgba(0,0,0,0.45), inset 0 1px 0 rgba(255,255,255,0.06)',
              }}
            >
              <p className="m-0 text-center text-xs font-semibold leading-snug text-slate-100 sm:text-sm">
                {sceneBanner ?? statusLine}
              </p>
              <p className="m-0 text-center text-[10px] font-bold tracking-wide text-slate-300">
                Unripe {fills.unripe}% · Partly Ripe {fills.partly}% · Ripe {fills.ripe}% · Recheck{' '}
                {stats.rechecked}
              </p>
            </div>
          </div>
          <CropRipenessViewer3D
            cameraMode={cameraMode}
            lighting={lighting}
            sceneBanner={null}
            activeKind={sample?.kind ?? null}
            feedToken={feedToken}
            storyStep={storyStep}
            scanIndex={scanIndex}
            fills={fills}
            rechecked={stats.rechecked}
            oledLine={display.oledLine}
            ledOn={display.ledOn}
            ripeningCount={ripeningCount}
            holdingCount={holdingCount}
            dispatchCount={dispatchCount}
            clearanceVisible={clearanceVisible}
            clearanceX={clearanceX}
            clearanceZ={clearanceZ}
            clearancePlayKey={clearancePlayKey}
            clearanceYaw={clearanceYaw}
            clearancePose={clearancePose}
            flyingCrateKind={flyingCrateKind}
            flyingCratePhase={flyingCratePhase}
            flyingCrateVisible={flyingCrateVisible}
            flyingCrateGround={flyingCrateGround}
            flyingCrateTarget={flyingCrateTarget}
            bedLoads={bedLoads}
            truckX={truckX}
            truckZ={truckZ}
            truckVisible={truckVisible}
            truckYaw={truckYaw}
            onPhaseComplete={handlePhaseComplete}
          />
          <SimulationViewportActions isFullscreen={isFullscreen} onToggleFullscreen={toggleFullscreen} />
          <SimulationCameraHint />

          {missionReady && onMissionComplete ? (
            <MissionCompleteButton
              onClick={() => {
                playSimulationToolClick();
                onMissionComplete();
              }}
            />
          ) : null}

          {sessionMode === 'shift_done' ? (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-4">
              <div
                className="pointer-events-auto w-full max-w-sm rounded-2xl border border-emerald-400/40 px-5 py-4 shadow-2xl"
                style={{ background: 'rgba(6,10,18,0.94)' }}
              >
                <p className="m-0 text-sm font-black uppercase tracking-wide text-emerald-300">
                  Sorting Shift Completed
                </p>
                <ul className="mt-3 space-y-1.5 text-xs font-semibold text-slate-200">
                  <li className="flex justify-between gap-4">
                    <span>Total Tomatoes Scanned</span>
                    <span className="tabular-nums text-white">{stats.scanned}</span>
                  </li>
                  <li className="flex justify-between gap-4">
                    <span>Unripe Tomatoes</span>
                    <span className="tabular-nums text-emerald-300">{stats.unripe}</span>
                  </li>
                  <li className="flex justify-between gap-4">
                    <span>Partly Ripe Tomatoes</span>
                    <span className="tabular-nums text-orange-300">{stats.partly}</span>
                  </li>
                  <li className="flex justify-between gap-4">
                    <span>Ripe Tomatoes</span>
                    <span className="tabular-nums text-rose-300">{stats.ripe}</span>
                  </li>
                  <li className="flex justify-between gap-4">
                    <span>Tomatoes Rechecked</span>
                    <span className="tabular-nums text-amber-200">{stats.rechecked}</span>
                  </li>
                  <li className="flex justify-between gap-4">
                    <span>Ripe Crates Dispatched</span>
                    <span className="tabular-nums text-sky-300">{stats.ripeCratesDispatched}</span>
                  </li>
                </ul>
                <div className="mt-4 flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={startNewShift}
                    className="rounded-xl border border-sky-400/50 bg-sky-500/15 px-3 py-2 text-xs font-bold text-sky-100"
                  >
                    Start New Shift
                  </button>
                  {onMissionComplete ? (
                    <button
                      type="button"
                      onClick={submitProject}
                      className="rounded-xl border border-emerald-400/50 bg-emerald-500/20 px-3 py-2 text-xs font-bold text-emerald-100"
                    >
                      Submit Project
                    </button>
                  ) : null}
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
