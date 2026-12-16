/**
 * Earth-Watch mission rules.
 * SAFE is distance greater than SAFE_DISTANCE from the learner's block program.
 * Points: each avoided debris object is worth 100. Impacts score 0.
 */

export const POINTS_PER_AVOID = 100;

/** Only avoided debris scores. Detection, speed, and stabilising add nothing. Impacts add 0. */
export function missionScore(avoided: number) {
  return avoided * POINTS_PER_AVOID;
}
export const HEALTH_MAX = 100;
export const HEALTH_HIT = 25;
/** Satellite flies 30 cm from Earth's surface — 10 cm outside the 20 cm safe distance. */
export const SATELLITE_DISTANCE_CM = 30;
/** Longest axis of the globe is twice this. */
export const EARTH_VISUAL_RADIUS = 1.5;
export const CM_TO_WORLD = 0.036;
export const ORBIT_RADIUS = EARTH_VISUAL_RADIUS + SATELLITE_DISTANCE_CM * CM_TO_WORLD;
/** Radians per second at 1×. A full circle takes a little over two minutes. */
export const ORBIT_SPEED = 0.048;
export const ORBIT_SPEED_MAX = ORBIT_SPEED * 4;
/** Debris stays near one place and only creeps along the path. */
export const DEBRIS_WALK = 0.01;
/** One thruster click, in world units. About 6 cm, so several taps ease the satellite clear. */
export const THRUST_STEP = 0.2;
const THRUST_LIMIT = 0.95;

export function clearDistanceCm(dangerCm: number) {
  return dangerCm + 60;
}

export type DebrisKind = 'rocket' | 'panel' | 'inactive' | 'rock' | 'asteroid';

/** The three debris models: capsule, rock, and asteroid. */
export const DEBRIS_CYCLE: DebrisKind[] = ['rocket', 'rock', 'asteroid'];

export const DEBRIS_LABEL: Record<DebrisKind, string> = {
  rocket: 'Rocket fragment',
  panel: 'Broken solar panel',
  inactive: 'Inactive satellite',
  rock: 'Small metal part',
  asteroid: 'Rocky debris',
};

/**
 * How far the nozzle sits ahead of the satellite centre, in world units.
 * The dish is the leading edge of satellite.glb once it is scaled to length 1.15.
 */
export const NOZZLE_OFFSET = 0.24;

/** Half the debris model's longest axis, so distance 0 means the nozzle is touching it. */
export const DEBRIS_RADIUS: Record<DebrisKind, number> = {
  rocket: 0.2,
  panel: 0.26,
  inactive: 0.14,
  rock: 0.14,
  asteroid: 0.16,
};

export type Phase =
  | 'idle'
  | 'test-clear'
  | 'test-nearby'
  | 'mission-wait'
  | 'encounter'
  | 'avoided'
  | 'impact'
  | 'results';

export type ViewMode = 'satellite' | 'detection' | 'orbit';

export interface DebrisPiece {
  id: number;
  kind: DebrisKind;
  angle: number;
  /** This object has already been scored as a successful avoidance. */
  avoided: boolean;
  /** The sensor has already warned about this object, so it counts once as detected. */
  warned: boolean;
}

export interface SimState {
  phase: Phase;
  testedClear: boolean;
  /** Nearby debris was passed without a collision. */
  debrisPassed: boolean;
  /** One full circle flown with no debris after both tests. */
  clearLap: number;
  clearLapDone: boolean;
  testedNearby: boolean;
  programReady: boolean;
  /** SAFE_DISTANCE from the placed block program, in centimetres. */
  dangerCm: number;
  orbit: number;
  /** Radians per second. Slower and Faster change this. */
  orbitSpeed: number;
  offsetUp: number;
  offsetSide: number;
  visualUp: number;
  visualSide: number;
  stabilising: boolean;
  /** Debris is inside the safe distance, so the move buttons are available. */
  held: boolean;
  holdLeft: number;
  debrisKind: DebrisKind | null;
  debrisIndex: number;
  debrisT: number;
  /** World angle of the nearest debris. It does not follow the satellite's orbit. */
  debrisAngle: number;
  /** Every debris object still on the path. A new test click adds one and leaves the rest. */
  debrisPieces: DebrisPiece[];
  nextDebrisId: number;
  entryIndex: number;
  distanceCm: number;
  alert: boolean;
  /** Why the satellite broke. Debris hits burst the rock too. Earth hits break only the satellite. */
  impactCause: 'debris' | 'earth' | null;
  health: number;
  avoided: number;
  impacts: number;
  detected: number;
  score: number;
  collecting: boolean;
  envTemp: number;
  envVeg: number;
  envFire: number;
  flash: number;
  waitLeft: number;
  message: string;
}

