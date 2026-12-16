/**
 * Soil-dryness GLB/FBX — app paths `/models/soil-dryness-detection/…`.
 * ProjectModelsGate loads LMS `GET /lms/projects/files?folder=soil-dryness-detection`
 * (folder + common) and rewrites these to `/cdn-models/…`.
 */
export const SOIL_DRYNESS_MODELS_DIR = '/models/soil-dryness-detection';

export const SOIL_PART_MODELS = {
  arduino: '/models/common/arduino-uno.glb',
  sensorModule: '/models/common/Soil Moisture sensor module.glb',
  sensorProbe: '/models/common/soil-moisture-sensor-probe.glb',
  led: '/models/common/led.glb',
  oled: '/models/common/OLED display.glb',
} as const;

/** Stadium + match actors (Virtual Deployment Arena). */
export const SOIL_DRYNESS_SCENE_MODELS = {
  stadium: `${SOIL_DRYNESS_MODELS_DIR}/al-wakrah-stadium.glb`,
  football: `${SOIL_DRYNESS_MODELS_DIR}/football.glb`,
  wateringCan: `${SOIL_DRYNESS_MODELS_DIR}/watering_can.glb`,
  walkingMan: `${SOIL_DRYNESS_MODELS_DIR}/bearded_man_-_low_poly_animated.glb`,
  goalkeeperDive: `${SOIL_DRYNESS_MODELS_DIR}/shannon_goalkeeper_colored.glb`,
  runForward: `${SOIL_DRYNESS_MODELS_DIR}/run-forward.glb`,
  dribble: `${SOIL_DRYNESS_MODELS_DIR}/dribble.glb`,
  kick: `${SOIL_DRYNESS_MODELS_DIR}/kick-soccerball.glb`,
  knee: `${SOIL_DRYNESS_MODELS_DIR}/kneeing-soccerball.glb`,
  runLookBack: `${SOIL_DRYNESS_MODELS_DIR}/run-look-back.glb`,
  runningRightTurn: `${SOIL_DRYNESS_MODELS_DIR}/running-right-turn.glb`,
  runBackward: `${SOIL_DRYNESS_MODELS_DIR}/run-backward.glb`,
  runningBackward: `${SOIL_DRYNESS_MODELS_DIR}/running-backward.glb`,
  runningSlide: `${SOIL_DRYNESS_MODELS_DIR}/running-slide.glb`,
  strongGesture: `${SOIL_DRYNESS_MODELS_DIR}/strong-gesture.glb`,
  /** Sideline status board — LMS / CDN via soil-dryness-detection folder. */
  lightPole: `${SOIL_DRYNESS_MODELS_DIR}/light.glb`,
  tvScreen: `${SOIL_DRYNESS_MODELS_DIR}/tv_screen.glb`,
} as const;

/** Prefetch during Assemble / Blocks — stadium + small props + first 2 unique players. */
export const SOIL_DRYNESS_WARMUP_URLS = [
  SOIL_DRYNESS_SCENE_MODELS.stadium,
  SOIL_DRYNESS_SCENE_MODELS.football,
  SOIL_DRYNESS_SCENE_MODELS.wateringCan,
  SOIL_DRYNESS_SCENE_MODELS.walkingMan,
  SOIL_DRYNESS_SCENE_MODELS.goalkeeperDive,
  SOIL_DRYNESS_SCENE_MODELS.dribble,
  SOIL_DRYNESS_SCENE_MODELS.runForward,
] as const;

/** Remaining unique outfield clips — after the arena is visible. */
export const SOIL_DRYNESS_REST_PLAYER_URLS = [
  SOIL_DRYNESS_SCENE_MODELS.kick,
  SOIL_DRYNESS_SCENE_MODELS.knee,
  SOIL_DRYNESS_SCENE_MODELS.runLookBack,
  SOIL_DRYNESS_SCENE_MODELS.runningRightTurn,
  SOIL_DRYNESS_SCENE_MODELS.runBackward,
  SOIL_DRYNESS_SCENE_MODELS.runningSlide,
  SOIL_DRYNESS_SCENE_MODELS.strongGesture,
  SOIL_DRYNESS_SCENE_MODELS.runningBackward,
] as const;
