'use client';

import { useCallback, useEffect, useRef } from 'react';

/** Vintage aeroplane — plays once when Aeroplane 1 / 2 is clicked. */
export const AEROPLANE_CLICK_SOUND = '/sounds/aircraft-b-scope-radar/aeroplane.mp3';

/** Propeller hum — loops while a plane is climbing / airborne. */
export const AEROPLANE_CLIMB_SOUND =
  '/sounds/aircraft-b-scope-radar/propeller-start.mp3';

/**
 * Climb loop while any plane is airborne.
 * Call `playLaunchSound()` once per Aeroplane 1 / 2 click (first launch only).
 */
export function useAeroplaneEngineAudio(climbing: boolean, muted = false) {
  const loopRef = useRef<HTMLAudioElement | null>(null);
  const climbingRef = useRef(climbing);
  const mutedRef = useRef(muted);
  /** True while the one-shot click sound is playing — climb loop waits. */
  const waitForClickRef = useRef(false);
  climbingRef.current = climbing;
  mutedRef.current = muted;

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const loop = new Audio(AEROPLANE_CLIMB_SOUND);
    loop.loop = true;
    loop.preload = 'auto';
    loop.volume = 0.55;
    loopRef.current = loop;

    const unlock = () => {
      if (
        loopRef.current &&
        climbingRef.current &&
        !mutedRef.current &&
        !waitForClickRef.current &&
        loopRef.current.paused
      ) {
        void loopRef.current.play().catch(() => undefined);
      }
    };
    window.addEventListener('pointerdown', unlock, { passive: true });

    return () => {
      window.removeEventListener('pointerdown', unlock);
      loop.pause();
      loop.removeAttribute('src');
      loop.load();
      loopRef.current = null;
    };
  }, []);

  const ensureClimbLoop = useCallback(() => {
    const loop = loopRef.current;
    if (!loop) return;
    if (climbingRef.current && !mutedRef.current && loop.paused) {
      void loop.play().catch(() => undefined);
    }
  }, []);

  /** One-shot vintage click sound; climb propeller continues after / while airborne. */
  const playLaunchSound = useCallback(() => {
    if (mutedRef.current || typeof window === 'undefined') {
      ensureClimbLoop();
      return;
    }

    const loopAlreadyOn = Boolean(loopRef.current && !loopRef.current.paused);
    const click = new Audio(AEROPLANE_CLICK_SOUND);
    click.preload = 'auto';
    click.volume = 0.65;

    const afterClick = () => {
      waitForClickRef.current = false;
      ensureClimbLoop();
    };

    if (!loopAlreadyOn) {
      waitForClickRef.current = true;
    }

    click.addEventListener('ended', afterClick, { once: true });
    void click.play().catch(afterClick);
  }, [ensureClimbLoop]);

  useEffect(() => {
    const loop = loopRef.current;
    if (!loop) return;

    if (climbing && !muted) {
      if (!waitForClickRef.current && loop.paused) {
        void loop.play().catch(() => undefined);
      }
    } else {
      waitForClickRef.current = false;
      loop.pause();
      loop.currentTime = 0;
    }
  }, [climbing, muted]);

  return { playLaunchSound };
}
