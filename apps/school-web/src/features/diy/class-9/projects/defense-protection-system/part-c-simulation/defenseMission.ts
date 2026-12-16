/**
 * Authoritative Defence Protection mission rules.
 * Score, counters, and transitions live here so the 3D view cannot disagree with them.
 */

export type SectionId = 'S1' | 'S2' | 'S3' | 'S4';
export type Cause = 'branch' | 'animal' | 'intruder';
export type ActionId = 'branch' | 'animal' | 'secure' | 'repair';
export type SectionVisual = 'unprotected' | 'calibrating' | 'secure' | 'interrupted' | 'breached';
export type Phase =
  | 'BRIEFING'
  | 'PROTECTION_OFF'
  | 'CALIBRATING'
  | 'MONITORING'
  | 'ALERT_ACTIVE'
  | 'PATROL_DISPATCHED'
  | 'INVESTIGATING'
  | 'RESOLVING'
  | 'BREACH'
  | 'MISSION_COMPLETE';

export type MissionStats = {
  detected: number;
  resolved: number;
  responses: number;
  breaches: number;
  prevented: number;
  disruptions: number;
  incorrect: number;
  /** Shown apart from scored disruptions so the demonstration cannot change the score. */
  demoDisruptions: number;
};

export type Mission = {
  phase: Phase;
  protection: boolean;
  scoredStarted: boolean;
  demoPlaying: boolean;
  awaitingContinue: boolean;
  sections: Record<SectionId, SectionVisual>;
  activeId: SectionId | null;
  cause: Cause | null;
  revealed: boolean;
  secondsLeft: number;
  contained: boolean;
  wrongActions: ActionId[];
  stats: MissionStats;
  banner: string;
  oled1: string;
  oled2: string;
  edibot: string;
};

export const SECTION_IDS: SectionId[] = ['S1', 'S2', 'S3', 'S4'];
export const CAUSES: Cause[] = ['branch', 'animal', 'intruder'];
export const ALERT_SECONDS = 10;

const EMPTY_STATS: MissionStats = {
  detected: 0,
  resolved: 0,
  responses: 0,
  breaches: 0,
  prevented: 0,
  disruptions: 0,
  incorrect: 0,
  demoDisruptions: 0,
};

export function missionScore(stats: MissionStats) {
  return stats.resolved * 100 - stats.incorrect * 30;
}

function sections(fill: SectionVisual): Record<SectionId, SectionVisual> {
  return { S1: fill, S2: fill, S3: fill, S4: fill };
}

export function createMission(): Mission {
  return {
    phase: 'BRIEFING',
    protection: false,
    scoredStarted: false,
    demoPlaying: false,
    awaitingContinue: false,
    sections: sections('unprotected'),
    activeId: null,
    cause: null,
    revealed: false,
    secondsLeft: ALERT_SECONDS,
    contained: false,
    wrongActions: [],
    stats: { ...EMPTY_STATS },
    banner: 'The Silent Perimeter Breach. Start the mission when you are ready.',
    oled1: 'Standby',
    oled2: 'Protection off',
    edibot: 'A remote defence station is waiting. Start the security watch when you are ready.',
  };
}

export function startMission(mission: Mission): Mission {
  if (mission.phase !== 'BRIEFING') return mission;
  return {
    ...mission,
    phase: 'PROTECTION_OFF',
    banner: 'Choose Laser Protection OFF to see an unnoticed breach, or ON to start the scored watch.',
    edibot: 'Protection is off. Turn the lasers on to calibrate all four sectors, or run the demonstration first.',
  };
}

export function beginDemo(mission: Mission): Mission | null {
  if (mission.phase !== 'PROTECTION_OFF' || mission.demoPlaying || mission.scoredStarted) return null;
  return {
    ...mission,
    phase: 'PROTECTION_OFF',
    protection: false,
    demoPlaying: true,
    awaitingContinue: false,
    sections: { ...sections('unprotected'), S2: 'breached' },
    activeId: 'S2',
    cause: 'intruder',
    revealed: false,
    contained: false,
    wrongActions: [],
    banner: 'Demonstration Mode. A fence section is damaged. No alert is sent.',
    oled1: 'Protection OFF',
    oled2: 'No alert sent',
    edibot: 'Demonstration Mode. The lasers are off, so this entry will not raise an alarm.',
  };
}

export function finishDemo(mission: Mission): Mission {
  if (!mission.demoPlaying) return mission;
  return {
    ...mission,
    demoPlaying: false,
    revealed: true,
    stats: { ...mission.stats, demoDisruptions: mission.stats.demoDisruptions + 1 },
    banner: 'Security Breach Unnoticed — Communication Monitoring Disrupted.',
    oled1: 'SECURITY BREACH',
    oled2: 'Cable disconnected',
    edibot: 'Demonstration complete. No score was awarded. Activate laser protection to begin the scored watch.',
  };
}

