export type CameraPresetId = 'fob_wide' | 'bunker' | 'room_interior' | 'tactical' | 'watchtower';
export type LightingMode = 'dusk' | 'alert';
export type SmokePhase = 'idle' | 'monitoring' | 'inspecting' | 'alert' | 'cleared' | 'complete';
export type RoomAirStatus = 'clear' | 'checking' | 'smoke' | 'secured';

export const SCENARIO_STEPS = [
  { id: 'smoke', label: 'Smoke rises from the ammunition room' },
  { id: 'sensor', label: 'MQ2 crosses threshold — smoke detected' },
  { id: 'led', label: 'LED + alarm warn the base' },
  { id: 'buzzer', label: 'Soldiers see the smoke and run toward it' },
  { id: 'soldiers', label: 'Door opens — soldiers enter the room' },
  { id: 'clear', label: 'Smoke clears — area safe' },
] as const;

export type ScenarioStepId = (typeof SCENARIO_STEPS)[number]['id'];

/** Interior floor-to-ceiling height the apartment room is scaled to (metres). */
export const ROOM_INTERIOR_HEIGHT = 3.0;
/** World Z of the room's front doorway line — the room extends toward −Z. */
export const ROOM_FRONT_Z = 0.6;

/**
 * Cameras whose target sits inside the ammunition room. These need the front
 * wall and ceiling dropped or they frame nothing but the outside of the shell;
 * the remaining presets look at the base and keep the authored roofline.
 */
export const ROOM_FOCUS_PRESETS: ReadonlySet<CameraPresetId> = new Set<CameraPresetId>([
  'bunker',
  'room_interior',
  'tactical',
]);

export const CAMERA_PRESETS: Record<
  CameraPresetId,
  { label: string; icon: string; position: [number, number, number]; target: [number, number, number] }
> = {
  // Framed for the cyberpunk-apartment room (front doorway at z ≈ 0.6, 3 m interior)
  // Opening shot: far enough for the whole alert system — bunker, detector room,
  // apron, tank and soldiers — while still reading the door. [6, 9.5, 19] was too
  // high and left the room a speck; [4.6, 4.4, 10.5] cropped the compound.
  // military_base.glb is fitted to a 48-unit footprint, so at fov 46 the camera
  // needs ~55 units of distance for the whole compound to fit in frame.
  fob_wide: { label: 'FOB Overview', icon: '🏕️', position: [20, 18, 46], target: [0, 1, -2] },
  // Outside shot used by the drill while soldiers gather at the door.
  bunker: { label: 'Bunker Approach', icon: '🚪', position: [5.6, 4.6, 9.5], target: [0, 1.9, -2.6] },
  // Stands inside the room, past the doorway line, looking toward the fire.
  room_interior: { label: 'Smoke Room View', icon: '💨', position: [0.75, 1.75, -0.45], target: [-0.15, 1.35, -4.2] },
  tactical: { label: 'Alert Panel', icon: '💨', position: [4.2, 2.9, 4.4], target: [1.1, 1.5, -1.5] },
  watchtower: { label: 'Base Overview', icon: '🗼', position: [-13, 12, 15], target: [0, 2.2, -3] },
};

/** Tactical sensor post beside bunker entrance */
export const DEVICE_ORIGIN: [number, number, number] = [0.7, 1.18, -0.55];
export const SAFE_READING = 85;
export const ALERT_READING = 520;
