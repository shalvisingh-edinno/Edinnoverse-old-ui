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
import { WasteSegViewer3D } from './WasteSegViewer3D';
import { residentHeldWasteWorld } from './WasteSegActors';
import {
  executeWasteSegProgram,
  loadWasteSegArenaProgram,
} from './wasteSegProgramExecution';
import {
  CENTER_SERVO,
  DETECT_DISTANCE_CM,
  DRY_WASTE_OPTIONS,
  emptyShiftStats,
  FILL_PER_ITEM,
  IDLE_DISTANCE_CM,
  LAYOUT,
  nextWasteSample,
  oledLines,
  PICKUP_THRESHOLD,
  WET_WASTE_OPTIONS,
  type WasteSample,
  type WasteSegCameraMode,
  type WasteSegLighting,
  type WasteSegPhase,
  type WasteSegSessionMode,
  type WasteSegShiftStats,
  type WasteType,
} from './wasteSegRuntime';

interface WasteSegArenaProps {
  accent: string;
  onMissionComplete?: () => void;
}

function delay(ms: number) {
  return new Promise<void>((resolve) => window.setTimeout(resolve, ms));
}

function playTone(freq: number, durationMs: number, volume = 0.055) {
  if (typeof window === 'undefined') return;
  try {
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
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
    // ignore audio failures
  }
}

function playDetectingSound() {
  playTone(980, 70, 0.045);
  window.setTimeout(() => playTone(1180, 70, 0.045), 110);
  window.setTimeout(() => playTone(980, 70, 0.04), 220);
  window.setTimeout(() => playTone(1320, 90, 0.05), 360);
}

function playClassifiedSound(isWet: boolean) {
  if (isWet) {
    playTone(660, 100, 0.05);
    window.setTimeout(() => playTone(880, 140, 0.055), 120);
  } else {
    playTone(740, 100, 0.05);
    window.setTimeout(() => playTone(520, 140, 0.055), 120);
  }
}

function lerp2(from: [number, number], to: [number, number], t: number): [number, number] {
  return [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t];
}

function lerp3(
  from: [number, number, number],
  to: [number, number, number],
  t: number,
): [number, number, number] {
  return [
    from[0] + (to[0] - from[0]) * t,
    from[1] + (to[1] - from[1]) * t,
    from[2] + (to[2] - from[2]) * t,
  ];
}

/** Smoothstep — removes linear-motion hitching on walks and throws. */
function easeInOut(t: number) {
  return t * t * (3 - 2 * t);
}

async function animateXZ(
  from: [number, number],
  to: [number, number],
  durationMs: number,
  onTick: (x: number, z: number) => void,
  alive: () => boolean,
) {
  const start = performance.now();
  return new Promise<boolean>((resolve) => {
    const tick = (now: number) => {
      if (!alive()) {
        resolve(false);
        return;
      }
      const t = Math.min(1, (now - start) / durationMs);
      const [x, z] = lerp2(from, to, easeInOut(t));
      onTick(x, z);
      if (t < 1) requestAnimationFrame(tick);
      else resolve(true);
    };
    requestAnimationFrame(tick);
  });
}

async function animatePos(
  from: [number, number, number],
  to: [number, number, number],
  durationMs: number,
  onTick: (p: [number, number, number]) => void,
  alive: () => boolean,
) {
  const start = performance.now();
  return new Promise<boolean>((resolve) => {
    const tick = (now: number) => {
      if (!alive()) {
        resolve(false);
        return;
      }
      const t = Math.min(1, (now - start) / durationMs);
      onTick(lerp3(from, to, easeInOut(t)));
      if (t < 1) requestAnimationFrame(tick);
      else resolve(true);
    };
    requestAnimationFrame(tick);
  });
}

