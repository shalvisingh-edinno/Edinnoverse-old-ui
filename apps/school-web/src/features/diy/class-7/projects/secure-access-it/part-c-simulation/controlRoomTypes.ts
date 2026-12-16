export type CameraPresetId = 'school' | 'door' | 'keypad' | 'classroom';

export type LabChiefMood = 'idle' | 'watching' | 'approved' | 'denied';

export type StudentAnim = 'idle' | 'walk' | 'push';
export type StudentVariant = 'boy' | 'girl';

export type VisitorStatus =
  | 'waiting'
  | 'approaching'
  | 'at-keypad'
  | 'entering'
  | 'inside'
  | 'turned-away';

export interface VisitorState {
  id: string;
  x: number;
  z: number;
  variant: StudentVariant;
  label: string;
  status: VisitorStatus;
  anim: StudentAnim;
  /** Bumps on every keypad digit so the push clip restarts for 1, then 2, then 3… */
  pushTick?: number;
}

/**
 * Every coordinate below was measured out of `high_school.glb` itself, in the
 * space the viewer renders it (uniform fit to 38 units wide, base at y=0):
 *
 * - storey slabs walk at y = 0.71, 3.54, 6.35, 9.17, 11.98 (2.81 apart)
 * - the first-floor hall runs along X between walls at z = -3.63 and z = 1.58,
 *   ceiling at y = 6.07
 * - that z = 1.58 wall has a classroom doorway open across x = 8.40 .. 10.00,
 *   its leaf swung flat into the room — this is the gate the scene is staged on
 * - the hall wall is solid across x = 3.5 .. 8.3 and x = 10.3 .. 12.1, so the
 *   circuit panel and the door lock have real wall behind them
 */
export const SCHOOL_FLOOR_Y = 3.56;
export const HALL_CEILING_Y = 6.07;

/** Centre of the open doorway, and the wall plane it sits in. */
export const DOOR_CENTER_X = 9.2;
export const DOOR_Z = 1.58;

/**
 * Animated wooden gate filling the school doorway (x ≈ 8.4…10.0).
 * Faces the hall (−Z); leaf swings into the classroom when unlocked.
 */
export const CLASSROOM_GATE_POS: [number, number, number] = [
  DOOR_CENTER_X,
  SCHOOL_FLOOR_Y,
  // Recess into the wall cutout so the leaf sits in the gate, not floating in the hall.
  DOOR_Z + 0.14,
];
/** Face the corridor (same convention as the keypad / panel). */
export const CLASSROOM_GATE_YAW = Math.PI;
/** Fit the ~1.6 m × ~2.5 m school doorway opening. */
export const CLASSROOM_GATE_HEIGHT = 2.42;
/**
 * Doorway cutout is ~1.60 m (x 8.4…10.0). Stretch the gate a bit past that
 * so the frame overlaps the green wall and kills left/right light leaks.
 */
export const CLASSROOM_GATE_WIDTH = 1.92;

/** Hall side of the doorway, then a few steps into the classroom. */
export const DOOR_FRONT: [number, number] = [DOOR_CENTER_X, DOOR_Z - 0.95];
export const DOOR_ENTRY: [number, number] = [DOOR_CENTER_X, DOOR_Z + 3.4];

/**
 * Fitted `sala_de_aula` classroom seated just past the school doorway.
 * Origin is the room floor centre. Nudged right of the doorway and further in
 * so the desk rows stay behind the wall instead of poking into the corridor.
 */
export const CLASSROOM_ORIGIN: [number, number, number] = [DOOR_CENTER_X - 2.4, SCHOOL_FLOOR_Y, DOOR_Z + 3.85];
/** Turned 90° so the room’s open side faces the hall gate / keypad. */
export const CLASSROOM_YAW = Math.PI / 2;
/** Target interior height — fills the storey without punching through the ceiling. */
export const CLASSROOM_HEIGHT = 2.28;

/** Password circuit — sits immediately beside the door keypad on the same wall. */
export const PANEL_ORIGIN: [number, number, number] = [7.42, SCHOOL_FLOOR_Y + 1.22, DOOR_Z - 0.2];
/** Faces the hall, i.e. -Z. */
export const PANEL_YAW = Math.PI;

/** Keypad lock on the wall left of the doorway (solid hall wall x < 8.4). */
export const DOOR_LOCK_POS: [number, number, number] = [8.0, SCHOOL_FLOOR_Y + 1.08, DOOR_Z - 0.18];
export const DOOR_LOCK_YAW = Math.PI;