const MISSION_PHASES: Phase[] = ['mission-wait', 'encounter', 'avoided', 'impact'];

export function createState(): SimState {
  return {
    phase: 'idle',
    testedClear: false,
    debrisPassed: false,
    clearLap: 0,
    clearLapDone: false,
    testedNearby: false,
    programReady: false,
    dangerCm: 20,
    orbit: 0.4,
    orbitSpeed: ORBIT_SPEED,
    offsetUp: 0,
    offsetSide: 0,
    visualUp: 0,
    visualSide: 0,
    stabilising: false,
    held: false,
    holdLeft: 0,
    debrisKind: null,
    debrisIndex: 0,
    debrisT: 0,
    debrisAngle: 1.2,
    debrisPieces: [],
    nextDebrisId: 1,
    entryIndex: 0,
    distanceCm: 80,
    alert: false,
    impactCause: null,
    health: HEALTH_MAX,
    avoided: 0,
    impacts: 0,
    detected: 0,
    score: 0,
    collecting: false,
    envTemp: 21,
    envVeg: 64,
    envFire: 11,
    flash: 0,
    waitLeft: 0,
    message: 'Test a clear orbit, then test nearby debris, before the Earth-Watch mission.',
  };
}

export function isMissionPhase(phase: Phase) {
  return MISSION_PHASES.includes(phase);
}

/** The satellite circles Earth as soon as the simulation opens, and keeps circling after that. */
export function satelliteIsOrbiting(phase: Phase) {
  return (
    phase === 'idle' ||
    phase === 'test-clear' ||
    phase === 'test-nearby' ||
    phase === 'mission-wait' ||
    phase === 'encounter' ||
    phase === 'avoided' ||
    phase === 'impact' ||
    phase === 'results'
  );
}

/** World position of the satellite nozzle, the first edge along the direction of flight. */
export function nozzlePosition(orbit: number, visualUp: number, visualSide: number) {
  const sat = satellitePosition(orbit, visualUp, visualSide);
  return {
    x: sat.x - Math.sin(orbit) * NOZZLE_OFFSET,
    y: sat.y,
    z: sat.z + Math.cos(orbit) * NOZZLE_OFFSET,
  };
}

/** Centimetres from the nozzle to the debris surface. Zero means the nozzle is touching it. */
export function measureDistance(
  orbit: number,
  visualUp: number,
  visualSide: number,
  debrisAngle: number,
  debrisKind: DebrisKind | null,
) {
  const nose = nozzlePosition(orbit, visualUp, visualSide);
  const debris = debrisPosition(debrisAngle);
  const centreGap = Math.hypot(nose.x - debris.x, nose.y - debris.y, nose.z - debris.z);
  const surfaceGap = centreGap - (debrisKind ? DEBRIS_RADIUS[debrisKind] : 0);
  return Math.max(0, Math.round(surfaceGap / CM_TO_WORLD));
}

function leadAngle(state: SimState) {
  return (clearDistanceCm(state.dangerCm) * CM_TO_WORLD) / ORBIT_RADIUS;
}

