'use client';

import { useCallback, useEffect, useLayoutEffect, useMemo, useState } from 'react';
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
import { DripLevelViewer3D, type DripCameraMode } from './DripLevelViewer3D';
import {
  executeDripProgram,
  loadDripArenaProgram,
} from './dripProgramExecution';
import { preloadSmartDripWardAssets } from './preloadSmartDripSimulationAssets';
import {
  createFullWardLevels,
  findAlertBedId,
  pickRandomBedId,
  WARD_DRIP_EMPTY_CM,
  WARD_DRIP_FULL_CM,
  type WardDripLevels,
} from './dripWardRuntime';
import {
  setWardBedSpotOverride,
  WARD_BED_SPOTS,
  type WardBedSpot,
} from './dripWardLayout';

const SIMULATION_TOOLS = [
  {
    id: 'drain',
    label: 'Drain IV Bottle',
    emoji: '💧',
    description: 'Empty a random drip — LED blinks',
  },
  {
    id: 'send-nurse',
    label: 'Send Nurse',
    emoji: '👩‍⚕️',
    description: 'After drain — nurse walks to the empty drip (aisle path)',
  },
  {
    id: 'refill',
    label: 'Refill IV Bottle',
    emoji: '🩹',
    description: 'When nurse arrives — she stands at the drip and changes the bottle',
  },
  {
    id: 'view-inside',
    label: 'Hospital Inside View',
    emoji: '🏥',
    description: 'Look inside the ward — sensors, LED alerts, nurse refill',
  },
] as const;

/** Guided ward story steps for tool enablement. */
type WardStoryStep = 'readyDrain' | 'awaitSendNurse' | 'nurseWalking' | 'awaitRefill' | 'refilling';

