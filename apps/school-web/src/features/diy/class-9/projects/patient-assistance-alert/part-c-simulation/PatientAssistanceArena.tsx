'use client';

import { Bed, Clock, Phone, UserRound } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  DripLevelViewer3D,
  type DripCameraMode,
} from '@/features/diy/class-8/projects/smart-drip-level-monitoring/part-c-simulation/DripLevelViewer3D';
import {
  RECEPTION_DESK_LOOK,
  RECEPTION_POS,
} from '@/features/diy/class-8/projects/smart-drip-level-monitoring/part-c-simulation/DripWardInterior';
import {
  createWardBedSpots,
  faceYawTowardDrip,
  setNurseBedBlock,
  setNurseCurtainBlock,
  setNurseReceptionBlockOffset,
  setNurseReceptionBlockScale,
  setNurseReceptionBlockWidth,
  setWardBedSpotOverride,
  type WardBedSpot,
} from '@/features/diy/class-8/projects/smart-drip-level-monitoring/part-c-simulation/dripWardLayout';
import {
  WARD_DRIP_EMPTY_CM,
  WARD_DRIP_FULL_CM,
} from '@/features/diy/class-8/projects/smart-drip-level-monitoring/part-c-simulation/dripWardRuntime';
import { useTempAlarmAudio } from '@/features/diy/class-6/projects/temperature-monitor/part-c-simulation/useTempAlarmAudio';
import {
  SimulationViewportActions,
  useSimulationFullscreen,
} from '@/features/diy/shared/simulation/SimulationFullscreenControls';
import { playSimulationToolClick } from '@/features/diy/shared/simulation/playSimulationToolClick';
import {
  PATIENT_SLEEP_URL,
  preloadPatientAssistanceRestAssets,
  releasePatientAssistanceSimulationAssets,
  warmupPatientAssistanceSimulationAssets,
} from './preloadPatientAssistanceSimulationAssets';

const BEDS = [
  { id: 'L1', label: 'Bed 1' },
  { id: 'R1', label: 'Bed 2' },
  { id: 'L2', label: 'Bed 3' },
  { id: 'R2', label: 'Bed 4' },
] as const;

type BedId = (typeof BEDS)[number]['id'];
type Phase = 'ready' | 'shift' | 'report';
type View = 'overview' | 'bedside' | 'station' | 'desk';

interface CallRecord {
  id: number;
  bedId: BedId;
  startedAt: number;
  attendedAt: number | null;
  status: 'pending' | 'attending' | 'provided';
}

const RANK = ['FIRST', 'SECOND', 'THIRD', 'FOURTH'] as const;
const BEDSIDE_TABLE_URL = '/models/patient-assistance-alert/adjustable-bedside-table.glb';
const ALARM_PANEL_URL = '/models/patient-assistance-alert/fire-alarm-panel.glb';
const MEDICINE_BOX_URL = '/models/patient-assistance-alert/medicine-box-pack.glb';
const MEDICINE_URL = '/models/patient-assistance-alert/medicine.glb?v=opt2';
const SLEEP_URL = PATIENT_SLEEP_URL;

/**
 * Bed 4 (R2) sits on the right wall. Shift it toward the aisle so the bedside
 * camera is inside the room and the nurse stops clear of the wall.
 */
const BED4_INSET_X = -1.15;

/**
 * Slide the enlarged desk a little to the right (toward the nurse, +X)
 * so it stays inside the wall. Beds stay put. The nurse stays in front of the desk.
 */
const STATION_INSET_X = 0.55;
/** A short step forward, off the back wall and into the ward. */
const STATION_INSET_Z = 0.75;
/** Pull the desk in from both sides so the ends stay inside the hospital. */
const STATION_WIDTH = 0.86;
const PATIENT_NURSE_HOME = { x: -1.1 + STATION_INSET_X, z: -12.1 + STATION_INSET_Z, faceY: 0 };