export function beginCalibration(mission: Mission): Mission | null {
  if (mission.phase !== 'PROTECTION_OFF' || mission.demoPlaying) return null;
  const stats = mission.scoredStarted ? mission.stats : { ...EMPTY_STATS, demoDisruptions: mission.stats.demoDisruptions };
  return {
    ...mission,
    phase: 'CALIBRATING',
    protection: true,
    scoredStarted: true,
    demoPlaying: false,
    awaitingContinue: false,
    sections: sections('calibrating'),
    activeId: null,
    cause: null,
    revealed: false,
    contained: false,
    wrongActions: [],
    secondsLeft: ALERT_SECONDS,
    stats,
    banner: 'Laser beams are on. Calibrating every fence section.',
    oled1: 'CALIBRATING',
    oled2: 'Aim beams at each LDR',
    edibot: 'Security watch initiated. All four sectors are being calibrated.',
  };
}

export function finishCalibration(mission: Mission): Mission {
  if (mission.phase !== 'CALIBRATING') return mission;
  return {
    ...mission,
    phase: 'MONITORING',
    sections: sections('secure'),
    banner: 'All fence sections are secure. Use a response button to send a branch, the dog, or a person across a beam.',
    oled1: 'Beam Intact — Monitoring',
    oled2: 'All sections secure',
    edibot: 'Calibration complete. Choose Remove Fallen Branch, Clear Animal Safely, or Secure the Area.',
  };
}

export function armEvent(mission: Mission, section: SectionId, cause: Cause): Mission | null {
  if (mission.phase !== 'MONITORING') return null;
  if (mission.sections[section] !== 'secure') return null;
  return {
    ...mission,
    phase: 'ALERT_ACTIVE',
    activeId: section,
    cause,
    revealed: false,
    contained: false,
    wrongActions: [],
    awaitingContinue: false,
    secondsLeft: ALERT_SECONDS,
    sections: { ...mission.sections, [section]: 'interrupted' },
    stats: { ...mission.stats, detected: mission.stats.detected + 1 },
    banner: `${section} — BEAM INTERRUPTED. Dispatch the patrol within 10 seconds. The cause stays hidden until they arrive.`,
    oled1: 'BEAM INTERRUPTED — ALARM ACTIVE',
    oled2: `${section} needs a patrol`,
    edibot: `Beam interruption detected in Sector ${section}. Dispatch patrol before the deadline.`,
  };
}

/** One countdown step. Reaching zero opens a breach exactly once. */
export function tickAlert(mission: Mission): Mission {
  if (mission.phase !== 'ALERT_ACTIVE') return mission;
  if (mission.secondsLeft > 1) return { ...mission, secondsLeft: mission.secondsLeft - 1 };
  return openBreach({ ...mission, secondsLeft: 0 });
}

function openBreach(mission: Mission): Mission {
  if (mission.phase === 'BREACH' || mission.phase === 'MISSION_COMPLETE') return mission;
  const activeId = mission.activeId;
  return {
    ...mission,
    phase: 'BREACH',
    revealed: true,
    awaitingContinue: false,
    sections: activeId ? { ...mission.sections, [activeId]: 'breached' } : mission.sections,
    stats: {
      ...mission.stats,
      breaches: mission.stats.breaches + 1,
      disruptions: mission.stats.disruptions + 1,
    },
    banner: 'SECURITY BREACHED. Unauthorised entry detected. Communication monitoring disrupted.',
    oled1: 'SECURITY BREACHED',
    oled2: 'Cable disconnected',
    edibot: 'Security breach confirmed. Communication equipment has been disrupted.',
  };
}

export function markBreachContinueReady(mission: Mission): Mission {
  if (mission.phase !== 'BREACH') return mission;
  return { ...mission, awaitingContinue: true };
}

export function dispatchPatrol(mission: Mission): Mission | null {
  if (mission.phase !== 'ALERT_ACTIVE' || !mission.activeId || mission.secondsLeft <= 0) return null;
  return {
    ...mission,
    phase: 'PATROL_DISPATCHED',
    stats: { ...mission.stats, responses: mission.stats.responses + 1 },
    banner: `Patrol is on the road to ${mission.activeId}.`,
    edibot: `Patrol dispatched to Sector ${mission.activeId}. The cause stays hidden until they arrive.`,
  };
}

export function patrolArrived(mission: Mission): Mission {
  if (mission.phase !== 'PATROL_DISPATCHED' || !mission.activeId || !mission.cause) return mission;
  const label =
    mission.cause === 'branch'
      ? 'A fallen branch is across the beam.'
      : mission.cause === 'animal'
        ? 'An animal is disturbing the fence.'
        : 'An unauthorised person is at the damaged fence.';
  return {
    ...mission,
    phase: 'INVESTIGATING',
    revealed: true,
    banner: `${mission.activeId}: ${label} Choose the response that restores this section.`,
    edibot: 'The patrol has arrived. Identify the cause and select the appropriate corrective action.',
  };
}

