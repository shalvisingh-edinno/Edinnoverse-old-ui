'use client';

import { useEffect, useRef } from 'react';
import { ENGINE_SOUNDS } from './engineAssets';

/** Loop engine audio while the Opel is driving. */
export function useEngineCarAudio(driving: boolean, muted = false) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const drivingRef = useRef(driving);
  const mutedRef = useRef(muted);
  drivingRef.current = driving;
  mutedRef.current = muted;

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const audio = new Audio(ENGINE_SOUNDS.carRun);
    audio.loop = true;
    audio.preload = 'auto';
    audio.volume = 0.7;
    audio.playbackRate = 0.95;
    audioRef.current = audio;

    const unlock = () => {
      if (audioRef.current && drivingRef.current && !mutedRef.current && audioRef.current.paused) {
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
    if (driving && !muted) {
      if (audio.paused) void audio.play().catch(() => undefined);
    } else {
      audio.pause();
      audio.currentTime = 0;
    }
  }, [driving, muted]);
}
