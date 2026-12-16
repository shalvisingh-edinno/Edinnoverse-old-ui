'use client';

import { useEffect, type ReactNode } from 'react';
import { playSimulationToolClick } from '@/features/diy/shared/simulation/playSimulationToolClick';
import { CAMERA_PRESETS, PARKING_LEVEL_UI, type CameraPresetId, type LightingMode, type ParkingLevel, type SelectedCar } from './parkingTypes';

export interface DriveControls {
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
  brake: boolean;
}

interface ParkingHudProps {
  cameraPreset: CameraPresetId;
  onCameraPreset: (id: CameraPresetId) => void;
  lighting: LightingMode;
  onLighting: (mode: LightingMode) => void;
  parkingLevel: ParkingLevel;
  onParkingLevel: (level: ParkingLevel) => void;
  currentCarType: SelectedCar;
  parkedCount: number;
  onParkCar: () => void;
  onConfirmParked: () => void;
  canConfirmParked: boolean;
  onStopCar: () => void;
  onReset: () => void;
  busy: boolean;
  isDrivingMode: boolean;
  controlsState: DriveControls;
  onControlChange: (control: keyof DriveControls, active: boolean) => void;
  distanceCm: number;
  thresholdCm: number;
  nearestObstacle: string;
  redLed: boolean;
  greenLed: boolean;
  blueLed: boolean;
  buzzerActive: boolean;
  soundEnabled: boolean;
  onToggleSound: () => void;
  missionReady: boolean;
  onMissionComplete: () => void;
  isParkedSuccessfully: boolean;
  showRearSensor?: boolean;
  center: ReactNode;
}

