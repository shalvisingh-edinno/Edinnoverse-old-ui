import { createBlockProgramRuntime } from '../../../shared/virtual-deployment-arena/engines/arduinoEngine';
import type { ProjectDeploymentConfig } from '../../../shared/virtual-deployment-arena/config/projectDeploymentTypes';
import { DEFAULT_SOIL_DEPLOYMENT_LAYOUT } from './circuit/defaultDeploymentLayout';
import { getSimBehavior, isSimEffective } from './part-b-block-programming/blocks';

export const soilDeploymentConfig: ProjectDeploymentConfig = {
  id: 'soil-dryness-detection',
  name: 'Soil Dryness Detection',
  emoji: '⚽',
  environment: 'football_ground',
  assemblySessionKey: 'class7-agri-soil',
  defaultLayout: DEFAULT_SOIL_DEPLOYMENT_LAYOUT,
  defaultMoisture: 40,
  moistureThreshold: 40,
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
    { id: 'oled', label: 'OLED Display', pin: 'A4/A5', type: 'oled' },
  ],
  tools: [
    { id: 'rain', label: 'Rain', emoji: '🌧️', description: 'Hold rain over the pitch — moisture rises gradually' },
    { id: 'water', label: 'Water', emoji: '💧', description: 'Click the soil patch to pour water' },
    { id: 'sun', label: 'Sunlight', emoji: '☀️', description: 'Sun dries the ground — evaporation increases' },
    { id: 'cloud', label: 'Clouds', emoji: '☁️', description: 'Clouds block sun — drying slows' },
    { id: 'heat', label: 'Heat Source', emoji: '🔥', description: 'Click soil patch — local area dries faster' },
    { id: 'cold', label: 'Cold Source', emoji: '❄️', description: 'Click soil patch — slows evaporation' },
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
    dryOledText: 'Soil Dry!',
    wetOledText: 'Soil Wet',
    incompleteHint: 'Complete Part B: READ_SENSOR → IF_DRY → LED_ON → ELSE → LED_OFF → END_IF',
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
  getSimBehavior,
  isSimEffective,
};
