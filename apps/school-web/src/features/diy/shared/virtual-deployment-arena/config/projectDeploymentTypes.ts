import type { AssemblyLayoutSnapshot } from '../../assembly/assemblySnapshot';
import type { PlacedBlock, SimBehavior } from '../../block-programming/types';

export interface SensorInputMap {
  [sensorId: string]: number;
}

export interface ArduinoPinState {
  [pin: string]: 0 | 1 | number | string;
}

export interface ArduinoExecutionResult {
  pins: ArduinoPinState;
  oledText: string;
  trace: string[];
  programReady: boolean;
  behavior: SimBehavior;
  outputs: {
    ledOn: boolean;
    buzzerOn: boolean;
  };
}

export interface ProjectRuntimeAdapter {
  mapSensorInputs: (raw: SensorInputMap) => SensorInputMap;
  executeLoop: (
    inputs: SensorInputMap,
    threshold: number,
    loopBlocks: PlacedBlock[],
    getSimBehavior: (blocks: PlacedBlock[]) => SimBehavior,
    isSimEffective: (b: SimBehavior) => boolean,
  ) => ArduinoExecutionResult;
}

export interface SensorDefinition {
  id: string;
  label: string;
  pin: string;
  unit?: string;
  fromEnvironment: (envKey: string, value: number) => number;
  toAnalog: (logical: number) => number;
}

export interface OutputDefinition {
  id: string;
  label: string;
  pin: string;
  type: 'led' | 'oled' | 'buzzer' | 'motor' | 'servo';
}

export interface SuccessCondition {
  id: string;
  description: string;
  check: (ctx: {
    testedFlags: Record<string, boolean>;
    programReady: boolean;
  }) => boolean;
}

export interface ProjectDeploymentConfig {
  id: string;
  name: string;
  emoji: string;
  environment: string;
  assemblySessionKey: string;
  /** Fallback circuit layout when Part A snapshot is unavailable */
  defaultLayout?: AssemblyLayoutSnapshot;
  sensors: SensorDefinition[];
  outputs: OutputDefinition[];
  tools: Array<{ id: string; label: string; emoji: string; description: string }>;
  defaultMoisture?: number;
  moistureThreshold?: number;
  /** Class 6 soil: LED ON when analog reading exceeds threshold; default compares moisture % to threshold */
  dryBranchMode?: 'analog-above' | 'moisture-match';
  runtime: ProjectRuntimeAdapter;
  successConditions: SuccessCondition[];
  environmentKeys: string[];
  getSimBehavior: (loopBlocks: PlacedBlock[]) => SimBehavior;
  isSimEffective: (behavior: SimBehavior) => boolean;
}
