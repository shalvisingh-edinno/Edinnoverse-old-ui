'use client';

import type { ArduinoExecutionResult } from '../config/projectDeploymentTypes';
import type { EnvironmentConditions } from '../types';
import { resolveMoistureThresholdState } from '../engines/moistureThreshold';

export interface LearningChainStep {
  id: string;
  label: string;
  value: string;
  active?: boolean;
}

export function buildLearningChain(
  conditions: EnvironmentConditions,
  activeTool: string | null,
  sensorMoisture: number,
  execution: ArduinoExecutionResult,
  threshold: number,
  context: 'farm' | 'football' = 'farm',
): LearningChainStep[] {
  const baseline = context === 'football' ? 'Football ground baseline' : 'Farm baseline';
  const envLabel = activeTool === 'water'
    ? (context === 'football' ? 'Mr. Ramesh watering the pitch' : 'Water added to soil')
    : activeTool === 'sun'
      ? 'Sunlight drying the pitch'
      : activeTool === 'rain'
        ? 'Rain falling on the field'
        : activeTool === 'cloud'
          ? 'Clouds — moisture rising slowly'
          : baseline;

  const moistureState = resolveMoistureThresholdState(sensorMoisture, threshold);
  const { below: belowThreshold } = moistureState;
  const resultLabel = belowThreshold
    ? (context === 'football' ? 'Soil too dry — players stopped' : 'Dry soil detected')
    : (context === 'football' ? 'Ground safe — players on, LED off' : 'Soil moisture OK');

  return [
    {
      id: 'environment',
      label: 'Environment',
      value: envLabel,
      active: !!activeTool,
    },
    {
      id: 'sensor',
      label: 'Sensor (A0)',
      value: `${moistureState.moistureVal}% moisture`,
      active: true,
    },
    {
      id: 'arduino',
      label: 'Arduino Logic',
      value: execution.programReady
        ? `if (moistureVal < THRESHOLD) → ${belowThreshold ? 'TRUE' : 'FALSE'}`
        : 'Program incomplete',
      active: execution.programReady,
    },
    {
      id: 'output',
      label: 'Output',
      value: execution.outputs.ledOn
        ? 'LED BLINK + buzzer · ' + execution.oledText
        : 'LED OFF · ' + execution.oledText,
      active: execution.programReady,
    },
    {
      id: 'result',
      label: 'Result',
      value: resultLabel,
      active: execution.programReady,
    },
  ];
}

interface LearningChainPanelProps {
  steps: LearningChainStep[];
  missionActions?: {
    onMissionComplete?: () => void;
    onRestart?: () => void;
    onRunAgain?: () => void;
    visible?: boolean;
    showMissionComplete?: boolean;
  };
}

export function LearningChainPanel({ steps, missionActions }: LearningChainPanelProps) {
  const showMissionCompleteButton =
    missionActions?.showMissionComplete !== false
    && !!(missionActions?.onMissionComplete);
  const showMissionActions =
    missionActions?.visible !== false &&
    !!(showMissionCompleteButton || missionActions?.onRestart);

  return (
    <div className="shrink-0 px-3 py-2 border-t border-white/8" style={{ background: 'rgba(8,12,10,0.95)' }}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0 flex-1">
          <p className="text-[9px] font-black uppercase tracking-widest text-slate-500 mb-1.5">Cause → Effect Chain</p>
          <div className="flex flex-wrap items-center gap-1 text-[10px]">
            {steps.map((step, i) => (
              <span key={step.id} className="flex items-center gap-1">
                {i > 0 && <span className="text-slate-600">→</span>}
                <span
                  className="px-2 py-1 rounded-md"
                  style={{
                    background: step.active ? 'rgba(76,175,80,0.15)' : 'rgba(255,255,255,0.04)',
                    border: `1px solid ${step.active ? 'rgba(76,175,80,0.35)' : 'rgba(255,255,255,0.08)'}`,
                    color: step.active ? '#a5d6a7' : '#94a3b8',
                  }}
                >
                  <span className="font-bold text-slate-400">{step.label}: </span>
                  {step.value}
                </span>
              </span>
            ))}
          </div>
        </div>

        {showMissionActions && (
          <div className="flex shrink-0 flex-col items-end gap-1.5 sm:flex-row sm:items-center sm:gap-2">
            {showMissionCompleteButton && missionActions.onMissionComplete && (
            <button
              type="button"
              onClick={missionActions.onMissionComplete}
              className="rounded-xl px-4 py-2 text-xs font-black text-white shadow-lg transition hover:brightness-110 sm:text-sm"
              style={{ background: 'linear-gradient(135deg,#43a047,#2e7d32)' }}
            >
              Mission Complete
            </button>
            )}
            {missionActions.onRestart && (
              <button
                type="button"
                onClick={missionActions.onRestart}
                className="rounded-lg border border-white/20 bg-white/8 px-3 py-1.5 text-[11px] font-semibold text-slate-200 backdrop-blur-sm transition hover:bg-white/12"
              >
                ↺ Restart
              </button>
            )}
            {missionActions.onRunAgain && (
              <button
                type="button"
                onClick={missionActions.onRunAgain}
                className="rounded-lg border border-white/20 bg-white/8 px-3 py-1.5 text-[11px] font-semibold text-slate-200 backdrop-blur-sm transition hover:bg-white/12"
              >
                Run Again
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
