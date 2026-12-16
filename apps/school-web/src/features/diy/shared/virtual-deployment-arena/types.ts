import type { ReactNode } from 'react';

export type Vec3 = [number, number, number];

export type CameraMode = 'orbit' | 'circuit' | 'environment';

export type SimulationToolId = string;

export interface SimulationTool {
  id: SimulationToolId;
  label: string;
  emoji: string;
  description: string;
  toggle?: boolean;
}

export interface SensorReading {
  id: string;
  label: string;
  value: number;
  analogValue: number;
  digitalValue: 0 | 1;
  unit?: string;
}

export interface ArduinoOutput {
  ledOn: boolean;
  ledVisualState?: 'off' | 'on';
  oledText: string;
  trace: string[];
  programReady: boolean;
  moistureVariable?: number;
  thresholdVariable?: number;
  currentDecision?: string;
}

export interface EnvironmentConditions {
  moisture: number;
  sunIntensity: number;
  rainIntensity: number;
  cloudCover: number;
  soilWetnessVisual: number;
  temperature: number;
  humidity: number;
  crackLevel: number;
}

export interface SimulationClock {
  playing: boolean;
  speed: 0.5 | 1 | 2 | 4;
  elapsed: number;
}

export interface ArenaProjectConfig {
  id: string;
  name: string;
  emoji: string;
  environmentName: string;
  tools: SimulationTool[];
  defaultMoisture?: number;
  moistureThreshold?: number;
}

export interface DeploymentArenaProps {
  project: ArenaProjectConfig;
  sensorReadings: SensorReading[];
  arduinoOutput: ArduinoOutput;
  activeTool: SimulationToolId | null;
  toolHint: string | null;
  onSelectTool: (toolId: SimulationToolId | null) => void;
  onReset: () => void;
  onComplete?: () => void;
  onMissionComplete?: () => void;
  onRunAgain?: () => void;
  /** Show Mission Complete after the student engages simulation tools */
  showMissionComplete?: boolean;
  canComplete?: boolean;
  dryAlertMessage?: string;
  /** Class 6 soil dryness — place mission controls at bottom-right of the 3D view */
  missionControlsPlacement?: 'top-right' | 'bottom-right';
  hideMissionOverlay?: boolean;
  hideTopDashboard?: boolean;
  scene: ReactNode;
  ledPinLabel?: string;
  groundUnsafe?: boolean;
  pitchDryAlert?: boolean;
  /** Football arena extensions */
  threshold?: number;
  isDry?: boolean;
  moisture?: number;
  clock?: SimulationClock;
  onTogglePlay?: () => void;
  onSetSpeed?: (speed: 0.5 | 1 | 2 | 4) => void;
  onRestart?: () => void;
  temperature?: number;
  humidity?: number;
  tournamentStatus?: string;
  groundCondition?: string;
  onTemperatureChange?: (v: number) => void;
  onHumidityChange?: (v: number) => void;
  timelineEvents?: import('./hooks/useArenaTimelineEvents').ArenaTimelineEvent[];
  simClock?: string;
  simDuration?: string;
}
