/** Public `/models/…` paths for Aircraft Launch Countdown (resolved via LMS files API → CDN). */
export const LAUNCH_MODELS = {
  /** Assembly wiring TM1637 (keep small for Part A) */
  assemblySevenSeg: '/models/common/7 Segment Display.glb',
  /** Animated wall clock beside the shared countdown */
  analogClock: '/models/launch-countdown-aerospace/animated-wall-clock.glb',
  /** Arjun’s Arduino + display trainer kit on the desk */
  arduinoKit: '/models/launch-countdown-aerospace/arduino-display-kit.glb',
  /** Animated robotics / bio-man character (outdoors, away from pad) */
  bioMan: '/models/launch-countdown-aerospace/bio-man.glb',
  /** Animated rocket stom mascot — outside the control room */
  rocketStom: '/models/launch-countdown-aerospace/animation-rocket-stom.glb',
  /** Looping holographic Earth globe — outside the control room */
  earthGlobe: '/models/launch-countdown-aerospace/earth-globe-hologram.glb',
  /** U-2 Dragon Lady display aircraft — outdoor exhibit */
  u2DragonLady: '/models/launch-countdown-aerospace/u2-dragon-lady.glb',
  /** Chandrayaan-3 Vikram lander — outdoor exhibits */
  vikramLander: '/models/launch-countdown-aerospace/vikram-lander.glb',
  /** Sriharikota launch pad model — outdoor exhibits */
  shriharikotaLaunchpad: '/models/launch-countdown-aerospace/shriharikota-launchpad.glb',
  /** NASA alien character — outdoor exhibits */
  nasaAlien: '/models/launch-countdown-aerospace/nasa-alien.glb',
  /** NASA Opportunity rover — outdoor exhibits */
  nasaOpportunityRover: '/models/launch-countdown-aerospace/nasa-opportunity-rover.glb',
  /** Apollo command module — outdoor exhibits */
  apolloCommandModule: '/models/launch-countdown-aerospace/apollo-command-module.glb',
  /** Kickelhahn observation tower — outdoor */
  kickelhahnTower: '/models/launch-countdown-aerospace/kickelhahn-tower.glb',
  /** 400kV transmission tower — outdoor */
  transmissionTower400kv: '/models/launch-countdown-aerospace/transmission-tower-400kv.glb',
  /** Simple antenna tower — outdoor */
  simpleAntennaTower: '/models/launch-countdown-aerospace/simple-antenna-tower.glb',
  /** Spaceship technology room — seated on the park ground */
  spaceshipTechnologyRoom: '/models/launch-countdown-aerospace/spaceship-technology-room.glb',
  /** Business man — control-room launch-window observer */
  businessMan: '/models/launch-countdown-aerospace/business-man.glb',
  /** Man in suit — control-room launch-window observer */
  manInSuit: '/models/launch-countdown-aerospace/man-in-suit.glb',
  /** Half-Life clean-suit scientists — control-room observers */
  halfLifeScientists: '/models/launch-countdown-aerospace/half-life-scientists.glb',
  /** SCP scientist — control-room launch-window observer */
  scpScientist: '/models/launch-countdown-aerospace/scp-scientist.glb',
  /** Black-hole galaxy backdrop for Launch Night sky */
  blackHoleGalaxy: '/models/launch-countdown-aerospace/black-hole-galaxy.glb',
  /** Primary pad rocket on the launch stand */
  rocketShip: '/models/launch-countdown-aerospace/rocket-ship.glb',
  /** Press / telemetry cameraman at the pad */
  cameraman: '/models/launch-countdown-aerospace/large-rocket-cameraman.glb',
  /** Photogrammetry stones — same GLB as smart rainwater harvest */
  rock: '/models/smart-rainwater-conservation/rock_photogrammetry_scan.glb',
  /** Pad stand under the rockets */
  rocketStand: '/models/launch-countdown-aerospace/rocket-stand.glb',
} as const;

export const LAUNCH_MODEL_FOLDER = 'launch-countdown-aerospace';

/** Control room + pad — needed before first paint. */
export const LAUNCH_WARMUP_URLS = [
  LAUNCH_MODELS.analogClock,
  LAUNCH_MODELS.arduinoKit,
  LAUNCH_MODELS.spaceshipTechnologyRoom,
  LAUNCH_MODELS.rocketShip,
  LAUNCH_MODELS.rocketStand,
  LAUNCH_MODELS.blackHoleGalaxy,
] as const;

/** Outdoor exhibits and observers — after the pad is on screen. */
export const LAUNCH_REST_URLS = [
  LAUNCH_MODELS.bioMan,
  LAUNCH_MODELS.rocketStom,
  LAUNCH_MODELS.earthGlobe,
  LAUNCH_MODELS.u2DragonLady,
  LAUNCH_MODELS.vikramLander,
  LAUNCH_MODELS.shriharikotaLaunchpad,
  LAUNCH_MODELS.nasaAlien,
  LAUNCH_MODELS.nasaOpportunityRover,
  LAUNCH_MODELS.apolloCommandModule,
  LAUNCH_MODELS.kickelhahnTower,
  LAUNCH_MODELS.transmissionTower400kv,
  LAUNCH_MODELS.simpleAntennaTower,
  LAUNCH_MODELS.businessMan,
  LAUNCH_MODELS.manInSuit,
  LAUNCH_MODELS.halfLifeScientists,
  LAUNCH_MODELS.scpScientist,
  LAUNCH_MODELS.cameraman,
  LAUNCH_MODELS.rock,
] as const;

export const LAUNCH_PRELOAD_URLS = [...LAUNCH_WARMUP_URLS, ...LAUNCH_REST_URLS] as const;
