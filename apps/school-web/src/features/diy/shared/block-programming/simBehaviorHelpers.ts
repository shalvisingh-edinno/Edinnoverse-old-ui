import type { PlacedBlock, SimBehavior } from './types';

export function loopTypes(blocks: PlacedBlock[]): string[] {
  return blocks.map((b) => b.type);
}

export function basicAlertBehavior(
  types: string[],
  options: { read: string; condition: string; needsBuzzer?: boolean; needsElse?: boolean },
): SimBehavior {
  return {
    hasRead: types.includes(options.read),
    hasIfDry: types.includes(options.condition),
    hasLedOn: types.includes('LED_ON'),
    hasLedOff: types.includes('LED_OFF'),
    hasBuzzerOn: options.needsBuzzer ? types.includes('BUZZER_ON') : undefined,
    hasElseWet: options.needsElse
      ? types.includes('ELSE_WET') || types.includes('ELSE')
      : undefined,
    hasOledDry: types.includes('OLED_SHOW_DRY') || types.includes('OLED_SHOW_GRANTED'),
    hasOledOk: types.includes('OLED_SHOW_WET') || types.includes('OLED_SHOW_DENIED') || types.includes('OLED_SHOW_SPEED'),
  };
}

export function isBasicAlertEffective(
  behavior: SimBehavior,
  options?: { needsBuzzer?: boolean; needsElse?: boolean },
): boolean {
  const base = Boolean(behavior.hasRead && behavior.hasIfDry && behavior.hasLedOn && behavior.hasLedOff);
  if (options?.needsBuzzer) return base && Boolean(behavior.hasBuzzerOn);
  if (options?.needsElse) return base && Boolean(behavior.hasElseWet);
  return base;
}
