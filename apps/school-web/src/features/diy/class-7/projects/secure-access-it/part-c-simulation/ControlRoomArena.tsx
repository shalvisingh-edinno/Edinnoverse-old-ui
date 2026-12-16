'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  SimulationCameraHint,
  SimulationFullscreenButton,
  useSimulationFullscreen,
} from '@/features/diy/shared/simulation/SimulationFullscreenControls';
import { ControlRoomCanvas } from './ControlRoomEnvironment';
import { ControlRoomHud } from './ControlRoomHud';
import type { CameraPresetId, LabChiefMood, StudentVariant, VisitorState } from './controlRoomTypes';
import {
  DOOR_ENTRY,
  DOOR_FRONT,
  KEYPAD_STAND,
  STUDENT_WAITING,
} from './controlRoomTypes';

const ACCESS_CODE = '1234';
const AT_KEYPAD = { x: KEYPAD_STAND[0], z: KEYPAD_STAND[1] };
const DOOR_FRONT_POS = { x: DOOR_FRONT[0], z: DOOR_FRONT[1] };
const DOOR_INSIDE_POS = { x: DOOR_ENTRY[0], z: DOOR_ENTRY[1] };
/** Backs away from the wall, never into it. */
const STEP_BACK = { x: KEYPAD_STAND[0] - 0.3, z: KEYPAD_STAND[1] - 0.95 };
const STUDENT_WAIT = { x: STUDENT_WAITING[0], z: STUDENT_WAITING[1] };
const WALK_MPS = 1.35;

let studentCounter = 0;

function nextVariant(last?: StudentVariant): StudentVariant {
  // Girl → boy → girl → …
  return last === 'girl' ? 'boy' : 'girl';
}

function createWaitingStudent(variant: StudentVariant = 'girl'): VisitorState {
  studentCounter += 1;
  return {
    id: `student-${studentCounter}`,
    x: STUDENT_WAIT.x,
    z: STUDENT_WAIT.z,
    variant,
    label: variant === 'boy' ? 'Boy waiting' : 'Girl waiting',
    status: 'waiting',
    anim: 'idle',
  };
}

interface ControlRoomArenaProps {
  onMissionComplete?: () => void;
}

function playTone(freq: number, durationMs: number, enabled: boolean) {
  if (!enabled || typeof window === 'undefined') return;
  try {
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.value = freq;
    osc.connect(gain);
    gain.connect(ctx.destination);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + durationMs / 1000);
    osc.start();
    osc.stop(ctx.currentTime + durationMs / 1000);
  } catch {
    // ignore
  }
}

function playGrantChime(enabled: boolean) {
  if (!enabled) return;
  playTone(880, 120, true);
  window.setTimeout(() => playTone(1175, 160, true), 130);
}

function playDenyBuzz(enabled: boolean) {
  if (!enabled) return;
  playTone(180, 140, true);
  window.setTimeout(() => playTone(140, 180, true), 160);
}

function lerpPos(
  from: { x: number; z: number },
  to: { x: number; z: number },
  t: number,
) {
  return {
    x: from.x + (to.x - from.x) * t,
    z: from.z + (to.z - from.z) * t,
  };
}

function pathDistance(from: { x: number; z: number }, to: { x: number; z: number }) {
  return Math.hypot(to.x - from.x, to.z - from.z);
}