function placeDebrisAhead(state: SimState) {
  const angle = state.orbit + leadAngle(state);
  state.debrisAngle = angle;
  const piece = state.debrisPieces.find((item) => item.kind === state.debrisKind) ?? state.debrisPieces[0];
  if (piece) piece.angle = angle;
  else if (state.debrisKind) {
    state.debrisPieces = [{ id: state.nextDebrisId, kind: state.debrisKind, angle, avoided: false, warned: false }];
    state.nextDebrisId += 1;
  }
}

function clearDebris(state: SimState) {
  state.debrisPieces = [];
  state.debrisKind = null;
  state.debrisT = 0;
}

function focusNearestDebris(state: SimState) {
  if (state.debrisPieces.length === 0) {
    state.debrisKind = null;
    return;
  }
  let best = state.debrisPieces[0]!;
  let bestDist = Number.POSITIVE_INFINITY;
  for (const piece of state.debrisPieces) {
    const dist = measureDistance(state.orbit, state.visualUp, state.visualSide, piece.angle, piece.kind);
    if (dist < bestDist) {
      best = piece;
      bestDist = dist;
    }
  }
  state.debrisKind = best.kind;
  state.debrisAngle = best.angle;
  state.distanceCm = bestDist;
}

function walkDebris(state: SimState, step: number) {
  if (state.debrisPieces.length === 0) return;
  if (state.phase === 'idle' || state.phase === 'mission-wait' || state.phase === 'test-clear' || state.phase === 'results') return;
  for (const piece of state.debrisPieces) piece.angle += step * DEBRIS_WALK;
}

function damp(current: number, target: number, dt: number, rate: number) {
  return current + (target - current) * Math.min(1, dt * rate);
}

function refreshDevices(state: SimState) {
  const tracking = state.phase === 'test-nearby' || state.phase === 'encounter' || state.phase === 'avoided' || state.phase === 'impact';
  if (!tracking || state.debrisPieces.length === 0) {
    state.alert = false;
    if (state.phase === 'test-clear' || state.phase === 'mission-wait' || state.phase === 'idle') {
      state.distanceCm = clearDistanceCm(state.dangerCm);
    }
    return;
  }
  focusNearestDebris(state);
  const inside = state.distanceCm <= state.dangerCm;
  state.alert = state.programReady && inside && state.phase !== 'avoided';
}

function driftEnvironment(state: SimState, dt: number) {
  if (!state.collecting) return;
  state.envTemp = 21 + Math.sin(state.orbit * 2.4) * 3.5;
  state.envVeg = 64 + Math.sin(state.orbit * 1.6 + 1) * 7;
  state.envFire = 12 + Math.cos(state.orbit * 1.9) * 5;
  void dt;
}

function spawnDebris(state: SimState) {
  const kind = DEBRIS_CYCLE[Math.floor(Math.random() * DEBRIS_CYCLE.length)]!;
  state.debrisIndex += 1;
  state.debrisT = 0;
  state.held = false;
  state.holdLeft = 0;
  const angle = state.orbit + leadAngle(state) * (0.85 + Math.random() * 0.45);
  state.debrisPieces = [{ id: state.nextDebrisId, kind, angle, avoided: false, warned: false }];
  state.nextDebrisId += 1;
  state.debrisKind = kind;
  state.debrisAngle = angle;
  state.entryIndex = Math.floor(Math.random() * 4);
  state.phase = 'encounter';
  state.message = `${DEBRIS_LABEL[kind]} has entered the orbital path. The sensor will detect it when it comes inside the safe distance.`;
}

/** Positive while this debris is still ahead of the satellite. Negative once the satellite has passed it. */
function pieceLead(angle: number, orbit: number) {
  const lead = angle - orbit;
  return Math.atan2(Math.sin(lead), Math.cos(lead));
}

/** Count one detection the moment the sensor warns, including a warning that is followed by an impact. */
function noteDetection(state: SimState) {
  if (!state.programReady) return;
  for (const piece of state.debrisPieces) {
    if (piece.warned) continue;
    const dist = measureDistance(state.orbit, state.visualUp, state.visualSide, piece.angle, piece.kind);
    if (dist > state.dangerCm) continue;
    piece.warned = true;
    state.detected += 1;
  }
}

