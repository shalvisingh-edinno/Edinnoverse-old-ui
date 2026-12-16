'use client';

import { useEffect, useRef } from 'react';
import type { SelectedCar } from './parkingTypes';

export const PARKING_CAR_RUN_SOUND = '/sounds/display-parking-distance/car-engine.mp3';

/** Town car = slightly lower; mini = sportier pitch on the same engine clip. */
const CAR_DRIVE_PROFILE: Record<SelectedCar, { playbackRate: number; volume: number }> = {
  town_car: { playbackRate: 0.88, volume: 0.75 },
  mini_cooper: { playbackRate: 1.08, volume: 0.78 },
};

export function useParkingCarAudio({
  enabled,
  driving,
  carType,
}: {
  enabled: boolean;
  driving: boolean;
  carType: SelectedCar;
}) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const shouldDriveRef = useRef(false);
  shouldDriveRef.current = enabled && driving;

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const audio = new Audio(PARKING_CAR_RUN_SOUND);
    audio.loop = true;
    audio.preload = 'auto';
    audioRef.current = audio;

    const unlock = () => {
      const el = audioRef.current;
      if (el && shouldDriveRef.current && el.paused) {
        void el.play().catch(() => undefined);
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
      audioRef.current = null;
    };
  }, []);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const profile = CAR_DRIVE_PROFILE[carType];
    audio.playbackRate = profile.playbackRate;
    audio.volume = profile.volume;

    if (enabled && driving) {
      if (audio.paused) {
        void audio.play().catch(() => undefined);
      }
    } else {
      audio.pause();
      audio.currentTime = 0;
    }
  }, [enabled, driving, carType]);
}