export function ParkingHud({
  cameraPreset,
  onCameraPreset,
  lighting,
  onLighting,
  parkingLevel,
  onParkingLevel,
  currentCarType,
  parkedCount,
  onParkCar,
  onConfirmParked,
  canConfirmParked,
  onStopCar,
  onReset,
  busy,
  isDrivingMode,
  controlsState,
  onControlChange,
  distanceCm,
  thresholdCm,
  nearestObstacle,
  redLed,
  greenLed,
  blueLed,
  buzzerActive,
  soundEnabled,
  onToggleSound,
  missionReady,
  onMissionComplete,
  isParkedSuccessfully,
  showRearSensor = true,
  center,
}: ParkingHudProps) {
  const roundedDist = Math.max(0, Math.round(distanceCm));
  const sideLeftCm = Math.max(28, Math.round(distanceCm * 0.75 + 15));
  const sideRightCm = Math.max(32, Math.round(distanceCm * 0.8 + 18));

  const cameraPresetIds = Object.keys(CAMERA_PRESETS) as CameraPresetId[];

  // Keyboard listeners — do not clear held buttons on unrelated mouse/touch up.
  useEffect(() => {
    if (!isDrivingMode) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (['ArrowUp', 'KeyW'].includes(e.code)) {
        e.preventDefault();
        onControlChange('forward', true);
      } else if (['ArrowDown', 'KeyS'].includes(e.code)) {
        e.preventDefault();
        onControlChange('backward', true);
      } else if (['ArrowLeft', 'KeyA'].includes(e.code)) {
        e.preventDefault();
        onControlChange('left', true);
      } else if (['ArrowRight', 'KeyD'].includes(e.code)) {
        e.preventDefault();
        onControlChange('right', true);
      } else if (['Space', 'KeyB'].includes(e.code)) {
        e.preventDefault();
        onControlChange('brake', true);
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (['ArrowUp', 'KeyW'].includes(e.code)) {
        onControlChange('forward', false);
      } else if (['ArrowDown', 'KeyS'].includes(e.code)) {
        onControlChange('backward', false);
      } else if (['ArrowLeft', 'KeyA'].includes(e.code)) {
        onControlChange('left', false);
      } else if (['ArrowRight', 'KeyD'].includes(e.code)) {
        onControlChange('right', false);
      } else if (['Space', 'KeyB'].includes(e.code)) {
        onControlChange('brake', false);
      }
    };

    const releaseAllControls = () => {
      onControlChange('forward', false);
      onControlChange('backward', false);
      onControlChange('left', false);
      onControlChange('right', false);
      onControlChange('brake', false);
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', releaseAllControls);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', releaseAllControls);
      releaseAllControls();
    };
  }, [isDrivingMode, onControlChange]);

  const bindControl = (control: keyof DriveControls) => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      e.stopPropagation();
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }
      onControlChange(control, true);
    },
    onPointerUp: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }
      onControlChange(control, false);
    },
    onPointerCancel: () => onControlChange(control, false),
    // Do NOT release on pointerleave — scale/hover jitter was canceling held presses.
    onLostPointerCapture: () => onControlChange(control, false),
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  });

  return (
    <div className="flex h-full min-h-0 w-full flex-col overflow-hidden bg-[#06080f] text-white lg:flex-row">
      {/* Left Action Tools Sidebar */}
      <aside
        className="flex w-full shrink-0 flex-col gap-2.5 overflow-y-auto border-b border-white/10 p-3 sm:w-64 lg:w-64 lg:border-b-0 lg:border-r"
        style={{
          background: 'rgba(0, 0, 0, 0.55)',
          backdropFilter: 'blur(10px)',
        }}
      >
        <div className="flex items-center justify-between px-1">
          <p className="m-0 text-[10px] font-black uppercase tracking-widest text-amber-400">
            Simulation Tools
          </p>
          <button
            type="button"
            onClick={onToggleSound}
            className="flex items-center gap-1 rounded bg-white/10 px-2 py-0.5 text-[9px] font-bold text-white hover:bg-white/20 transition"
          >
            {soundEnabled ? '🔊 Sound ON' : '🔇 Sound OFF'}
          </button>
        </div>

        {/* Camera Views Grid */}
        <section>
          <p className="m-0 mb-1.5 px-1 text-[9px] font-bold uppercase tracking-wider text-slate-400">
            Camera Views
          </p>
          <div className="grid grid-cols-2 gap-1.5">
            {cameraPresetIds.map((id) => {
              const p = CAMERA_PRESETS[id];
              const active = cameraPreset === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    playSimulationToolClick();
                    onCameraPreset(id);
                  }}
                  className={`rounded-lg border px-2 py-2 text-left text-[10px] font-semibold transition ${
                    active
                      ? 'border-amber-400/90 bg-amber-500/20 text-white shadow-md'
                      : 'border-white/10 bg-white/5 text-slate-300 hover:border-white/20 hover:bg-white/10'
                  }`}
                >
                  <span className="mr-1.5 text-xs">{p.icon}</span>
                  {p.label}
                </button>
              );
            })}
          </div>
        </section>

        {/* Day / Night View */}
        <section>
          <p className="m-0 mb-1.5 px-1 text-[9px] font-bold uppercase tracking-wider text-slate-400">
            Day / Night View
          </p>
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => {
                playSimulationToolClick();
                onLighting('day');
              }}
              className={`flex-1 rounded-lg border px-2 py-2 text-[10px] font-bold transition ${
                lighting === 'day'
                  ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                  : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
              }`}
            >
              ☀️ Day
            </button>
            <button
              type="button"
              onClick={() => {
                playSimulationToolClick();
                onLighting('night');
              }}
              className={`flex-1 rounded-lg border px-2 py-2 text-[10px] font-bold transition ${
                lighting === 'night'
                  ? 'border-indigo-400 bg-indigo-500/20 text-indigo-200'
                  : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
              }`}
            >
              🌙 Night
            </button>
          </div>
        </section>

        {/* Parking Level — Ground vs First Floor (upper deck) */}
        <section>
          <p className="m-0 mb-1.5 px-1 text-[9px] font-bold uppercase tracking-wider text-slate-400">
            Parking Level
          </p>
          <div className="flex flex-col gap-1.5">
            <button
              type="button"
              disabled={isDrivingMode}
              onClick={() => {
                playSimulationToolClick();
                onParkingLevel('ground_floor');
              }}
              className={`rounded-lg border px-2.5 py-2 text-left text-[10px] font-bold transition disabled:opacity-50 ${
                parkingLevel === 'ground_floor'
                  ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                  : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
              }`}
            >
              🅿️ {PARKING_LEVEL_UI.ground_floor.parkAction}
            </button>
            <button
              type="button"
              disabled={isDrivingMode}
              onClick={() => {
                playSimulationToolClick();
                onParkingLevel('second_floor');
              }}
              className={`rounded-lg border px-2.5 py-2 text-left text-[10px] font-bold transition disabled:opacity-50 ${
                parkingLevel === 'second_floor'
                  ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                  : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
              }`}
            >
              🏗️ {PARKING_LEVEL_UI.second_floor.parkAction}
            </button>
          </div>
          <p className="m-0 mt-1 px-1 text-[8px] text-slate-500 leading-tight">
            {PARKING_LEVEL_UI[parkingLevel].hint}
          </p>
        </section>

        {/* Park a Car - Primary Action Section */}
        <section>
          <p className="m-0 mb-1.5 px-1 text-[9px] font-bold uppercase tracking-wider text-slate-400">
            Car Action
          </p>
          <div className="flex flex-col gap-2">
            {/* Primary Park a Car / Park Next Car button */}
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                playSimulationToolClick();
                onParkCar();
              }}
              className={`flex items-center gap-2.5 rounded-xl border px-3 py-3 text-left text-xs font-bold transition shadow-lg disabled:opacity-50 ${
                isDrivingMode
                  ? 'border-amber-400 bg-amber-500/25 text-amber-200 ring-1 ring-amber-400'
                  : 'border-amber-400/40 bg-gradient-to-r from-amber-500/25 via-amber-600/15 to-white/5 text-white hover:border-amber-400 hover:bg-amber-500/30'
              }`}
            >
              <span className="text-2xl">{currentCarType === 'town_car' ? '🚗' : '🏎️'}</span>
              <div className="min-w-0 flex-1">
                <div className="font-black text-amber-300">
                  {parkedCount === 0
                    ? 'Park a Car (1st: White Car)'
                    : parkedCount === 1
                    ? 'Park Next Car (2nd: Red Car)'
                    : `Park Car #${parkedCount + 1}`}
                </div>
                <div className="text-[9px] text-slate-300 font-normal">
                  {isDrivingMode
                    ? '🎥 Drag canvas to look any direction'
                    : 'Spawns at road — you drive manually'}
                </div>
              </div>
            </button>
            {/* Parked Car at Safe Distance Button - Enabled when distance is safe (NOT in danger) */}
            {isDrivingMode && (
              <button
                type="button"
                disabled={busy || !canConfirmParked}
                onClick={() => {
                  playSimulationToolClick();
                  onConfirmParked();
                }}
                className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-3 text-center text-xs font-black transition shadow-lg ${
                  canConfirmParked
                    ? 'border-emerald-400 bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-emerald-500/30 hover:scale-[1.02] active:scale-95 animate-pulse'
                    : redLed
                    ? 'border-red-500/50 bg-red-950/70 text-red-300 cursor-not-allowed opacity-80'
                    : 'border-white/15 bg-white/10 text-slate-400 cursor-not-allowed opacity-60'
                }`}
              >
                <span>{canConfirmParked ? '✅' : redLed ? '⚠️' : '🅿️'}</span>
                <span>
                  {canConfirmParked
                    ? 'Parked Car at Safe Distance'
                    : redLed
                    ? `Too Close (≤${thresholdCm}cm)! Move back`
                    : parkingLevel === 'second_floor'
                    ? `Reach ${PARKING_LEVEL_UI.second_floor.label.toLowerCase()} to confirm parking`
                    : 'Position car at safe distance'}
                </span>
              </button>
            )}

            {/* Stop Car Button */}
            {isDrivingMode && (
              <button
                type="button"
                onClick={() => {
                  playSimulationToolClick();
                  onStopCar();
                }}
                className="flex items-center justify-center gap-2 rounded-xl border border-rose-500/60 bg-rose-950/70 py-2.5 px-3 text-center text-xs font-black text-rose-200 shadow-lg hover:border-rose-400 hover:bg-rose-900/80 active:scale-95 transition"
              >
                <span>🛑</span>
                <span>Stop Car</span>
              </button>
            )}

            <button
              type="button"
              disabled={busy}
              onClick={() => {
                playSimulationToolClick();
                onReset();
              }}
              className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-center text-[10px] font-bold text-slate-300 hover:bg-white/10 transition disabled:opacity-50"
            >
              🔄 Reset Simulation
            </button>
          </div>
        </section>

        {/* Manual Driving D-Pad in Sidebar */}
        <section className="rounded-xl border border-white/10 bg-white/[0.03] p-2.5">
          <p className="m-0 mb-2 text-center text-[9px] font-bold uppercase tracking-wider text-slate-400">
            Manual Drive & Park Controls
          </p>

          <div className="flex flex-col items-center gap-1.5">
            {/* Forward Button */}
            <button
              type="button"
              {...bindControl('forward')}
              className={`w-24 touch-none select-none rounded-lg border py-2 text-center text-xs font-black transition ${
                controlsState.forward
                  ? 'border-emerald-400 bg-emerald-500 text-white shadow-lg'
                  : 'border-white/15 bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              ▲ FORWARD
            </button>

            {/* Left - Brake - Right row */}
            <div className="flex w-full items-center justify-center gap-1.5">
              <button
                type="button"
                {...bindControl('left')}
                className={`flex-1 touch-none select-none rounded-lg border py-2 text-center text-xs font-black transition ${
                  controlsState.left
                    ? 'border-cyan-400 bg-cyan-500 text-white shadow-lg'
                    : 'border-white/15 bg-white/10 text-white hover:bg-white/20'
                }`}
              >
                ◀ LEFT
              </button>

              <button
                type="button"
                {...bindControl('brake')}
                className={`flex-1 touch-none select-none rounded-lg border py-2 text-center text-xs font-black transition ${
                  controlsState.brake
                    ? 'border-red-500 bg-red-600 text-white shadow-lg animate-pulse'
                    : 'border-red-500/50 bg-red-950/60 text-red-300 hover:bg-red-900/60'
                }`}
              >
                🛑 BRAKE
              </button>

              <button
                type="button"
                {...bindControl('right')}
                className={`flex-1 touch-none select-none rounded-lg border py-2 text-center text-xs font-black transition ${
                  controlsState.right
                    ? 'border-cyan-400 bg-cyan-500 text-white shadow-lg'
                    : 'border-white/15 bg-white/10 text-white hover:bg-white/20'
                }`}
              >
                RIGHT ▶
              </button>
            </div>

            {/* Reverse / Backward Button */}
            <button
              type="button"
              {...bindControl('backward')}
              className={`w-28 touch-none select-none rounded-lg border py-2 text-center text-xs font-black transition ${
                controlsState.backward
                  ? 'border-amber-400 bg-amber-500 text-white shadow-lg'
                  : 'border-amber-500/50 bg-amber-950/50 text-amber-200 hover:bg-amber-900/50'
              }`}
            >
              ▼ REVERSE
            </button>
          </div>
          <div className="mt-2 text-center text-[8px] text-slate-400 leading-tight">
            Use Arrow Keys / WASD & Space to Drive & Reverse!
          </div>
        </section>

        {/* Proximity Sensor Radar & Programmed Logic */}
        <section className="mt-auto rounded-xl border border-white/10 bg-black/60 p-2.5">
          {!showRearSensor ? (
            <div className="text-center py-2">
              <p className="m-0 text-[10px] font-bold text-sky-300">🏗️ {PARKING_LEVEL_UI.second_floor.climbing}</p>
              <p className="m-0 mt-1 text-[9px] text-slate-400">Drive straight up the ramp — rear sensor activates on upper deck</p>
            </div>
          ) : (
            <>
          <div className="flex items-center justify-between text-[11px] font-bold text-slate-300">
            <span>🚗 Proximity Sensor:</span>
            <span className="font-mono text-xs font-black text-amber-300">
              {roundedDist} cm
            </span>
          </div>

          <div className="mt-1 flex items-center justify-between text-[9px] text-slate-400">
            <span>Target: <strong className="text-slate-200">{nearestObstacle}</strong></span>
            <span className="font-mono font-bold text-red-400">Threshold: ≤{thresholdCm}cm</span>
          </div>

          {/* 3-Way Distance Radar */}
          <div className="mt-2 grid grid-cols-3 gap-1 text-center font-mono text-[9px]">
            <div className="rounded bg-white/5 p-1 border border-white/10">
              <div className="text-slate-400 text-[8px]">LEFT</div>
              <div className="font-bold text-cyan-300">{sideLeftCm} cm</div>
            </div>
            <div
              className={`rounded p-1 border ${
                redLed
                  ? 'bg-red-500/40 border-red-400 text-red-100 animate-pulse'
                  : blueLed
                  ? 'bg-blue-500/30 border-blue-400 text-blue-200'
                  : 'bg-emerald-500/30 border-emerald-400 text-emerald-200'
              }`}
            >
              <div className="text-[8px] font-bold">REAR (BACK)</div>
              <div className="font-black text-xs">{roundedDist} cm</div>
            </div>
            <div className="rounded bg-white/5 p-1 border border-white/10">
              <div className="text-slate-400 text-[8px]">RIGHT</div>
              <div className="font-bold text-cyan-300">{sideRightCm} cm</div>
            </div>
          </div>

          <div className="mt-2 flex items-center justify-between gap-1 border-t border-white/10 pt-2 text-[9px]">
            {/* Green LED */}
            <div
              className={`flex flex-1 items-center justify-center gap-1 rounded py-0.5 font-bold ${
                greenLed ? 'bg-emerald-500/30 text-emerald-300 ring-1 ring-emerald-400' : 'text-slate-500'
              }`}
            >
              🟢 Safe
            </div>
            {/* Blue LED */}
            <div
              className={`flex flex-1 items-center justify-center gap-1 rounded py-0.5 font-bold ${
                blueLed ? 'bg-blue-500/30 text-blue-300 ring-1 ring-blue-400' : 'text-slate-500'
              }`}
            >
              🔵 Caution
            </div>
            {/* Red LED */}
            <div
              className={`flex flex-1 items-center justify-center gap-1 rounded py-0.5 font-bold ${
                redLed ? 'bg-red-500/40 text-red-200 ring-1 ring-red-400 animate-pulse' : 'text-slate-500'
              }`}
            >
              🔴 Danger
            </div>
          </div>
            </>
          )}
        </section>
      </aside>

      {/* Main 3D Canvas Viewport */}
      <div className="relative min-h-[300px] min-w-0 flex-1 overflow-hidden h-full">
        {center}

        {/* Mission Complete Button */}
        {missionReady && (
          <div className="absolute bottom-4 right-4 z-20">
            <button
              type="button"
              onClick={() => {
                playSimulationToolClick();
                onMissionComplete();
              }}
              className="diy-domain-btn-primary flex items-center gap-2 px-5 py-3 text-xs font-black shadow-2xl animate-bounce"
            >
              <span>🏆</span>
              <span>Mission Complete</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
