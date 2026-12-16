'use client';

import { Suspense, useEffect, useRef, useState } from 'react';
import { DiyCanvas } from '@/features/diy/shared/simulation/DiyCanvas';
import { MissionCompleteButton } from '@/features/diy/shared/simulation/MissionCompleteButton';
import { employeeLoginProgramReady } from '../part-b-block-programming/blocks';
import {
  EmployeeLoginScene,
  SPOT,
  type LoginView,
  type WalkPath,
} from './EmployeeLoginScene';
import {
  EMPLOYEE_UIDS,
  POINTS_PER_CYCLE,
  SHIFT_TARGET,
  STILL_LOGGED_IN,
  formatShiftTime,
  isAuthorizedCard,
  missionScore,
  type AccessRecord,
  type OledMode,
  type ShiftPhase,
} from './employeeLoginRuntime';

type Travel = WalkPath | null;

const EMPLOYEE_FOOTSTEPS = '/sounds/soil-dryness-detection/footsteps.mp3';
const WALKING_PHASES = new Set<ShiftPhase>(['approach', 'enter', 'return', 'retreat', 'depart']);

function playBuzzPulse() {
  if (typeof window === 'undefined') return;
  try {
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.value = 160;
    osc.connect(gain);
    gain.connect(ctx.destination);
    const now = ctx.currentTime;
    gain.gain.setValueAtTime(0.07, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.start(now);
    osc.stop(now + 0.12);
    window.setTimeout(() => void ctx.close(), 200);
  } catch {
    /* ignore */
  }
}

/** Loop footsteps while the employee is walking, including the walk in through the gate. */
function useEmployeeWalkAudio(walking: boolean) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const walkingRef = useRef(walking);
  walkingRef.current = walking;

  useEffect(() => {
    const audio = new Audio(EMPLOYEE_FOOTSTEPS);
    audio.loop = true;
    audio.preload = 'auto';
    audio.volume = 0.7;
    audio.playbackRate = 1.2;
    audioRef.current = audio;

    const unlock = () => {
      const current = audioRef.current;
      if (current && walkingRef.current && current.paused) {
        void current.play().catch(() => undefined);
      }
    };
    window.addEventListener('pointerdown', unlock, { passive: true });

    return () => {
      window.removeEventListener('pointerdown', unlock);
      audio.pause();
      audioRef.current = null;
    };
  }, []);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (walking) {
      if (audio.paused) void audio.play().catch(() => undefined);
      return;
    }
    audio.pause();
    audio.currentTime = 0;
  }, [walking]);
}

function ToolButton({
  label,
  hint,
  disabled,
  onClick,
  accent,
}: {
  label: string;
  hint: string;
  disabled?: boolean;
  onClick: () => void;
  accent: string;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="rounded-lg px-2 py-1.5 text-left text-[11px] font-bold leading-tight text-white disabled:cursor-not-allowed disabled:opacity-40"
      style={{ background: disabled ? '#334155' : accent }}
    >
      {label}
      <span className="mt-0.5 block text-[10px] font-medium text-white/80">{hint}</span>
    </button>
  );
}

