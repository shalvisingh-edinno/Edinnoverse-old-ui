export type { Vec3 } from './three/types';
export { FLOOR_Y, BOARD_W } from './three/constants';
export { useArduinoGeom, computePins, type BoardGeom, type PinLayoutEntry } from './three/useArduinoBoard';
export { useScaledGLTF } from './three/useScaledModel';
export {
  WiringLabStage,
  AGRITECH_ASSEMBLY_GRID,
  AEROSPACE_ASSEMBLY_GRID,
} from './three/WiringLabStage';
export { WiringWire } from './three/WiringWire';
export { WiringConnectionLines } from './three/WiringConnectionLines';
export { WiringTerminal } from './three/WiringTerminal';
export { WiringPinMarker } from './three/WiringPinMarker';
export {
  LedModel,
  LedModelSuspense,
  LED_MODEL_URL,
  LED_GREEN_MODEL_URL,
  LED_YELLOW_MODEL_URL,
} from './three/models/LedModel';
export { usePIR, computePIRTerminals, PIR_LAY_ROT } from './three/models/pirSensor';
export { useBuzzer, computeBuzzerTerminals, computeBuzzerTerminalsSideMount, BuzzerModel } from './three/models/buzzer';
export { useMQSensor, computeMQ2Terminals } from './three/models/mqSensor';
export {
  ULTRASONIC_MODEL_URL,
  ULTRASONIC_TERMINAL_IDS,
  ULTRASONIC_TERMINAL_IDS_US,
  useUltrasonicSensor,
  useUltrasonic,
  computeUltrasonicTerminals,
  computeUltrasonicLabelOffsets,
  extractUltrasonicPinPositions,
} from './three/models/ultrasonicSensor';
export {
  OLED_MODEL_URL,
  OLED_TERMINAL_IDS,
  useOLED,
  computeOLEDTerminals,
  computeOLEDLabelOffsets,
  extractOLEDPinPositions,
} from './three/models/oledDisplay';
export {
  RAIN_SENSOR_MODEL_URL,
  RAIN_TERMINAL_IDS,
  useRainSensor,
  computeRainTerminals,
  computeRainLabelOffsets,
  computeRainLabelOffsetsFromPins,
  extractRainPinPositions,
} from './three/models/rainSensor';
export {
  SERVO_MODEL_URL,
  SERVO_TERMINAL_IDS,
  useServoMotor,
  computeServoTerminals,
  computeServoConnectorTerminals,
  computeServoLabelOffsets,
  extractServoPinPositions,
} from './three/models/servoMotor';
export {
  DHT_MODEL_URL,
  DHT_TERMINAL_IDS,
  useDHT,
  computeDHTTerminals,
  computeDHTLabelOffsets,
  computeDHTLabelOffsetsFromPins,
  extractDHTPinPositions,
} from './three/models/dhtSensor';
export {
  COLOR_SENSOR_MODEL_URL,
  useColorSensor,
  computeColorSensorTerminals,
  computeColorSensorLabelOffsets,
} from './three/models/colorSensor';
export {
  LASER_DIODE_MODEL_URL,
  useLaserDiodeSensor,
  computeLaserTerminals,
} from './three/models/laserDiodeSensor';
export {
  L293D_MODEL_URL,
  L293D_TERMINAL_IDS,
  useL293DDriver,
  computeL293DTerminals,
  computeL293DLabelOffsets,
} from './three/models/l293dDriver';
export {
  RELAY_MODEL_URL,
  RELAY_INPUT_IDS,
  RELAY_SCREW_IDS,
  useRelayModule,
  computeRelayInputTerminals,
  computeRelayScrewTerminals,
  setRelayStatusLed,
} from './three/models/relayModule';
export {
  FLAME_SENSOR_MODEL_URL,
  FLAME_SENSOR_TERMINAL_IDS,
  useFlameSensor,
  computeFlameSensorTerminals,
} from './three/models/flameSensor';
export {
  IR_SENSOR_MODEL_URL,
  IR_SENSOR_TERMINAL_IDS,
  useIRSensor,
  computeIRSensorTerminals,
  computeIRSensorLabelOffsets,
} from './three/models/irSensor';


export {
  WiringLabSessionProvider,
  useWiringLabSession,
  useOptionalWiringLabSession,
  WiringLabSessionContext,
  clearWiringLabSessionStorage,
  type WiringLabSessionData,
} from './wiringLabSession';

export { useAssemblyCelebration } from './useAssemblyCelebration';
export {
  useWiringLabSounds,
  isWrongConnectionStatus,
  isRightConnectionStatus,
  isCircuitCompleteStatus,
  WRONG_CONNECTION_SOUND,
  RIGHT_CONNECTION_SOUND,
  CIRCUIT_COMPLETE_SOUND,
} from './useWiringLabSounds';

export {
  buildComponentTerminalMap,
  getActiveTerminalIds,
  isValidVec3,
  pruneConnectionEntries,
  pruneProbeConnectionEntries,
} from './wiringConnectionUtils';

export { usePinWiringHandlers, type PinWiringConfig } from './hooks/usePinWiringHandlers';

export {
  isWiringCircuitComplete,
  createWiringEvaluateComplete,
  countRequiredConnections,
  type CircuitWiringSpec,
} from './evaluateCircuitWiring';

export {
  default as WiringLabShell,
  linesToCircuitLegend,
  CircuitLegendPanel,
  WIRING_LAB_ACCENT,
  WIRING_LAB_ACCENT_LIGHT,
  type WiringLabComponentDef,
  type CircuitLegendLine,
  type WiringLabShellProps,
  type WiringLabSessionSnapshot,
} from './WiringLabShell';

export { computeArduinoPinLabelOffsets } from './arduinoPinLabelOffsets';

export { default } from './WiringLabShell';
