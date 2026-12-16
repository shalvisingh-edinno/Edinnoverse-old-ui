'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  SimulationCameraHint,
  SimulationViewportActions,
  useSimulationFullscreen,
} from '@/features/diy/shared/simulation/SimulationFullscreenControls';
import {
  Class6ArenaInstructionSidebar,
  Class6ArenaInstructionToast,
} from '@/features/diy/class-6/shared/Class6ArenaInstruction';
import {
  Class6ArenaAlertSidebar,
  Class6ArenaAlertToast,
} from '@/features/diy/class-6/shared/Class6ArenaAlert';
import { useArenaAlertPhase } from '@/features/diy/class-6/shared/useArenaAlertPhase';
import { useTempAlarmAudio } from '@/features/diy/class-6/projects/temperature-monitor/part-c-simulation/useTempAlarmAudio';
import { playSimulationToolClick } from '@/features/diy/shared/simulation/playSimulationToolClick';
import { CLASS8_BLOCK_PROGRAMS } from '@/features/diy/class-8/shared/class8BlockPrograms';
import { RadarViewer3D } from './RadarViewer3D';
import { positionsAtElapsed } from './RadarActors';
import {
  executeRadarProgram,
  loadRadarArenaProgram,
} from './radarProgramExecution';
import { useAeroplaneEngineAudio } from './useAeroplaneEngineAudio';
import {
  CONFLICT_WARN_M,
  CONTROL_TOWER_POS,
  RADAR_SENSOR_POS,
  SIDE_ROAD,
  SKY_ENCOUNTER,
  allPlanePoses,
  conflictStatus,
  flightRangeFromRadar,
  mergePilotPose,
  plane1IsInSky,
  sampleBeamDistanceCm,
  seedPilotPose,
  stepPilotManeuver,
  sweepAngleAt,
  type PilotManeuver,
  type PilotPoseState,
  type PlanePose,
  type RadarCameraMode,
  type RadarStoryStep,
} from './radarRuntime';

const SIMULATION_TOOLS = [
  {
    id: 'add-cloud',
    label: 'Add Cloud',
    emoji: '☁️',
    description: 'Toggle clouds in the sky anytime',
  },
  {
    id: 'fly-plane-1',
    label: 'Aeroplane 1',
    emoji: '✈️',
    description: 'Launch Aeroplane 1 and focus the camera on it',
  },
  {
    id: 'fly-plane-2',
    label: 'Aeroplane 2',
    emoji: '🛫',
    description: 'Launch Aeroplane 2 and focus the camera on it',
  },
  {
    id: 'turn-left-1',
    label: 'Left Turn · Plane 1',
    emoji: '↺',
    description: 'Aeroplane 1 — bank left and keep turning',
  },
  {
    id: 'turn-right-1',
    label: 'Right Turn · Plane 1',
    emoji: '↻',
    description: 'Aeroplane 1 — bank right and keep turning',
  },
  {
    id: 'climb-1',
    label: 'Climb · Plane 1',
    emoji: '↗️',
    description: 'Aeroplane 1 — nose up, climb slowly',
  },
  {
    id: 'descent-1',
    label: 'Descent · Plane 1',
    emoji: '↘️',
    description: 'Aeroplane 1 — nose down, descend slowly',
  },
  {
    id: 'level-1',
    label: 'Level · Plane 1',
    emoji: '➡️',
    description: 'Aeroplane 1 — straight & level',
  },
  {
    id: 'turn-left-2',
    label: 'Left Turn · Plane 2',
    emoji: '↺',
    description: 'Aeroplane 2 — bank left and keep turning',
  },
  {
    id: 'turn-right-2',
    label: 'Right Turn · Plane 2',
    emoji: '↻',
    description: 'Aeroplane 2 — bank right and keep turning',
  },
  {
    id: 'climb-2',
    label: 'Climb · Plane 2',
    emoji: '↗️',
    description: 'Aeroplane 2 — nose up, climb slowly',
  },
  {
    id: 'descent-2',
    label: 'Descent · Plane 2',
    emoji: '↘️',
    description: 'Aeroplane 2 — nose down, descend slowly',
  },
  {
    id: 'level-2',
    label: 'Level · Plane 2',
    emoji: '➡️',
    description: 'Aeroplane 2 — straight & level',
  },
  {
    id: 'watch-plane-1',
    label: 'Watch Plane 1',
    emoji: '🎥',
    description: 'Follow Aeroplane 1 — switch anytime while flying',
  },
  {
    id: 'watch-plane-2',
    label: 'Watch Plane 2',
    emoji: '📹',
    description: 'Follow Aeroplane 2 — switch anytime while flying',
  },
  {
    id: 'front-view',
    label: 'Front View',
    emoji: '🛬',
    description: 'Wide front view — see the airfield and both planes',
  },
  {
    id: 'cockpit-1',
    label: 'Cockpit 1',
    emoji: '🪑',
    description: 'Pilot seat in Aeroplane 1',
  },
  {
    id: 'cockpit-2',
    label: 'Cockpit 2',
    emoji: '🎛️',
    description: 'Pilot seat in Aeroplane 2',
  },
] as const;

