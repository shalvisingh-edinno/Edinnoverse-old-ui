'use client';

import type { ReactNode } from 'react';
import { CheckCircle2, Circle } from 'lucide-react';
import { playSimulationToolClick } from '@/features/diy/shared/simulation/playSimulationToolClick';
import type { CameraPresetId, SmokePhase } from './smokeAlertTypes';
import { CAMERA_PRESETS, SCENARIO_STEPS } from './smokeAlertTypes';

interface SmokeAlertHudProps {
  cameraPreset: CameraPresetId;
  onCameraPreset: (id: CameraPresetId) => void;
  onMissionComplete: () => void;
  onToggleDoor: () => void;
  onSmokeAlert: () => void;
  smokeActive: boolean;
  onReset: () => void;
  scenarioRunning: boolean;
  running: boolean;
  missionReady: boolean;
  phase: SmokePhase;
  scenarioStep: number;
  doorOpen: boolean;
  isFullscreen?: boolean;
  center: ReactNode;
}

type ToolId = CameraPresetId | 'toggle-door' | 'smoke';

/**
 * Two angles only: the base overview and the inside-the-room shot. `bunker`,
 * `tactical` and `watchtower` still exist for the drill to cut to, but as
 * buttons they were extra framings of the same beats.
 */
const CAMERA_TOOL_IDS: CameraPresetId[] = ['fob_wide', 'room_interior'];

const CAMERA_TOOLS = CAMERA_TOOL_IDS.map((id) => ({
  id: id as ToolId,
  label: CAMERA_PRESETS[id].label,
  emoji: CAMERA_PRESETS[id].icon,
  description: `Switch camera to ${CAMERA_PRESETS[id].label}`,
}));

/**
 * Lighting toggles are deliberately absent: the drill drives dusk → alert
 * itself, so exposing them only let learners contradict the scenario.
 */
const ACTION_TOOLS: { id: ToolId; label: string; emoji: string; description: string }[] = [
  {
    id: 'smoke',
    label: 'Smoke Alert',
    emoji: '💨',
    description: 'Fill the ammunition room with smoke and ring the fire alarm',
  },
  {
    id: 'toggle-door',
    label: 'Bunker Door',
    emoji: '🚪',
    description: 'Open or close the bunker door',
  },
];

function toolButtonStyle(selected: boolean) {
  return {
    background: selected ? 'rgba(74,222,128,0.22)' : 'rgba(255,255,255,0.04)',
    border: `1px solid ${selected ? '#4ade80' : 'rgba(255,255,255,0.08)'}`,
    color: '#fff',
  } as const;
}

export function SmokeAlertHud({
  cameraPreset,
  onCameraPreset,
  onMissionComplete,
  onToggleDoor,
  onSmokeAlert,
  smokeActive,
  onReset,
  scenarioRunning,
  running,
  missionReady,
  phase,
  scenarioStep,
  doorOpen,
  isFullscreen = false,
  center,
}: SmokeAlertHudProps) {
  const showScenarios = scenarioStep >= 0;
  const busy = scenarioRunning || running;

  const runTool = (id: ToolId) => {
    playSimulationToolClick();
    switch (id) {
      case 'fob_wide':
      case 'bunker':
      case 'room_interior':
        onCameraPreset(id);
        break;
      case 'smoke':
        onSmokeAlert();
        break;
      case 'toggle-door':
        onToggleDoor();
        break;
    }
  };

  const tools = [
    ...CAMERA_TOOLS,
    ...ACTION_TOOLS.map((tool) => {
      if (tool.id === 'smoke') {
        return {
          ...tool,
          label: smokeActive ? 'Stop Smoke' : 'Smoke Alert',
          emoji: smokeActive ? '🛑' : '💨',
        };
      }
      if (tool.id === 'toggle-door') {
        return {
          ...tool,
          label: doorOpen ? 'Close Door' : 'Open Door',
          emoji: doorOpen ? '🔒' : '🚪',
        };
      }
      return tool;
    }),
  ];

  return (
    <div
      className={`flex h-full min-h-0 flex-col overflow-hidden bg-[#06080f] text-white lg:flex-row ${isFullscreen ? 'pb-20' : ''}`}
    >
      <aside
        className="flex w-full shrink-0 flex-col gap-2 overflow-y-auto border-b border-white/6 p-2 sm:w-64 lg:w-64 lg:border-b-0 lg:border-r"
        style={{ background: 'rgba(0,0,0,0.4)' }}
      >
        <p className="m-0 px-1 text-[10px] font-black uppercase tracking-widest text-emerald-400">
          Simulation Tools
        </p>

        {tools.map((tool) => {
          const selected =
            tool.id === cameraPreset ||
            (tool.id === 'toggle-door' && doorOpen) ||
            (tool.id === 'smoke' && smokeActive);

          const disabled = tool.id === 'toggle-door' ? busy : false;

          return (
            <button
              key={tool.id}
              type="button"
              title={tool.description}
              disabled={disabled}
              onClick={() => runTool(tool.id)}
              className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-50"
              style={toolButtonStyle(selected)}
            >
              <span>{tool.emoji}</span>
              <span>{tool.label}</span>
            </button>
          );
        })}

        {showScenarios && (
          <section className="rounded-lg border border-white/10 bg-white/[0.03] p-2 text-[10px]">
            <p className="m-0 mb-1.5 font-bold uppercase tracking-wider text-slate-400">Emergency Scenario</p>
            <ul className="m-0 space-y-1.5 p-0">
              {SCENARIO_STEPS.map((step, i) => {
                const done = i < scenarioStep;
                const active = i === scenarioStep;
                return (
                  <li key={step.id} className="flex items-start gap-2">
                    {done ? (
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                    ) : (
                      <Circle className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${active ? 'text-amber-400' : 'opacity-40'}`} />
                    )}
                    <span className={done ? 'text-emerald-300' : active ? 'font-bold text-amber-200' : 'text-slate-400'}>{step.label}</span>
                  </li>
                );
              })}
            </ul>
          </section>
        )}
        <button
          type="button"
          onClick={() => {
            playSimulationToolClick();
            onReset();
          }}
          className="mt-auto shrink-0 rounded-lg border border-white/20 bg-white/8 px-2.5 py-2 text-[11px] font-bold text-slate-200 transition hover:bg-white/12"
        >
          ↺ Reset experiment
        </button>
      </aside>

      <div className="relative min-h-[280px] min-w-0 flex-1 overflow-hidden">
        {center}
        {missionReady && (
          <div className={`absolute z-20 ${isFullscreen ? 'bottom-20 right-4' : 'bottom-3 right-3'}`}>
            <button
              type="button"
              onClick={() => {
                playSimulationToolClick();
                onMissionComplete();
              }}
              className="diy-domain-btn-primary px-4 py-2.5 text-xs font-black shadow-lg"
            >
              🏆 Mission Complete
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
