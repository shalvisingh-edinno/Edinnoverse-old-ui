'use client';

import { useEffect, useRef } from 'react';

type BuzzerTone = 'off' | 'warn' | 'rapid' | 'emergency';

export const ROVER_DRIVE_SOUND = '/sounds/obstacle-alert/rover-drive.mp3';

function ensureAudioContext(existing: AudioContext | null): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  const ctx = existing && existing.state !== 'closed' ? existing : new Ctx();
  if (ctx.state === 'suspended') {
    void ctx.resume();
  }
  return ctx;
}

/**
 * Rover drive MP3 loops while the rover is moving.
 * Stops (and resets) when the rover stops or the sim is paused.
 * Buzzer beeps stay as Web Audio tones when an obstacle is close.
 */
export function useMarsArenaAudio(
  tone: BuzzerTone,
  roverSpeed: number,
  enabled: boolean,
  simPlaying = true,
) {
  const ctxRef = useRef<AudioContext | null>(null);
  const oscRef = useRef<OscillatorNode | null>(null);
  const gainRef = useRef<GainNode | null>(null);
  const masterRef = useRef<GainNode | null>(null);
  const beepTimerRef = useRef<number | null>(null);
  const driveAudioRef = useRef<HTMLAudioElement | null>(null);
  const shouldDriveRef = useRef(false);

  const driving = enabled && simPlaying && roverSpeed > 0.5;
  shouldDriveRef.current = driving;

  // Looping drive soundtrack for the arena lifetime
  useEffect(() => {
    if (typeof window === 'undefined' || !enabled) return;

    const audio = new Audio(ROVER_DRIVE_SOUND);
    audio.loop = true;
    audio.preload = 'auto';
    audio.volume = 0.75;
    driveAudioRef.current = audio;

    const unlock = () => {
      if (shouldDriveRef.current && audio.paused) {
        void audio.play().catch(() => undefined);
      }
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock);

    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
      driveAudioRef.current = null;
    };
  }, [enabled]);

  // Play while rover runs; stop when rover stops / sim paused
  useEffect(() => {
    const audio = driveAudioRef.current;
    if (!audio) return;

    if (driving) {
      if (audio.paused) {
        void audio.play().catch(() => undefined);
      }
    } else {
      audio.pause();
      audio.currentTime = 0;
    }
  }, [driving]);

  // Shared Web Audio graph for buzzer beeps
  useEffect(() => {
    if (typeof window === 'undefined' || !enabled) return;

    const ctx = ensureAudioContext(null);
    if (!ctx) return;
    ctxRef.current = ctx;

    const master = ctx.createGain();
    master.gain.value = 0.18;
    master.connect(ctx.destination);
    masterRef.current = master;

    const unlock = () => {
      void ctx.resume();
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock);

    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
      if (beepTimerRef.current != null) window.clearInterval(beepTimerRef.current);
      void ctx.close();
      ctxRef.current = null;
      oscRef.current = null;
      gainRef.current = null;
      masterRef.current = null;
    };
  }, [enabled]);

  // Buzzer alert tones when an obstacle is close
  useEffect(() => {
    if (!enabled) return;

    const stopBeep = () => {
      if (beepTimerRef.current != null) {
        window.clearInterval(beepTimerRef.current);
        beepTimerRef.current = null;
      }
      if (oscRef.current) {
        try {
          oscRef.current.stop();
        } catch {
          /* already stopped */
        }
        oscRef.current.disconnect();
        oscRef.current = null;
      }
      if (gainRef.current) {
        gainRef.current.disconnect();
        gainRef.current = null;
      }
    };

    stopBeep();

    if (tone === 'off') return;

    const ctx = ensureAudioContext(ctxRef.current);
    if (!ctx || !masterRef.current) return;
    ctxRef.current = ctx;

    const freq = tone === 'emergency' ? 920 : tone === 'rapid' ? 700 : 480;
    const intervalMs = tone === 'emergency' ? 90 : tone === 'rapid' ? 160 : 320;

    const fireBeep = () => {
      if (!ctxRef.current || !masterRef.current) return;
      const audio = ctxRef.current;
      if (audio.state === 'suspended') void audio.resume();

      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = 'square';
      osc.frequency.value = freq;
      const now = audio.currentTime;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.32, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
      osc.connect(gain);
      gain.connect(masterRef.current);
      osc.start(now);
      osc.stop(now + 0.1);
    };

    fireBeep();
    beepTimerRef.current = window.setInterval(fireBeep, intervalMs);

    return () => {
      stopBeep();
    };
  }, [tone, enabled]);
}
