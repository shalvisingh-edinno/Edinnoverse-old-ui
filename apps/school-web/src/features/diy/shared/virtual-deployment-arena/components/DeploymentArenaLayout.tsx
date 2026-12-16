'use client';

import type { DeploymentArenaProps } from '../types';
import { ArenaToolHintBanner } from './ArenaToolHintBanner';

function SensorRow({ label, value }: { label: string; value: string }) {
  return (
    <div
      className="flex items-center justify-between px-4 py-3 rounded-xl"
      style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.06)' }}
    >
      <span className="text-sm font-semibold text-slate-300">{label}</span>
      <span className="text-sm font-bold text-white tabular-nums">{value}</span>
    </div>
  );
}

export function DeploymentArenaLayout({
  project,
  sensorReadings,
  arduinoOutput,
  activeTool,
  toolHint,
  onSelectTool,
  onReset,
  onComplete,
  showMissionComplete,
  canComplete,
  scene,
  ledPinLabel = 'D7',
}: DeploymentArenaProps) {
  const moisture = sensorReadings.find((s) => s.id === 'soil_moisture' || s.id === 'soil-moisture');

  return (
    <div className="h-full min-h-0 flex flex-col overflow-hidden" style={{ background: '#0d1117' }}>
      {/* 3D viewport — dominant */}
      <div className="flex-[3] min-h-0 relative">
        {scene}

        {/* Tool bar — floating top */}
        <div className="absolute top-3 left-3 right-3 z-20 flex flex-wrap items-center gap-1.5 pointer-events-none">
          <div className="flex flex-wrap gap-1 pointer-events-auto">
            {project.tools.map((tool) => {
              const selected = activeTool === tool.id;
              return (
                <button
                  key={tool.id}
                  type="button"
                  title={tool.description}
                  onClick={() => onSelectTool(selected ? null : tool.id)}
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all"
                  style={{
                    background: selected ? 'rgba(76,175,80,0.9)' : 'rgba(0,0,0,0.55)',
                    border: `1px solid ${selected ? '#66bb6a' : 'rgba(255,255,255,0.15)'}`,
                    color: '#fff',
                    backdropFilter: 'blur(8px)',
                  }}
                >
                  <span>{tool.emoji}</span>
                  <span>{tool.label}</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={onReset}
              title="Reset environment to baseline"
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold pointer-events-auto"
              style={{
                background: activeTool === 'reset' ? 'rgba(255,152,0,0.85)' : 'rgba(0,0,0,0.55)',
                border: `1px solid ${activeTool === 'reset' ? '#ffb74d' : 'rgba(255,255,255,0.15)'}`,
                color: '#fff',
                backdropFilter: 'blur(8px)',
              }}
            >
              ↺ Reset
            </button>
          </div>

          {showMissionComplete && (
            <button
              type="button"
              onClick={onComplete}
              className="ml-auto pointer-events-auto px-3 py-1.5 rounded-lg text-xs font-black"
              style={{ background: 'linear-gradient(135deg,#43a047,#2e7d32)', color: '#fff' }}
            >
              ✓ Complete
            </button>
          )}
        </div>

        <ArenaToolHintBanner hint={toolHint} activeTool={activeTool} />
      </div>

      {/* LIVE SENSORS — bottom strip */}
      <div className="flex-[1] min-h-0 flex flex-col shrink-0 px-4 py-3 gap-2" style={{ background: '#0a0e14' }}>
        <h3 className="text-sm font-black uppercase tracking-widest text-white shrink-0">Live Sensors</h3>
        <div className="flex-1 min-h-0 flex flex-col gap-2 overflow-y-auto" style={{ scrollbarWidth: 'thin' }}>
          {moisture && (
            <SensorRow label="Moisture" value={`${Math.round(moisture.value)}%`} />
          )}
          {moisture && (
            <SensorRow label="Analog A0" value={String(moisture.analogValue)} />
          )}
          <SensorRow
            label={`Digital ${ledPinLabel}`}
            value={String(arduinoOutput.ledOn ? 1 : 0)}
          />
        </div>
        {arduinoOutput.programReady && arduinoOutput.oledText && (
          <p className="text-[10px] text-slate-500 shrink-0 truncate">
            OLED: <span className="text-emerald-400 font-mono">{arduinoOutput.oledText}</span>
          </p>
        )}
      </div>
    </div>
  );
}