const BED_SPOTS = createWardBedSpots({
  bedsPerSide: 2,
  // Farther up the ward, clear of the nurse station.
  zStart: -7.5,
  zStep: 1.75,
  // Beside the drip, just outside the curtain cloth (fabric is about ±0.6 in local X).
  headStopLocal: { x: 0.88, z: -0.78 },
}).map((spot) => {
  const shifted = spot.id !== 'R2'
    ? spot
    : {
        ...spot,
        bedPosition: [spot.bedPosition[0] + BED4_INSET_X, spot.bedPosition[1], spot.bedPosition[2]] as [number, number, number],
        sleeperPosition: [spot.sleeperPosition[0] + BED4_INSET_X, spot.sleeperPosition[1], spot.sleeperPosition[2]] as [number, number, number],
        nurseStop: { ...spot.nurseStop, x: spot.nurseStop.x + BED4_INSET_X },
      };
  return {
    ...shifted,
    nurseStop: {
      ...shifted.nurseStop,
      faceY: faceYawTowardDrip(shifted.nurseStop.x, shifted.nurseStop.z, shifted),
    },
  };
});

function bedLabel(id: string) {
  return BEDS.find((bed) => bed.id === id)?.label ?? id;
}

/** Bed-local XZ → world XZ. Head is −Z; the curtain hangs at the aisle (+Z). */
function bedLocalXZ(spot: WardBedSpot, lx: number, lz: number): [number, number] {
  const yaw = spot.bedRotationY;
  const cos = Math.cos(yaw);
  const sin = Math.sin(yaw);
  return [
    spot.bedPosition[0] + lx * cos + lz * sin,
    spot.bedPosition[2] - lx * sin + lz * cos,
  ];
}

/** Head-side, beside the pillow, so the curtain does not hide the patient. */
function bedsideLook(spot: WardBedSpot) {
  // Bed 2 (R1) sits on the right wall, so the shared pull-back lands outside the room.
  const framing =
    spot.id === 'R1'
      ? { x: -0.38, z: -0.52, height: 1.28, targetY: 0.62 }
      : spot.id === 'R2'
        ? { x: -0.7, z: -0.92, height: 1.55, targetY: 0.58 }
        : { x: -0.95, z: -1.35, height: 1.55, targetY: 0.58 };
  const [px, pz] = bedLocalXZ(spot, framing.x, framing.z);
  const [tx, tz] = bedLocalXZ(spot, 0.2, 0.12);
  return {
    position: [px, framing.height, pz] as [number, number, number],
    target: [tx, framing.targetY, tz] as [number, number, number],
  };
}

function isOpen(call: CallRecord) {
  return call.status === 'pending' || call.status === 'attending';
}

type BedTone = 'safe' | 'alert' | 'pending';

const BED_TONE = {
  safe: {
    badge: 'SAFE',
    badgeClass: 'bg-emerald-500 text-white',
    callClass: 'bg-emerald-500 text-white hover:bg-emerald-400',
    border: 'border-white/10',
  },
  alert: {
    badge: 'ALERT',
    badgeClass: 'bg-red-500 text-white',
    callClass: 'bg-red-500 text-white hover:bg-red-400',
    border: 'border-red-400/50',
  },
  pending: {
    badge: 'PENDING',
    badgeClass: 'bg-amber-400 text-slate-950',
    callClass: 'bg-amber-400 text-slate-950 hover:bg-amber-300',
    border: 'border-amber-300/50',
  },
} as const;

