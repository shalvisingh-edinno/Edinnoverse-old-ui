/**
 * LED pin state from Arduino block program execution.
 * LED ON when moistureVal matches THRESHOLD from Part B; otherwise OFF.
 */
export type LedVisualState = 'off' | 'on';

export interface LedStateInput {
  programReady: boolean;
  /** digitalWrite(D7, HIGH|LOW) from student block program */
  arduinoLedOn: boolean;
}

/** Maps Arduino pin output directly to GLB visual state */
export function resolveLedVisualState({ programReady, arduinoLedOn }: LedStateInput): LedVisualState {
  if (!programReady) return 'off';
  return arduinoLedOn ? 'on' : 'off';
}

export function ledVisualLabel(state: LedVisualState): string {
  return state === 'on' ? 'ON' : 'OFF';
}
