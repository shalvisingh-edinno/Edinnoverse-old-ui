'use client';

import { useEffect, useRef } from 'react';

/** Gentle ocean loop — plays with shore aage / peeche surge. */
export const OCEAN_WAVES_SOUND = '/sounds/flood-level-monitoring/ocean-waves.mp3';

const RATE_CALM = 1;
const RATE_RAIN = 1.12;
/** Heavy / huge wave — a little faster. */
const RATE_HEAVY = 1.32;

/**
 * Loop ocean waves while the sea surges aage/peeche.
 * Speeds up slightly on heavy wave (and a bit on rain).
 */
export function useOceanWaveAudio({
  active = true,
  heavyWave = false,
  raining = false,
  muted = false,
  intensity,
}: {
  /** Sea is moving (always true while the sim runs). */
  active?: boolean;
  heavyWave?: boolean;
  raining?: boolean;
  muted?: boolean;
  /** 0–1-ish volume scale with storm intensity. */
  intensity?: number;
}) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const activeRef = useRef(active);
  const mutedRef = useRef(muted);
  activeRef.current = active;
  mutedRef.current = muted;

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const audio = new Audio(OCEAN_WAVES_SOUND);
    audio.loop = true;
    audio.preload = 'auto';
    audio.volume = 0.55;
    audio.playbackRate = RATE_CALM;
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

    const rate = heavyWave ? RATE_HEAVY : raining ? RATE_RAIN : RATE_CALM;
    audio.playbackRate = rate;
    const base = heavyWave ? 0.72 : raining ? 0.62 : 0.5;
    audio.volume = Math.min(0.95, intensity != null ? intensity : base);

    if (active && !muted) {
      if (audio.paused) {
        void audio.play().catch(() => undefined);
      }
    } else {
      audio.pause();
    }
  }, [active, heavyWave, raining, muted, intensity]);
}

/** Rain loop — plays with Heavy Rainfall tool, layered under the wave loop. */
export const RAIN_SOUND = '/sounds/flood-level-monitoring/rain.mp3';

/**
 * Loop rain ambience while Heavy Rainfall is on — plays together with ocean waves.
 */
export function useRainAudio({
  raining = false,
  muted = false,
  intensity,
}: {
  raining?: boolean;
  muted?: boolean;
  intensity?: number;
}) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const rainingRef = useRef(raining);
  const mutedRef = useRef(muted);
  rainingRef.current = raining;
  mutedRef.current = muted;

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const audio = new Audio(RAIN_SOUND);
    audio.loop = true;
    audio.preload = 'auto';
    audio.volume = 0.58;
    audioRef.current = audio;

    const unlock = () => {
      if (
        audioRef.current &&
        rainingRef.current &&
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

    if (intensity != null) audio.volume = Math.min(0.9, intensity);

    if (raining && !muted) {
      if (audio.paused) {
        void audio.play().catch(() => undefined);
      }
    } else {
      audio.pause();
      audio.currentTime = 0;
    }
  }, [raining, muted, intensity]);
}

/**
 * Distinct flood-coverage siren — different from the critical buzzer tone.
 * Uses a higher-rate rain bed as a stand-in until a dedicated siren asset is uploaded.
 */
export function useFloodSirenAudio(active = false, muted = false) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const activeRef = useRef(active);
  const mutedRef = useRef(muted);
  activeRef.current = active;
  mutedRef.current = muted;

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const audio = new Audio(RAIN_SOUND);
    audio.loop = true;
    audio.preload = 'auto';
    audio.playbackRate = 1.85;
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
    if (active && !muted) {
      if (audio.paused) void audio.play().catch(() => undefined);
    } else {
      audio.pause();
      audio.currentTime = 0;
    }
  }, [active, muted]);
}

/** Police whistle — loops while water is at critical / danger level. */
export const POLICE_WHISTLE_SOUND = '/sounds/flood-level-monitoring/police-whistle.mp3';

export function usePoliceWhistleAudio(active = false, muted = false) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const activeRef = useRef(active);
  const mutedRef = useRef(muted);
  activeRef.current = active;
  mutedRef.current = muted;

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const audio = new Audio(POLICE_WHISTLE_SOUND);
    audio.loop = true;
    audio.preload = 'auto';
    audio.volume = 0.72;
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
    if (active && !muted) {
      if (audio.paused) {
        audio.currentTime = 0;
        void audio.play().catch(() => undefined);
      }
    } else {
      audio.pause();
      audio.currentTime = 0;
    }
  }, [active, muted]);
}
