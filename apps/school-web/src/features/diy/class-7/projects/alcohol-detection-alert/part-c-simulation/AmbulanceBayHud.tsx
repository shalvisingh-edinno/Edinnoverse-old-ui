'use client';

import type { ReactNode } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import type { CameraPresetId, LightingMode } from './ambulanceBayTypes';
import { CAMERA_PRESETS } from './ambulanceBayTypes';

interface AmbulanceBayHudProps {
  cameraPreset: CameraPresetId;
  onCameraPreset: (id: CameraPresetId) => void;
  lighting: LightingMode;
  onLighting: (mode: LightingMode) => void;
  soundOn: boolean;
  onSoundToggle: () => void;
  onSendSoberDriver: () => void;
  onSendAlcoholDriver: () => void;
  onRunBreathTest: () => void;
  onMissionComplete: () => void;
  onReset: () => void;
  scenarioRunning: boolean;
  sendDriverDisabled: boolean;
  runTestDisabled: boolean;
  programReady: boolean;
  missionComplete: boolean;
  isFullscreen?: boolean;
  center: ReactNode;
}

export function AmbulanceBayHud({
  cameraPreset,
  onCameraPreset,
  lighting,
  onLighting,
  soundOn,
  onSoundToggle,
  onSendSoberDriver,
  onSendAlcoholDriver,
  onRunBreathTest,
  onMissionComplete,
  onReset,
  scenarioRunning,
  sendDriverDisabled,
  runTestDisabled,
  programReady,
  missionComplete,
  isFullscreen = false,
  center,
}: AmbulanceBayHudProps) {
  const sendDisabled = sendDriverDisabled || !programReady;
  const testDisabled = runTestDisabled || !programReady;

  return (
    <div className={`grid h-full min-h-0 grid-cols-1 lg:grid-cols-[12rem_minmax(0,1fr)] ${isFullscreen ? 'pb-20' : ''}`}>
      <aside
        className="flex min-h-0 w-full shrink-0 flex-col gap-2 overflow-y-auto border-b p-2 lg:w-auto lg:border-b-0 lg:border-r"
        style={{ borderColor: 'var(--color-border)', background: 'color-mix(in srgb, var(--color-bg-page) 92%, transparent)' }}
      >
        <p className="m-0 px-1 text-[10px] font-black uppercase tracking-widest" style={{ color: 'var(--color-primary)' }}>
          Simulation Tools
        </p>

        <section>
          <p className="m-0 mb-1.5 px-1 text-[9px] font-bold uppercase tracking-wider opacity-60">Look at</p>
          <div className="grid grid-cols-2 gap-1">
            {(Object.keys(CAMERA_PRESETS) as CameraPresetId[]).map((id) => {
              const p = CAMERA_PRESETS[id];
              const active = cameraPreset === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onCameraPreset(id)}
                  className="rounded-lg border px-2 py-2 text-left text-[10px] font-semibold transition"
                  style={{
                    borderColor: active ? 'var(--color-primary)' : 'var(--color-border)',
                    background: active
                      ? 'color-mix(in srgb, var(--color-primary) 18%, transparent)'
                      : 'color-mix(in srgb, var(--color-bg-card) 80%, transparent)',
                    color: 'var(--color-text-primary)',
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
          <p className="m-0 mb-1.5 px-1 text-[9px] font-bold uppercase tracking-wider opacity-60">Run test</p>
          <div className="flex flex-col gap-1">
            <button
              type="button"
              onClick={onSendAlcoholDriver}
              disabled={sendDisabled}
              className="diy-domain-btn-secondary px-2 py-2 text-left text-[10px] font-bold disabled:opacity-50"
            >
              Send alcohol driver
            </button>
            <button
              type="button"
              onClick={onSendSoberDriver}
              disabled={sendDisabled}
              className="diy-domain-btn-secondary px-2 py-2 text-left text-[10px] font-bold disabled:opacity-50"
            >
              Send non-alcoholic driver
            </button>
            <button
              type="button"
              onClick={onRunBreathTest}
              disabled={testDisabled}
              className="diy-domain-btn-primary px-2 py-2 text-[10px] font-bold disabled:opacity-50"
            >
              Test breath
            </button>
          </div>
          {!programReady && (
            <p className="m-0 mt-1 px-1 text-[9px] font-semibold" style={{ color: 'var(--status-warning)' }}>
              Finish Part B to unlock tests
            </p>
          )}
        </section>

        <section>
          <p className="m-0 mb-1.5 px-1 text-[9px] font-bold uppercase tracking-wider opacity-60">Scene</p>
          <div className="flex gap-1">
            <button
              type="button"
              onClick={() => onLighting('night')}
              className="flex-1 rounded-lg border px-2 py-1.5 text-[10px] font-bold"
              style={{
                borderColor: lighting === 'night' ? 'var(--color-primary)' : 'var(--color-border)',
                background: lighting === 'night' ? 'color-mix(in srgb, var(--color-primary) 14%, transparent)' : 'transparent',
              }}
            >
              Night
            </button>
            <button
              type="button"
              onClick={() => onLighting('dawn')}
              className="flex-1 rounded-lg border px-2 py-1.5 text-[10px] font-bold"
              style={{
                borderColor: lighting === 'dawn' ? 'var(--color-primary)' : 'var(--color-border)',
                background: lighting === 'dawn' ? 'color-mix(in srgb, var(--color-primary) 14%, transparent)' : 'transparent',
              }}
            >
              Day
            </button>
          </div>
          <button
            type="button"
            onClick={onSoundToggle}
            className="mt-1 flex w-full items-center justify-center gap-1.5 rounded-lg border px-2 py-1.5 text-[10px] font-bold"
            style={{ borderColor: 'var(--color-border)' }}
          >
            {soundOn ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
            Sound {soundOn ? 'on' : 'off'}
          </button>
        </section>

        {missionComplete && (
          <button type="button" onClick={onMissionComplete} className="diy-domain-btn-primary px-2 py-2 text-[10px] font-bold">
            Mission complete
          </button>
        )}

        <button
          type="button"
          onClick={onReset}
          disabled={scenarioRunning}
          className="diy-domain-btn-secondary mt-auto px-2 py-2 text-[10px] font-bold disabled:opacity-50"
        >
          Reset
        </button>
      </aside>

      <div className="relative min-h-[280px] min-w-0 flex-1 overflow-hidden">{center}</div>
    </div>
  );
}
