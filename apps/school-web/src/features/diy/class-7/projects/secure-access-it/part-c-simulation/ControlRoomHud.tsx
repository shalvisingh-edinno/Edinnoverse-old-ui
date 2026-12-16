'use client';

import type { ReactNode } from 'react';
import { playSimulationToolClick } from '@/features/diy/shared/simulation/playSimulationToolClick';
import { MissionCompleteButton } from '@/features/diy/shared/simulation/MissionCompleteButton';
import type { CameraPresetId } from './controlRoomTypes';
import { CAMERA_PRESETS, KEYPAD_LAYOUT } from './controlRoomTypes';

type ToolId = CameraPresetId | 'send-student';

const TOOLS: { id: ToolId; label: string; emoji: string }[] = [
  ...(['school', 'door', 'keypad', 'classroom'] as CameraPresetId[]).map((id) => ({
    id: id as ToolId,
    label: CAMERA_PRESETS[id].label,
    emoji: CAMERA_PRESETS[id].icon,
  })),
  { id: 'send-student', label: 'Send Student', emoji: '🧑‍🎓' },
];

function toolButtonStyle(selected: boolean) {
  return {
    background: selected ? 'rgba(74,222,128,0.22)' : 'rgba(255,255,255,0.04)',
    border: `1px solid ${selected ? '#4ade80' : 'rgba(255,255,255,0.08)'}`,
    color: '#fff',
  } as const;
}

interface ControlRoomHudProps {
  cameraPreset: CameraPresetId;
  onCameraPreset: (id: CameraPresetId) => void;
  onSendStudent: () => void;
  onReset: () => void;
  awaitingPassword: boolean;
  sendStudentDisabled: boolean;
  resetDisabled: boolean;
  lcdLine1: string;
  lcdLine2: string;
  ledOn: boolean;
  buzzerActive: boolean;
  buffer: string;
  highlightKey: string | null;
  onKey: (key: string) => void;
  isFullscreen?: boolean;
  testedGrant: boolean;
  testedDeny: boolean;
  missionComplete: boolean;
  onMissionComplete?: () => void;
  center: ReactNode;
}