/** Award 100 points for each debris object the satellite has passed without a collision. */
function awardPasses(state: SimState) {
  let gained = 0;
  for (const piece of state.debrisPieces) {
    if (piece.avoided) continue;
    const dist = measureDistance(state.orbit, state.visualUp, state.visualSide, piece.angle, piece.kind);
    const behind = pieceLead(piece.angle, state.orbit) < -0.12;
    if (behind && dist > state.dangerCm) {
      piece.avoided = true;
      gained += 1;
    }
  }
  if (gained === 0) return false;
  state.avoided += gained;
  state.score = missionScore(state.avoided);
  state.alert = false;
  state.held = false;
  state.message = `Debris successfully avoided. +${gained * POINTS_PER_AVOID} points. Total Mission Score = ${state.avoided} × ${POINTS_PER_AVOID} = ${state.score}.`;
  return true;
}

function finishPass(state: SimState) {
  if (state.phase !== 'encounter') return;
  state.held = false;
  state.holdLeft = 0;
  state.phase = 'mission-wait';
  clearDebris(state);
  state.waitLeft = 3 + Math.random() * 8;
  state.distanceCm = clearDistanceCm(state.dangerCm);
  state.message = `Debris successfully avoided. Total Mission Score = ${state.avoided} × ${POINTS_PER_AVOID} = ${state.score}. The next debris is approaching.`;
}

function collideDebris(state: SimState) {
  if (state.phase === 'impact') return;
  noteDetection(state);
  state.phase = 'impact';
  state.impactCause = 'debris';
  state.impacts += 1;
  state.health = Math.max(0, state.health - HEALTH_HIT);
  state.collecting = false;
  state.flash = 0.55;
  state.alert = state.programReady;
  state.score = missionScore(state.avoided);
  state.message = state.programReady
    ? `Impact. The sensor warned you before the collision. Health is ${state.health}%. Environmental data collection is paused. This impact awards 0 points. Total Mission Score = ${state.avoided} × ${POINTS_PER_AVOID} = ${state.score}. Retry Current Encounter is available.`
    : `Impact. Health is ${state.health}%. Environmental data collection is paused. This impact awards 0 points. Total Mission Score = ${state.avoided} × ${POINTS_PER_AVOID} = ${state.score}.`;
}

