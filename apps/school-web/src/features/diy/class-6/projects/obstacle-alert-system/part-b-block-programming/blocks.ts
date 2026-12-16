import { obstacleAlertBlockConfig } from '../../../shared/blockConfigs';
import { clearObstacleProgram, loadObstacleProgram, saveObstacleProgram } from '../programStorage';

export function loadObstacleProgramForEditor() {
  return loadObstacleProgram();
}

export const obstacleAlertProgrammingConfig = {
  ...obstacleAlertBlockConfig,
  persistProgram: saveObstacleProgram,
  clearProgram: clearObstacleProgram,
  loadProgram: loadObstacleProgramForEditor,
};
