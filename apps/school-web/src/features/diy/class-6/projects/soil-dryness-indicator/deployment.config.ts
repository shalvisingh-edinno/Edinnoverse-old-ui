import { createBlockProgramRuntime } from '@/features/diy/shared/virtual-deployment-arena/engines/arduinoEngine';
import type { ProjectDeploymentConfig } from '@/features/diy/shared/virtual-deployment-arena/config/projectDeploymentTypes';
import { basicAlertBehavior, isBasicAlertEffective, loopTypes } from '@/features/diy/shared/block-programming/simBehaviorHelpers';
import { DEFAULT_CLASS6_SOIL_DEPLOYMENT_LAYOUT } from './circuit/defaultDeploymentLayout';

export const class6SoilDeploymentConfig: ProjectDeploymentConfig = {
  id: 'soil-dryness-indicator',
  name: 'Soil Dryness Indicator',
  emoji: '⚽',
  environment: 'football_ground',
  assemblySessionKey: 'class6-soil-detection',
  defaultLayout: DEFAULT_CLASS6_SOIL_DEPLOYMENT_LAYOUT,
  defaultMoisture: 28,
  moistureThreshold: 600,
  dryBranchMode: 'analog-above',
  environmentKeys: ['moisture', 'sunIntensity', 'rainIntensity', 'cloudCover', 'temperature', 'humidity'],
  sensors: [
    {
      id: 'soil_moisture',
      label: 'Moisture',
      pin: 'A0',
      unit: '%',
      fromEnvironment: (_key, value) => value,
      toAnalog: (logical) => Math.round((1 - logical / 100) * 1023),
    },
  ],
  outputs: [
    { id: 'led', label: 'Status LED', pin: 'D7', type: 'led' },
  ],
  tools: [
    { id: 'rain', label: 'Rain', emoji: '🌧️', description: 'Rain over the pitch — moisture rises gradually' },
    { id: 'water', label: 'Water', emoji: '💧', description: 'Groundsman walks to the pitch and pours water' },
    { id: 'sun', label: 'Sunlight', emoji: '☀️', description: 'Sun dries the ground — evaporation increases' },
    { id: 'cloud', label: 'Clouds', emoji: '☁️', description: 'Cloud cover — moisture rises slowly' },
    {
      id: 'sensor-view',
      label: 'Sensor View',
      emoji: '📡',
      description: 'Close-up of the soil probe, Arduino circuit, pole TV, and status LED',
    },
  ],
  runtime: createBlockProgramRuntime({
    sensorPin: 'A0',
    ledPin: 7,
    analogAboveThreshold: true,
    incompleteHint: 'Complete Part B: READ_ANALOG → SERIAL_PRINT → IF_DRY → LED_ON → ELSE_WET → LED_OFF → END_IF → DELAY_500',
  }),
  successConditions: [
    {
      id: 'tested-dry',
      description: 'Observe dry soil triggering your program (LED ON)',
      check: ({ testedFlags }) => !!testedFlags.testedDry,
    },
    {
      id: 'tested-wet',
      description: 'Restore moisture and observe LED OFF',
      check: ({ testedFlags }) => !!testedFlags.testedWet,
    },
  ],
  getSimBehavior: (loopBlocks) =>
    basicAlertBehavior(loopTypes(loopBlocks), {
      read: 'READ_ANALOG',
      condition: 'IF_DRY',
      needsElse: true,
    }),
  isSimEffective: (behavior) => isBasicAlertEffective(behavior, { needsElse: true }),
};