export function EmployeeLoginArena({
  accent,
  onMissionComplete,
}: {
  accent: string;
  onMissionComplete?: () => void;
}) {
  const [programReady, setProgramReady] = useState(false);
  const [view, setView] = useState<LoginView>('entrance');
  const [phase, setPhase] = useState<ShiftPhase>('idle');
  useEmployeeWalkAudio(WALKING_PHASES.has(phase));

  const [oled, setOled] = useState<OledMode>('scan');
  const [ledOn, setLedOn] = useState(false);
  const [buzzerOn, setBuzzerOn] = useState(false);
  const [loggedIn, setLoggedIn] = useState(false);
  const [employeeIndex, setEmployeeIndex] = useState(0);
  const [records, setRecords] = useState<AccessRecord[]>([]);
  const [scans, setScans] = useState(0);
  const [clock, setClock] = useState(9 * 60);
  const [travel, setTravel] = useState<Travel>(null);
  const [pushTick, setPushTick] = useState(0);
  const [scanSide, setScanSide] = useState<'out' | 'in'>('out');
  const [hold, setHold] = useState<[number, number]>(SPOT.wait);
  const [message, setMessage] = useState('Start the secure lab shift, then scan each employee in and out.');
  const timers = useRef<number[]>([]);
  const trip = useRef(0);
  const pendingLogout = useRef(false);

  useEffect(() => {
    if (!buzzerOn) return;
    playBuzzPulse();
    const id = window.setInterval(playBuzzPulse, 180);
    return () => window.clearInterval(id);
  }, [buzzerOn]);

  useEffect(() => {
    const read = () => setProgramReady(employeeLoginProgramReady());
    read();
    const timer = window.setInterval(read, 800);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(
    () => () => {
      timers.current.forEach((id) => window.clearTimeout(id));
    },
    [],
  );

  const later = (ms: number, run: () => void) => {
    const id = window.setTimeout(run, ms);
    timers.current.push(id);
  };

  const clearTimers = () => {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
  };

  const beginWalk = (points: [number, number][], next: ShiftPhase) => {
    const start = points[0] ?? SPOT.wait;
    trip.current += 1;
    setHold(start);
    setTravel({ id: trip.current, points });
    setPhase(next);
  };

  const startShift = () => {
    if (!programReady || phase !== 'idle') return;
    clearTimers();
    setEmployeeIndex(0);
    setMessage('The first employee is walking to the RFID scanner.');
    setScanSide('out');
    setView('entrance');
    beginWalk([SPOT.wait, SPOT.desk], 'approach');
  };

  const resetShift = () => {
    clearTimers();
    trip.current += 1;
    setPhase('approach');
    setOled('scan');
    setLedOn(false);
    setBuzzerOn(false);
    setLoggedIn(false);
    setEmployeeIndex(0);
    setRecords([]);
    setScans(0);
    setClock(9 * 60);
    setMessage('New shift started. The first employee is walking to the RFID scanner.');
    setScanSide('out');
    setView('entrance');
    beginWalk([SPOT.wait, SPOT.desk], 'approach');
  };

  const onArrive = () => {
    const current = phase;
    setTravel(null);
    if (current === 'approach') {
      setHold(SPOT.desk);
      setMessage('Employee is at the desk. Scan the RFID card to log in.');
      setPhase('at-desk');
      return;
    }
    if (current === 'enter') {
      setHold(SPOT.inside);
      setMessage('Employee entered. Send the next employee, or log this one out from the table.');
      setPhase('working');
      return;
    }
    if (current === 'return') {
      setHold(SPOT.logout);
      if (!pendingLogout.current) {
        setPhase('working');
        return;
      }
      pendingLogout.current = false;
      setScanSide('in');
      setPushTick((tick) => tick + 1);
      setPhase('scanning');
      setMessage(`Employee ${employeeIndex + 1} is raising a hand to log out.`);
      later(2000, () => finishScan(true));
      return;
    }
    if (current === 'retreat') {
      setHold(SPOT.wait);
      setMessage('Access denied. This employee has turned back. Send the next employee.');
      setPhase('between');
      return;
    }
    if (current === 'depart') {
      setHold(SPOT.away);
      setMessage('Login–logout cycle complete. Bring the next employee, or end the shift.');
      setPhase('between');
    }
  };

  const scan = () => {
    if (!programReady || phase !== 'at-desk' || scanSide !== 'out') return;
    setPushTick((tick) => tick + 1);
    setPhase('scanning');
    setMessage(`Employee ${employeeIndex + 1} is raising a hand to enter the code.`);
    later(2000, () => finishScan(false));
  };

  const finishScan = (loggingOut: boolean) => {
    const person = employeeIndex + 1;
    const uid = EMPLOYEE_UIDS[employeeIndex % EMPLOYEE_UIDS.length] ?? 'UID';
    setScans((count) => count + 1);
    if (!loggingOut) {
      const loginTime = formatShiftTime(clock);
      const allowed = isAuthorizedCard(employeeIndex);
      setClock((value) => value + 25);
      setOled(allowed ? 'granted' : 'denied');
      setPhase('oled');
      setLedOn(true);
      setBuzzerOn(!allowed);
      if (allowed) {
        setLoggedIn(true);
        setRecords((rows) => [
          ...rows,
          { employee: person, uid, loginTime, logoutTime: '', status: 'LOGGED IN' },
        ]);
        setMessage(`ACCESS GRANTED. Employee ${person} may enter the laboratory.`);
      } else {
        setRecords((rows) => [
          ...rows,
          { employee: person, uid, loginTime, logoutTime: '', status: 'DENIED' },
        ]);
        setMessage(`ACCESS DENIED. Employee ${person} is not registered.`);
      }
      later(2000, () => {
        setLedOn(false);
        setBuzzerOn(false);
        setOled('scan');
        if (allowed) {
          setMessage(`Employee ${person} is entering the laboratory.`);
          beginWalk([SPOT.desk, SPOT.doorOut, SPOT.doorIn, SPOT.inside], 'enter');
        } else {
          setMessage(`Employee ${person} is turning back from the scanner.`);
          beginWalk([SPOT.desk, SPOT.wait], 'retreat');
        }
      });
      return;
    }
    const logoutTime = formatShiftTime(clock);
    setClock((value) => value + 40);
    setOled('logout');
    setPhase('oled');
    const nextRecords = records.map((row) =>
      row.employee === person && row.status === 'LOGGED IN'
        ? { ...row, logoutTime, status: 'COMPLETED' as const }
        : row,
    );
    const stillInside = nextRecords.some((row) => row.status === 'LOGGED IN');
    setRecords(nextRecords);
    setLoggedIn(stillInside);
    setLedOn(false);
    setBuzzerOn(false);
    setMessage(`LOGOUT SUCCESS. Employee ${person} is leaving.`);
    setView('inside');
    later(2000, () => {
      setOled('scan');
      setMessage(`Employee ${person} is leaving through the gate.`);
      setScanSide('out');
      beginWalk([SPOT.logout, SPOT.doorIn, SPOT.doorOut, SPOT.away], 'depart');
    });
  };

  const nextEmployee = () => {
    if (!canSendNext) return;
    clearTimers();
    pendingLogout.current = false;
    const next = records.length;
    setEmployeeIndex(next);
    setMessage(`Employee ${next + 1} is walking to the RFID scanner.`);
    setScanSide('out');
    setView('entrance');
    beginWalk([SPOT.wait, SPOT.desk], 'approach');
  };

  const logoutEmployee = (employee: number) => {
    if (!canLogout) return;
    clearTimers();
    pendingLogout.current = true;
    setEmployeeIndex(employee - 1);
    setView('inside');
    setScanSide('in');
    setMessage(`Employee ${employee} is walking to the inside scanner to log out.`);
    beginWalk([SPOT.inside, SPOT.logout], 'return');
  };

  const loginEmployee = (employee: number) => {
    if (records.some((row) => row.employee === employee)) return;
    if (employeeIndex + 1 === employee && phase === 'at-desk' && scanSide === 'out') {
      scan();
      return;
    }
    if (employee === records.length + 1 && canSendNext) nextEmployee();
  };

  const endShift = () => {
    if (phase === 'idle' || phase === 'audit') return;
    if (loggedIn) {
      setMessage(STILL_LOGGED_IN);
      return;
    }
    if (phase === 'oled' || phase === 'scanning' || phase === 'approach' || phase === 'enter' || phase === 'return' || phase === 'retreat' || phase === 'depart' || phase === 'working') {
      setMessage(loggedIn ? STILL_LOGGED_IN : 'Wait until this step finishes.');
      return;
    }
    clearTimers();
    setTravel(null);
    setPhase('audit');
    setMessage('Secure Laboratory Shift Completed');
    setView('inside');
  };

  const completed = records.filter((row) => row.status === 'COMPLETED').length;
  const logins = records.filter((row) => row.status !== 'DENIED').length;
  const openSessions = records.filter((row) => row.status === 'LOGGED IN').length;
  const score = missionScore(completed);
  const gateOpen = (phase === 'oled' && oled === 'granted') || phase === 'enter' || phase === 'depart';
  const employeeVisible = phase !== 'idle' && phase !== 'audit';
  const canSendNext =
    records.length > 0 &&
    phase !== 'idle' &&
    phase !== 'audit' &&
    phase !== 'oled' &&
    phase !== 'scanning' &&
    phase !== 'approach' &&
    phase !== 'return' &&
    phase !== 'retreat' &&
    phase !== 'depart';
  const canLogout = phase === 'working' || phase === 'between' || phase === 'at-desk';
  const visibleEmployees = Math.min(EMPLOYEE_UIDS.length, Math.max(1, records.length + 1));

  return (
    <div className="flex h-full min-h-0 w-full text-white">
      <aside className="flex w-[240px] shrink-0 flex-col gap-1.5 overflow-auto border-r border-white/10 bg-[#07101f] p-2">
        <p className="m-0 text-[11px] font-black uppercase tracking-wide text-sky-200">Employee Login</p>
        <section className="grid grid-cols-1 gap-1">
          <ToolButton label="Login System View" hint="RFID desk, OLED and LED" accent={accent} onClick={() => setView('login')} />
          <ToolButton label="Laboratory Entrance View" hint="Employees enter and leave the gate" accent={accent} onClick={() => setView('entrance')} />
          <ToolButton label="Security Overview" hint="Campus and laboratory entrance" accent={accent} onClick={() => setView('overview')} />
        </section>
        <section className="grid grid-cols-1 gap-1">
          <ToolButton
            label="Start Secure Lab Shift"
            hint="Bring the first employee to the desk"
            disabled={!programReady || phase !== 'idle'}
            accent={accent}
            onClick={startShift}
          />
          {Array.from({ length: visibleEmployees }, (_, index) => {
            const employee = index + 1;
            const row = records.find((item) => item.employee === employee);
            const atScanner = employeeIndex + 1 === employee && phase === 'at-desk' && scanSide === 'out';
            if (row?.status === 'LOGGED IN') {
              return (
                <ToolButton
                  key={employee}
                  label={`Employee ${employee} Logout`}
                  hint="Log this employee out"
                  disabled={!canLogout}
                  accent="#be123c"
                  onClick={() => logoutEmployee(employee)}
                />
              );
            }
            if (row?.status === 'DENIED') {
              return (
                <ToolButton
                  key={employee}
                  label={`Employee ${employee} Login`}
                  hint="Access denied"
                  disabled
                  accent={accent}
                  onClick={() => undefined}
                />
              );
            }
            if (row?.status === 'COMPLETED') {
              return (
                <ToolButton
                  key={employee}
                  label={`Employee ${employee} Logout`}
                  hint={row.logoutTime ? `Logged out at ${row.logoutTime}` : 'Logged out'}
                  disabled
                  accent="#be123c"
                  onClick={() => undefined}
                />
              );
            }
            const readyToScan = atScanner && programReady;
            const readyToCall = employee === records.length + 1 && canSendNext;
            return (
              <ToolButton
                key={employee}
                label={`Employee ${employee} Login`}
                hint={
                  readyToScan
                    ? 'Scan the RFID card'
                    : readyToCall
                      ? 'Bring this employee to the scanner'
                      : 'Waiting for this employee'
                }
                disabled={!readyToScan && !readyToCall}
                accent={accent}
                onClick={() => loginEmployee(employee)}
              />
            );
          })}
          <ToolButton
            label="End and Audit Shift"
            hint={loggedIn ? 'Locked while a session is open' : 'Show the completed records'}
            disabled={phase === 'idle' || phase === 'audit'}
            accent={accent}
            onClick={endShift}
          />
          <ToolButton
            label="Start New Shift"
            hint="Clear records and begin again"
            disabled={phase === 'idle' || phase === 'oled' || phase === 'scanning' || phase === 'approach' || phase === 'enter' || phase === 'return' || phase === 'retreat' || phase === 'depart'}
            accent={accent}
            onClick={resetShift}
          />
        </section>
        <section className="rounded-lg border border-white/10 bg-white/5 p-2 text-[10px] leading-snug text-slate-200">
          <p className="m-0 font-black text-sky-200">ACCESS RECORDS</p>
          <table className="mt-1 w-full border-collapse text-left">
            <thead>
              <tr className="text-slate-400">
                <th className="border-b border-white/10 py-1 pr-1 font-semibold">Employee</th>
                <th className="border-b border-white/10 py-1 pr-1 font-semibold">Entered</th>
                <th className="border-b border-white/10 py-1 font-semibold">Logout</th>
              </tr>
            </thead>
            <tbody>
              {records.length === 0 ? (
                <tr>
                  <td colSpan={3} className="py-1 text-slate-400">
                    No sessions yet
                  </td>
                </tr>
              ) : null}
              {records.map((row) => (
                <tr key={`${row.employee}-${row.loginTime}`}>
                  <td className="py-1 pr-1 align-top">Employee {row.employee}</td>
                  <td className="py-1 pr-1 align-top">{row.loginTime}</td>
                  <td className="py-1 align-top">{row.status === 'DENIED' ? 'DENIED' : row.logoutTime || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="m-0 mt-2 text-slate-300">
            Employees Processed: {completed} / {SHIFT_TARGET}
            <br />
            Mission Score = {completed} × {POINTS_PER_CYCLE} = {score}
            <br />
            Status: {loggedIn ? 'LOGGED IN' : 'LOGGED OUT'} · LED {ledOn ? 'BLINK' : 'OFF'} · Buzzer {buzzerOn ? 'ON' : 'OFF'}
          </p>
        </section>
        <p className="m-0 text-[10px] leading-snug text-slate-300">{message}</p>
        {!programReady ? (
          <p className="m-0 text-[10px] leading-snug text-amber-200">
            Finish the block program. The RFID desk stays idle until that code is complete.
          </p>
        ) : null}
        {phase === 'audit' ? (
          <section className="rounded-lg border border-white/10 bg-white/5 p-2 text-[10px] leading-snug text-slate-200">
            <p className="m-0 font-black text-sky-200">Secure Laboratory Shift Completed</p>
            <p className="m-0 mt-1">Employees Processed: {completed}</p>
            <p className="m-0">Successful Logins: {logins}</p>
            <p className="m-0">Successful Logouts: {completed}</p>
            <p className="m-0">Completed Login–Logout Cycles: {completed}</p>
            <p className="m-0">Open Sessions: {openSessions}</p>
            <p className="m-0">RFID Scans Recorded: {scans}</p>
            <p className="m-0">Total Mission Score: {score}</p>
          </section>
        ) : null}
      </aside>
      <div className="relative min-h-0 flex-1 overflow-hidden">
        <DiyCanvas
          camera={{ position: [3.23, 1.93, 6.27], fov: 38, near: 0.1, far: 200 }}
          style={{ width: '100%', height: '100%', background: '#6ec0ea' }}
        >
          <Suspense fallback={null}>
            <EmployeeLoginScene
              view={view}
              oled={oled}
              ledOn={ledOn}
              buzzerOn={buzzerOn}
              employeeIndex={employeeIndex}
              travel={travel}
              hold={hold}
              employeeVisible={employeeVisible}
              gateOpen={gateOpen}
              handRaised={phase === 'scanning'}
              pushTick={pushTick}
              scanSide={scanSide}
              onArrive={onArrive}
            />
          </Suspense>
        </DiyCanvas>
        {phase === 'audit' && onMissionComplete ? (
          <MissionCompleteButton onClick={onMissionComplete} label="Submit Project" />
        ) : null}
      </div>
    </div>
  );
}
