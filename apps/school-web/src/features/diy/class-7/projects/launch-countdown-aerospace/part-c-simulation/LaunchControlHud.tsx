'use client';

import type { ReactNode } from 'react';
import type { CameraPresetId, LaunchPhase, LightingMode } from './launchCountdownTypes';
import { CAMERA_PRESETS, HUD_CAMERA_PRESETS } from './launchCountdownTypes';

interface LaunchControlHudProps {
  cameraPreset: CameraPresetId;
  onCameraPreset: (id: CameraPresetId) => void;
  lighting: LightingMode;
  onLighting: (mode: LightingMode) => void;
  onLaunchRocket: () => void;
  onReset: () => void;
  running: boolean;
  countdown: number | null;
  phase: LaunchPhase;
  statusLine: string;
  isFullscreen?: boolean;
  center: ReactNode;
}

export function LaunchControlHud({
  cameraPreset,
  onCameraPreset,
  lighting,
  onLighting,
  onLaunchRocket,
  onReset,
  running,
  countdown,
  phase,
  statusLine,
  isFullscreen = false,
  center,
}: LaunchControlHudProps) {
  const launchMoment = phase === 'launch' || phase === 'complete';
  const counting = phase === 'counting';
  const display =
    countdown === null ? '— —' : countdown === 0 && launchMoment ? 'GO!' : String(countdown).padStart(2, '0');

  return (
    <div className={`grid h-full min-h-0 grid-cols-1 lg:grid-cols-[15rem_1fr] ${isFullscreen ? 'pb-20' : ''}`}>
      <aside
        className="flex min-h-0 flex-col gap-2 overflow-y-auto border-b p-2 lg:border-b-0 lg:border-r"
        style={{
          borderColor: 'var(--color-border)',
          background: 'color-mix(in srgb, var(--color-bg-page) 92%, transparent)',
        }}
      >
        <p
          className="m-0 px-1 text-[10px] font-black uppercase tracking-widest"
          style={{ color: 'var(--color-primary)' }}
        >
          Launch Controls
        </p>

        <section>
          <p className="m-0 mb-1.5 px-1 text-[9px] font-bold uppercase tracking-wider opacity-60">Camera</p>
          <div className="grid grid-cols-1 gap-1">
            {HUD_CAMERA_PRESETS.map((id) => {
              const p = CAMERA_PRESETS[id];
              const active = cameraPreset === id || (id === 'desk' && cameraPreset === 'countdown');
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onCameraPreset(id)}
                  className="rounded-lg border px-2 py-2 text-left text-[10px] font-semibold"
                  style={{
                    borderColor: active ? 'var(--color-primary)' : 'var(--color-border)',
                    background: active
                      ? 'color-mix(in srgb, var(--color-primary) 16%, transparent)'
                      : 'transparent',
                  }}
                >
                  <span className="mr-1">{p.icon}</span>
                  {p.label}
                </button>
              );
            })}
          </div>
        </section>

        <section>
          <p className="m-0 mb-1.5 px-1 text-[9px] font-bold uppercase tracking-wider opacity-60">
            Simulation
          </p>
          <button
            type="button"
            onClick={onLaunchRocket}
            disabled={running}
            className="diy-domain-btn-primary w-full px-2 py-2.5 text-[11px] font-bold disabled:opacity-50"
          >
            {running
              ? counting
                ? '⏳ Countdown…'
                : '🚀 Rocket climbing…'
              : '🚀 Launch Rocket'}
          </button>
        </section>

        {/* Countdown panel — directly under Launch Controls (was right sidebar) */}
        <section className="mt-1 flex flex-col gap-2 border-t pt-2" style={{ borderColor: 'var(--color-border)' }}>
          <p
            className="m-0 px-1 text-[10px] font-black uppercase tracking-widest"
            style={{ color: 'var(--color-primary)' }}
          >
            Countdown Panel
          </p>
          <div
            className="rounded-lg border p-2 text-[10px]"
            style={{
              borderColor: launchMoment ? '#34d399' : counting ? '#38bdf8' : 'var(--color-border)',
              background: launchMoment
                ? 'color-mix(in srgb, #064e3b 18%, transparent)'
                : counting
                  ? 'color-mix(in srgb, #0c4a6e 16%, transparent)'
                  : 'transparent',
            }}
          >
            <p className="m-0 font-bold uppercase tracking-wider opacity-60">7‑Segment status</p>
            <p
              className="m-0 mt-1 text-sm font-bold"
              style={{ color: launchMoment ? '#6ee7b7' : 'var(--color-text-primary)' }}
            >
              {statusLine}
            </p>
            <p
              className="m-0 mt-2 font-mono text-3xl font-black tabular-nums tracking-widest"
              style={{ color: launchMoment ? '#f97316' : counting ? '#38bdf8' : '#94a3b8' }}
            >
              {display}
            </p>
          </div>
        </section>

        <section>
          <p className="m-0 mb-1.5 px-1 text-[9px] font-bold uppercase tracking-wider opacity-60">Lighting</p>
          <div className="flex gap-1">
            <button
              type="button"
              onClick={() => onLighting('lab')}
              className="flex-1 rounded-lg border px-2 py-1.5 text-[10px] font-bold"
              style={{ borderColor: lighting === 'lab' ? 'var(--color-primary)' : 'var(--color-border)' }}
            >
              ☀️ Day
            </button>
            <button
              type="button"
              onClick={() => onLighting('launch')}
              className="flex-1 rounded-lg border px-2 py-1.5 text-[10px] font-bold"
              style={{
                borderColor: lighting === 'launch' ? 'var(--color-primary)' : 'var(--color-border)',
              }}
            >
              🌙 Night
            </button>
          </div>
        </section>

        <button
          type="button"
          onClick={onReset}
          className="diy-domain-btn-secondary mt-auto px-2 py-2 text-[10px] font-bold"
        >
          ↺ Reset lab
        </button>
      </aside>

      <div className="relative min-h-[280px] min-w-0 flex-1 overflow-hidden">{center}</div>
    </div>
  );
}
