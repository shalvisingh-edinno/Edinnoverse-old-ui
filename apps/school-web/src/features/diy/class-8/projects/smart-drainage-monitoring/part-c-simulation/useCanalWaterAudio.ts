'use client';

import { useEffect, useRef } from 'react';

/** Small canal / nala water ambience (Freesound community). */
export const CANAL_WATER_SOUND = '/sounds/smart-drainage-monitoring/canal-water.mp3';

/**
 * Loop canal water sound while the drain sim is open.
 * A bit louder when Heavy Rain is filling the nala.
 */
export function useCanalWaterAudio({
  active = true,
  raining = false,
  muted = false,
}: {
  active?: boolean;
  raining?: boolean;
  muted?: boolean;
}) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const activeRef = useRef(active);
  const mutedRef = useRef(muted);
  activeRef.current = active;
  mutedRef.current = muted;

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const audio = new Audio(CANAL_WATER_SOUND);
    audio.loop = true;
    audio.preload = 'auto';
    audio.volume = 0.42;
    audioRef.current = audio;

    const unlock = () => {
      if (
        audioRef.current &&
        activeRef.current &&
        !mutedRef.current &&
        audioRef.current.paused
      ) {
        void audioRef.current.play().catch(() => undefined);
      }
    };
    window.addEventListener('pointerdown', unlock, { passive: true });

    return () => {
      window.removeEventListener('pointerdown', unlock);
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
      audioRef.current = null;
    };
  }, []);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    audio.volume = raining ? 0.58 : 0.4;
    audio.playbackRate = raining ? 1.08 : 1;

    if (active && !muted) {
      if (audio.paused) {
        void audio.play().catch(() => undefined);
      }
    } else {
      audio.pause();
    }
  }, [active, raining, muted]);
}