export function tickSim(state: SimState, dt: number) {
  const step = Math.min(dt, 0.05);
  if (state.flash > 0) state.flash = Math.max(0, state.flash - step);

  if (satelliteIsOrbiting(state.phase)) state.orbit = (state.orbit + step * state.orbitSpeed) % (Math.PI * 2);
  walkDebris(state, step);
  tickClearLap(state, step);

  const dodgeRate = state.stabilising ? 0.85 : 1.25;
  state.visualUp = damp(state.visualUp, state.offsetUp, step, dodgeRate);
  state.visualSide = damp(state.visualSide, state.offsetSide, step, dodgeRate);
  crashIntoEarth(state);

  if (state.phase === 'test-nearby') {
    refreshDevices(state);
    noteDetection(state);
    if (state.distanceCm <= 0) {
      collideDebris(state);
    } else if (state.distanceCm <= state.dangerCm) {
      state.held = true;
      if (state.programReady) {
        state.alert = true;
        state.message = 'Debris detected. Move up, down, left, or right until the satellite is outside the safe distance.';
      } else {
        state.message = 'Debris is inside the danger distance. The satellite keeps orbiting. Finish the block program so the OLED, LED, and buzzer can warn you.';
      }
    } else if (awardPasses(state)) {
      state.debrisPassed = true;
      state.testedNearby = true;
      state.message = `1 debris passed. Total Mission Score = ${state.avoided} × ${POINTS_PER_AVOID} = ${state.score}. Start Earth-Watch Mission is on.`;
    } else if (state.held && Math.hypot(state.visualUp, state.visualSide) >= 0.72) {
      state.message = 'Satellite moved clear. Distance is outside the safe range.';
    }
  } else if (state.phase === 'mission-wait') {
    state.waitLeft -= step;
    state.distanceCm = clearDistanceCm(state.dangerCm);
    state.alert = false;
    driftEnvironment(state, step);
    if (state.waitLeft <= 0) spawnDebris(state);
  } else if (state.phase === 'encounter') {
    refreshDevices(state);
    noteDetection(state);
    driftEnvironment(state, step);
    const shifted = Math.hypot(state.visualUp, state.visualSide);
    if (state.distanceCm <= 0) {
      collideDebris(state);
    } else if (awardPasses(state) && state.debrisPieces.every((piece) => piece.avoided)) {
      finishPass(state);
    } else if (!state.held && state.distanceCm <= state.dangerCm) {
      state.held = true;
      state.holdLeft = 14;
      state.message = 'Debris detected. The satellite keeps moving. Move up, down, left, or right until you are outside the safe distance.';
    } else if (state.held && shifted >= 0.72 && state.distanceCm > state.dangerCm) {
      state.message = 'Path is clear. This debris will pass, then the next one appears on its own.';
    } else if (state.held && !state.stabilising) {
      state.message = 'Debris is almost still. Move the satellite until the distance is outside the safe range.';
    }
  } else if (state.phase === 'avoided') {
    refreshDevices(state);
    state.alert = false;
    driftEnvironment(state, step);
  } else if (state.phase === 'test-clear') {
    state.distanceCm = clearDistanceCm(state.dangerCm);
    state.alert = false;
  } else if (state.phase === 'impact') {
    refreshDevices(state);
  }

  if (state.phase === 'mission-wait' || state.phase === 'test-clear' || state.phase === 'idle') {
    state.alert = false;
  }
  if (state.phase === 'idle') state.distanceCm = clearDistanceCm(state.dangerCm);
  state.score = missionScore(state.avoided);

  if (state.stabilising && state.phase !== 'impact' && state.phase !== 'results') {
    const settled = Math.abs(state.visualUp) < 0.03 && Math.abs(state.visualSide) < 0.03;
    if (settled) {
      state.stabilising = false;
      state.offsetUp = 0;
      state.offsetSide = 0;
      state.visualUp = 0;
      state.visualSide = 0;
      if (state.phase === 'avoided') {
        state.held = false;
        state.holdLeft = 0;
        state.phase = 'mission-wait';
        clearDebris(state);
        state.waitLeft = 6 + Math.random() * 3;
        state.distanceCm = clearDistanceCm(state.dangerCm);
        state.message = 'Satellite is back on its original orbit. Environmental data collection continues.';
      } else {
        state.message = 'Satellite is back on its original orbit.';
      }
    }
  }
}

/** Counts how far the satellite has travelled around Earth during a debris-free circle. */
function tickClearLap(state: SimState, step: number) {
  if (state.clearLapDone || state.phase !== 'test-clear' || state.debrisPieces.length > 0) return;
  state.clearLap += step * state.orbitSpeed;
  if (state.clearLap >= Math.PI * 2) {
    state.clearLap = Math.PI * 2;
    state.clearLapDone = true;
    state.testedClear = true;
    state.distanceCm = clearDistanceCm(state.dangerCm);
    state.message = 'Clear orbit complete. The satellite finished one full circle around Earth with no debris. Click Test Nearby Debris and pass 1 debris.';
    return;
  }
  const percent = Math.min(99, Math.round((state.clearLap / (Math.PI * 2)) * 100));
  state.message = `Clear orbit ${percent}% around Earth. Keep going with no debris.`;
}

export function testClearOrbit(state: SimState) {
  if (isMissionPhase(state.phase) || state.clearLapDone) return;
  state.phase = 'test-clear';
  clearDebris(state);
  state.held = false;
  state.holdLeft = 0;
  state.offsetUp = 0;
  state.offsetSide = 0;
  state.distanceCm = clearDistanceCm(state.dangerCm);
  state.alert = false;
  state.testedClear = false;
  state.message = 'Clear orbit started. The round is measured as the satellite travels once around Earth. No debris on this circle.';
}