function isCorrect(mission: Mission, action: ActionId) {
  if (mission.cause === 'branch') return action === 'branch';
  if (mission.cause === 'animal') return action === 'animal';
  if (mission.cause === 'intruder') return mission.contained ? action === 'repair' : action === 'secure';
  return false;
}

export function chooseAction(mission: Mission, action: ActionId): Mission | null {
  if (mission.phase !== 'INVESTIGATING' || !mission.activeId || !mission.cause || mission.awaitingContinue) return null;
  if (!isCorrect(mission, action)) {
    if (mission.wrongActions.includes(action)) return mission;
    return {
      ...mission,
      wrongActions: [...mission.wrongActions, action],
      stats: { ...mission.stats, incorrect: mission.stats.incorrect + 1 },
      banner: 'That response does not fix this alert. The event is still active.',
      edibot: 'This action does not address the detected cause. Review the patrol findings.',
    };
  }
  if (mission.cause === 'intruder' && action === 'secure') {
    return {
      ...mission,
      contained: true,
      stats: { ...mission.stats, prevented: mission.stats.prevented + 1 },
      banner: `${mission.activeId}: the person is stopped. Repair and realign the fence to restore the beam.`,
      oled1: 'BEAM INTERRUPTED — ALARM ACTIVE',
      oled2: 'Area secured — repair next',
      edibot: 'The intruder is contained and cannot reach the communication room. Repair and realign the fence.',
    };
  }
  return {
    ...mission,
    phase: 'RESOLVING',
    awaitingContinue: true,
    contained: mission.cause === 'intruder' ? true : mission.contained,
    sections: { ...mission.sections, [mission.activeId]: 'secure' },
    stats: { ...mission.stats, resolved: mission.stats.resolved + 1 },
    banner: `${mission.activeId} is secure again. The beam is back on the LDR.`,
    oled1: 'Beam Intact — Monitoring',
    oled2: `${mission.activeId} restored`,
    edibot: `Threat resolved. Beam restored. Sector ${mission.activeId} is secure.`,
  };
}

export function continueWatch(mission: Mission): Mission | null {
  if (!mission.awaitingContinue) return null;
  if (mission.phase !== 'RESOLVING' && mission.phase !== 'BREACH') return null;
  return {
    ...mission,
    phase: 'MONITORING',
    awaitingContinue: false,
    activeId: null,
    cause: null,
    revealed: false,
    contained: false,
    wrongActions: [],
    secondsLeft: ALERT_SECONDS,
    sections: sections('secure'),
    protection: true,
    banner: 'Security watch resumed. Send another branch, dog, or person when you are ready.',
    oled1: 'Beam Intact — Monitoring',
    oled2: 'All sections secure',
    edibot: 'Watch resumed. All four sectors are secure. A new interruption may occur.',
  };
}

const CRITICAL: Phase[] = ['CALIBRATING', 'PATROL_DISPATCHED'];

export function canEndShift(mission: Mission) {
  return mission.phase !== 'BRIEFING' && mission.phase !== 'MISSION_COMPLETE' && !mission.demoPlaying && !CRITICAL.includes(mission.phase);
}

export function endShift(mission: Mission): Mission | null {
  if (!canEndShift(mission)) return null;
  return {
    ...mission,
    phase: 'MISSION_COMPLETE',
    demoPlaying: false,
    banner: 'Security shift complete. Scoring is frozen.',
    edibot: 'Shift complete. Review the mission score and statistics.',
  };
}

export function canDispatch(mission: Mission) {
  return mission.phase === 'ALERT_ACTIVE' && mission.secondsLeft > 0;
}

export function canChoose(mission: Mission) {
  return mission.phase === 'INVESTIGATING' && !mission.awaitingContinue;
}

export function canContinue(mission: Mission) {
  return mission.awaitingContinue && (mission.phase === 'RESOLVING' || mission.phase === 'BREACH');
}

export function sectionLabel(state: SectionVisual) {
  if (state === 'secure') return 'SECURE';
  if (state === 'interrupted') return 'BEAM INTERRUPTED';
  if (state === 'breached') return 'SECURITY BREACHED';
  if (state === 'calibrating') return 'CALIBRATING';
  return 'UNPROTECTED';
}

const scriptedEvents: { section: SectionId; cause: Cause }[] = [];

/** Queue events for a deterministic development run. Normal play leaves this empty. */
export function pushDefenseScript(events: { section: SectionId; cause: Cause }[]) {
  scriptedEvents.splice(0, scriptedEvents.length, ...events);
}

export function takeScriptedEvent() {
  return scriptedEvents.shift() ?? null;
}
