import { createDistanceAlertRuntime } from '../../../shared/virtual-deployment-arena/engines/arduinoEngine';
import type { ProjectDeploymentConfig } from '../../../shared/virtual-deployment-arena/config/projectDeploymentTypes';
import { basicAlertBehavior, isBasicAlertEffective, loopTypes } from '../../../shared/block-programming/simBehaviorHelpers';

export function getObstacleSimBehavior(loopBlocks: Parameters<ProjectDeploymentConfig['getSimBehavior']>[0]) {
  return basicAlertBehavior(loopTypes(loopBlocks), {
    read: 'READ_DISTANCE',
    condition: 'IF_CLOSE',
    needsBuzzer: true,
  });
}

export function isObstacleSimEffective(behavior: ReturnType<typeof getObstacleSimBehavior>) {
  return isBasicAlertEffective(behavior, { needsBuzzer: true });
}

export const marsObstacleDeploymentConfig: ProjectDeploymentConfig = {
  id: 'obstacle-alert-system',
  name: 'Obstacle Alert — Mars Rover',
  emoji: '🚀',
  environment: 'mars_exploration',
  assemblySessionKey: 'class6-obstacle-alert',
  defaultMoisture: 250,
  moistureThreshold: 20,
  environmentKeys: ['distance_cm'],
  sensors: [
    {
      id: 'distance_cm',
      label: 'Distance',
      pin: 'D9/D10',
      unit: ' cm',
      fromEnvironment: (_key, value) => value,
      toAnalog: (logical) => Math.round(logical * 4),
    },
  ],
  outputs: [
    { id: 'led', label: 'Alert LED', pin: 'D7', type: 'led' },
    { id: 'buzzer', label: 'Buzzer', pin: 'D8', type: 'buzzer' },
  ],
  tools: [
    { id: 'rock', label: 'Rock', emoji: '🪨', description: 'Click the moon surface to place a rock' },
    { id: 'boulder', label: 'Boulder', emoji: '🗿', description: 'Place a large boulder blocking the path' },
    { id: 'debris', label: 'Debris', emoji: '🛸', description: 'Place spacecraft debris' },
    { id: 'astronaut', label: 'Astronaut', emoji: '👨‍🚀', description: 'Place an astronaut obstacle' },
  ],
  runtime: createDistanceAlertRuntime({
    trigPin: 9,
    echoPin: 10,
    ledPin: 7,
    buzzerPin: 8,
    incompleteHint: 'Complete Part B: READ_DISTANCE → SERIAL_PRINT → IF_CLOSE → LED + BUZZER → ELSE → OFF → END_IF → DELAY_200',
  }),
  successConditions: [
    {
      id: 'tested-close',
      description: 'Trigger alert when obstacle is within threshold',
      check: ({ testedFlags }) => !!testedFlags.testedClose,
    },
    {
      id: 'tested-clear',
      description: 'Observe clear path with alerts off',
      check: ({ testedFlags }) => !!testedFlags.testedClear,
    },
  ],
  getSimBehavior: getObstacleSimBehavior,
  isSimEffective: isObstacleSimEffective,
};