const TEST_DEBRIS: DebrisKind[] = ['rock', 'asteroid', 'rocket'];

export function testNearbyDebris(state: SimState) {
  if (isMissionPhase(state.phase) || state.phase === 'results') return;
  if (state.phase === 'test-clear' && !state.clearLapDone) return;
  const adding = state.phase === 'test-nearby' && state.debrisPieces.length > 0;
  state.phase = 'test-nearby';
  const kind = TEST_DEBRIS[state.debrisPieces.length % TEST_DEBRIS.length]!;
  const step = leadAngle(state);
  let angle = state.orbit + step;
  let guard = 0;
  while (
    guard < 8 &&
    state.debrisPieces.some((piece) => {
      const gap = Math.atan2(Math.sin(piece.angle - angle), Math.cos(piece.angle - angle));
      return Math.abs(gap) < step * 0.65;
    })
  ) {
    angle += step;
    guard += 1;
  }
  state.debrisPieces.push({ id: state.nextDebrisId, kind, angle, avoided: false, warned: false });
  state.nextDebrisId += 1;
  state.debrisKind = kind;
  state.debrisAngle = angle;
  state.debrisT = 0;
  state.held = false;
  state.holdLeft = 0;
  state.entryIndex = 0;
  state.alert = false;
  if (!adding) {
    state.offsetUp = 0;
    state.offsetSide = 0;
    state.visualUp = 0;
    state.visualSide = 0;
    state.message = 'A debris object is moving toward the sensor.';
  } else {
    state.message = 'Another debris object is on the path. The earlier debris stays where it was.';
  }
}

export function startMission(state: SimState) {
  if (!state.testedClear || !state.debrisPassed) return;
  if (isMissionPhase(state.phase)) return;
  state.phase = 'mission-wait';
  state.collecting = true;
  clearDebris(state);
  state.held = false;
  state.holdLeft = 0;
  state.offsetUp = 0;
  state.offsetSide = 0;
  state.stabilising = false;
  state.waitLeft = 2 + Math.random() * 6;
  state.distanceCm = clearDistanceCm(state.dangerCm);
  state.alert = false;
  state.message = 'Earth-Watch mission started. Debris will appear at random, and the sensor will detect it.';
}

function nudge(current: number, delta: number) {
  return Math.max(-THRUST_LIMIT, Math.min(THRUST_LIMIT, current + delta));
}

export function changeOrbitSpeed(state: SimState, direction: 'slower' | 'faster') {
  const next = state.orbitSpeed + (direction === 'faster' ? ORBIT_SPEED : -ORBIT_SPEED);
  state.orbitSpeed = Math.min(ORBIT_SPEED_MAX, Math.max(ORBIT_SPEED, next));
  const scale = Math.round(state.orbitSpeed / ORBIT_SPEED);
  state.message = `Satellite orbit speed is ${scale}×.`;
}

export function moveSatellite(state: SimState, axis: 'up' | 'down' | 'left' | 'right') {
  state.stabilising = false;
  if (axis === 'up') state.offsetUp = nudge(state.offsetUp, THRUST_STEP);
  if (axis === 'down') state.offsetUp = nudge(state.offsetUp, -THRUST_STEP);
  if (axis === 'left') state.offsetSide = nudge(state.offsetSide, -THRUST_STEP);
  if (axis === 'right') state.offsetSide = nudge(state.offsetSide, THRUST_STEP);
}

export function stabiliseSatellite(state: SimState) {
  const offPath = Math.hypot(state.offsetUp, state.offsetSide) > 0.04;
  if (!offPath || state.phase === 'impact' || state.phase === 'results') return;
  state.stabilising = true;
  state.offsetUp = 0;
  state.offsetSide = 0;
  state.message = 'Thrusters are returning the satellite to its original orbit.';
}