/** Teacher waits in the hall left of the door, facing the keypad / arriving student. */
export const TEACHER_POS: [number, number, number] = [5.7, SCHOOL_FLOOR_Y, DOOR_Z - 1.15];
export const TEACHER_YAW = Math.PI / 2;

/** Students queue further down the same hall. */
export const STUDENT_WAITING: [number, number] = [2.2, -1.6];

/** Standing in front of the password keypad (not the circuit board). */
export const KEYPAD_STAND: [number, number] = [8.0, DOOR_Z - 0.88];

/**
 * Ambient students that fill the first-floor corridor and the campus outside.
 * `kind` picks which GLB; height is fitted per placement.
 */
export type AmbientCrowdKind = 'solo' | 'pair' | 'group' | 'ps1Student';

export const AMBIENT_CROWD: readonly {
  kind: AmbientCrowdKind;
  position: [number, number, number];
  yaw: number;
  height: number;
}[] = [
  // —— First-floor corridor ——
  { kind: 'solo', position: [3.2, SCHOOL_FLOOR_Y, -2.15], yaw: -0.35, height: 1.62 },
  { kind: 'pair', position: [11.8, SCHOOL_FLOOR_Y, -1.55], yaw: -Math.PI / 2 + 0.2, height: 1.65 },
  { kind: 'solo', position: [13.6, SCHOOL_FLOOR_Y, -0.55], yaw: Math.PI, height: 1.58 },
  { kind: 'pair', position: [5.0, SCHOOL_FLOOR_Y, -2.4], yaw: 0.4, height: 1.66 },
  { kind: 'solo', position: [0.8, SCHOOL_FLOOR_Y, -1.5], yaw: Math.PI / 2, height: 1.6 },
  { kind: 'ps1Student', position: [14.15, SCHOOL_FLOOR_Y, -2.15], yaw: -Math.PI / 2 - 0.15, height: 1.64 },
  // —— Outside the school — group GLB lives on the campus grounds ——
  { kind: 'group', position: [-6.5, 0, 22], yaw: 0.55, height: 1.7 },
  { kind: 'pair', position: [5.5, 0, 20.5], yaw: -0.8, height: 1.68 },
  { kind: 'solo', position: [11.5, 0, 19], yaw: Math.PI + 0.3, height: 1.6 },
  { kind: 'solo', position: [-12, 0, 17.5], yaw: 1.1, height: 1.64 },
  { kind: 'ps1Student', position: [-8.4, 0, 19.6], yaw: 0.95, height: 1.65 },
  { kind: 'group', position: [2.0, 0, 23], yaw: -0.2, height: 1.72 },
  { kind: 'pair', position: [-14.5, 0, 10.5], yaw: Math.PI / 2, height: 1.66 },
  { kind: 'group', position: [14, 0, 23], yaw: -1.0, height: 1.68 },
];

export const CAMERA_PRESETS: Record<
  CameraPresetId,
  { label: string; icon: string; position: [number, number, number]; target: [number, number, number] }
> = {
  school: {
    label: 'View School',
    icon: '🏫',
    // Overview: show the whole campus and buildings (same framing as motion
    // detection). This is the default view on reload.
    position: [0, 16, 58],
    target: [0, 6, 0],
  },
  door: {
    label: 'Classroom Door',
    icon: '🚪',
    // Pulled back along the hall so the open classroom gate stays in frame
    // with the corridor leading toward the far window.
    position: [14.4, SCHOOL_FLOOR_Y + 1.72, -1.45],
    target: [6.2, SCHOOL_FLOOR_Y + 1.15, 0.55],
  },
  keypad: {
    label: 'Door Keypad',
    icon: '⌨️',
    // Over-the-shoulder: behind and left of the student, looking at the
    // password keypad with the circuit board beside it.
    position: [7.2, SCHOOL_FLOOR_Y + 1.48, DOOR_Z - 2.05],
    target: [7.9, SCHOOL_FLOOR_Y + 1.12, DOOR_Z - 0.12],
  },
  classroom: {
    label: 'Class View',
    icon: '🪑',
    // Stand just inside the gate and look across the full desk rows.
    position: [DOOR_CENTER_X + 0.35, SCHOOL_FLOOR_Y + 1.95, DOOR_Z + 0.55],
    target: [CLASSROOM_ORIGIN[0], SCHOOL_FLOOR_Y + 0.95, CLASSROOM_ORIGIN[2]],
  },
};

export const KEYPAD_LAYOUT = [
  ['1', '2', '3', 'A'],
  ['4', '5', '6', 'B'],
  ['7', '8', '9', 'C'],
  ['*', '0', '#', 'D'],
] as const;
