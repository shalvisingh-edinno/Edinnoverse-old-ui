'use client';

import { useEffect, useRef } from 'react';

/** Compressed AAC walk loop while Nurse Priya patrols. */
export const NURSE_FOOTSTEPS_SOUND = '/sounds/smart-drip-level-monitoring/nurse-footsteps.m4a';

/**
 * The recording is slower than her ward walk (about two steps a second).
 * A small speed-up keeps each step with the feet without changing the clip.
 */
const NURSE_FOOTSTEP_PLAYBACK_RATE = 1.6;

/** Loop the existing footstep clip while she is walking. */
export function useNurseWalkAudio(walking: boolean, muted = false) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const walkingRef = useRef(walking);
  const mutedRef = useRef(muted);
  walkingRef.current = walking;
  mutedRef.current = muted;

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const audio = new Audio(NURSE_FOOTSTEPS_SOUND);
    audio.loop = true;
    audio.preload = 'auto';
    audio.volume = 0.7;
    audio.playbackRate = NURSE_FOOTSTEP_PLAYBACK_RATE;
    audioRef.current = audio;

    const unlock = () => {
      if (
        audioRef.current &&
        walkingRef.current &&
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

    if (walking && !muted) {
      audio.playbackRate = NURSE_FOOTSTEP_PLAYBACK_RATE;
      if (audio.paused) {
        void audio.play().catch(() => undefined);
      }
    } else {
      audio.pause();
      audio.currentTime = 0;
    }
  }, [walking, muted]);
}