function formatClock(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

function BedAssistCard({
  bed,
  tone,
  elapsed,
  callDisabled,
  sendDisabled,
  onCall,
  onSend,
}: {
  bed: (typeof BEDS)[number];
  tone: BedTone;
  elapsed: string;
  callDisabled: boolean;
  sendDisabled: boolean;
  onCall: () => void;
  onSend: () => void;
}) {
  const style = BED_TONE[tone];
  return (
    <div className={`rounded-xl border bg-[#0c1b33] px-2.5 py-2 ${style.border}`}>
      <div className="flex items-center justify-between gap-2">
        <p className="m-0 flex items-center gap-1.5 text-sm font-black">
          <Bed className="h-4 w-4 text-sky-300" aria-hidden />
          {bed.label}
        </p>
        <span className="flex items-center gap-1.5">
          <span className="flex items-center gap-1 text-[10px] font-bold text-slate-200">
            <Clock className="h-3 w-3" aria-hidden />
            {elapsed}
          </span>
          <span className={`rounded-full px-2 py-0.5 text-[10px] font-black tracking-wide ${style.badgeClass}`}>
            {style.badge}
          </span>
        </span>
      </div>
      <div className="mt-2 flex gap-1.5">
        <button
          type="button"
          disabled={callDisabled}
          onClick={onCall}
          className={`flex min-w-0 flex-1 items-center justify-center gap-1 rounded-md px-1.5 py-1 text-[10px] font-black leading-none disabled:cursor-not-allowed disabled:opacity-80 ${style.callClass}`}
        >
          <Phone className="h-3 w-3 shrink-0" aria-hidden />
          Call Nurse
        </button>
        <button
          type="button"
          disabled={sendDisabled}
          onClick={onSend}
          className="flex min-w-0 flex-1 items-center justify-center gap-1 rounded-md border border-sky-400/40 bg-transparent px-1.5 py-1 text-[10px] font-bold leading-none text-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <UserRound className="h-3 w-3 shrink-0" aria-hidden />
          Send Nurse
        </button>
      </div>
    </div>
  );
}

export function PatientAssistanceArena({
  onMissionComplete,
}: {
  accent: string;
  onMissionComplete?: () => void;
}) {
  const [phase, setPhase] = useState<Phase>('ready');
  const [calls, setCalls] = useState<CallRecord[]>([]);
  const [nextId, setNextId] = useState(1);
  const [nurseBedId, setNurseBedId] = useState<BedId | null>(null);
  const [refillRequest, setRefillRequest] = useState(0);
  const [view, setView] = useState<View>('overview');
  const [cameraMode, setCameraMode] = useState<DripCameraMode>('interior');
  const [focusBedId, setFocusBedId] = useState<BedId>('L1');
  const [muted, setMuted] = useState(false);
  const [handOnAlarm, setHandOnAlarm] = useState(false);
  const [assistingBedId, setAssistingBedId] = useState<BedId | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const { containerRef, isFullscreen, toggleFullscreen } = useSimulationFullscreen();

  useEffect(() => {
    warmupPatientAssistanceSimulationAssets();
    setWardBedSpotOverride(BED_SPOTS);
    setNurseReceptionBlockScale(1.8);
    setNurseReceptionBlockWidth(STATION_WIDTH);
    setNurseReceptionBlockOffset(STATION_INSET_X, STATION_INSET_Z);
    setNurseBedBlock({ hx: 0.4, hz: 0.98 });
    setNurseCurtainBlock({ hx: 0.62, hz: 0.72 });
    return () => {
      setWardBedSpotOverride(null);
      setNurseReceptionBlockScale(1);
      setNurseReceptionBlockWidth(1);
      setNurseReceptionBlockOffset(0, 0);
      setNurseBedBlock(null);
      setNurseCurtainBlock(null);
      releasePatientAssistanceSimulationAssets();
    };
  }, []);

  const handleFirstWaveReady = useCallback(() => {
    preloadPatientAssistanceRestAssets();
  }, []);

  useEffect(() => {
    if (phase !== 'shift') return;
    const timer = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(timer);
  }, [phase]);

  const openCalls = useMemo(
    () => calls.filter(isOpen).sort((a, b) => a.startedAt - b.startedAt),
    [calls],
  );
  const provided = calls.filter((call) => call.status === 'provided');
  const pending = calls.filter((call) => call.status !== 'provided');
  const score = provided.length * 100;
  const averageSeconds =
    provided.length === 0
      ? 0
      : provided.reduce((sum, call) => sum + ((call.attendedAt ?? call.startedAt) - call.startedAt), 0) /
        provided.length /
        1000;
  const alarmOn = phase === 'shift' && openCalls.length > 0;
  const nurseWalking = calls.some((call) => call.status === 'attending');

  useTempAlarmAudio(alarmOn || handOnAlarm, muted);

  const wardLevels = useMemo(() => {
    const levels: Record<string, number> = {};
    for (const bed of BEDS) {
      const alerting =
        phase === 'shift' &&
        calls.some((call) => call.bedId === bed.id && isOpen(call));
      levels[bed.id] = alerting ? WARD_DRIP_EMPTY_CM : WARD_DRIP_FULL_CM;
    }
    return levels;
  }, [calls, phase]);

  const look = useMemo(() => {
    if (view === 'overview') {
      return {
        position: [0.2, 2.35, -2.2] as [number, number, number],
        target: [-0.4, 1.15, -11.6] as [number, number, number],
      };
    }
    if (view === 'station') {
      return {
        position: [RECEPTION_POS[0] + 3.2 + STATION_INSET_X, 2.05, RECEPTION_POS[2] + 7.2 + STATION_INSET_Z] as [number, number, number],
        target: [RECEPTION_POS[0] + 0.6 + STATION_INSET_X, 1.15, RECEPTION_POS[2] + 0.4 + STATION_INSET_Z] as [number, number, number],
      };
    }
    if (view === 'desk') {
      return {
        position: [
          RECEPTION_DESK_LOOK.position[0] + STATION_INSET_X,
          RECEPTION_DESK_LOOK.position[1],
          RECEPTION_DESK_LOOK.position[2] + STATION_INSET_Z,
        ] as [number, number, number],
        target: [
          RECEPTION_DESK_LOOK.target[0] + STATION_INSET_X,
          RECEPTION_DESK_LOOK.target[1],
          RECEPTION_DESK_LOOK.target[2] + STATION_INSET_Z,
        ] as [number, number, number],
      };
    }
    if (view === 'bedside') {
      const spot = BED_SPOTS.find((item) => item.id === focusBedId) ?? BED_SPOTS[0]!;
      return bedsideLook(spot);
    }
    return null;
  }, [focusBedId, view]);

  const startShift = useCallback(() => {
    setCalls([]);
    setNextId(1);
    setNurseBedId(null);
    setRefillRequest(0);
    setHandOnAlarm(false);
    setAssistingBedId(null);
    setPhase('shift');
    setCameraMode('interior');
    setView('overview');
  }, []);

  const callNurse = useCallback(
    (bedId: BedId) => {
      if (phase !== 'shift') return;
      if (calls.some((call) => call.bedId === bedId && isOpen(call))) return;
      setCalls((prev) => [
        ...prev,
        {
          id: nextId,
          bedId,
          startedAt: Date.now(),
          attendedAt: null,
          status: 'pending',
        },
      ]);
      setNextId((id) => id + 1);
      setFocusBedId(bedId);
      setCameraMode('interior');
      setView('bedside');
    },
    [calls, nextId, phase],
  );

  const sendNurse = useCallback(
    (bedId: BedId) => {
      if (phase !== 'shift' || nurseWalking) return;
      const target = calls.find((call) => call.bedId === bedId && call.status === 'pending');
      if (!target) return;
      setCalls((prev) =>
        prev.map((call) => (call.id === target.id ? { ...call, status: 'attending' } : call)),
      );
      setNurseBedId(bedId);
      setFocusBedId(bedId);
      setCameraMode('interior');
      setView('bedside');
    },
    [calls, nurseWalking, phase],
  );

  const handleNurseArrived = useCallback((bedId: string) => {
    setAssistingBedId(bedId as BedId);
    setRefillRequest((count) => count + 1);
  }, []);

  const handleNurseRefill = useCallback((bedId: string) => {
    const attendedAt = Date.now();
    setCalls((prev) =>
      prev.map((call) =>
        call.bedId === bedId && call.status === 'attending'
          ? { ...call, status: 'provided', attendedAt }
          : call,
      ),
    );
    setNurseBedId(null);
    setAssistingBedId(null);
    return null;
  }, []);

  const buttonClass =
    'rounded-lg px-2 py-1.5 text-left text-[10px] font-bold leading-tight transition disabled:cursor-not-allowed disabled:opacity-40';

  return (
    <div
      ref={containerRef}
      className="flex h-full min-h-0 flex-col overflow-hidden bg-[#06080f] text-white"
      style={isFullscreen ? { width: '100vw', height: '100vh' } : undefined}
    >
      <div className="flex min-h-0 flex-1 overflow-hidden">
        <aside className="flex w-[17.25rem] shrink-0 flex-col gap-1.5 overflow-y-auto border-r border-white/10 bg-[#060b16] p-2">
          <p className="m-0 text-[10px] font-black uppercase tracking-[0.16em] text-emerald-300">
            Patient Assistance Alert
          </p>

          <div className="rounded-lg border border-white/10 bg-black/40 px-2.5 py-2">
            <p className="m-0 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Nurse station OLED
            </p>
            <p className="m-0 mt-1 font-mono text-sm font-black tracking-wide text-emerald-200">
              {phase !== 'shift' ? 'SYSTEM OFF' : alarmOn ? 'ASSISTANCE REQUIRED' : 'PATIENT SAFE'}
            </p>
            <div className="mt-2 flex items-center gap-3 text-[11px] font-bold">
              <span className={handOnAlarm ? 'text-red-300' : 'text-slate-400'}>
                LED {handOnAlarm ? 'ON' : 'OFF'}
              </span>
              <span className={alarmOn || handOnAlarm ? 'text-amber-300' : 'text-slate-400'}>
                Buzzer {alarmOn || handOnAlarm ? 'ON' : 'OFF'}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setCameraMode('exterior')}
            className={`${buttonClass} text-center`}
            style={{
              background:
                cameraMode === 'exterior' ? 'rgba(16,185,129,0.28)' : 'rgba(255,255,255,0.05)',
            }}
          >
            Hospital Outside
          </button>

          <div className="grid grid-cols-2 gap-1">
            {(
              [
                ['overview', 'Ward Overview'],
                ['bedside', 'Bedside View'],
                ['station', 'Nurse Station'],
                ['desk', 'Desk Screen'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setCameraMode('interior');
                  setView(id);
                }}
                className={`${buttonClass} text-center`}
                style={{
                  background:
                    cameraMode === 'interior' && view === id
                      ? 'rgba(16,185,129,0.28)'
                      : 'rgba(255,255,255,0.05)',
                }}
              >
                {label}
              </button>
            ))}
          </div>

          {phase === 'report' ? (
            <ShiftReport
              calls={calls}
              provided={provided.length}
              pending={pending.length}
              averageSeconds={averageSeconds}
              score={score}
              onNewShift={() => {
                playSimulationToolClick(muted);
                startShift();
              }}
              onSubmit={() => {
                playSimulationToolClick(muted);
                onMissionComplete?.();
              }}
            />
          ) : (
            <>
              <button
                type="button"
                disabled={phase === 'shift'}
                onClick={() => {
                  playSimulationToolClick(muted);
                  startShift();
                }}
                className={buttonClass}
                style={{ background: 'rgba(16,185,129,0.22)' }}
              >
                Start Ward Assistance Shift
              </button>
              <div className="flex flex-col gap-2">
                {BEDS.map((bed) => {
                  const openCall = calls.find((call) => call.bedId === bed.id && isOpen(call));
                  const pendingHere = openCall?.status === 'pending';
                  const tone: BedTone = !openCall
                    ? 'safe'
                    : openCalls[0]?.id === openCall.id
                      ? 'alert'
                      : 'pending';
                  const elapsed = openCall ? formatClock(now - openCall.startedAt) : '00:00';
                  return (
                    <BedAssistCard
                      key={bed.id}
                      bed={bed}
                      tone={tone}
                      elapsed={elapsed}
                      callDisabled={phase !== 'shift' || Boolean(openCall)}
                      sendDisabled={phase !== 'shift' || !pendingHere || nurseWalking}
                      onCall={() => {
                        playSimulationToolClick(muted);
                        callNurse(bed.id);
                      }}
                      onSend={() => {
                        playSimulationToolClick(muted);
                        sendNurse(bed.id);
                      }}
                    />
                  );
                })}
              </div>
              <button
                type="button"
                disabled={phase !== 'shift'}
                onClick={() => {
                  playSimulationToolClick(muted);
                  setPhase('report');
                  setNurseBedId(null);
                  setAssistingBedId(null);
                }}
                className={buttonClass}
                style={{ background: 'rgba(251,191,36,0.18)' }}
              >
                End Ward Shift
              </button>

              <div className="rounded-lg border border-white/10 bg-black/35 px-2.5 py-2">
                <p className="m-0 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Active alerts · {openCalls.length}
                </p>
                {openCalls.length === 0 ? (
                  <p className="m-0 mt-1 text-[11px] text-slate-400">No assistance requests.</p>
                ) : (
                  <ul className="m-0 mt-1 list-none space-y-1 p-0">
                    {openCalls.map((call, index) => (
                      <li key={call.id} className="text-[11px] font-bold text-red-200">
                        {RANK[index] ?? `${index + 1}`} · {bedLabel(call.bedId)} ·{' '}
                        {((now - call.startedAt) / 1000).toFixed(1)} s
                      </li>
                    ))}
                  </ul>
                )}
                <p className="m-0 mt-2 text-[11px] font-black text-emerald-200">
                  Ward Assistance Score {phase === 'shift' ? score : 0}
                </p>
              </div>
            </>
          )}
        </aside>

        <div className={`relative min-h-[280px] min-w-0 flex-1 ${alarmOn ? 'bg-[#2a0a0a]' : 'bg-[#0f172a]'}`}>
          <DripLevelViewer3D
            buzzerOn={alarmOn || handOnAlarm}
            ledOn={alarmOn}
            alertFactor={alarmOn ? 1 : 0}
            cameraMode={cameraMode}
            exteriorCrowd={false}
            wardLevels={wardLevels}
            warningLevel={20}
            alertBedId={nurseBedId}
            nurseEnabled={phase === 'shift'}
            refillRequest={refillRequest}
            muted={muted}
            bedSpots={BED_SPOTS}
            bedsideTableUrl={BEDSIDE_TABLE_URL}
            alarmPanelUrl={ALARM_PANEL_URL}
            medicineBoxUrl={MEDICINE_BOX_URL}
            medicineUrl={MEDICINE_URL}
            patientSleepUrl={SLEEP_URL}
            assistanceOn={phase === 'shift'}
            nurseHome={PATIENT_NURSE_HOME}
            receptionScale={1.8}
            receptionWidthScale={STATION_WIDTH}
            receptionOffset={[STATION_INSET_X, 0, STATION_INSET_Z]}
            stationAlerts={
              phase === 'shift'
                ? openCalls.map((call) => `${bedLabel(call.bedId)} need help`)
                : ['All patients safe']
            }
            onAlarmTouch={(touching) => setHandOnAlarm(touching)}
            onFirstWaveReady={handleFirstWaveReady}
            look={cameraMode === 'interior' ? look : null}
            onNurseArrived={handleNurseArrived}
            assistCloud={assistingBedId ? 'Providing assistance' : null}
            onNurseRefill={handleNurseRefill}
          />
          <SimulationViewportActions
            isFullscreen={isFullscreen}
            onToggleFullscreen={toggleFullscreen}
            muted={muted}
            onToggleMute={() => setMuted((value) => !value)}
          />
        </div>
      </div>
    </div>
  );
}