export function endMission(state: SimState) {
  if (state.phase === 'results') return;
  if (!isMissionPhase(state.phase) && state.avoided < 1) return;
  state.phase = 'results';
  state.collecting = false;
  state.alert = false;
  clearDebris(state);
  state.held = false;
  state.holdLeft = 0;
  state.stabilising = false;
  state.flash = 0;
  state.score = missionScore(state.avoided);
  state.message = 'Earth-Watch Mission Completed';
}

export function retryEncounter(state: SimState) {
  if (state.phase !== 'impact' && state.avoided < 1) return;
  if (!state.debrisKind && state.debrisPieces.length === 0) {
    const kind = DEBRIS_CYCLE[state.debrisIndex % DEBRIS_CYCLE.length]!;
    const angle = state.orbit + leadAngle(state);
    state.debrisPieces = [{ id: state.nextDebrisId, kind, angle, avoided: false, warned: false }];
    state.nextDebrisId += 1;
    state.debrisKind = kind;
    state.debrisAngle = angle;
  }
  for (const piece of state.debrisPieces) piece.avoided = false;
  state.phase = state.phase === 'test-nearby' ? 'test-nearby' : 'encounter';
  state.impactCause = null;
  state.debrisT = 0;
  placeDebrisAhead(state);
  state.held = false;
  state.holdLeft = 0;
  state.offsetUp = 0;
  state.offsetSide = 0;
  state.visualUp = 0;
  state.visualSide = 0;
  state.collecting = true;
  state.flash = 0;
  state.alert = false;
  state.message = 'Encounter restarted. Move the satellite before the debris arrives.';
}

export function startNewMission(state: SimState) {
  if (state.phase !== 'results' && state.avoided < 1) return;
  state.health = HEALTH_MAX;
  state.avoided = 0;
  state.impacts = 0;
  state.detected = 0;
  state.score = missionScore(0);
  state.impactCause = null;
  state.debrisIndex = 0;
  clearDebris(state);
  state.held = false;
  state.holdLeft = 0;
  state.offsetUp = 0;
  state.offsetSide = 0;
  state.visualUp = 0;
  state.visualSide = 0;
  state.stabilising = false;
  state.collecting = true;
  state.phase = 'mission-wait';
  state.waitLeft = 5;
  state.distanceCm = clearDistanceCm(state.dangerCm);
  state.alert = false;
  state.message = 'New monitoring mission started. Previous records are cleared.';
}

/** Centimetres from Earth's surface. Left increases this. Right decreases it. */
export function altitudeCm(visualSide: number) {
  const radius = ORBIT_RADIUS - visualSide;
  return (radius - EARTH_VISUAL_RADIUS) / CM_TO_WORLD;
}

function crashIntoEarth(state: SimState) {
  if (state.phase === 'impact' || state.phase === 'results' || state.phase === 'idle') return;
  if (altitudeCm(state.visualSide) > state.dangerCm) return;
  state.phase = 'impact';
  state.impactCause = 'earth';
  state.impacts += 1;
  state.health = Math.max(0, state.health - HEALTH_HIT);
  state.collecting = false;
  state.flash = 0.55;
  state.alert = false;
  state.stabilising = false;
  state.score = missionScore(state.avoided);
  state.message = `Too close to Earth. Inside the ${state.dangerCm} cm safe distance the satellite is hit. Health is ${state.health}%. Environmental data collection is paused. This impact awards 0 points. Total Mission Score = ${state.avoided} × ${POINTS_PER_AVOID} = ${state.score}.`;
}

export function satellitePosition(orbit: number, visualUp: number, visualSide: number) {
  const radius = ORBIT_RADIUS - visualSide;
  return {
    x: Math.cos(orbit) * radius,
    y: visualUp,
    z: Math.sin(orbit) * radius,
    yaw: -orbit,
  };
}

export function debrisPosition(angle: number) {
  return {
    x: Math.cos(angle) * ORBIT_RADIUS,
    y: 0,
    z: Math.sin(angle) * ORBIT_RADIUS,
    yaw: Math.PI - angle,
  };
}