export function ControlRoomHud({
  cameraPreset,
  onCameraPreset,
  onSendStudent,
  onReset,
  awaitingPassword,
  sendStudentDisabled,
  resetDisabled,
  lcdLine1,
  lcdLine2,
  ledOn,
  buzzerActive,
  buffer,
  highlightKey,
  onKey,
  isFullscreen = false,
  testedGrant,
  testedDeny,
  missionComplete,
  onMissionComplete,
  center,
}: ControlRoomHudProps) {
  const runTool = (id: ToolId) => {
    playSimulationToolClick(false);
    if (id === 'school' || id === 'door' || id === 'keypad' || id === 'classroom') {
      onCameraPreset(id);
      return;
    }
    if (id === 'send-student') onSendStudent();
  };

  return (
    <div
      className={`grid h-full min-h-0 grid-cols-1 lg:grid-cols-[15rem_minmax(0,1fr)] ${isFullscreen ? 'pb-20' : ''}`}
    >
      {/* Tools, LCD and keypad share one rail so the 3D view keeps the full width. */}
      <aside
        className="flex h-full min-h-0 w-full shrink-0 flex-col gap-2 overflow-y-auto border-b p-2 lg:border-b-0 lg:border-r"
        style={{ borderColor: 'var(--color-border)', background: 'color-mix(in srgb, var(--color-bg-page) 92%, transparent)' }}
      >
        <p className="m-0 px-1 text-[10px] font-black uppercase tracking-widest" style={{ color: 'var(--color-primary)' }}>
          Simulation Tools
        </p>
        <div className="grid grid-cols-1 gap-1.5">
          {TOOLS.map((tool) => {
            const isCamera =
              tool.id === 'school' || tool.id === 'door' || tool.id === 'keypad' || tool.id === 'classroom';
            const selected = isCamera && cameraPreset === tool.id;
            const disabled = tool.id === 'send-student' && sendStudentDisabled;

            return (
              <button
                key={tool.id}
                type="button"
                disabled={disabled}
                onClick={() => runTool(tool.id)}
                className="rounded-lg px-2.5 py-2 text-left text-[10px] font-bold transition disabled:opacity-45"
                style={toolButtonStyle(selected)}
              >
                <span className="mr-1">{tool.emoji}</span>
                {tool.label}
              </button>
            );
          })}
        </div>

        {/* Mission checklist — either outcome unlocks Mission Complete */}
        <div
          className="rounded-xl border px-2.5 py-2 text-[10px]"
          style={{ borderColor: 'var(--color-border)', background: 'rgba(0,0,0,0.25)' }}
        >
          <p className="m-0 mb-1.5 font-black uppercase tracking-wide text-slate-300">Mission goals</p>
          <p className={`m-0 ${testedGrant ? 'text-emerald-300' : 'text-slate-400'}`}>
            {testedGrant ? '✓' : '○'} Access Granted (code 1234)
          </p>
          <p className={`m-0 mt-0.5 ${testedDeny ? 'text-emerald-300' : 'text-slate-400'}`}>
            {testedDeny ? '✓' : '○'} Access Denied (wrong code)
          </p>
          {!missionComplete ? (
            <p className="m-0 mt-1.5 text-[9px] leading-snug text-slate-500">
              Send a student, then try a wrong or correct password.
            </p>
          ) : (
            <p className="m-0 mt-1.5 text-[9px] leading-snug text-emerald-400/90">
              Ready — tap Mission Complete when you are done.
            </p>
          )}
        </div>

        {/* LCD readout — the panel shows only what the 16×2 module would print. */}
        <div
          className="rounded-xl border p-3 font-mono"
          style={{ borderColor: 'var(--color-border)', background: '#0a1628' }}
        >
          <p className="m-0 text-sm font-bold text-cyan-200">{lcdLine1}</p>
          <p className="m-0 text-xs text-cyan-100/80">
            {lcdLine2 || (buffer ? '*'.repeat(buffer.length) : '\u00a0')}
          </p>
          <div className="mt-3 flex items-center gap-2">
            <span
              className="h-3 w-3 rounded-full"
              style={{
                background: ledOn ? '#ef4444' : '#334155',
                boxShadow: ledOn ? '0 0 10px #ef4444' : 'none',
              }}
            />
            <span
              className="h-3 w-3 rounded-full"
              style={{
                background: buzzerActive ? '#f59e0b' : '#334155',
                boxShadow: buzzerActive ? '0 0 10px #f59e0b' : 'none',
              }}
            />
          </div>
        </div>

        <div className={`grid grid-cols-4 gap-1 ${awaitingPassword ? '' : 'pointer-events-none opacity-45'}`}>
          {KEYPAD_LAYOUT.flat().map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => onKey(key)}
              className={`flex h-9 items-center justify-center rounded-md border text-xs font-bold transition active:scale-95 ${
                highlightKey === key ? 'diy-simulation-key--active' : ''
              }`}
              style={
                highlightKey === key
                  ? undefined
                  : {
                      borderColor: 'var(--color-border)',
                      background: 'color-mix(in srgb, var(--color-bg-page) 75%, transparent)',
                    }
              }
            >
              {key}
            </button>
          ))}
        </div>

        {missionComplete && onMissionComplete ? (
          <button
            type="button"
            onClick={() => {
              playSimulationToolClick(false);
              onMissionComplete();
            }}
            className="rounded-xl px-3 py-2.5 text-[11px] font-black text-white shadow-lg transition hover:brightness-110"
            style={{ background: 'linear-gradient(135deg,#43a047,#2e7d32)' }}
          >
            🏆 Mission Complete
          </button>
        ) : null}

        <button
          type="button"
          onClick={() => {
            playSimulationToolClick(false);
            onReset();
          }}
          disabled={resetDisabled}
          className="mt-auto rounded-lg border border-white/20 bg-white/8 px-2.5 py-2 text-[11px] font-bold text-slate-200 transition disabled:opacity-50"
        >
          ↺ Reset experiment
        </button>
      </aside>

      <div className="relative min-h-[260px] min-w-0 overflow-hidden">
        {center}
        {missionComplete && onMissionComplete ? (
          <MissionCompleteButton
            onClick={() => {
              playSimulationToolClick(false);
              onMissionComplete();
            }}
          />
        ) : null}
      </div>
    </div>
  );
}
