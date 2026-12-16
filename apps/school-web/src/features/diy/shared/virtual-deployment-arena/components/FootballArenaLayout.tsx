'use client';

import {
  SimulationViewportActions,
  useSimulationFullscreen,
} from '@/features/diy/shared/simulation/SimulationFullscreenControls';
import type { DeploymentArenaProps } from '../types';
import { groundConditionLabel } from '../engines/environmentEngine';
import { ledVisualLabel } from '../arduino/ledState';
import { ArenaToolHintBanner } from './ArenaToolHintBanner';
import {
  Class6ArenaAlertSidebar,
  Class6ArenaAlertToast,
} from '@/features/diy/class-6/shared/Class6ArenaAlert';
import {
  Class6ArenaInstructionSidebar,
  Class6ArenaInstructionToast,
} from '@/features/diy/class-6/shared/Class6ArenaInstruction';
import { useArenaAlertPhase } from '@/features/diy/class-6/shared/useArenaAlertPhase';
import { playSimulationToolClick } from '@/features/diy/shared/simulation/playSimulationToolClick';
import { MissionCompleteButton } from '@/features/diy/shared/simulation/MissionCompleteButton';
import { PitchAlertBanner } from './PitchAlertBanner';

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

export function FootballArenaLayout({
  project,
  arduinoOutput,
  activeTool,
  toolHint,
  onSelectTool,
  onReset,
  onRestart,
  onComplete,
  onMissionComplete,
  showMissionComplete,
  dryAlertMessage: dryAlertMessageProp,
  hideMissionOverlay = false,
  hideTopDashboard = false,
  scene,
  threshold = 40,
  moisture = 0,
  temperature = 28,
  humidity = 55,
  groundCondition,
  groundUnsafe = false,
  pitchDryAlert = false,
  onTemperatureChange,
  onHumidityChange,
}: DeploymentArenaProps) {
  const { containerRef, isFullscreen, toggleFullscreen } = useSimulationFullscreen();
  const condition = groundCondition ?? groundConditionLabel(moisture);
  const weatherLabel =
    activeTool === 'rain' ? 'Rainy' : activeTool === 'sun' ? 'Sunny' : activeTool === 'cloud' ? 'Cloudy' : 'Clear';
  const ledState = arduinoOutput.ledVisualState ?? (arduinoOutput.ledOn ? 'on' : 'off');
  const ledColor = ledState === 'on' ? '#ff5252' : '#78909c';
  const moistureVal = arduinoOutput.moistureVariable ?? Math.round(moisture);
  const thresholdVal = arduinoOutput.thresholdVariable ?? threshold;
  const atThreshold = moistureVal === thresholdVal && !pitchDryAlert && !groundUnsafe;
  const readiness =
    groundUnsafe
      ? 'TOURNAMENT AT RISK'
      : pitchDryAlert
        ? 'DRY ALERT — LED BLINK · PLAYERS STOPPED'
        : 'GROUND SAFE FOR TOURNAMENT';
  const alertOffset = toolHint ? '3.75rem' : '0.75rem';
  const dryAlertActive = !groundUnsafe && pitchDryAlert;
  const dryAlertPhase = useArenaAlertPhase(hideTopDashboard && dryAlertActive);
  const unsafeAlertPhase = useArenaAlertPhase(hideTopDashboard && groundUnsafe);
  const hintPhase = useArenaAlertPhase(Boolean(toolHint) && hideTopDashboard);
  const dryAlertMessage = dryAlertMessageProp
    ?? `Moisture is below ${thresholdVal}% — water the pitch until moisture reaches the threshold.`;
  const unsafeAlertMessage = 'Practice stopped — use Rain or Water tools to restore soil moisture.';

  return (
    <div
      ref={containerRef}
      className="flex h-full min-h-0 flex-col overflow-hidden"
      style={{ background: '#0a1628', ...(isFullscreen ? { width: '100vw', height: '100vh' } : {}) }}
    >
      {!hideTopDashboard && (
        <div
          className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1 border-b border-white/8 px-3 py-2 text-[11px] font-semibold"
          style={{ background: 'rgba(0,0,0,0.45)' }}
        >
          <span className="text-emerald-300">⚽ {project.name}</span>
          <span className="text-amber-300">Greenfield Finals</span>
          <span
            className={
              groundUnsafe
                ? 'text-red-400'
                : pitchDryAlert
                  ? 'text-amber-400'
                  : atThreshold
                    ? 'text-yellow-300'
                    : 'text-emerald-400'
            }
          >
            {readiness}
          </span>
          <span className="text-slate-400">
            Arduino {arduinoOutput.programReady ? 'Connected' : 'Awaiting Program'}
          </span>
          <span className="text-white tabular-nums">
            {`moistureVal: ${moistureVal}% · THRESHOLD: ${thresholdVal}%`}
          </span>
          <span style={{ color: ledColor }}>
            LED: {arduinoOutput.programReady ? ledVisualLabel(ledState) : 'OFF'}
          </span>
          <span className="text-slate-300">{weatherLabel}</span>
          <span className="text-slate-400 tabular-nums">{Math.round(temperature)}°C</span>
          <span className="text-slate-400 tabular-nums">{Math.round(humidity)}% RH</span>
          <span className="text-cyan-300">{condition}</span>
        </div>
      )}

      <div className="flex min-h-0 flex-1 overflow-hidden">
        {/* Left — simulation tools */}
        <aside
          className="flex w-44 shrink-0 flex-col gap-2 overflow-y-auto border-r border-white/6 p-2 sm:w-48"
          style={{ background: 'rgba(0,0,0,0.4)' }}
        >
          <div className="flex min-h-0 flex-1 flex-col gap-2">
          <p className="m-0 px-1 text-[10px] font-black uppercase tracking-widest text-emerald-400">
            Simulation Tools
          </p>
          {project.tools.map((tool) => {
            const selected = activeTool === tool.id;
            const waterLocked = tool.id === 'water' && activeTool === 'water';
            return (
              <button
                key={tool.id}
                type="button"
                title={
                  waterLocked
                    ? 'Watering in progress — use Stop watering'
                    : tool.description
                }
                disabled={waterLocked}
                onClick={() => {
                  if (waterLocked) return;
                  playSimulationToolClick();
                  onSelectTool(selected ? null : tool.id);
                }}
                className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-45"
                style={{
                  background: selected ? 'rgba(76,175,80,0.25)' : 'rgba(255,255,255,0.04)',
                  border: `1px solid ${selected ? '#66bb6a' : 'rgba(255,255,255,0.08)'}`,
                  color: '#fff',
                }}
              >
                <span>{tool.emoji}</span>
                <span>{tool.label}</span>
              </button>
            );
          })}
          {activeTool === 'water' && (
            <button
              type="button"
              onClick={() => {
                playSimulationToolClick();
                onSelectTool(null);
              }}
              className="flex items-center justify-center gap-2 rounded-lg px-2.5 py-2.5 text-xs font-black transition hover:brightness-110"
              style={{
                background: 'rgba(239,68,68,0.28)',
                border: '1px solid #f87171',
                color: '#fecaca',
              }}
            >
              ⏹ Stop watering
            </button>
          )}
          {onTemperatureChange && (
            <div className="space-y-1 border-t border-white/8 pt-2">
              <label className="flex justify-between px-1 text-[10px] text-slate-400">
                <span>Temperature Dial</span>
                <span className="tabular-nums">{Math.round(temperature ?? 28)}°C</span>
              </label>
              <input
                type="range"
                min={10}
                max={45}
                value={temperature ?? 28}
                onChange={(e) => onTemperatureChange(Number(e.target.value))}
                className="w-full accent-emerald-500"
              />
            </div>
          )}
          {onHumidityChange && (
            <div className="space-y-1">
              <label className="flex justify-between px-1 text-[10px] text-slate-400">
                <span>Humidity</span>
                <span className="tabular-nums">{Math.round(humidity ?? 55)}%</span>
              </label>
              <input
                type="range"
                min={0}
                max={100}
                value={humidity ?? 55}
                onChange={(e) => onHumidityChange(Number(e.target.value))}
                className="w-full accent-cyan-500"
              />
            </div>
          )}

          <div className="mt-1 space-y-1.5 border-t border-white/8 pt-2">
            <p className="m-0 px-1 text-[10px] font-black uppercase tracking-widest text-cyan-400">
              Sensor Readings
            </p>
            <SensorRow
              label="Moisture Value"
              value={`${moistureVal}%`}
              highlight={pitchDryAlert ? '#ff9800' : atThreshold ? '#fbbf24' : '#66bb6a'}
            />
            <SensorRow
              label="Threshold"
              value={`${thresholdVal}%`}
              highlight="#38bdf8"
            />
          </div>

          {hideTopDashboard && (
            <>
              <Class6ArenaAlertSidebar
                phase={unsafeAlertPhase}
                variant="unsafe"
                title="Ground Unsafe"
                message={unsafeAlertMessage}
              />
              <Class6ArenaAlertSidebar
                phase={dryAlertPhase}
                variant="dry"
                title="Soil Too Dry"
                message={dryAlertMessage}
              />
              <Class6ArenaInstructionSidebar phase={hintPhase} hint={toolHint} activeTool={activeTool} />
            </>
          )}
          </div>

          <button
            type="button"
            onClick={() => (onRestart ?? onReset)()}
            className="mt-auto shrink-0 rounded-lg border border-white/20 bg-white/8 px-2.5 py-2 text-[11px] font-bold text-slate-200 transition hover:bg-white/12"
          >
            ↺ Reset experiment
          </button>
        </aside>

        {/* Center — 3D scene */}
        <div className="relative min-h-[320px] min-w-0 flex-1">
          {scene}
          {hideTopDashboard ? (
            <Class6ArenaInstructionToast phase={hintPhase} hint={toolHint} activeTool={activeTool} />
          ) : (
            <ArenaToolHintBanner hint={toolHint} activeTool={activeTool} />
          )}
          {hideTopDashboard ? (
            <>
              <Class6ArenaAlertToast
                phase={unsafeAlertPhase}
                variant="unsafe"
                title="Ground Unsafe"
                message={unsafeAlertMessage}
                offsetTop={alertOffset}
              />
              <Class6ArenaAlertToast
                phase={dryAlertPhase}
                variant="dry"
                title="Soil Too Dry"
                message={dryAlertMessage}
                offsetTop={alertOffset}
              />
            </>
          ) : (
            <>
              {groundUnsafe && (
                <PitchAlertBanner
                  variant="unsafe"
                  offsetTop={alertOffset}
                  title="Ground Unsafe"
                  message={unsafeAlertMessage}
                />
              )}
              {dryAlertActive && (
                <PitchAlertBanner
                  variant="dry"
                  offsetTop={alertOffset}
                  title="Soil Too Dry"
                  message={dryAlertMessage}
                />
              )}
            </>
          )}
          {!hideMissionOverlay && showMissionComplete && (onMissionComplete || onComplete) && (
            <MissionCompleteButton onClick={() => (onMissionComplete ?? onComplete)?.()} />
          )}
          <SimulationViewportActions isFullscreen={isFullscreen} onToggleFullscreen={toggleFullscreen} />
        </div>
      </div>
    </div>
  );
}