type PlaneKey = 'plane-1' | 'plane-2';

const PLANE_MANEUVER_BY_TOOL: Record<
  string,
  { planeKey: PlaneKey; maneuver: Exclude<PilotManeuver, null> }
> = {
  'turn-left-1': { planeKey: 'plane-1', maneuver: 'left-turn' },
  'turn-right-1': { planeKey: 'plane-1', maneuver: 'right-turn' },
  'climb-1': { planeKey: 'plane-1', maneuver: 'climb' },
  'descent-1': { planeKey: 'plane-1', maneuver: 'descent' },
  'level-1': { planeKey: 'plane-1', maneuver: 'level' },
  'turn-left-2': { planeKey: 'plane-2', maneuver: 'left-turn' },
  'turn-right-2': { planeKey: 'plane-2', maneuver: 'right-turn' },
  'climb-2': { planeKey: 'plane-2', maneuver: 'climb' },
  'descent-2': { planeKey: 'plane-2', maneuver: 'descent' },
  'level-2': { planeKey: 'plane-2', maneuver: 'level' },
};

const EMPTY_PLANE_MANEUVERS: Record<PlaneKey, PilotManeuver> = {
  'plane-1': null,
  'plane-2': null,
};

interface RadarArenaProps {
  accent: string;
  onMissionComplete?: () => void;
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

/** Minimal B-scope strip — angle across X, range down Y. */
function BScopePanel({
  servoDeg,
  distanceCm,
  thresholdCm,
  alert,
}: {
  servoDeg: number;
  distanceCm: number;
  thresholdCm: number;
  alert: boolean;
}) {
  const x = `${(servoDeg / 180) * 100}%`;
  const y = `${Math.min(95, (distanceCm / 100) * 100)}%`;
  return (
    <div
      className="relative mt-1 h-20 overflow-hidden rounded-lg"
      style={{
        background: 'radial-gradient(ellipse at center, #0d2818 0%, #06140c 70%)',
        border: '1px solid rgba(105,240,174,0.25)',
      }}
    >
      {[25, 50, 75].map((p) => (
        <div
          key={p}
          className="pointer-events-none absolute inset-x-0 border-t border-emerald-400/15"
          style={{ top: `${p}%` }}
        />
      ))}
      <div
        className="pointer-events-none absolute inset-y-0 w-px bg-emerald-300/50"
        style={{ left: x }}
      />
      <div
        className="absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full"
        style={{
          left: x,
          top: y,
          background: alert ? '#ff5252' : '#69f0ae',
          boxShadow: alert ? '0 0 10px #ff5252' : '0 0 8px #69f0ae',
        }}
      />
      <div className="absolute bottom-1 left-2 text-[9px] font-semibold text-emerald-400/70">
        0°
      </div>
      <div className="absolute bottom-1 right-2 text-[9px] font-semibold text-emerald-400/70">
        180°
      </div>
      <div className="absolute left-2 top-1 text-[9px] font-semibold text-emerald-400/70">
        thr {thresholdCm} cm
      </div>
    </div>
  );
}

/** Top-down flight map — where each aeroplane is over the airfield. */
const FLIGHT_MAP = {
  minX: -48,
  maxX: 28,
  minZ: -72,
  maxZ: 28,
} as const;

function worldToMapPct(x: number, z: number): { left: number; top: number } {
  const { minX, maxX, minZ, maxZ } = FLIGHT_MAP;
  const left = ((x - minX) / (maxX - minX)) * 100;
  const top = ((z - minZ) / (maxZ - minZ)) * 100;
  return {
    left: Math.min(98, Math.max(2, left)),
    top: Math.min(98, Math.max(2, top)),
  };
}

function FlightMapPanel({
  planes,
  conflict,
}: {
  planes: PlanePose[];
  conflict: boolean;
}) {
  const tower = worldToMapPct(CONTROL_TOWER_POS[0], CONTROL_TOWER_POS[2]);
  const radar = worldToMapPct(RADAR_SENSOR_POS[0], RADAR_SENSOR_POS[2]);
  const meet = worldToMapPct(SKY_ENCOUNTER.meetX, SKY_ENCOUNTER.meetZ);
  const roadX = worldToMapPct(SIDE_ROAD.x, 0).left;
  const apron = worldToMapPct(0, 2);

  return (
    <div className="rounded-lg border border-amber-500/25 bg-amber-950/25 px-2 py-2">
      <p className="m-0 mb-1.5 text-[9px] font-bold uppercase tracking-wide text-amber-300">
        Map · Flight location
      </p>
      <div
        className="relative overflow-hidden rounded-md"
        style={{
          height: 148,
          background:
            'linear-gradient(180deg, #0c1929 0%, #132a1a 55%, #1a3320 100%)',
          border: '1px solid rgba(251,191,36,0.2)',
        }}
      >
        {/* Soft grid */}
        {[20, 40, 60, 80].map((p) => (
          <div
            key={`h-${p}`}
            className="pointer-events-none absolute inset-x-0 border-t border-white/5"
            style={{ top: `${p}%` }}
          />
        ))}
        {[25, 50, 75].map((p) => (
          <div
            key={`v-${p}`}
            className="pointer-events-none absolute inset-y-0 border-l border-white/5"
            style={{ left: `${p}%` }}
          />
        ))}

        {/* Airfield apron pad */}
        <div
          className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-sm"
          style={{
            left: `${apron.left}%`,
            top: `${apron.top}%`,
            width: '34%',
            height: '18%',
            background: 'rgba(148,163,184,0.22)',
            border: '1px solid rgba(226,232,240,0.2)',
          }}
          title="Airfield"
        />

        {/* Side road */}
        <div
          className="pointer-events-none absolute top-[8%] bottom-[8%] w-1 -translate-x-1/2 rounded-full"
          style={{
            left: `${roadX}%`,
            background: 'rgba(71,85,105,0.85)',
            boxShadow: '0 0 0 1px rgba(148,163,184,0.25)',
          }}
          title="Road"
        />

        {/* Meet corridor marker */}
        <div
          className="pointer-events-none absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full"
          style={{
            left: `${meet.left}%`,
            top: `${meet.top}%`,
            border: `1px dashed ${conflict ? 'rgba(255,82,82,0.7)' : 'rgba(125,211,252,0.45)'}`,
          }}
          title="Meet zone"
        />

        {/* Tower */}
        <div
          className="absolute h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-sm"
          style={{
            left: `${tower.left}%`,
            top: `${tower.top}%`,
            background: '#fbbf24',
            boxShadow: '0 0 6px rgba(251,191,36,0.6)',
          }}
          title="Control tower"
        />
        {/* Radar */}
        <div
          className="absolute h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full"
          style={{
            left: `${radar.left}%`,
            top: `${radar.top}%`,
            background: '#69f0ae',
          }}
          title="Radar"
        />

        {/* Planes */}
        {planes.map((p, i) => {
          const { left, top } = worldToMapPct(p.position[0], p.position[2]);
          // Map: +X right, +Z down — rotate wedge from screen-up to nose heading
          const mapDeg =
            (Math.atan2(Math.sin(p.yaw), -Math.cos(p.yaw)) * 180) / Math.PI;
          const color = p.key === 'plane-1' ? '#38bdf8' : '#f472b6';
          const label = p.key === 'plane-1' ? '1' : '2';
          const flying = p.airborne || p.phase !== 'parked';
          return (
            <div
              key={p.key}
              className="absolute -translate-x-1/2 -translate-y-1/2"
              style={{
                left: `${left}%`,
                top: `${top}%`,
                opacity: flying ? 1 : 0.55,
                zIndex: 5 + i,
              }}
              title={`${label}: X ${p.position[0].toFixed(0)} Z ${p.position[2].toFixed(0)} · ${p.altitudeM.toFixed(0)} m`}
            >
              <div
                className="relative flex h-5 w-5 items-center justify-center"
                style={{ transform: `rotate(${mapDeg}deg)` }}
              >
                <div
                  style={{
                    width: 0,
                    height: 0,
                    borderLeft: '5px solid transparent',
                    borderRight: '5px solid transparent',
                    borderBottom: `12px solid ${p.cockpitAlert ? '#ff5252' : color}`,
                    filter: p.cockpitAlert
                      ? 'drop-shadow(0 0 4px #ff5252)'
                      : `drop-shadow(0 0 3px ${color})`,
                  }}
                />
              </div>
              <span
                className="absolute left-1/2 top-full mt-0.5 -translate-x-1/2 text-[8px] font-black tabular-nums"
                style={{ color, textShadow: '0 1px 2px #000' }}
              >
                {label}
                {p.airborne ? ` · ${Math.round(p.altitudeM)}m` : ''}
              </span>
            </div>
          );
        })}

        <div className="absolute bottom-1 left-1.5 text-[8px] font-semibold text-slate-400">
          N ↑ (−Z)
        </div>
        <div className="absolute bottom-1 right-1.5 text-[8px] font-semibold text-slate-500">
          Live
        </div>
      </div>

      <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[8px] font-semibold">
        <span className="inline-flex items-center gap-1 text-sky-300">
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-sky-400" /> A1
        </span>
        <span className="inline-flex items-center gap-1 text-pink-300">
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-pink-400" /> A2
        </span>
        <span className="inline-flex items-center gap-1 text-amber-300">
          <span className="inline-block h-1.5 w-1.5 rounded-sm bg-amber-400" /> Tower
        </span>
      </div>
    </div>
  );
}

export function RadarArena({ accent, onMissionComplete }: RadarArenaProps) {
  const { loopBlocks, threshold } = useMemo(() => loadRadarArenaProgram(), []);
  const [storyStep, setStoryStep] = useState<RadarStoryStep>('idle');
  const [cloudsOn, setCloudsOn] = useState(false);
  const [planeManeuvers, setPlaneManeuvers] =
    useState<Record<PlaneKey, PilotManeuver>>(EMPTY_PLANE_MANEUVERS);
  const [pilotOverlay, setPilotOverlay] = useState<Record<string, PilotPoseState> | null>(null);
  const [cloudElapsed, setCloudElapsed] = useState(0);
  const [fly1, setFly1] = useState(false);
  const [fly2, setFly2] = useState(false);
  const [elapsed1, setElapsed1] = useState(0);
  const [elapsed2, setElapsed2] = useState(0);
  const [scanTime, setScanTime] = useState(0);
  const [muted, setMuted] = useState(false);
  const [missionReady, setMissionReady] = useState(false);
  const [cameraMode, setCameraMode] = useState<RadarCameraMode>('front');
  const [activeTool, setActiveTool] = useState<string | null>(null);
  const alertHoldRef = useRef(0);
  const buzzerOnRef = useRef(false);
  const fly1Ref = useRef(false);
  const fly2Ref = useRef(false);
  const elapsed1Ref = useRef(0);
  const elapsed2Ref = useRef(0);
  const cloudsOnRef = useRef(false);
  const programReadyRef = useRef(false);
  const planeManeuversRef = useRef<Record<PlaneKey, PilotManeuver>>(EMPTY_PLANE_MANEUVERS);
  const pilotOverlayRef = useRef<Record<string, PilotPoseState> | null>(null);
  const { containerRef, isFullscreen, toggleFullscreen } = useSimulationFullscreen();

  cloudsOnRef.current = cloudsOn;
  fly1Ref.current = fly1;
  fly2Ref.current = fly2;
  elapsed1Ref.current = elapsed1;
  elapsed2Ref.current = elapsed2;
  planeManeuversRef.current = planeManeuvers;
  pilotOverlayRef.current = pilotOverlay;

  const movers = useMemo(
    () => positionsAtElapsed(cloudElapsed, fly1, elapsed1, fly2, elapsed2, cloudsOn),
    [cloudElapsed, fly1, elapsed1, fly2, elapsed2, cloudsOn],
  );

  const displayPlanes = useMemo(() => {
    const merged = !pilotOverlay
      ? movers.planes
      : movers.planes.map((p) => {
          const ov = pilotOverlay[p.key];
          if (!ov || !p.airborne) return p;
          return mergePilotPose(p, ov);
        });

    const p1 = merged.find((p) => p.key === 'plane-1');
    const p2 = merged.find((p) => p.key === 'plane-2');
    if (p1?.airborne && p2?.airborne) {
      const dx = p1.position[0] - p2.position[0];
      const dz = p1.position[2] - p2.position[2];
      const sep = Math.hypot(dx, dz);
      const alert = sep < CONFLICT_WARN_M;
      return merged.map((p) =>
        p.airborne ? { ...p, separationM: sep, cockpitAlert: alert } : p,
      );
    }
    return merged.map((p) => ({ ...p, cockpitAlert: false, separationM: null }));
  }, [movers.planes, pilotOverlay]);

  const plane1 = displayPlanes.find((p) => p.key === 'plane-1');
  const plane2 = displayPlanes.find((p) => p.key === 'plane-2');
  const canSendPlane2 = plane1IsInSky(plane1);

  const conflict = useMemo(() => {
    if (pilotOverlay) {
      const p1 = displayPlanes.find((p) => p.key === 'plane-1');
      const p2 = displayPlanes.find((p) => p.key === 'plane-2');
      if (p1?.airborne && p2?.airborne) {
        const dx = p1.position[0] - p2.position[0];
        const dz = p1.position[2] - p2.position[2];
        const sep = Math.hypot(dx, dz);
        return {
          conflict: sep < CONFLICT_WARN_M,
          avoided: false,
          separationM: sep,
        };
      }
      return { conflict: false, avoided: false, separationM: null as number | null };
    }
    return conflictStatus(elapsed1, fly1, elapsed2, fly2);
  }, [elapsed1, fly1, elapsed2, fly2, pilotOverlay, displayPlanes]);

  const servoDeg = sweepAngleAt(scanTime);

  const beam = useMemo(() => {
    const targets = displayPlanes.map((p) => ({
      position: p.position,
      active: p.active && !p.airborne,
    }));
    return sampleBeamDistanceCm(servoDeg, targets);
  }, [servoDeg, displayPlanes]);

  const program = useMemo(
    () => executeRadarProgram(loopBlocks, beam.distanceCm, threshold, servoDeg),
    [loopBlocks, beam.distanceCm, threshold, servoDeg],
  );
  programReadyRef.current = program.programReady;

  const simRunning = Boolean(cloudsOn || fly1 || fly2);
  const scanningActive = Boolean(program.programReady && simRunning && program.sweeping);
  const effectiveServo = scanningActive ? servoDeg : 90;
  const effectiveProgram = scanningActive
    ? program
    : executeRadarProgram(loopBlocks, 100, threshold, 90);
  buzzerOnRef.current = Boolean(effectiveProgram.buzzerOn);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (programReadyRef.current) {
        const flying = fly1Ref.current || fly2Ref.current;
        if (cloudsOnRef.current || flying) {
          setScanTime((t) => t + dt);
        }
        if (cloudsOnRef.current) {
          setCloudElapsed((t) => t + dt);
        }
        if (fly1Ref.current) {
          setElapsed1((t) => {
            elapsed1Ref.current = t + dt;
            return t + dt;
          });
        }
        if (fly2Ref.current) {
          setElapsed2((t) => {
            elapsed2Ref.current = t + dt;
            return t + dt;
          });
        }

        const mans = planeManeuversRef.current;
        if (flying) {
          const pathPlanes = allPlanePoses(
            elapsed1Ref.current,
            fly1Ref.current,
            elapsed2Ref.current,
            fly2Ref.current,
          );

          const prev = pilotOverlayRef.current ?? {};
          const next: Record<string, PilotPoseState> = { ...prev };
          let changed = false;
          for (const p of pathPlanes) {
            const man = mans[p.key as PlaneKey] ?? null;
            if (!p.airborne || !man) {
              if (next[p.key]) {
                delete next[p.key];
                changed = true;
              }
              continue;
            }
            if (!next[p.key]) {
              next[p.key] = seedPilotPose(p);
              changed = true;
            } else {
              next[p.key] = stepPilotManeuver(next[p.key], man, dt);
              changed = true;
            }
          }
          if (changed) {
            const empty = Object.keys(next).length === 0;
            pilotOverlayRef.current = empty ? null : next;
            setPilotOverlay(empty ? null : next);
          }

          const p1 = pathPlanes.find((p) => p.key === 'plane-1');
          const p2 = pathPlanes.find((p) => p.key === 'plane-2');
          const bothAir =
            Boolean(p1?.airborne && p2?.airborne) &&
            Math.min(p1?.airborneForSec ?? 0, p2?.airborneForSec ?? 0) >= 6;
          if (bothAir) {
            alertHoldRef.current += dt;
            if (alertHoldRef.current >= 0.8) {
              setMissionReady(true);
              setStoryStep((s) => (s === 'idle' || s === 'clouds' || s === 'fly' ? 'cleared' : s));
            }
          } else {
            alertHoldRef.current = Math.max(0, alertHoldRef.current - dt * 0.5);
          }
        } else if (pilotOverlayRef.current) {
          pilotOverlayRef.current = null;
          setPilotOverlay(null);
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const activeManeuverHint = useMemo(() => {
    const parts: string[] = [];
    if (planeManeuvers['plane-1']) {
      parts.push(`P1 ${planeManeuvers['plane-1'].replace(/-/g, ' ')}`);
    }
    if (planeManeuvers['plane-2']) {
      parts.push(`P2 ${planeManeuvers['plane-2'].replace(/-/g, ' ')}`);
    }
    return parts.length ? parts.join(' · ') : null;
  }, [planeManeuvers]);

  const toolHint = !program.programReady
    ? `Complete Part B: ${CLASS8_BLOCK_PROGRAMS.class8aerospace.hint}`
    : activeManeuverHint
      ? `Steering: ${activeManeuverHint} — each plane keeps its direction until you change it.`
      : fly1 || fly2
        ? fly2
          ? 'Switch camera anytime: Watch Plane 1/2, Front, or Cockpit.'
          : 'Aeroplane 1 flying. Use Watch Plane 1 or Front View — then send Aeroplane 2.'
        : cloudsOn
          ? 'Clouds on. Launch Aeroplane 1 anytime.'
          : 'Launch Aeroplane 1, then 2. Change camera anytime to watch either plane.';

  const hintPhase = useArenaAlertPhase(Boolean(toolHint));
  const alertPhase = useArenaAlertPhase(
    Boolean(effectiveProgram.buzzerOn || conflict.conflict),
  );

  useTempAlarmAudio(Boolean(effectiveProgram.buzzerOn || conflict.conflict), muted);
  const anyClimbing = Boolean(plane1?.airborne || plane2?.airborne);
  const { playLaunchSound } = useAeroplaneEngineAudio(anyClimbing, muted);

  const startClouds = useCallback(() => {
    if (!program.programReady) return;
    playSimulationToolClick(muted);
    setActiveTool('add-cloud');
    setCloudsOn((on) => {
      const next = !on;
      if (next) {
        setCloudElapsed(0);
        setStoryStep((s) => (s === 'idle' ? 'clouds' : s));
      }
      return next;
    });
    setTimeout(() => setActiveTool(null), 700);
  }, [program.programReady, muted]);

  const startFly1 = useCallback(() => {
    if (!program.programReady) return;
    playSimulationToolClick(muted);
    setActiveTool('fly-plane-1');
    setCameraMode('follow1');
    if (!fly1) {
      playLaunchSound();
      setElapsed1(0);
      setFly1(true);
      setStoryStep((s) => (s === 'idle' || s === 'clouds' ? 'fly' : s));
    }
    setTimeout(() => setActiveTool(null), 1000);
  }, [program.programReady, fly1, muted, playLaunchSound]);

  const startFly2 = useCallback(() => {
    if (!program.programReady) return;
    if (!fly2 && !canSendPlane2) return;
    playSimulationToolClick(muted);
    setActiveTool('fly-plane-2');
    setCameraMode('follow2');
    if (!fly2) {
      playLaunchSound();
      setElapsed2(0);
      setFly2(true);
      setStoryStep((s) => (s === 'idle' || s === 'clouds' ? 'fly' : s));
    }
    setTimeout(() => setActiveTool(null), 1000);
  }, [program.programReady, fly2, canSendPlane2, muted, playLaunchSound]);

  const applyManeuverTool = useCallback(
    (toolId: string) => {
      const entry = PLANE_MANEUVER_BY_TOOL[toolId];
      if (!entry) return;
      const planeFlying = entry.planeKey === 'plane-1' ? fly1 : fly2;
      if (!planeFlying) return;
      playSimulationToolClick(muted);
      setPlaneManeuvers((prev) => {
        const current = prev[entry.planeKey];
        const nextMan =
          current === entry.maneuver && entry.maneuver !== 'level' ? 'level' : entry.maneuver;
        return { ...prev, [entry.planeKey]: nextMan };
      });
      // Keep current camera — learner can Watch Plane 1/2 or Front freely
      setActiveTool(toolId);
      setTimeout(() => setActiveTool(null), 700);
    },
    [fly1, fly2, muted],
  );

  const watchPlane1 = useCallback(() => {
    if (!fly1) return;
    playSimulationToolClick(muted);
    setActiveTool('watch-plane-1');
    setCameraMode('follow1');
    setTimeout(() => setActiveTool(null), 600);
  }, [fly1, muted]);

  const watchPlane2 = useCallback(() => {
    if (!fly2) return;
    playSimulationToolClick(muted);
    setActiveTool('watch-plane-2');
    setCameraMode('follow2');
    setTimeout(() => setActiveTool(null), 600);
  }, [fly2, muted]);

  const setFront = useCallback(() => {
    playSimulationToolClick(muted);
    setActiveTool('front-view');
    setCameraMode('front');
    setTimeout(() => setActiveTool(null), 600);
  }, [muted]);

  const setCockpit1 = useCallback(() => {
    playSimulationToolClick(muted);
    setActiveTool('cockpit-1');
    setCameraMode('cockpit1');
    setTimeout(() => setActiveTool(null), 600);
  }, [muted]);

  const setCockpit2 = useCallback(() => {
    playSimulationToolClick(muted);
    setActiveTool('cockpit-2');
    setCameraMode('cockpit2');
    setTimeout(() => setActiveTool(null), 600);
  }, [muted]);

  const resetScenario = useCallback(() => {
    playSimulationToolClick(muted);
    setStoryStep('idle');
    setCloudsOn(false);
    setPlaneManeuvers({ ...EMPTY_PLANE_MANEUVERS });
    planeManeuversRef.current = { ...EMPTY_PLANE_MANEUVERS };
    pilotOverlayRef.current = null;
    setPilotOverlay(null);
    setCloudElapsed(0);
    setElapsed1(0);
    setElapsed2(0);
    setFly1(false);
    setFly2(false);
    setMissionReady(false);
    alertHoldRef.current = 0;
    setCameraMode('front');
  }, [muted]);

  useEffect(() => {
    if (!missionReady) return;
    if (storyStep === 'alert' || storyStep === 'fly') setStoryStep('cleared');
  }, [missionReady, storyStep]);

  return (
    <div
      ref={containerRef}
      className="flex h-full min-h-0 flex-col overflow-hidden bg-[#06080f] text-white"
      style={isFullscreen ? { width: '100vw', height: '100vh' } : undefined}
    >
      <div className="flex min-h-0 flex-1 overflow-hidden">
        <aside
          className="flex w-44 shrink-0 flex-col gap-2 overflow-y-auto border-r border-white/6 p-2 sm:w-52"
          style={{ background: 'rgba(0,0,0,0.4)' }}
        >
          <p className="m-0 px-1 text-[10px] font-black uppercase tracking-widest text-violet-400">
            Simulation Tools
          </p>

          {SIMULATION_TOOLS.map((tool) => {
            const maneuverEntry = PLANE_MANEUVER_BY_TOOL[tool.id];
            const isManeuver = Boolean(maneuverEntry);
            const planeFlyingForTool = maneuverEntry
              ? maneuverEntry.planeKey === 'plane-1'
                ? fly1
                : fly2
              : false;
            const disabled =
              (tool.id === 'add-cloud' && !program.programReady) ||
              (tool.id === 'fly-plane-1' && !program.programReady) ||
              (tool.id === 'fly-plane-2' &&
                (!program.programReady || (!fly2 && !canSendPlane2))) ||
              (tool.id === 'watch-plane-1' && !fly1) ||
              (tool.id === 'watch-plane-2' && !fly2) ||
              (tool.id === 'cockpit-1' && !fly1) ||
              (tool.id === 'cockpit-2' && !fly2) ||
              (isManeuver && !planeFlyingForTool);
            const active =
              activeTool === tool.id ||
              (tool.id === 'add-cloud' && cloudsOn) ||
              (tool.id === 'fly-plane-1' && fly1) ||
              (tool.id === 'fly-plane-2' && fly2) ||
              (tool.id === 'watch-plane-1' && cameraMode === 'follow1') ||
              (tool.id === 'watch-plane-2' && cameraMode === 'follow2') ||
              (maneuverEntry != null &&
                planeManeuvers[maneuverEntry.planeKey] === maneuverEntry.maneuver) ||
              (tool.id === 'front-view' && cameraMode === 'front') ||
              (tool.id === 'cockpit-1' && cameraMode === 'cockpit1') ||
              (tool.id === 'cockpit-2' && cameraMode === 'cockpit2');
            return (
              <button
                key={tool.id}
                type="button"
                title={tool.description}
                disabled={disabled}
                onClick={() => {
                  if (tool.id === 'add-cloud') startClouds();
                  else if (tool.id === 'fly-plane-1') startFly1();
                  else if (tool.id === 'fly-plane-2') startFly2();
                  else if (isManeuver) applyManeuverTool(tool.id);
                  else if (tool.id === 'watch-plane-1') watchPlane1();
                  else if (tool.id === 'watch-plane-2') watchPlane2();
                  else if (tool.id === 'front-view') setFront();
                  else if (tool.id === 'cockpit-1') setCockpit1();
                  else if (tool.id === 'cockpit-2') setCockpit2();
                }}
                className="flex items-center gap-2 rounded-xl px-2.5 py-2.5 text-left text-[11px] font-bold transition disabled:opacity-40"
                style={{
                  background: active ? `${accent}33` : 'rgba(255,255,255,0.04)',
                  border: `1px solid ${active ? accent : 'rgba(255,255,255,0.08)'}`,
                  color: '#fff',
                }}
              >
                <span>{tool.emoji}</span>
                <span>{tool.label}</span>
              </button>
            );
          })}

          <div className="mt-1 flex flex-col gap-1.5">
            <SensorRow
              label="Servo"
              value={`${Math.round(effectiveServo)}°`}
              highlight="#ce93d8"
            />
            <SensorRow
              label="Distance"
              value={`${Math.round(effectiveProgram.distanceCm)} cm`}
              highlight={effectiveProgram.buzzerOn ? '#ff5252' : '#69f0ae'}
            />
            <SensorRow label="Close" value={`< ${threshold} cm`} />
            <SensorRow
              label="Buzzer"
              value={effectiveProgram.buzzerOn ? 'ON' : 'OFF'}
              highlight={effectiveProgram.buzzerOn ? '#ff5252' : '#94a3b8'}
            />
            <SensorRow
              label="Radar"
              value={scanningActive ? 'SWEEP' : 'STOP'}
              highlight={scanningActive ? '#69f0ae' : '#94a3b8'}
            />
          </div>

          <FlightMapPanel planes={displayPlanes} conflict={Boolean(conflict.conflict)} />

          <div className="rounded-lg border border-sky-500/25 bg-sky-950/35 px-2 py-2">
            <p className="m-0 mb-1.5 text-[9px] font-bold uppercase tracking-wide text-sky-300">
              LCD · Flight location
            </p>
            {displayPlanes.map((p) => {
              const range = flightRangeFromRadar(p.position);
              const label = p.key === 'plane-1' ? 'Aeroplane 1' : 'Aeroplane 2';
              return (
                <div
                  key={p.key}
                  className="mb-2 last:mb-0 rounded-md px-2 py-1.5"
                  style={{
                    background: p.cockpitAlert ? 'rgba(255,82,82,0.18)' : 'rgba(0,0,0,0.25)',
                    border: `1px solid ${p.cockpitAlert ? 'rgba(255,82,82,0.45)' : 'transparent'}`,
                  }}
                >
                  <p className="m-0 text-[10px] font-bold text-sky-100">
                    {label} · {p.phase.toUpperCase()}
                    {p.cockpitAlert ? ' · LED!' : ''}
                  </p>
                  <p className="m-0 mt-0.5 text-[10px] tabular-nums text-slate-300">
                    Alt {p.altitudeM.toFixed(1)} m · Rng {range.toFixed(1)} m
                  </p>
                  <p className="m-0 text-[10px] tabular-nums text-slate-400">
                    X {p.position[0].toFixed(1)} · Z {p.position[2].toFixed(1)}
                  </p>
                </div>
              );
            })}
            <p
              className="m-0 mt-1 text-[10px] font-bold tabular-nums"
              style={{ color: conflict.conflict ? '#ff5252' : '#69f0ae' }}
            >
              Separation{' '}
              {conflict.separationM == null ? '—' : `${conflict.separationM.toFixed(1)} m`}
              {conflict.conflict ? ' · CLOSE' : ''}
            </p>
            <p className="m-0 mt-1 text-[9px] text-slate-500">
              Warn &lt; {CONFLICT_WARN_M} m
            </p>
          </div>

          {program.programReady ? (
            <div className="rounded-lg border border-violet-500/25 bg-violet-950/30 px-2 py-2">
              <p className="m-0 mb-1 text-[9px] font-bold uppercase text-violet-400">OLED</p>
              <p className="m-0 text-[10px] leading-snug text-violet-100/90">
                {effectiveProgram.oledLine1}
              </p>
              <p className="m-0 mt-0.5 text-[10px] font-bold text-violet-200">
                {effectiveProgram.oledLine2}
              </p>
            </div>
          ) : null}

          <BScopePanel
            servoDeg={effectiveServo}
            distanceCm={effectiveProgram.distanceCm}
            thresholdCm={threshold}
            alert={Boolean(effectiveProgram.buzzerOn)}
          />

          <Class6ArenaAlertSidebar
            variant="alarm"
            title="Radar Alert"
            message={effectiveProgram.decision}
            phase={alertPhase}
          />
          <Class6ArenaInstructionSidebar
            phase={hintPhase}
            hint={toolHint}
            activeTool={activeTool}
          />

          <button
            type="button"
            onClick={resetScenario}
            className="mt-auto rounded-lg border border-white/20 bg-white/8 px-2.5 py-2 text-[11px] font-bold text-slate-200 transition"
          >
            ↺ Reset scenario
          </button>
        </aside>

        <div className="relative min-h-[280px] min-w-0 flex-1 bg-[#0f172a]">
          <RadarViewer3D
            cameraMode={cameraMode}
            storyStep={storyStep}
            servoDeg={effectiveServo}
            scanning={scanningActive}
            alert={Boolean(effectiveProgram.buzzerOn || conflict.conflict)}
            planes={displayPlanes}
            cloudsActive={cloudsOn}
            cloudDir="top"
          />

          <SimulationViewportActions
            muted={muted}
            onToggleMute={() => setMuted((m) => !m)}
            isFullscreen={isFullscreen}
            onToggleFullscreen={toggleFullscreen}
          />
          <SimulationCameraHint />
          <Class6ArenaInstructionToast
            phase={hintPhase}
            hint={toolHint}
            activeTool={activeTool}
          />
          {effectiveProgram.buzzerOn ? (
            <Class6ArenaAlertToast
              variant="alarm"
              title="Close Range!"
              message={`Object at ${Math.round(effectiveProgram.distanceCm)} cm — buzzer ON`}
              phase={alertPhase}
            />
          ) : null}

          {!program.programReady && (
            <div className="pointer-events-none absolute bottom-3 left-1/2 z-20 w-[min(92%,28rem)] -translate-x-1/2 rounded-xl border border-amber-400/30 bg-amber-950/80 px-3 py-2 text-center text-[11px] font-semibold text-amber-100">
              Finish Part B first — {CLASS8_BLOCK_PROGRAMS.class8aerospace.hint}
            </div>
          )}

          {missionReady && onMissionComplete && (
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
    </div>
  );
}
