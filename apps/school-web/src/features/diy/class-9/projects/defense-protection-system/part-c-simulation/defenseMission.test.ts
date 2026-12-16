import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  armEvent,
  beginCalibration,
  beginDemo,
  chooseAction,
  continueWatch,
  createMission,
  dispatchPatrol,
  endShift,
  finishCalibration,
  finishDemo,
  missionScore,
  patrolArrived,
  startMission,
  tickAlert,
  type MissionStats,
} from './defenseMission.ts';

function watch() {
  const calibrated = finishCalibration(beginCalibration(startMission(createMission()))!);
  assert.equal(calibrated.phase, 'MONITORING');
  assert.equal(calibrated.oled1, 'Beam Intact — Monitoring');
  return calibrated;
}

describe('defence mission score', () => {
  it('matches the published fixture of 470', () => {
    const stats: MissionStats = {
      detected: 6,
      resolved: 5,
      responses: 5,
      breaches: 1,
      prevented: 2,
      disruptions: 1,
      incorrect: 1,
      demoDisruptions: 0,
    };
    assert.equal(missionScore(stats), 470);
  });
});

describe('defence mission flow', () => {
  it('keeps the demonstration out of the scored counters', () => {
    const started = startMission(createMission());
    const demo = beginDemo(started);
    assert.ok(demo);
    const done = finishDemo(demo);
    assert.equal(done.stats.demoDisruptions, 1);
    assert.equal(done.stats.detected, 0);
    assert.equal(done.stats.breaches, 0);
    assert.equal(done.stats.disruptions, 0);
    assert.equal(missionScore(done.stats), 0);
    assert.match(done.banner, /Security Breach Unnoticed/);
  });

  it('calibrates before any alert and then hides the cause', () => {
    const monitoring = watch();
    assert.equal(monitoring.sections.S1, 'secure');
    const alert = armEvent(monitoring, 'S2', 'branch');
    assert.ok(alert);
    assert.equal(alert.phase, 'ALERT_ACTIVE');
    assert.equal(alert.revealed, false);
    assert.equal(alert.secondsLeft, 10);
    assert.equal(alert.stats.detected, 1);
    assert.equal(alert.oled1, 'BEAM INTERRUPTED — ALARM ACTIVE');
    assert.equal(armEvent(alert, 'S3', 'animal'), null);
  });

  it('counts one response on a timely dispatch and reveals the cause on arrival', () => {
    const alert = armEvent(watch(), 'S1', 'branch')!;
    const sent = dispatchPatrol(alert)!;
    assert.equal(sent.stats.responses, 1);
    assert.equal(sent.stats.resolved, 0);
    assert.equal(dispatchPatrol(sent), null);
    const onsite = patrolArrived(sent);
    assert.equal(onsite.revealed, true);
    assert.equal(onsite.cause, 'branch');
  });

  it('awards 100 for removing a fallen branch', () => {
    const onsite = patrolArrived(dispatchPatrol(armEvent(watch(), 'S3', 'branch')!)!);
    const fixed = chooseAction(onsite, 'branch')!;
    assert.equal(fixed.stats.resolved, 1);
    assert.equal(missionScore(fixed.stats), 100);
    assert.equal(fixed.sections.S3, 'secure');
    assert.equal(fixed.oled1, 'Beam Intact — Monitoring');
  });

  it('awards 100 for clearing an animal', () => {
    const onsite = patrolArrived(dispatchPatrol(armEvent(watch(), 'S4', 'animal')!)!);
    const fixed = chooseAction(onsite, 'animal')!;
    assert.equal(fixed.stats.resolved, 1);
    assert.equal(missionScore(fixed.stats), 100);
  });

  it('awards 100 after a clean intruder sequence', () => {
    const onsite = patrolArrived(dispatchPatrol(armEvent(watch(), 'S2', 'intruder')!)!);
    const held = chooseAction(onsite, 'secure')!;
    const fixed = chooseAction(held, 'repair')!;
    assert.equal(fixed.stats.resolved, 1);
    assert.equal(fixed.stats.incorrect, 0);
    assert.equal(fixed.stats.prevented, 1);
    assert.equal(missionScore(fixed.stats), 100);
  });

  it('requires secure before repair and counts a skipped repair once', () => {
    const onsite = patrolArrived(dispatchPatrol(armEvent(watch(), 'S2', 'intruder')!)!);
    const skipped = chooseAction(onsite, 'repair')!;
    assert.equal(skipped.stats.incorrect, 1);
    assert.equal(skipped.phase, 'INVESTIGATING');
    assert.equal(chooseAction(skipped, 'repair')!.stats.incorrect, 1);
    const held = chooseAction(skipped, 'secure')!;
    assert.equal(held.stats.prevented, 1);
    assert.equal(held.stats.resolved, 0);
    assert.equal(held.sections.S2, 'interrupted');
    const fixed = chooseAction(held, 'repair')!;
    assert.equal(fixed.stats.resolved, 1);
    assert.equal(missionScore(fixed.stats), 70);
    assert.equal(fixed.sections.S2, 'secure');
  });

  it('deducts 30 once for a wrong action and still allows the correct one', () => {
    const onsite = patrolArrived(dispatchPatrol(armEvent(watch(), 'S1', 'branch')!)!);
    const wrong = chooseAction(onsite, 'animal')!;
    assert.equal(wrong.stats.incorrect, 1);
    assert.equal(missionScore(wrong.stats), -30);
    assert.equal(chooseAction(wrong, 'animal')!.stats.incorrect, 1);
    const fixed = chooseAction(wrong, 'branch')!;
    assert.equal(fixed.stats.resolved, 1);
    assert.equal(missionScore(fixed.stats), 70);
  });

  it('breaches once when the countdown expires and awards no resolution points', () => {
    let mission = armEvent(watch(), 'S2', 'animal')!;
    for (let i = 0; i < 10; i++) mission = tickAlert(mission);
    assert.equal(mission.phase, 'BREACH');
    assert.equal(mission.sections.S2, 'breached');
    assert.equal(mission.stats.breaches, 1);
    assert.equal(mission.stats.disruptions, 1);
    assert.equal(mission.stats.resolved, 0);
    assert.equal(mission.stats.responses, 0);
    assert.equal(tickAlert(mission).stats.breaches, 1);
    assert.equal(dispatchPatrol(mission), null);
    assert.equal(chooseAction(mission, 'animal'), null);
  });

  it('keeps accumulated stats when the watch continues', () => {
    const resolved = chooseAction(patrolArrived(dispatchPatrol(armEvent(watch(), 'S1', 'branch')!)!), 'branch')!;
    const again = continueWatch(resolved)!;
    assert.equal(again.phase, 'MONITORING');
    assert.equal(again.stats.resolved, 1);
    const next = armEvent(again, 'S4', 'animal')!;
    assert.equal(next.stats.detected, 2);
    assert.equal(next.stats.resolved, 1);
    assert.equal(next.revealed, false);
  });

  it('freezes the shift and restarts cleanly', () => {
    const resolved = chooseAction(patrolArrived(dispatchPatrol(armEvent(watch(), 'S1', 'branch')!)!), 'branch')!;
    const done = endShift(resolved)!;
    assert.equal(done.phase, 'MISSION_COMPLETE');
    assert.equal(missionScore(done.stats), 100);
    assert.equal(armEvent(done, 'S2', 'branch'), null);
    assert.equal(chooseAction(done, 'branch'), null);
    const fresh = createMission();
    assert.equal(fresh.phase, 'BRIEFING');
    assert.equal(missionScore(fresh.stats), 0);
  });
});
