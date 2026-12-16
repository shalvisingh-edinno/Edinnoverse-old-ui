export const SHIFT_TARGET = 8;
export const POINTS_PER_CYCLE = 100;

export const EMPLOYEE_UIDS = [
  'A3B9C1',
  'C7D204',
  'E19A77',
  'B4F018',
  '91CDE2',
  'D20AB6',
  '77E341',
  'F08C5D',
  '1A9B33',
  '6C4E90',
  '55AB12',
  '8E30D4',
] as const;

export type SessionStatus = 'LOGGED IN' | 'COMPLETED' | 'DENIED';

export type AccessRecord = {
  employee: number;
  uid: string;
  loginTime: string;
  logoutTime: string;
  status: SessionStatus;
};

export type ShiftPhase =
  | 'idle'
  | 'approach'
  | 'at-desk'
  | 'scanning'
  | 'oled'
  | 'enter'
  | 'working'
  | 'return'
  | 'retreat'
  | 'depart'
  | 'between'
  | 'audit';

export type OledMode = 'scan' | 'login' | 'logout' | 'granted' | 'denied';

/** Employees 4, 8, and 12 carry cards that are not on the register. */
export function isAuthorizedCard(employeeIndex: number) {
  return employeeIndex % 4 !== 3;
}

export function formatShiftTime(totalMinutes: number) {
  const minutes = ((totalMinutes % (24 * 60)) + 24 * 60) % (24 * 60);
  const hour = Math.floor(minutes / 60);
  const minute = minutes % 60;
  const suffix = hour >= 12 ? 'PM' : 'AM';
  const hour12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${hour12}:${minute.toString().padStart(2, '0')} ${suffix}`;
}

export function missionScore(completedCycles: number) {
  return completedCycles * POINTS_PER_CYCLE;
}

export const STILL_LOGGED_IN = 'Employee Still Logged In — Complete Logout Before Ending the Shift';
