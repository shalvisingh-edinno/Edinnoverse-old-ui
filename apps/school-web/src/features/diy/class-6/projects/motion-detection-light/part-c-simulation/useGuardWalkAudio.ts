'use client';

import { useEffect, useRef } from 'react';

export const GUARD_FOOTSTEPS_SOUND = '/sounds/motion-detection-light/guard-footsteps.mp3';

/** Loop boot footsteps while the night guard is walking the corridor. */
export function useGuardWalkAudio(walking: boolean) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const walkingRef = useRef(walking);
  walkingRef.current = walking;

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const audio = new Audio(GUARD_FOOTSTEPS_SOUND);
    audio.loop = true;
    audio.preload = 'auto';
    audio.volume = 0.75;
    audioRef.current = audio;

    const unlock = () => {
      if (audioRef.current && walkingRef.current && audioRef.current.paused) {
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

    if (walking) {
      if (audio.paused) {
        void audio.play().catch(() => undefined);
      }
    } else {
      audio.pause();
      audio.currentTime = 0;
    }
  }, [walking]);
}
