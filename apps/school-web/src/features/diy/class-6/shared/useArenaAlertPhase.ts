'use client';

import { useEffect, useState } from 'react';

export type ArenaAlertPhase = 'hidden' | 'toast' | 'sidebar';

const DEFAULT_TOAST_MS = 6000;

export function useArenaAlertPhase(active: boolean, toastMs = DEFAULT_TOAST_MS): ArenaAlertPhase {
  const [phase, setPhase] = useState<ArenaAlertPhase>('hidden');

  useEffect(() => {
    if (!active) {
      setPhase('hidden');
      return;
    }

    setPhase('toast');
    const timer = window.setTimeout(() => {
      setPhase('sidebar');
    }, toastMs);

    return () => window.clearTimeout(timer);
  }, [active, toastMs]);

  if (!active) return 'hidden';
  return phase;
}
