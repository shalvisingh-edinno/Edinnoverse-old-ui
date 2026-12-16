/**
 * ECS-style simulation systems for the Digital Twin framework.
 * Each system reads environment inputs and advances state by delta time.
 */
export {
  createInitialConditions,
  stepEnvironment,
  moistureToCrack,
  groundConditionLabel,
  DEFAULT_ENV_RATES,
  type EnvironmentInputs,
  type EnvironmentRates,
} from '../engines/environmentEngine';

export { interpolateSensorValue, createMoistureSensor } from '../engines/sensorEngine';

export { runArduinoLoop, createBlockProgramRuntime } from '../engines/arduinoEngine';