function ShiftReport({
  calls,
  provided,
  pending,
  averageSeconds,
  score,
  onNewShift,
  onSubmit,
}: {
  calls: CallRecord[];
  provided: number;
  pending: number;
  averageSeconds: number;
  score: number;
  onNewShift: () => void;
  onSubmit: () => void;
}) {
  return (
    <div className="rounded-lg border border-amber-300/30 bg-amber-950/40 px-2.5 py-2">
      <p className="m-0 text-sm font-black text-amber-100">Ward Assistance Shift Completed</p>
      <dl className="m-0 mt-2 space-y-1 text-[11px]">
        <Row label="Total assistance requests" value={String(calls.length)} />
        {BEDS.map((bed) => (
          <Row
            key={bed.id}
            label={`Requests from ${bed.label}`}
            value={String(calls.filter((call) => call.bedId === bed.id).length)}
          />
        ))}
        <Row label="Patients attended" value={String(provided)} />
        <Row label="Pending requests" value={String(pending)} />
        <Row
          label="Average response time"
          value={provided === 0 ? '—' : `${averageSeconds.toFixed(1)} s`}
        />
        <Row label="Ward Assistance Score" value={String(score)} />
      </dl>
      <p className="m-0 mt-2 text-[10px] leading-relaxed text-amber-100/80">
        100 points for each request the nurse reaches. Pending requests score 0.
      </p>
      <button
        type="button"
        onClick={onNewShift}
        className="mt-2 w-full rounded-lg bg-emerald-500/25 px-2.5 py-2 text-[11px] font-black"
      >
        Start New Shift
      </button>
      <button
        type="button"
        onClick={onSubmit}
        className="mt-1 w-full rounded-lg bg-white/15 px-2.5 py-2 text-[11px] font-black"
      >
        Submit Project
      </button>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-2">
      <dt className="text-slate-300">{label}</dt>
      <dd className="m-0 font-black text-white">{value}</dd>
    </div>
  );
}
