'use client';

import useSound from 'use-sound';

/** Canonical sound paths under `public/sounds/` (no duplicates at public root). */
export const WRONG_CONNECTION_SOUND = '/sounds/wrong-connection.wav';
export const RIGHT_CONNECTION_SOUND = '/sounds/right-connection.wav';
export const CIRCUIT_COMPLETE_SOUND = '/sounds/completion-fanfare.wav';

export function useWiringLabSounds() {
  const [playWrong] = useSound(WRONG_CONNECTION_SOUND, {
    volume: 0.8,
    interrupt: true,
    preload: true,
  });

  const [playRight] = useSound(RIGHT_CONNECTION_SOUND, {
    volume: 0.75,
    interrupt: true,
    preload: true,
  });

  const [playComplete] = useSound(CIRCUIT_COMPLETE_SOUND, {
    volume: 0.85,
    preload: true,
  });

  return { playWrong, playRight, playComplete };
}

export function isWrongConnectionStatus(msg: string, ok: boolean): boolean {
  if (ok) return false;
  return (
    msg.startsWith('✗') ||
    msg.startsWith('âœ—') ||
    /wrong connection/i.test(msg) ||
    /does not (go|connect) to/i.test(msg) ||
    /try (the|another|glowing)/i.test(msg)
  );
}

export function isRightConnectionStatus(msg: string, ok: boolean): boolean {
  if (!ok) return false;
  return /connected!/i.test(msg);
}

export function isCircuitCompleteStatus(msg: string, ok: boolean, completeToken: string): boolean {
  if (!ok) return false;

  const [expectedDone, expectedTotal] = completeToken.split('/').map(Number);
  if (!Number.isFinite(expectedDone) || !Number.isFinite(expectedTotal)) {
    return false;
  }

  const progress = msg.match(/\((\d+)\/(\d+)\)/);
  if (!progress) return false;

  const done = Number(progress[1]);
  const total = Number(progress[2]);
  return done === expectedDone && total === expectedTotal && done === total;
}
