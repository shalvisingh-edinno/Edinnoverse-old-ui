'use client';

import { useCallback, useEffect, useRef } from 'react';

function playAlarmPulse() {
  if (typeof window === 'undefined') return;
  try {
    const ctx = new (window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.22, ctx.currentTime);
    master.connect(ctx.destination);

    const tone = (freq: number, at: number, dur: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.45, at);
      gain.gain.exponentialRampToValueAtTime(0.001, at + dur);
      osc.connect(gain);
      gain.connect(master);
      osc.start(at);
      osc.stop(at + dur);
    };

    tone(880, ctx.currentTime, 0.1);
    tone(660, ctx.currentTime + 0.12, 0.12);
    setTimeout(() => ctx.close(), 400);
  } catch {
    /* optional */
  }
}

export function useTempAlarmAudio(active: boolean, muted: boolean) {
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const stopAlarm = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  const startAlarm = useCallback(() => {
    stopAlarm();
    if (muted) return;
    playAlarmPulse();
    intervalRef.current = setInterval(() => playAlarmPulse(), 850);
  }, [muted, stopAlarm]);

  useEffect(() => {
    if (active && !muted) {
      startAlarm();
    } else {
      stopAlarm();
    }
    return stopAlarm;
  }, [active, muted, startAlarm, stopAlarm]);

  return { stopAlarm };
}
