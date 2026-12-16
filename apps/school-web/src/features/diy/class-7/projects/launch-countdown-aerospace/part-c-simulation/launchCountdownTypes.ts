export type CameraPresetId = 'room' | 'desk' | 'countdown' | 'pad' | 'window' | 'park';
export type LightingMode = 'lab' | 'launch';
export type LaunchPhase = 'idle' | 'counting' | 'launch' | 'complete';

export const CAMERA_PRESETS: Record<
  CameraPresetId,
  { label: string; icon: string; position: [number, number, number]; target: [number, number, number] }
> = {
  park: { label: 'Space Center', icon: '🛰️', position: [14, 24, 48], target: [0, 4, -12] },
  room: { label: 'Control Room', icon: '🏢', position: [0, 4, 8], target: [0, 2, -2] },
  /** Desk control → framed on the wall 7‑segment countdown */
  desk: { label: 'Countdown', icon: '🔢', position: [-1.2, 2.55, 3.1], target: [-1.85, 2.45, 1.45] },
  /** Same framing as desk — used by Launch Rocket; hidden from the camera list */
  countdown: { label: 'Countdown', icon: '🔢', position: [-1.2, 2.55, 3.1], target: [-1.85, 2.45, 1.45] },
  window: { label: 'Launch Window', icon: '🪟', position: [0.2, 2.5, 1], target: [0, 2.5, -26] },
  pad: { label: 'Launch Pad', icon: '🚀', position: [8, 6, -18], target: [0, 2.8, -26] },
};

/** Camera buttons shown in Launch Controls (excludes internal `countdown`). */
export const HUD_CAMERA_PRESETS: CameraPresetId[] = ['park', 'room', 'desk', 'window', 'pad'];

export const DESK_ORIGIN: [number, number, number] = [0.05, 0.78, -0.15];
export const DESK_YAW = 0;