export function ControlRoomArena({ onMissionComplete }: ControlRoomArenaProps) {
  const { containerRef, isFullscreen, toggleFullscreen } = useSimulationFullscreen();
  const resetTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sequenceTimers = useRef<number[]>([]);
  const scenarioLock = useRef(false);
  const bufferRef = useRef('');
  const activeVisitorIdRef = useRef<string | null>(null);
  const flowGeneration = useRef(0);
  const lastVariantRef = useRef<StudentVariant>('girl');
  const walkFrameRef = useRef<number | null>(null);
  const walkPosRef = useRef({ x: STUDENT_WAIT.x, z: STUDENT_WAIT.z });

  const [buffer, setBuffer] = useState('');
  const [lcdLine1, setLcdLine1] = useState('Enter Password');
  const [lcdLine2, setLcdLine2] = useState('');
  const [ledOn, setLedOn] = useState(false);
  const [doorOpen, setDoorOpen] = useState(false);
  const [buzzerActive, setBuzzerActive] = useState(false);
  const [highlightKey, setHighlightKey] = useState<string | null>(null);
  const [authLocked, setAuthLocked] = useState(false);
  const [awaitingPassword, setAwaitingPassword] = useState(false);
  const [testedGrant, setTestedGrant] = useState(false);
  const [testedDeny, setTestedDeny] = useState(false);
  const [chiefMood, setChiefMood] = useState<LabChiefMood>('idle');
  const [cameraPreset, setCameraPreset] = useState<CameraPresetId>('school');
  const [visitor, setVisitor] = useState<VisitorState | null>(() => createWaitingStudent('girl'));

  const studentBusy = Boolean(visitor && visitor.status !== 'waiting');
  const soundOn = true;

  const syncBuffer = useCallback((next: string) => {
    bufferRef.current = next;
    setBuffer(next);
  }, []);

  const clearResetTimer = useCallback(() => {
    if (resetTimer.current) {
      clearTimeout(resetTimer.current);
      resetTimer.current = null;
    }
  }, []);

  const clearSequenceTimers = useCallback(() => {
    sequenceTimers.current.forEach((id) => clearTimeout(id));
    sequenceTimers.current = [];
  }, []);

  const cancelWalk = useCallback(() => {
    if (walkFrameRef.current !== null) {
      cancelAnimationFrame(walkFrameRef.current);
      walkFrameRef.current = null;
    }
  }, []);

  const scheduleSequence = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    sequenceTimers.current.push(id);
    return id;
  }, []);

  const resetCheckpoint = useCallback(() => {
    clearResetTimer();
    clearSequenceTimers();
    cancelWalk();
    scenarioLock.current = false;
    syncBuffer('');
    setLcdLine1('Enter Password');
    setLcdLine2('');
    setLedOn(false);
    setDoorOpen(false);
    setBuzzerActive(false);
    setHighlightKey(null);
    setAuthLocked(false);
    setAwaitingPassword(false);
    setTestedGrant(false);
    setTestedDeny(false);
    setChiefMood('idle');
    lastVariantRef.current = 'girl';
    const waiting = createWaitingStudent('girl');
    walkPosRef.current = { x: waiting.x, z: waiting.z };
    setVisitor(waiting);
    setCameraPreset('school');
    activeVisitorIdRef.current = null;
    flowGeneration.current += 1;
  }, [cancelWalk, clearResetTimer, clearSequenceTimers, syncBuffer]);

  const evaluateAccess = useCallback((entered: string) => {
    const codeOk = entered === ACCESS_CODE;

    if (codeOk) {
      return {
        granted: true,
        // Correct password always lights the LED (red) so students see the grant signal.
        ledOn: true,
        lcd1: 'Access Granted',
        lcd2: 'Welcome inside',
      };
    }
    return { granted: false, ledOn: false, lcd1: 'Please try again', lcd2: 'Wrong password' };
  }, []);

  const animateAlongPath = useCallback(
    (
      visitorId: string,
      points: Array<{ x: number; z: number }>,
      label: string,
      onDone: () => void,
    ) => {
      cancelWalk();
      if (points.length < 2) {
        onDone();
        return;
      }

      const flow = flowGeneration.current;
      const segs = points.slice(0, -1).map((from, i) => {
        const to = points[i + 1];
        return {
          from,
          to,
          durationMs: Math.max(700, (pathDistance(from, to) / WALK_MPS) * 1000),
        };
      });

      walkPosRef.current = { x: points[0].x, z: points[0].z };
      setVisitor((prev) =>
        prev && prev.id === visitorId
          ? {
              ...prev,
              x: points[0].x,
              z: points[0].z,
              anim: 'walk',
              status: 'approaching',
              label,
            }
          : prev,
      );

      let segIndex = 0;
      let start = performance.now();

      const tick = (now: number) => {
        if (flow !== flowGeneration.current) return;
        const seg = segs[segIndex];
        const t = Math.min(1, (now - start) / seg.durationMs);
        const pos = lerpPos(seg.from, seg.to, t);
        walkPosRef.current = pos;

        if (t < 1) {
          walkFrameRef.current = requestAnimationFrame(tick);
          return;
        }

        walkPosRef.current = { x: seg.to.x, z: seg.to.z };
        if (segIndex < segs.length - 1) {
          // Same walk clip — do not setState or cancel here or the doorway hitch returns.
          segIndex += 1;
          start = now;
          walkFrameRef.current = requestAnimationFrame(tick);
          return;
        }

        walkFrameRef.current = null;
        setVisitor((prev) =>
          prev && prev.id === visitorId
            ? { ...prev, x: seg.to.x, z: seg.to.z, anim: 'walk', label }
            : prev,
        );
        onDone();
      };

      walkFrameRef.current = requestAnimationFrame(tick);
    },
    [cancelWalk],
  );

  const completeStudentEntry = useCallback(() => {
    cancelWalk();
    const variant = nextVariant(lastVariantRef.current);
    lastVariantRef.current = variant;
    const waiting = createWaitingStudent(variant);
    walkPosRef.current = { x: waiting.x, z: waiting.z };
    setVisitor(waiting);
    setDoorOpen(false);
    setLedOn(false);
    setAuthLocked(false);
    setAwaitingPassword(false);
    setChiefMood('idle');
    syncBuffer('');
    setLcdLine1('Enter Password');
    setLcdLine2('');
    // Stay in the corridor for the next student — never snap back to the campus shot.
    setCameraPreset('door');
    activeVisitorIdRef.current = null;
  }, [cancelWalk, syncBuffer]);

  const runGrantedEntrySequence = useCallback(
    (visitorId: string) => {
      setCameraPreset('door');
      // Let the wooden gate swing open before the student walks through.
      scheduleSequence(() => {
        // Sidestep to the doorway first — a straight line from the keypad would
        // cut through the wall between the panel and the opening.
        animateAlongPath(
          visitorId,
          [AT_KEYPAD, DOOR_FRONT_POS, DOOR_INSIDE_POS],
          'Entering the classroom…',
          () => {
            scheduleSequence(() => completeStudentEntry(), 600);
          },
        );
      }, 950);
    },
    [animateAlongPath, completeStudentEntry, scheduleSequence],
  );

  const submitCode = useCallback(
    (entered: string) => {
      if (!awaitingPassword && !scenarioLock.current) return;
      const result = evaluateAccess(entered);
      const visitorId = activeVisitorIdRef.current ?? undefined;

      setVisitor((prev) =>
        prev && prev.id === visitorId ? { ...prev, anim: 'idle' } : prev,
      );

      if (result.granted) {
        setLcdLine1(result.lcd1);
        setLcdLine2(result.lcd2);
        setLedOn(result.ledOn);
        setDoorOpen(true);
        setBuzzerActive(false);
        setAuthLocked(true);
        setAwaitingPassword(false);
        setChiefMood('approved');
        setTestedGrant(true);
        playGrantChime(soundOn);
        setVisitor((prev) =>
          prev && prev.id === visitorId
            ? { ...prev, anim: 'idle', label: 'Access granted — LED ON' }
            : prev,
        );
        if (visitorId) runGrantedEntrySequence(visitorId);
        return;
      }

      setLcdLine1(result.lcd1);
      setLcdLine2(result.lcd2);
      setLedOn(false);
      setDoorOpen(false);
      setBuzzerActive(true);
      setChiefMood('denied');
      setTestedDeny(true);
      setCameraPreset('keypad');
      playDenyBuzz(soundOn);
      if (visitorId && visitor) {
        animateAlongPath(
          visitorId,
          [AT_KEYPAD, STEP_BACK],
          'Stepping back…',
          () => {
            setVisitor((prev) =>
              prev && prev.id === visitorId
                ? { ...prev, status: 'turned-away', anim: 'idle', label: 'Please try again' }
                : prev,
            );
          },
        );
      }
      resetTimer.current = setTimeout(() => {
        setBuzzerActive(false);
        setLcdLine1('Enter Password');
        setLcdLine2('');
        setChiefMood('watching');
        syncBuffer('');
        setAwaitingPassword(Boolean(visitorId));
        if (visitorId) {
          animateAlongPath(visitorId, [STEP_BACK, AT_KEYPAD], 'Try again — enter code', () => {
            setVisitor((prev) =>
              prev && prev.id === visitorId
                ? {
                    ...prev,
                    status: 'at-keypad',
                    // Stands and waits; the push plays per digit, not on arrival.
                    anim: 'idle',
                    label: 'Enter password on door',
                  }
                : prev,
            );
            setCameraPreset('keypad');
          });
        }
      }, 2600);
    },
    [
      animateAlongPath,
      awaitingPassword,
      evaluateAccess,
      runGrantedEntrySequence,
      soundOn,
      syncBuffer,
      visitor,
    ],
  );

  const handleKey = useCallback(
    (key: string) => {
      if (authLocked || scenarioLock.current) return;
      if (!awaitingPassword && !scenarioLock.current) return;

      setHighlightKey(key);
      window.setTimeout(() => setHighlightKey(null), 260);

      if (key === '#') {
        submitCode(bufferRef.current);
        syncBuffer('');
        return;
      }
      if (key === '*') {
        syncBuffer('');
        setLcdLine1('Enter Password');
        setLcdLine2('');
        return;
      }
      if (bufferRef.current.length >= 8) return;
      const next = bufferRef.current + key;
      syncBuffer(next);
      setLcdLine1('Enter Password');
      setLcdLine2('*'.repeat(next.length));
      setChiefMood('watching');
      // Restart button-push on every digit (1 → press, 2 → press, …).
      setVisitor((prev) =>
        prev
          ? {
              ...prev,
              anim: 'push',
              pushTick: (prev.pushTick ?? 0) + 1,
              label: `Pressing ${key}…`,
            }
          : prev,
      );

      // After 4 digits, check the code automatically (same as pressing #).
      if (next.length >= ACCESS_CODE.length) {
        window.setTimeout(() => {
          if (bufferRef.current !== next) return;
          submitCode(next);
          syncBuffer('');
        }, 420);
      }
    },
    [authLocked, awaitingPassword, submitCode, syncBuffer],
  );

  const sendStudentToDoor = useCallback(() => {
    if (studentBusy || authLocked || !visitor || visitor.status !== 'waiting') return;

    const flow = ++flowGeneration.current;
    activeVisitorIdRef.current = visitor.id;
    lastVariantRef.current = visitor.variant;
    setChiefMood('watching');
    setCameraPreset('door');
    setLcdLine1('Enter Password');
    setLcdLine2('');

    animateAlongPath(
      visitor.id,
      [STUDENT_WAIT, AT_KEYPAD],
      'Walking to classroom door…',
      () => {
        if (flow !== flowGeneration.current) return;
        setVisitor({
          ...visitor,
          x: AT_KEYPAD.x,
          z: AT_KEYPAD.z,
          status: 'at-keypad',
          anim: 'idle',
          label: 'Enter password on door',
        });
        setAwaitingPassword(true);
        setCameraPreset('keypad');
      },
    );
  }, [animateAlongPath, authLocked, studentBusy, visitor]);

  useEffect(
    () => () => {
      clearResetTimer();
      clearSequenceTimers();
      cancelWalk();
    },
    [cancelWalk, clearResetTimer, clearSequenceTimers],
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (authLocked || !awaitingPassword) return;
      const map: Record<string, string> = {
        '0': '0', '1': '1', '2': '2', '3': '3', '4': '4', '5': '5', '6': '6', '7': '7', '8': '8', '9': '9',
        Enter: '#', Backspace: '*',
      };
      const k = map[e.key];
      if (k) {
        e.preventDefault();
        handleKey(k);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [authLocked, awaitingPassword, handleKey]);

  const missionComplete = testedGrant || testedDeny;

  return (
    <div className="diy-simulation-shell relative flex h-full min-h-0 flex-1 flex-col overflow-hidden">
      <div ref={containerRef} className="relative min-h-0 flex-1 overflow-hidden">
        <ControlRoomHud
          cameraPreset={cameraPreset}
          onCameraPreset={setCameraPreset}
          onSendStudent={sendStudentToDoor}
          onReset={resetCheckpoint}
          awaitingPassword={awaitingPassword}
          sendStudentDisabled={studentBusy || authLocked}
          resetDisabled={studentBusy}
          lcdLine1={lcdLine1}
          lcdLine2={lcdLine2}
          ledOn={ledOn}
          buzzerActive={buzzerActive}
          buffer={buffer}
          highlightKey={highlightKey}
          onKey={handleKey}
          isFullscreen={isFullscreen}
          testedGrant={testedGrant}
          testedDeny={testedDeny}
          missionComplete={missionComplete}
          onMissionComplete={onMissionComplete}
          center={
            <>
              <ControlRoomCanvas
                lcdLine1={lcdLine1}
                lcdLine2={lcdLine2}
                ledOn={ledOn}
                doorOpen={doorOpen}
                buzzerActive={buzzerActive}
                highlightKey={highlightKey}
                visitor={visitor}
                walkPosRef={walkPosRef}
                chiefMood={chiefMood}
                cameraPreset={cameraPreset}
                onKeyPress={(key) => {
                  if (awaitingPassword && !authLocked) handleKey(key);
                }}
              />
              <SimulationCameraHint />
              <SimulationFullscreenButton isFullscreen={isFullscreen} onToggle={toggleFullscreen} />
            </>
          }
        />
      </div>
    </div>
  );
}