function SensorRow({ label, value, highlight }: { label: string; value: string; highlight?: string }) {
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
  tone?: 'neutral' | 'wet' | 'dry' | 'warn' | 'go' | 'accent';
}) {
  const tones: Record<string, { bg: string; border: string }> = {
    neutral: { bg: 'rgba(255,255,255,0.04)', border: 'rgba(255,255,255,0.12)' },
    wet: { bg: 'rgba(34,197,94,0.14)', border: 'rgba(34,197,94,0.5)' },
    dry: { bg: 'rgba(37,99,235,0.14)', border: 'rgba(37,99,235,0.5)' },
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

function handPos(x: number, z: number): [number, number, number] {
  // Right-hand carry height for museum walkers (~1.78 m).
  return [x + 0.32, 0.98, z + 0.1];
}

function throwArc(
  from: [number, number, number],
  to: [number, number, number],
  t: number,
): [number, number, number] {
  const ease = t * t * (3 - 2 * t);
  return [
    from[0] + (to[0] - from[0]) * ease,
    from[1] + (to[1] - from[1]) * ease + Math.sin(t * Math.PI) * 0.7,
    from[2] + (to[2] - from[2]) * ease,
  ];
}

type DisposalResult =
  | { ok: false; cancelled?: boolean }
  | { ok: true; destination: WasteType; sample: WasteSample };

export function WasteSegArena({ accent, onMissionComplete }: WasteSegArenaProps) {
  const { containerRef, isFullscreen, toggleFullscreen } = useSimulationFullscreen();
  const genRef = useRef(0);
  const beginFlow = useCallback(() => {
    genRef.current += 1;
    const token = genRef.current;
    return () => genRef.current === token;
  }, []);

  const program = useMemo(() => loadWasteSegArenaProgram(), []);

  const [phase, setPhase] = useState<WasteSegPhase>('idle');
  const [sessionMode, setSessionMode] = useState<WasteSegSessionMode>('ready');
  const [cameraMode, setCameraMode] = useState<WasteSegCameraMode>('overview');
  const [lighting, setLighting] = useState<WasteSegLighting>('day');
  const [sample, setSample] = useState<WasteSample | null>(null);
  const [distanceCm, setDistanceCm] = useState(IDLE_DISTANCE_CM);
  const [moisture, setMoisture] = useState(0);
  const [servoAngle, setServoAngle] = useState(CENTER_SERVO);
  const [activeType, setActiveType] = useState<WasteType | null>(null);
  const [wastePos, setWastePos] = useState<[number, number, number]>(
    handPos(LAYOUT.residentStart[0], LAYOUT.residentStart[2]),
  );
  const [showItem, setShowItem] = useState(false);
  const [wetItems, setWetItems] = useState<WasteSample[]>([]);
  const [dryItems, setDryItems] = useState<WasteSample[]>([]);
  const [wetFill, setWetFill] = useState(0);
  const [dryFill, setDryFill] = useState(0);
  const [wetSendIndex, setWetSendIndex] = useState(0);
  const [drySendIndex, setDrySendIndex] = useState(0);
  const [stats, setStats] = useState<WasteSegShiftStats>(() => emptyShiftStats());
  const [missionReady, setMissionReady] = useState(false);
  const [statusLine, setStatusLine] = useState(
    'Test wet or dry waste, then open society waste collection.',
  );
  const [sceneBanner, setSceneBanner] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const [failReason, setFailReason] = useState<string | null>(null);
  const [residentX, setResidentX] = useState(LAYOUT.residentStart[0]);
  const [residentZ, setResidentZ] = useState(LAYOUT.residentStart[2]);
  const [residentWalking, setResidentWalking] = useState(false);
  const [residentCarrying, setResidentCarrying] = useState(false);
  const [residentThrowing, setResidentThrowing] = useState(false);
  /** Alternates Brandon / Nathan museum walkers each disposal. */
  const [residentModelIndex, setResidentModelIndex] = useState(0);
  const residentModelIndexRef = useRef(0);
  const [truckVisible, setTruckVisible] = useState(false);
  const [binsRolledOut, setBinsRolledOut] = useState(false);
  const [truckWetLoaded, setTruckWetLoaded] = useState(false);
  const [truckDryLoaded, setTruckDryLoaded] = useState(false);
  const [truckX, setTruckX] = useState(LAYOUT.truckOff[0]);
  const [truckZ, setTruckZ] = useState(LAYOUT.truckOff[2]);
  const [clearanceVisible, setClearanceVisible] = useState(false);
  const [clearanceX, setClearanceX] = useState(LAYOUT.truckPark[0]);
  const [clearanceZ, setClearanceZ] = useState(LAYOUT.truckPark[2]);
  const [clearancePlayKey, setClearancePlayKey] = useState(0);
  const [clearanceYaw, setClearanceYaw] = useState(Math.PI);
  const [clearancePose, setClearancePose] = useState<'walk' | 'idle' | 'throw'>('walk');
  const [flyingBinKind, setFlyingBinKind] = useState<'wet' | 'dry' | null>(null);
  const [flyingBinPhase, setFlyingBinPhase] = useState<'ground' | 'carry' | 'released'>(
    'ground',
  );
  const [flyingBinVisible, setFlyingBinVisible] = useState(false);

  const sessionRef = useRef(sessionMode);
  const pauseRef = useRef(false);
  const endShiftRef = useRef(false);
  const wetFillRef = useRef(0);
  const dryFillRef = useRef(0);
  const collectingLoopRef = useRef(false);

  useEffect(() => {
    sessionRef.current = sessionMode;
  }, [sessionMode]);
  useEffect(() => {
    wetFillRef.current = wetFill;
  }, [wetFill]);
  useEffect(() => {
    dryFillRef.current = dryFill;
  }, [dryFill]);

  const [oled1, oled2] = oledLines(phase, activeType);

  const programProbe = useMemo(
    () => executeWasteSegProgram(program, DETECT_DISTANCE_CM, moisture || 50, sample?.type ?? null),
    [program, moisture, sample],
  );

  useEffect(() => {
    return () => {
      genRef.current += 1;
    };
  }, []);

  const resetResidentHome = useCallback(() => {
    setResidentX(LAYOUT.residentStart[0]);
    setResidentZ(LAYOUT.residentStart[2]);
    setResidentWalking(false);
    setResidentCarrying(false);
    setResidentThrowing(false);
  }, []);

  const resetMachine = useCallback(() => {
    setDistanceCm(IDLE_DISTANCE_CM);
    setServoAngle(CENTER_SERVO);
    setActiveType(null);
    setShowItem(false);
    setPhase('idle');
    resetResidentHome();
  }, [resetResidentHome]);

  const applyFill = useCallback((destination: WasteType, chosen: WasteSample) => {
    const alreadyFull =
      (destination === 'wet' ? wetFillRef.current : dryFillRef.current) >= PICKUP_THRESHOLD;
    const bump = (prev: number) => (alreadyFull ? 100 : Math.min(100, prev + FILL_PER_ITEM));
    if (destination === 'wet') {
      setWetItems((list) => [...list, chosen]);
      setWetFill((prev) => {
        const next = bump(prev);
        wetFillRef.current = next;
        return next;
      });
      setStats((s) => ({
        ...s,
        itemsProcessed: s.itemsProcessed + 1,
        wetCount: s.wetCount + 1,
        overflowIncidents: s.overflowIncidents + (alreadyFull ? 1 : 0),
      }));
    } else {
      setDryItems((list) => [...list, chosen]);
      setDryFill((prev) => {
        const next = bump(prev);
        dryFillRef.current = next;
        return next;
      });
      setStats((s) => ({
        ...s,
        itemsProcessed: s.itemsProcessed + 1,
        dryCount: s.dryCount + 1,
        overflowIncidents: s.overflowIncidents + (alreadyFull ? 1 : 0),
      }));
    }
  }, []);

  const runDisposal = useCallback(
    async (chosen: WasteSample): Promise<DisposalResult> => {
      const isAlive = beginFlow();
      setRunning(true);
      setFailReason(null);
      setSample(chosen);
      setShowItem(true);
      // Brandon → Nathan → Brandon… one museum walker per disposal.
      const walkerIndex = residentModelIndexRef.current % 2;
      residentModelIndexRef.current = walkerIndex + 1;
      residentHeldWasteWorld.valid = false;
      setResidentModelIndex(walkerIndex);
      setResidentCarrying(true);
      setResidentThrowing(false);
      setCameraMode('follow');
      setPhase('approaching');
      setStatusLine(`Resident bringing ${chosen.label} to the segregator…`);

      const start: [number, number] = [LAYOUT.residentStart[0], LAYOUT.residentStart[2]];
      const approach: [number, number] = [
        LAYOUT.residentApproach[0],
        LAYOUT.residentApproach[2],
      ];
      setResidentX(start[0]);
      setResidentZ(start[1]);
      setWastePos(handPos(start[0], start[1]));
      setResidentWalking(true);

      const okWalk = await animateXZ(
        start,
        approach,
        4200,
        (x, z) => {
          setResidentX(x);
          setResidentZ(z);
          setWastePos(handPos(x, z));
        },
        isAlive,
      );
      if (!okWalk) {
        setRunning(false);
        setResidentWalking(false);
        return { ok: false, cancelled: true };
      }

      setResidentWalking(false);
      setCameraMode('machine');
      setPhase('throwing');
      setStatusLine(`Resident places ${chosen.label} into the dustbin…`);
      const fromHand: [number, number, number] = residentHeldWasteWorld.valid
        ? [
            residentHeldWasteWorld.position.x,
            residentHeldWasteWorld.position.y,
            residentHeldWasteWorld.position.z,
          ]
        : handPos(approach[0], approach[1]);
      setWastePos(fromHand);
      setResidentThrowing(true);
      setResidentCarrying(false);

      const inlet = [...LAYOUT.inlet] as [number, number, number];
      const throwOk = await new Promise<boolean>((resolve) => {
        const start = performance.now();
        const durationMs = 720;
        const tick = (now: number) => {
          if (!isAlive()) {
            resolve(false);
            return;
          }
          const t = Math.min(1, (now - start) / durationMs);
          setWastePos(throwArc(fromHand, inlet, easeInOut(t)));
          if (t < 1) requestAnimationFrame(tick);
          else resolve(true);
        };
        requestAnimationFrame(tick);
      });
      if (!throwOk) {
        setRunning(false);
        setResidentThrowing(false);
        return { ok: false, cancelled: true };
      }
      setResidentThrowing(false);
      setWastePos(inlet);
      await delay(120);

      setPhase('detecting');
      setDistanceCm(DETECT_DISTANCE_CM);
      setStatusLine('Ultrasonic detecting object…');
      playDetectingSound();
      await delay(320);
      playTone(1100, 60, 0.04);
      await delay(240);
      playTone(1250, 80, 0.045);
      await delay(260);
      if (!isAlive()) {
        setRunning(false);
        return { ok: false, cancelled: true };
      }

      setPhase('checking');
      setMoisture(chosen.moisture);
      setStatusLine('Moisture sensor classifying wet / dry…');
      playTone(880, 70, 0.04);
      await delay(200);
      playTone(990, 70, 0.04);
      await delay(200);
      playTone(1120, 90, 0.05);
      await delay(350);
      if (!isAlive()) {
        setRunning(false);
        return { ok: false, cancelled: true };
      }

      const result = executeWasteSegProgram(
        program,
        DETECT_DISTANCE_CM,
        chosen.moisture,
        chosen.type,
      );

      if (!result.programReady) {
        setPhase('failed');
        setFailReason('Arduino program incomplete — return to Block Programming.');
        setRunning(false);
        return { ok: false };
      }

      if (!result.objectDetected || !result.destination) {
        setPhase('failed');
        setFailReason('Object was not detected by the ultrasonic sensor.');
        setRunning(false);
        return { ok: false };
      }

      const destination = result.destination;
      playClassifiedSound(result.isWet);
      setActiveType(destination);
      setPhase('sorting');
      setServoAngle(result.servoAngle);
      setStatusLine(
        result.isWet
          ? 'WET detected — lid tilting to the wet compartment…'
          : 'DRY detected — lid tilting to the dry compartment…',
      );
      setCameraMode('bins');

      const binAlreadyFull =
        destination === 'wet'
          ? wetFillRef.current >= PICKUP_THRESHOLD
          : dryFillRef.current >= PICKUP_THRESHOLD;
      const binHome = destination === 'wet' ? LAYOUT.wetBin : LAYOUT.dryBin;
      const binPos: [number, number, number] = binAlreadyFull
        ? [binHome[0], 0.08, binHome[2] + 0.55]
        : [binHome[0], 0.35, binHome[2]];

      await animatePos([...LAYOUT.inlet], binPos, 850, setWastePos, isAlive);
      setPhase('dropped');
      await delay(550);
      if (!isAlive()) {
        setRunning(false);
        return { ok: false, cancelled: true };
      }

      applyFill(destination, chosen);

      setShowItem(false);
      if (binAlreadyFull) {
        setSceneBanner('Dustbin is full');
        setStatusLine(
          destination === 'wet'
            ? 'Wet dustbin is full — trash landed outside the bin.'
            : 'Dry dustbin is full — trash landed outside the bin.',
        );
      } else {
        const filledNow =
          (destination === 'wet' ? wetFillRef.current : dryFillRef.current) >= PICKUP_THRESHOLD;
        if (filledNow) setSceneBanner('Dustbin is full');
        setStatusLine(
          result.isWet
            ? `${chosen.label} sorted into the wet compartment.`
            : `${chosen.label} sorted into the dry compartment.`,
        );
      }
      setPhase('done');

      setCameraMode('follow');
      setResidentWalking(true);
      await animateXZ(
        approach,
        start,
        3800,
        (x, z) => {
          setResidentX(x);
          setResidentZ(z);
        },
        isAlive,
      );
      setResidentWalking(false);
      setCameraMode('overview');

      await delay(350);
      setServoAngle(CENTER_SERVO);
      setDistanceCm(IDLE_DISTANCE_CM);
      setPhase('idle');
      setActiveType(null);
      setSample(null);
      setRunning(false);
      return { ok: true, destination, sample: chosen };
    },
    [applyFill, beginFlow, program],
  );

  const maybeRequirePickup = useCallback(() => {
    const wetFull = wetFillRef.current >= PICKUP_THRESHOLD;
    const dryFull = dryFillRef.current >= PICKUP_THRESHOLD;
    if (wetFull && dryFull) {
      setSessionMode('pickup_needed');
      sessionRef.current = 'pickup_needed';
      setSceneBanner('Both Dustbins Full — Pickup Required');
      setStatusLine('Wet and dry dustbins are full. Call Waste Pickup — wet first, then dry.');
      setCameraMode('pickup');
      return true;
    }
    return false;
  }, []);

  const runCollectionLoop = useCallback(async () => {
    if (collectingLoopRef.current) return;
    collectingLoopRef.current = true;
    let wetIdx = wetSendIndex;
    let dryIdx = drySendIndex;

    while (sessionRef.current === 'collecting') {
      if (endShiftRef.current) {
        endShiftRef.current = false;
        setSessionMode('shift_done');
        sessionRef.current = 'shift_done';
        setStatusLine('Collection shift completed.');
        setSceneBanner(null);
        break;
      }
      if (pauseRef.current) {
        pauseRef.current = false;
        setSessionMode('paused');
        sessionRef.current = 'paused';
        setStatusLine('Waste collection paused. Current cycle finished.');
        break;
      }
      if (maybeRequirePickup()) break;

      const useWet = Math.random() < 0.5;
      const pool = useWet ? WET_WASTE_OPTIONS : DRY_WASTE_OPTIONS;
      const idx = useWet ? wetIdx : dryIdx;
      const { sample: next, nextIndex } = nextWasteSample(pool, idx);
      if (useWet) {
        wetIdx = nextIndex;
        setWetSendIndex(nextIndex);
      } else {
        dryIdx = nextIndex;
        setDrySendIndex(nextIndex);
      }

      const result = await runDisposal(next);
      if (!result.ok && result.cancelled) break;
      if (!result.ok) {
        setSessionMode('paused');
        sessionRef.current = 'paused';
        break;
      }

      // Allow React state refs to catch up before threshold check.
      await delay(50);
      if (maybeRequirePickup()) break;
    }

    collectingLoopRef.current = false;
  }, [drySendIndex, maybeRequirePickup, runDisposal, wetSendIndex]);

  const canOperateMachine =
    programProbe.programReady &&
    !running &&
    sessionMode !== 'clearing' &&
    sessionMode !== 'shift_done' &&
    sessionMode !== 'collecting' &&
    sessionMode !== 'pickup_needed';

  const testWet = useCallback(() => {
    if (!canOperateMachine) return;
    playSimulationToolClick();
    const { sample: next, nextIndex } = nextWasteSample(WET_WASTE_OPTIONS, wetSendIndex);
    setWetSendIndex(nextIndex);
    void (async () => {
      await runDisposal(next);
      maybeRequirePickup();
    })();
  }, [canOperateMachine, maybeRequirePickup, runDisposal, wetSendIndex]);

  const testDry = useCallback(() => {
    if (!canOperateMachine) return;
    playSimulationToolClick();
    const { sample: next, nextIndex } = nextWasteSample(DRY_WASTE_OPTIONS, drySendIndex);
    setDrySendIndex(nextIndex);
    void (async () => {
      await runDisposal(next);
      maybeRequirePickup();
    })();
  }, [canOperateMachine, drySendIndex, maybeRequirePickup, runDisposal]);

  const openCollection = useCallback(() => {
    if (!programProbe.programReady || running) return;
    if (sessionMode !== 'ready' && sessionMode !== 'paused') return;
    playSimulationToolClick();
    pauseRef.current = false;
    endShiftRef.current = false;
    setSessionMode('collecting');
    sessionRef.current = 'collecting';
    setSceneBanner(null);
    setStatusLine(
      sessionMode === 'paused'
        ? 'Waste collection continued.'
        : 'Society waste collection open — residents approaching one at a time.',
    );
    setCameraMode('overview');
    void runCollectionLoop();
  }, [programProbe.programReady, runCollectionLoop, running, sessionMode]);

  const pauseCollection = useCallback(() => {
    if (sessionMode !== 'collecting') return;
    playSimulationToolClick();
    pauseRef.current = true;
    setStatusLine('Pausing after the current segregation cycle…');
  }, [sessionMode]);

  const callPickup = useCallback(() => {
    if (sessionMode !== 'pickup_needed' || running) return;
    playSimulationToolClick();
    // First Call Waste Pickup unlocks the corner Mission Complete button.
    setMissionReady(true);
    void (async () => {
      const isAlive = beginFlow();
      setSessionMode('clearing');
      sessionRef.current = 'clearing';
      setBinsRolledOut(true);
      setSceneBanner('Bin Clearance in Progress — Please Wait');
      setStatusLine('Calling the collection team…');
      setCameraMode('overview');
      await delay(700);
      if (!isAlive()) return;

      setTruckWetLoaded(false);
      setTruckDryLoaded(false);
      setTruckVisible(true);
      setTruckX(LAYOUT.truckOff[0]);
      setTruckZ(LAYOUT.truckOff[2]);
      setStatusLine('Collection vehicle arriving…');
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
      if (!isAlive()) return;

      const gate: [number, number] = [LAYOUT.truckGate[0], LAYOUT.truckGate[2]];
      const gateInside: [number, number] = [
        LAYOUT.truckGateInside[0],
        LAYOUT.truckGateInside[2],
      ];
      const truckBedXZ: [number, number] = [LAYOUT.truckBed[0], LAYOUT.truckBed[2]];
      const safeX = LAYOUT.clearanceSafeX;

      const faceToward = (from: [number, number], to: [number, number]) =>
        Math.atan2(to[0] - from[0], to[1] - from[1]);

      /**
       * Keep the worker out of the truck cab, but allow the rear-gate lane
       * (x ≥ clearanceSafeX ≈ 1.15) so he can exit/throw at the gate.
       */
      const safePoint = (p: [number, number]): [number, number] => [
        Math.max(safeX, p[0]),
        p[1],
      ];

      const walkMs = (from: [number, number], to: [number, number]) => {
        const dist = Math.hypot(to[0] - from[0], to[1] - from[1]);
        // A real, visible walk — ~1.35 m/s, natural stride pace.
        return Math.round(Math.max(500, Math.min(2400, (dist / 1.35) * 1000)));
      };

      const snapIdleAt = (stand: [number, number], lookAt: [number, number]) => {
        const at = safePoint(stand);
        flushSync(() => {
          setClearanceX(at[0]);
          setClearanceZ(at[1]);
          setClearanceYaw(faceToward(at, lookAt));
          setClearancePose('idle');
        });
      };

      const walkTo = async (
        from: [number, number],
        to: [number, number],
        lookAtWhenDone: [number, number],
        status?: string,
        settleMs = 220,
      ) => {
        const start = safePoint(from);
        const end = safePoint(to);
        if (status) setStatusLine(status);
        flushSync(() => {
          setClearanceVisible(true);
          setClearancePose('walk');
          setClearancePlayKey((k) => k + 1);
          setClearanceX(start[0]);
          setClearanceZ(start[1]);
          setClearanceYaw(faceToward(start, end));
        });
        const ok = await animateXZ(
          start,
          end,
          walkMs(start, end),
          (x, z) => {
            const p = safePoint([x, z]);
            setClearanceX(p[0]);
            setClearanceZ(p[1]);
            setClearanceYaw(faceToward(p, end));
          },
          isAlive,
        );
        if (!ok) return false;
        snapIdleAt(end, lookAtWhenDone);
        if (settleMs > 0) await delay(settleMs);
        return isAlive();
      };

      /**
       * Pull Plant clip ≈ 5.933s at the bin pad:
       * bend/reach → grab → lift → release toward the truck bed.
       * After the throw, the worker walks once to the truck gate.
       */
      const GRAB_AT_MS = 2850;
      const THROW_AT_MS = 5450;
      const THROW_ARC_MS = 480;
      const CLIP_DONE_MS = 5930;

      const throwBin = async (kind: 'wet' | 'dry') => {
        const stand: [number, number] =
          kind === 'wet'
            ? [LAYOUT.clearanceWet[0], LAYOUT.clearanceWet[2]]
            : [LAYOUT.clearanceDry[0], LAYOUT.clearanceDry[2]];
        const binXZ: [number, number] =
          kind === 'wet'
            ? [LAYOUT.wetPickupPad[0], LAYOUT.wetPickupPad[2]]
            : [LAYOUT.dryPickupPad[0], LAYOUT.dryPickupPad[2]];

        setStatusLine(
          kind === 'wet'
            ? 'Worker bends down for the full wet dustbin…'
            : 'Worker bends down for the full dry dustbin…',
        );
        setCameraMode('pickup');

        // Keep the real (full) bin on the pickup pad until the hand reaches it.
        setFlyingBinKind(kind);
        setFlyingBinPhase('ground');
        setFlyingBinVisible(false);

        const throwStarted = performance.now();
        flushSync(() => {
          setClearancePose('throw');
          setClearancePlayKey((k) => k + 1);
          setClearanceYaw(faceToward(stand, binXZ));
        });

        await delay(GRAB_AT_MS);
        if (!isAlive()) return false;

        if (kind === 'wet') {
          setWetItems([]);
          setWetFill(0);
          wetFillRef.current = 0;
        } else {
          setDryItems([]);
          setDryFill(0);
          dryFillRef.current = 0;
        }
        setFlyingBinVisible(true);
        setFlyingBinPhase('carry');
        setStatusLine(
          kind === 'wet'
            ? 'Lifting the wet dustbin…'
            : 'Lifting the dry dustbin…',
        );

        const afterGrab = performance.now() - throwStarted;
        if (afterGrab < THROW_AT_MS) await delay(THROW_AT_MS - afterGrab);
        if (!isAlive()) return false;

        // Throw into the truck from the bin pad (no mid-route walk).
        setClearanceYaw(faceToward(stand, truckBedXZ));
        setCameraMode('overview');
        setStatusLine('Throwing the dustbin into the truck…');
        setFlyingBinPhase('released');

        await delay(THROW_ARC_MS + 80);
        if (!isAlive()) return false;
        setFlyingBinVisible(false);
        setFlyingBinKind(null);
        if (kind === 'wet') setTruckWetLoaded(true);
        else setTruckDryLoaded(true);

        const elapsed = performance.now() - throwStarted;
        if (elapsed < CLIP_DONE_MS) await delay(CLIP_DONE_MS - elapsed);
        if (!isAlive()) return false;
        snapIdleAt(stand, truckBedXZ);
        await delay(180);
        return isAlive();
      };

      // Only collect compartments that actually hit the full threshold.
      const needWet = wetFillRef.current >= PICKUP_THRESHOLD;
      const needDry = dryFillRef.current >= PICKUP_THRESHOLD;
      if (!needWet && !needDry) {
        setStatusLine('No full compartment to clear.');
        setRunning(false);
        setSessionMode('paused');
        sessionRef.current = 'paused';
        return;
      }

      const firstStand: [number, number] = needWet
        ? [LAYOUT.clearanceWet[0], LAYOUT.clearanceWet[2]]
        : [LAYOUT.clearanceDry[0], LAYOUT.clearanceDry[2]];
      const firstBin: [number, number] = needWet
        ? [LAYOUT.wetPickupPad[0], LAYOUT.wetPickupPad[2]]
        : [LAYOUT.dryPickupPad[0], LAYOUT.dryPickupPad[2]];

      // One continuous walk: truck gate → the full bin(s).
      flushSync(() => {
        setClearanceVisible(true);
        setClearanceX(gate[0]);
        setClearanceZ(gate[1]);
        setClearanceYaw(faceToward(gate, firstStand));
        setClearancePose('idle');
      });
      setStatusLine(
        needWet && needDry
          ? 'Clearance worker heading to the full wet & dry bins…'
          : needWet
            ? 'Clearance worker heading to the full wet dustbin…'
            : 'Clearance worker heading to the full dry dustbin…',
      );
      setCameraMode('pickup');
      await delay(200);
      if (!isAlive()) return;

      if (
        !(await walkTo(
          gate,
          firstStand,
          firstBin,
          needWet
            ? 'Walking to the full wet dustbin…'
            : 'Walking to the full dry dustbin…',
        ))
      ) {
        return;
      }

      if (needWet) {
        if (!(await throwBin('wet'))) return;
      }
      if (needDry) {
        if (needWet) {
          const dryBinXZ: [number, number] = [
            LAYOUT.dryPickupPad[0],
            LAYOUT.dryPickupPad[2],
          ];
          if (
            !(await walkTo(
              [LAYOUT.clearanceWet[0], LAYOUT.clearanceWet[2]],
              [LAYOUT.clearanceDry[0], LAYOUT.clearanceDry[2]],
              dryBinXZ,
              'Moving to the full dry dustbin…',
            ))
          ) {
            return;
          }
        }
        if (!(await throwBin('dry'))) return;
      }

      setStats((s) => ({ ...s, pickupsCompleted: s.pickupsCompleted + 1 }));

      const lastStand: [number, number] = needDry
        ? [LAYOUT.clearanceDry[0], LAYOUT.clearanceDry[2]]
        : [LAYOUT.clearanceWet[0], LAYOUT.clearanceWet[2]];

      // After throwing — one walk back to the truck main gate.
      if (
        !(await walkTo(
          lastStand,
          gate,
          gateInside,
          'Walking back to the truck gate…',
          200,
        ))
      ) {
        return;
      }
      await delay(120);
      if (!isAlive()) return;
      setClearanceVisible(false);
      setStatusLine('Compartments cleared — collection vehicle leaving…');
      setCameraMode('overview');
      await delay(200);
      if (!isAlive()) return;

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
      if (!isAlive()) return;

      setTruckVisible(false);
      setBinsRolledOut(false);
      setSceneBanner(null);
      pauseRef.current = false;
      endShiftRef.current = false;
      setRunning(false);
      resetResidentHome();
      setSessionMode('paused');
      sessionRef.current = 'paused';
      setStatusLine('Bins are in the truck. Press Open Waste Collection to throw again.');
    })();
  }, [beginFlow, resetResidentHome, running, sessionMode]);

  const endShift = useCallback(() => {
    if (sessionMode !== 'collecting' && sessionMode !== 'paused') return;
    playSimulationToolClick();
    if (sessionMode === 'collecting') {
      endShiftRef.current = true;
      setStatusLine('Ending shift after the current cycle…');
      return;
    }
    setSessionMode('shift_done');
    sessionRef.current = 'shift_done';
    setSceneBanner(null);
    setStatusLine('Collection shift completed.');
  }, [sessionMode]);

  const onReset = useCallback(() => {
    playSimulationToolClick();
    genRef.current += 1;
    collectingLoopRef.current = false;
    pauseRef.current = false;
    endShiftRef.current = false;
    setFailReason(null);
    setWetItems([]);
    setDryItems([]);
    setWetFill(0);
    setDryFill(0);
    wetFillRef.current = 0;
    dryFillRef.current = 0;
    setWetSendIndex(0);
    setDrySendIndex(0);
    setStats(emptyShiftStats());
    setMissionReady(false);
    setMoisture(0);
    setSessionMode('ready');
    sessionRef.current = 'ready';
    setSceneBanner(null);
    setTruckVisible(false);
    setBinsRolledOut(false);
    setTruckWetLoaded(false);
    setTruckDryLoaded(false);
    setTruckX(LAYOUT.truckOff[0]);
    setTruckZ(LAYOUT.truckOff[2]);
    setClearanceVisible(false);
    setClearancePlayKey(0);
    setClearancePose('walk');
    setFlyingBinVisible(false);
    setFlyingBinKind(null);
    setRunning(false);
    resetMachine();
    setStatusLine('Simulation reset. Test wet or dry waste, then open collection.');
  }, [resetMachine]);

  const startNewShift = useCallback(() => {
    if (sessionMode !== 'shift_done') return;
    playSimulationToolClick();
    setWetItems([]);
    setDryItems([]);
    setWetFill(0);
    setDryFill(0);
    wetFillRef.current = 0;
    dryFillRef.current = 0;
    setTruckWetLoaded(false);
    setTruckDryLoaded(false);
    setBinsRolledOut(false);
    setStats(emptyShiftStats());
    setSessionMode('ready');
    sessionRef.current = 'ready';
    setSceneBanner(null);
    resetMachine();
    setStatusLine('New shift ready. Test waste or open collection.');
  }, [resetMachine, sessionMode]);

  const submitProject = useCallback(() => {
    if (sessionMode !== 'shift_done' || !onMissionComplete) return;
    playSimulationToolClick();
    onMissionComplete();
  }, [onMissionComplete, sessionMode]);

  // Backup unlock if a pickup finishes without going through Call Waste Pickup.
  useEffect(() => {
    if (stats.pickupsCompleted >= 1) setMissionReady(true);
  }, [stats.pickupsCompleted]);

  const nextWet = WET_WASTE_OPTIONS[wetSendIndex % WET_WASTE_OPTIONS.length]!;
  const nextDry = DRY_WASTE_OPTIONS[drySendIndex % DRY_WASTE_OPTIONS.length]!;

  const toolHint = failReason
    ? failReason
    : !programProbe.programReady
      ? 'Complete Part B block programming so the machine can detect and sort waste.'
      : statusLine;

  const sessionLabel: Record<WasteSegSessionMode, string> = {
    ready: 'Ready',
    collecting: 'Collecting',
    paused: 'Paused',
    pickup_needed: 'Pickup needed',
    clearing: 'Clearing bins',
    cleared: 'Bins cleared',
    shift_done: 'Shift done',
  };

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
              onClick={() => {
                playSimulationToolClick();
                setLighting('day');
              }}
              tone="warn"
            />
            <ToolButton
              label="Night"
              active={lighting === 'night'}
              onClick={() => {
                playSimulationToolClick();
                setLighting('night');
              }}
              tone="accent"
            />
          </div>

          {(
            [
              ['overview', 'Society Overview'],
              ['machine', 'Machine View'],
              ['bins', 'Compartment View'],
              ['pickup', 'Pickup View'],
              ['follow', 'Follow Resident'],
            ] as const
          ).map(([id, label]) => (
            <ToolButton
              key={id}
              label={label}
              active={cameraMode === id}
              onClick={() => {
                playSimulationToolClick();
                setCameraMode(id);
              }}
            />
          ))}

          <p className="m-0 mt-1 px-1 text-[9px] font-black uppercase tracking-widest text-emerald-400">
            Waste Actions
          </p>

          <ToolButton
            label="Test Wet Waste"
            hint={`Next: ${nextWet.label}`}
            tone="wet"
            disabled={!canOperateMachine}
            onClick={testWet}
          />
          <ToolButton
            label="Test Dry Waste"
            hint={`Next: ${nextDry.label}`}
            tone="dry"
            disabled={!canOperateMachine}
            onClick={testDry}
          />

          <p className="m-0 mt-1 px-1 text-[9px] font-black uppercase tracking-widest text-sky-300">
            Collection Shift
          </p>

          <ToolButton
            label="Open Waste Collection"
            hint={
              sessionMode === 'paused'
                ? 'Continue after pause'
                : 'Residents approach one at a time'
            }
            tone="go"
            disabled={
              !programProbe.programReady ||
              running ||
              (sessionMode !== 'ready' && sessionMode !== 'paused')
            }
            onClick={openCollection}
          />
          <ToolButton
            label="Pause Waste Collection"
            hint="Finish current cycle, then stop"
            disabled={sessionMode !== 'collecting'}
            onClick={pauseCollection}
          />
          <ToolButton
            label="Call Waste Pickup"
            hint="When both wet and dry bins are full — 3 throws each, loaded one by one"
            tone="warn"
            disabled={sessionMode !== 'pickup_needed' || running}
            onClick={callPickup}
          />
          <ToolButton
            label="End Collection Shift"
            disabled={sessionMode !== 'collecting' && sessionMode !== 'paused'}
            onClick={endShift}
          />

          <p className="m-0 mt-1 px-1 text-[9px] font-black uppercase tracking-widest text-violet-300">
            Session
          </p>

          <ToolButton label="Reset Simulation" onClick={onReset} />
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

          {!programProbe.programReady ? (
            <p className="m-0 rounded-lg bg-amber-950/50 px-2 py-1.5 text-[10px] font-semibold text-amber-200">
              Complete Part B to unlock waste tests and collection.
            </p>
          ) : null}

          <div className="mt-1 space-y-1.5">
            <SensorRow label="Session" value={sessionLabel[sessionMode]} highlight={accent} />
            <SensorRow label="Distance" value={`${distanceCm} cm`} highlight="#38bdf8" />
            <SensorRow label="Wet fill" value={`${wetFill}%`} highlight="#22c55e" />
            <SensorRow label="Dry fill" value={`${dryFill}%`} highlight="#2563eb" />
          </div>

          <p className="m-0 mt-1 px-1 text-[9px] font-black uppercase tracking-widest text-amber-300">
            {sessionMode === 'shift_done' ? 'Final Shift Result' : 'Shift Result (Live)'}
          </p>
          <div className="space-y-1.5">
            <SensorRow label="Total Items Processed" value={`${stats.itemsProcessed}`} />
            <SensorRow label="Wet Waste" value={`${stats.wetCount}`} highlight="#6ee7b7" />
            <SensorRow label="Dry Waste" value={`${stats.dryCount}`} highlight="#7dd3fc" />
            <SensorRow
              label="Waste Pickups Completed"
              value={`${stats.pickupsCompleted}`}
              highlight="#fde68a"
            />
            <SensorRow
              label="Overflow Incidents"
              value={`${stats.overflowIncidents}`}
              highlight="#fda4af"
            />
          </div>

          <p className="mt-auto rounded-lg border border-cyan-500/30 bg-slate-900/80 px-2.5 py-2 text-[10px] leading-snug text-slate-200">
            {toolHint}
          </p>
        </aside>

        <div className="relative min-h-0 flex-1 overflow-hidden">
          {wetFill >= PICKUP_THRESHOLD || dryFill >= PICKUP_THRESHOLD ? (
            <div className="pointer-events-none absolute left-1/2 top-3 z-30 -translate-x-1/2 rounded-xl border border-amber-300/70 bg-slate-950/92 px-4 py-2 text-center text-sm font-extrabold text-amber-100 shadow-lg">
              {wetFill >= PICKUP_THRESHOLD && dryFill >= PICKUP_THRESHOLD
                ? 'Wet and dry dustbins are full'
                : wetFill >= PICKUP_THRESHOLD
                  ? 'Wet dustbin is full'
                  : 'Dry dustbin is full'}
            </div>
          ) : null}
          <WasteSegViewer3D
            cameraMode={cameraMode}
            lighting={lighting}
            followX={residentX}
            followZ={residentZ}
            phase={phase}
            sample={sample}
            wastePos={wastePos}
            wetOpen
            dryOpen
            wetItems={wetItems}
            dryItems={dryItems}
            wetFill={wetFill}
            dryFill={dryFill}
            oled1={oled1}
            oled2={oled2}
            servoAngle={servoAngle}
            showItem={showItem}
            residentX={residentX}
            residentZ={residentZ}
            residentWalking={residentWalking}
            residentCarrying={residentCarrying}
            residentThrowing={residentThrowing}
            residentModelIndex={residentModelIndex}
            truckX={truckX}
            truckZ={truckZ}
            truckVisible={truckVisible}
            binsRolledOut={binsRolledOut}
            truckWetLoaded={truckWetLoaded}
            truckDryLoaded={truckDryLoaded}
            clearanceVisible={clearanceVisible}
            clearanceX={clearanceX}
            clearanceZ={clearanceZ}
            clearancePlayKey={clearancePlayKey}
            clearanceYaw={clearanceYaw}
            clearancePose={clearancePose}
            flyingBinKind={flyingBinKind}
            flyingBinPhase={flyingBinPhase}
            flyingBinVisible={flyingBinVisible}
            sceneBanner={sceneBanner}
            hideResident={sessionMode === 'clearing'}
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
                  Collection Shift Completed
                </p>
                <ul className="mt-3 space-y-1.5 text-xs font-semibold text-slate-200">
                  <li className="flex justify-between gap-4">
                    <span>Total Items Processed</span>
                    <span className="tabular-nums text-white">{stats.itemsProcessed}</span>
                  </li>
                  <li className="flex justify-between gap-4">
                    <span>Wet Waste</span>
                    <span className="tabular-nums text-emerald-300">{stats.wetCount}</span>
                  </li>
                  <li className="flex justify-between gap-4">
                    <span>Dry Waste</span>
                    <span className="tabular-nums text-sky-300">{stats.dryCount}</span>
                  </li>
                  <li className="flex justify-between gap-4">
                    <span>Waste Pickups Completed</span>
                    <span className="tabular-nums text-amber-200">{stats.pickupsCompleted}</span>
                  </li>
                  <li className="flex justify-between gap-4">
                    <span>Overflow Incidents</span>
                    <span className="tabular-nums text-rose-300">{stats.overflowIncidents}</span>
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
