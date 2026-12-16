'use client';

import type { ReactNode } from 'react';
import { playSimulationToolClick } from '@/features/diy/shared/simulation/playSimulationToolClick';
import type { CameraPresetId } from './dustbinTypes';

interface DustbinHudProps {
  cameraPreset: CameraPresetId;
  onCameraPreset: (id: CameraPresetId) => void;
  onScenarioCleanup: () => void;
  onScenarioDisposal: () => void;
  onAddGarbage: () => void;
  onSendResident: () => void;
  onReset: () => void;
  isNight: boolean;
  onToggleNight: () => void;
  scenarioRunning: boolean;
  groundGarbage: boolean;
  addGarbageDisabled: boolean;
  sendResidentDisabled: boolean;
  programReady: boolean;
  isFullscreen?: boolean;
  center: ReactNode;
}

type ToolId =
  | 'dustbin_close'
  | 'sensor_view'
  | 'cleanup'
  | 'disposal'
  | 'add-garbage'
  | 'send-resident'
  | 'night';

const TOOLS: {
  id: ToolId;
  label: string;
  emoji: string;
  description: string;
}[] = [
  {
    id: 'dustbin_close',
    label: 'Dustbin Close',
    emoji: '🗑️',
    description: 'Close camera on the smart dustbin',
  },
  {
    id: 'sensor_view',
    label: 'Sensor View',
    emoji: '📡',
    description: 'Camera aimed at the ultrasonic sensor',
  },
  {
    id: 'cleanup',
    label: 'Cleanup Patrol',
    emoji: '🧹',
    description: 'Litter on ground — resident cleans it up',
  },
  {
    id: 'disposal',
    label: 'Resident Disposal',
    emoji: '🗑️',
    description: 'Resident brings their own garbage bag',
  },
  {
    id: 'add-garbage',
    label: 'Add Garbage',
    emoji: '🗑️',
    description: 'Place litter near the dustbin corner',
  },
  {
    id: 'send-resident',
    label: 'Send Resident',
    emoji: '🚶',
    description: 'Send the resident to the dustbin corner',
  },
  {
    id: 'night',
    label: 'Night',
    emoji: '🌙',
    description: 'Switch between day sun and night moon',
  },
];

export function DustbinHud({
  cameraPreset,
  onCameraPreset,
  onScenarioCleanup,
  onScenarioDisposal,
  onAddGarbage,
  onSendResident,
  onReset,
  isNight,
  onToggleNight,
  scenarioRunning,
  groundGarbage,
  addGarbageDisabled,
  sendResidentDisabled,
  programReady,
  isFullscreen = false,
  center,
}: DustbinHudProps) {
  const runTool = (id: ToolId) => {
    playSimulationToolClick();
    switch (id) {
      case 'dustbin_close':
        onCameraPreset('dustbin_close');
        break;
      case 'sensor_view':
        onCameraPreset('sensor_view');
        break;
      case 'cleanup':
        onScenarioCleanup();
        break;
      case 'disposal':
        onScenarioDisposal();
        break;
      case 'add-garbage':
        onAddGarbage();
        break;
      case 'send-resident':
        onSendResident();
        break;
      case 'night':
        onToggleNight();
        break;
    }
  };

  return (
    <div
      className={`flex h-full min-h-0 flex-col overflow-hidden bg-[#06080f] text-white ${isFullscreen ? 'pb-20' : ''}`}
    >
      <div className="flex min-h-0 flex-1 overflow-hidden">
        <aside
          className="flex w-44 shrink-0 flex-col gap-2 overflow-y-auto border-r border-white/6 p-2 sm:w-48"
          style={{ background: 'rgba(0,0,0,0.4)' }}
        >
          <p className="m-0 px-1 text-[10px] font-black uppercase tracking-widest text-orange-400">
            Simulation Tools
          </p>

          {TOOLS.map((tool) => {
            const selected =
              tool.id === 'dustbin_close'
                ? cameraPreset === 'dustbin_close'
                : tool.id === 'sensor_view'
                  ? cameraPreset === 'sensor_view'
                  : tool.id === 'add-garbage'
                    ? groundGarbage
                    : tool.id === 'night'
                      ? isNight
                      : false;

            const disabled =
              tool.id === 'cleanup' || tool.id === 'disposal'
                ? scenarioRunning || !programReady
                : tool.id === 'add-garbage'
                  ? addGarbageDisabled
                  : tool.id === 'send-resident'
                    ? sendResidentDisabled
                    : false;

            const label =
              tool.id === 'add-garbage' && groundGarbage
                ? 'Litter Near Bin'
                : tool.id === 'night' && isNight
                  ? 'Day'
                  : tool.label;

            return (
              <button
                key={tool.id}
                type="button"
                title={tool.description}
                disabled={disabled}
                onClick={() => runTool(tool.id)}
                className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-50"
                style={{
                  background: selected ? 'rgba(255,87,34,0.28)' : 'rgba(255,255,255,0.04)',
                  border: `1px solid ${selected ? '#ff7043' : 'rgba(255,255,255,0.08)'}`,
                  color: '#fff',
                }}
              >
                <span>{tool.id === 'night' && isNight ? '☀️' : tool.emoji}</span>
                <span>{label}</span>
              </button>
            );
          })}

          {!programReady && (
            <p className="m-0 rounded-lg bg-amber-950/50 px-2 py-1.5 text-[10px] font-semibold text-amber-200">
              Complete Part B to unlock cleanup and disposal scenarios.
            </p>
          )}

          <button
            type="button"
            onClick={() => {
              playSimulationToolClick();
              onReset();
            }}
            disabled={scenarioRunning}
            className="mt-auto rounded-lg border border-white/20 bg-white/8 px-2.5 py-2 text-[11px] font-bold text-slate-200 transition hover:bg-white/12 disabled:opacity-50"
          >
            ↺ Reset experiment
          </button>
        </aside>

        <div className="relative min-h-[280px] min-w-0 flex-1 overflow-hidden">{center}</div>
      </div>
    </div>
  );
}