interface SmartDripArenaProps {
  accent: string;
  onMissionComplete?: () => void;
  /** Defaults to the Class 8 twelve-bed ward. */
  bedSpots?: readonly WardBedSpot[];
  /** Optional table on the patient’s right. Class 8 leaves this unset. */
  bedsideTableUrl?: string;
  alarmPanelUrl?: string;
  medicineBoxUrl?: string;
  medicineUrl?: string;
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

function playDrainSound(muted: boolean) {
  if (muted || typeof window === 'undefined') return;
  try {
    const ctx = new (window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, ctx.currentTime);
    osc.frequency.linearRampToValueAtTime(280, ctx.currentTime + 0.35);
    gain.gain.setValueAtTime(0.1, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.4);
    setTimeout(() => ctx.close(), 550);
  } catch {
    /* optional */
  }
}

function playRefillSound(muted: boolean) {
  if (muted || typeof window === 'undefined') return;
  try {
    const ctx = new (window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(280, ctx.currentTime);
    osc.frequency.linearRampToValueAtTime(480, ctx.currentTime + 0.35);
    gain.gain.setValueAtTime(0.1, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.4);
    setTimeout(() => ctx.close(), 550);
  } catch {
    /* optional */
  }
}

export function SmartDripArena({
  accent,
  onMissionComplete,
  bedSpots = WARD_BED_SPOTS,
  bedsideTableUrl,
  alarmPanelUrl,
  medicineBoxUrl,
  medicineUrl,
}: SmartDripArenaProps) {
  setWardBedSpotOverride(bedSpots === WARD_BED_SPOTS ? null : bedSpots);
  useLayoutEffect(() => {
    setWardBedSpotOverride(bedSpots === WARD_BED_SPOTS ? null : bedSpots);
    return () => setWardBedSpotOverride(null);
  }, [bedSpots]);

  const { loopBlocks, threshold } = useMemo(() => loadDripArenaProgram(), []);
  const [wardLevels, setWardLevels] = useState<WardDripLevels>(() => createFullWardLevels(bedSpots));
  const [monitoredBedId, setMonitoredBedId] = useState(() => bedSpots[0]!.id);
  const [storyStep, setStoryStep] = useState<WardStoryStep>('readyDrain');
  /** After first Send Nurse — later drains auto-dispatch the nurse. */
  const [nurseDispatched, setNurseDispatched] = useState(false);
  const [refillRequest, setRefillRequest] = useState(0);
  const [muted, setMuted] = useState(false);
  const [activeTool, setActiveTool] = useState<string | null>(null);
  const [alarmSeen, setAlarmSeen] = useState(false);
  const [cameraMode, setCameraMode] = useState<DripCameraMode>('exterior');
  const { containerRef, isFullscreen, toggleFullscreen } = useSimulationFullscreen();

  const distanceCm = wardLevels[monitoredBedId] ?? WARD_DRIP_FULL_CM;

  const program = useMemo(
    () => executeDripProgram(loopBlocks, distanceCm, threshold),
    [loopBlocks, distanceCm, threshold],
  );

  const alertBedId = useMemo(
    () => (program.programReady ? findAlertBedId(wardLevels, threshold, bedSpots) : null),
    [program.programReady, wardLevels, threshold, bedSpots],
  );

  const nurseEnabled = nurseDispatched;
  /** Nurse walks / waits only while a bed is empty and we're in the response steps. */
  const nurseWalkTarget =
    nurseDispatched &&
    alertBedId &&
    (storyStep === 'nurseWalking' || storyStep === 'awaitRefill' || storyStep === 'refilling')
      ? alertBedId
      : null;

  const alarmActive = program.programReady && program.buzzerOn;
  useTempAlarmAudio(alarmActive, muted);

  useEffect(() => {
    if (alarmActive || (program.programReady && program.ledOn)) setAlarmSeen(true);
  }, [alarmActive, program.programReady, program.ledOn]);

  const resetExperiment = useCallback(() => {
    setWardLevels(createFullWardLevels(bedSpots));
    setMonitoredBedId(bedSpots[0]!.id);
    setStoryStep('readyDrain');
    setNurseDispatched(false);
    setRefillRequest(0);
    setActiveTool(null);
    setAlarmSeen(false);
    setCameraMode('exterior');
  }, [bedSpots]);

  const sendNurse = useCallback(() => {
    if (!program.programReady || storyStep !== 'awaitSendNurse' || !alertBedId) return;
    setActiveTool('send-nurse');
    preloadSmartDripWardAssets();
    setCameraMode('interior');
    setNurseDispatched(true);
    setStoryStep('nurseWalking');
    setMonitoredBedId(alertBedId);
    setTimeout(() => setActiveTool(null), 1600);
  }, [program.programReady, storyStep, alertBedId]);

  const drainBottle = useCallback(() => {
    if (!program.programReady || storyStep !== 'readyDrain') return;
    playDrainSound(muted);
    setActiveTool('drain');
    const bedId = pickRandomBedId(alertBedId, bedSpots);
    setMonitoredBedId(bedId);
    setWardLevels((prev) => ({
      ...prev,
      [bedId]: WARD_DRIP_EMPTY_CM,
    }));
    preloadSmartDripWardAssets();
    setCameraMode('interior');
    if (nurseDispatched) {
      // Later cycles — nurse already on duty, walk straight to the empty drip
      setStoryStep('nurseWalking');
    } else {
      setStoryStep('awaitSendNurse');
    }
    setTimeout(() => setActiveTool(null), 1200);
  }, [program.programReady, storyStep, muted, alertBedId, nurseDispatched, bedSpots]);

  const refillBottle = useCallback(() => {
    if (!program.programReady || storyStep !== 'awaitRefill') return;
    const bedId = alertBedId ?? monitoredBedId;
    setActiveTool('refill');
    setStoryStep('refilling');
    setRefillRequest((n) => n + 1);
    // Safety: if the 3D standing callback never fires, still unlock Drain
    window.setTimeout(() => {
      setStoryStep((step) => {
        if (step !== 'refilling') return step;
        setWardLevels((prev) => ({ ...prev, [bedId]: WARD_DRIP_FULL_CM }));
        setMonitoredBedId(bedId);
        return 'readyDrain';
      });
    }, 3200);
    setTimeout(() => setActiveTool(null), 1200);
  }, [program.programReady, storyStep, alertBedId, monitoredBedId]);

  const handleNurseArrived = useCallback((_bedId: string) => {
    setStoryStep((step) => (step === 'nurseWalking' ? 'awaitRefill' : step));
  }, []);

  const handleNurseRefill = useCallback(
    (bedId: string) => {
      setStoryStep((step) => {
        // Only finish once — ignore duplicate refill callbacks
        if (step !== 'refilling' && step !== 'awaitRefill') return step;
        playRefillSound(muted);
        setWardLevels((prev) => ({ ...prev, [bedId]: WARD_DRIP_FULL_CM }));
        setMonitoredBedId(bedId);
        setActiveTool('refill');
        setTimeout(() => setActiveTool(null), 1200);
        return 'readyDrain';
      });
    },
    [muted],
  );

  const toggleInsideView = useCallback(() => {
    setCameraMode((mode) => {
      const next = mode === 'interior' ? 'exterior' : 'interior';
      if (next === 'interior') preloadSmartDripWardAssets();
      return next;
    });
  }, []);

  const safe = distanceCm > threshold;
  const alertFactor = Math.min(1, Math.max(0, (threshold + 15 - distanceCm) / (threshold + 15 - 5)));
  const insideActive = cameraMode === 'interior';
  const alertBedLabel = alertBedId ?? '—';

  const canDrain = program.programReady && storyStep === 'readyDrain';
  const canSendNurse = program.programReady && storyStep === 'awaitSendNurse' && Boolean(alertBedId);
  const canRefill = program.programReady && storyStep === 'awaitRefill';

  const toolHint = !program.programReady
    ? 'Complete Part B to unlock drip level controls.'
    : storyStep === 'readyDrain'
      ? '1) Drain IV Bottle — LED blinks on an empty drip.'
      : storyStep === 'awaitSendNurse'
        ? `2) LED blinking on bed ${alertBedLabel} — tap Send Nurse.`
        : storyStep === 'nurseWalking'
          ? `Nurse walking to bed ${alertBedLabel}… Drain disabled until refill.`
          : storyStep === 'awaitRefill'
            ? `3) Nurse at bed ${alertBedLabel} — tap Refill IV Bottle (standing pose once).`
            : 'Nurse changing the IV bottle…';

  const hintPhase = useArenaAlertPhase(Boolean(toolHint));
  const alarmPhase = useArenaAlertPhase(alarmActive || Boolean(alertBedId && program.ledOn));
  const missionUnlocked = alarmSeen && program.programReady;
  const hintActiveTool = insideActive
    ? 'view-inside'
    : activeTool === 'send-nurse'
      ? 'send-nurse'
      : activeTool;

  return (
    <div
      ref={containerRef}
      className="flex h-full min-h-0 flex-col overflow-hidden bg-[#06080f] text-white"
      style={isFullscreen ? { width: '100vw', height: '100vh' } : undefined}
    >
      <div className="flex min-h-0 flex-1 overflow-hidden">
        <aside
          className="flex w-44 shrink-0 flex-col gap-2 overflow-y-auto border-r border-white/6 p-2 sm:w-48"
          style={{ background: 'rgba(0,0,0,0.4)' }}
        >
          <p className="m-0 px-1 text-[10px] font-black uppercase tracking-widest text-emerald-400">
            Simulation Tools
          </p>
          {SIMULATION_TOOLS.map((tool) => {
            const disabled =
              tool.id === 'view-inside'
                ? false
                : tool.id === 'drain'
                  ? !canDrain
                  : tool.id === 'send-nurse'
                    ? !canSendNurse
                    : tool.id === 'refill'
                      ? !canRefill
                      : !program.programReady;
            const isActive =
              tool.id === 'view-inside'
                ? insideActive
                : tool.id === 'send-nurse'
                  ? storyStep === 'nurseWalking' ||
                    storyStep === 'awaitRefill' ||
                    storyStep === 'refilling' ||
                    activeTool === 'send-nurse'
                  : activeTool === tool.id;

            const onClick =
              tool.id === 'send-nurse'
                ? sendNurse
                : tool.id === 'drain'
                  ? drainBottle
                  : tool.id === 'refill'
                    ? refillBottle
                    : toggleInsideView;

            return (
              <button
                key={tool.id}
                type="button"
                title={tool.description}
                disabled={disabled}
                onClick={() => {
                  playSimulationToolClick(muted);
                  onClick();
                }}
                className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-bold transition disabled:opacity-50"
                style={{
                  background: isActive
                    ? tool.id === 'drain'
                      ? 'rgba(239,68,68,0.25)'
                      : tool.id === 'refill'
                        ? 'rgba(52,211,153,0.25)'
                        : tool.id === 'send-nurse'
                          ? 'rgba(99,102,241,0.28)'
                          : 'rgba(20,184,166,0.25)'
                    : 'rgba(255,255,255,0.04)',
                  border: `1px solid ${
                    isActive
                      ? tool.id === 'drain'
                        ? '#f87171'
                        : tool.id === 'refill'
                          ? '#34d399'
                          : tool.id === 'send-nurse'
                            ? '#818cf8'
                            : '#2dd4bf'
                      : 'rgba(255,255,255,0.08)'
                  }`,
                  color: '#fff',
                }}
              >
                <span>{tool.emoji}</span>
                <span>
                  {tool.id === 'view-inside' && insideActive
                    ? 'Exterior View'
                    : tool.id === 'send-nurse' && nurseDispatched && !canSendNurse
                      ? 'Nurse On Duty'
                      : tool.label}
                </span>
              </button>
            );
          })}

          {activeTool === 'send-nurse' && (
            <p className="m-0 rounded-lg bg-indigo-950/50 px-2 py-1.5 text-[10px] font-semibold text-indigo-200">
              Nurse dispatched — walking to empty drip…
            </p>
          )}
          {activeTool === 'drain' && (
            <p className="m-0 rounded-lg bg-red-950/50 px-2 py-1.5 text-[10px] font-semibold text-red-200">
              IV fluid draining — ultrasonic distance dropping…
            </p>
          )}
          {activeTool === 'refill' && (
            <p className="m-0 rounded-lg bg-emerald-950/50 px-2 py-1.5 text-[10px] font-semibold text-emerald-200">
              Refilling bottle — nurse changes the IV…
            </p>
          )}
          {insideActive && (
            <p className="m-0 rounded-lg bg-teal-950/50 px-2 py-1.5 text-[10px] font-semibold text-teal-200">
              {storyStep === 'readyDrain'
                ? 'Drain an IV bottle to start the alert.'
                : storyStep === 'awaitSendNurse'
                  ? 'Tap Send Nurse — she walks the aisle to the empty drip.'
                  : storyStep === 'nurseWalking'
                    ? `Nurse → bed ${alertBedLabel}…`
                    : storyStep === 'awaitRefill'
                      ? `Nurse ready at bed ${alertBedLabel} — tap Refill.`
                      : 'Nurse at drip — changing the bottle…'}
            </p>
          )}

          <SensorRow label="Monitored bed" value={monitoredBedId} highlight="#94a3b8" />
          <SensorRow
            label="Nurse"
            value={
              !nurseDispatched
                ? storyStep === 'awaitSendNurse'
                  ? 'Ready — Send Nurse'
                  : 'Waiting'
                : nurseWalkTarget
                  ? `→ ${nurseWalkTarget}`
                  : 'On duty'
            }
            highlight={
              !nurseDispatched
                ? storyStep === 'awaitSendNurse'
                  ? '#fbbf24'
                  : '#94a3b8'
                : nurseWalkTarget
                  ? '#f87171'
                  : '#34d399'
            }
          />
          <SensorRow
            label="Logic"
            value={program.programReady ? program.decision : 'Awaiting program'}
            highlight={program.programReady ? accent : '#fbbf24'}
          />
          <SensorRow
            label="Ward Status"
            value={
              storyStep === 'readyDrain'
                ? safe
                  ? 'All lines OK — Drain ready'
                  : 'Drain ready'
                : storyStep === 'awaitSendNurse'
                  ? 'Awaiting Send Nurse'
                  : storyStep === 'nurseWalking'
                    ? `Nurse → ${alertBedLabel}`
                    : storyStep === 'awaitRefill'
                      ? 'Awaiting Refill'
                      : 'Changing bottle'
            }
            highlight={
              storyStep === 'readyDrain'
                ? '#34d399'
                : storyStep === 'awaitRefill'
                  ? '#34d399'
                  : '#fbbf24'
            }
          />
          {program.programReady && (
            <div className="rounded-lg border border-emerald-500/25 bg-emerald-950/30 px-2 py-2">
              <p className="m-0 mb-1 text-[9px] font-bold uppercase text-emerald-500">OLED</p>
              <p className="m-0 text-[10px] text-emerald-200/80">{program.oledLine1}</p>
              <p className="m-0 font-mono text-lg font-black text-emerald-300">{program.oledLine2}</p>
            </div>
          )}

          <Class6ArenaAlertSidebar
            phase={alarmPhase}
            variant="alarm"
            title="Empty IV Bottle Alert"
            message="Buzzer ON — refill the bottle or respond to the ward alert."
          />
          <Class6ArenaInstructionSidebar phase={hintPhase} hint={toolHint} activeTool={hintActiveTool} />

          <button
            type="button"
            onClick={resetExperiment}
            className="mt-auto rounded-lg border border-white/20 bg-white/8 px-2.5 py-2 text-[11px] font-bold text-slate-200 transition"
          >
            ↺ Reset experiment
          </button>
        </aside>

        <div
          className={`relative min-h-[280px] min-w-0 flex-1 transition-colors duration-500 ${
            alarmActive ? 'bg-[#2a0a0a]' : 'bg-[#0f172a]'
          }`}
        >
          <SimulationCameraHint />
          <Class6ArenaInstructionToast phase={hintPhase} hint={toolHint} activeTool={hintActiveTool} />
          <Class6ArenaAlertToast
            phase={alarmPhase}
            variant="alarm"
            title="Empty IV Bottle Alert"
            message="Buzzer ON — the drip bottle needs attention!"
          />

          <DripLevelViewer3D
            buzzerOn={program.buzzerOn}
            ledOn={program.ledOn}
            alertFactor={alertFactor}
            cameraMode={cameraMode}
            wardLevels={wardLevels}
            warningLevel={threshold}
            alertBedId={nurseWalkTarget}
            nurseEnabled={nurseEnabled}
            refillRequest={refillRequest}
            muted={muted}
            bedSpots={bedSpots}
            bedsideTableUrl={bedsideTableUrl}
            alarmPanelUrl={alarmPanelUrl}
            medicineBoxUrl={medicineBoxUrl}
            medicineUrl={medicineUrl}
            onNurseArrived={handleNurseArrived}
            onNurseRefill={handleNurseRefill}
          />

          <SimulationViewportActions
            isFullscreen={isFullscreen}
            onToggleFullscreen={toggleFullscreen}
            muted={muted}
            onToggleMute={() => setMuted((v) => !v)}
          />

          {missionUnlocked && onMissionComplete && (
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
          )}
        </div>
      </div>

      {!program.programReady && (
        <div className="shrink-0 border-t border-amber-500/30 bg-amber-950/40 px-4 py-2 text-center text-xs text-amber-200">
          Complete Part B: READ_DISTANCE → OLED_SHOW → IF_WARNING_LED → IF_FULL_BUZZER → DELAY_1000
        </div>
      )}
    </div>
  );
}
