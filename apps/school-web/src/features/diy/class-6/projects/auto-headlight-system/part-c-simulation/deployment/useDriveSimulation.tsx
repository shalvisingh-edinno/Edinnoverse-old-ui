'use client';

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode, type MutableRefObject } from 'react';
import {
  DRIVE_DURATION_MS,
  type DrivePhase,
  carZForDriveProgress,
  ldrReadingForDriveProgress,
} from './driveSimulation';

export interface DriveState {
  progress: number;
  phase: DrivePhase;
  playing: boolean;
}

const DriveCtx = createContext<MutableRefObject<DriveState> | null>(null);

export function useDriveStateRef() {
  const ref = useContext(DriveCtx);
  if (!ref) throw new Error('useDriveStateRef outside DriveProvider');
  return ref;
}

export function DriveProvider({
  children,
  driveRef,
}: {
  children: ReactNode;
  driveRef: MutableRefObject<DriveState>;
}) {
  return <DriveCtx.Provider value={driveRef}>{children}</DriveCtx.Provider>;
}

export function useDriveSimulation() {
  const driveRef = useRef<DriveState>({ progress: 0, phase: 'idle', playing: false });
  const [, setTick] = useState(0);
  const rafRef = useRef<number | null>(null);
  const startTimeRef = useRef<number | null>(null);
  const pausedElapsedRef = useRef(0);
  const lastUiUpdateRef = useRef(0);

  const bumpUi = useCallback((force = false) => {
    const now = performance.now();
    // Sidebar-only updates — keep rare so the 3D canvas is not reconciled every frame.
    if (force || now - lastUiUpdateRef.current > 400) {
      lastUiUpdateRef.current = now;
      setTick((t) => t + 1);
    }
  }, []);

  const stopRaf = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
  }, []);

  const resetDrive = useCallback(() => {
    stopRaf();
    startTimeRef.current = null;
    pausedElapsedRef.current = 0;
    driveRef.current = { progress: 0, phase: 'idle', playing: false };
    bumpUi(true);
  }, [bumpUi, stopRaf]);

  const startDrive = useCallback(() => {
    stopRaf();
    pausedElapsedRef.current = 0;
    driveRef.current = { progress: 0, phase: 'driving', playing: true };
    startTimeRef.current = performance.now();
    bumpUi(true);

    const loop = (now: number) => {
      if (!driveRef.current.playing || startTimeRef.current === null) return;
      const elapsed = pausedElapsedRef.current + (now - startTimeRef.current);
      const progress = Math.min(elapsed / DRIVE_DURATION_MS, 1);
      driveRef.current.progress = progress;

      if (progress < 1) {
        bumpUi();
        rafRef.current = requestAnimationFrame(loop);
      } else {
        driveRef.current.phase = 'done';
        driveRef.current.playing = false;
        bumpUi(true);
        stopRaf();
      }
    };

    rafRef.current = requestAnimationFrame(loop);
  }, [bumpUi, stopRaf]);

  const pauseDrive = useCallback(() => {
    if (driveRef.current.phase !== 'driving' || !driveRef.current.playing) return;
    driveRef.current.playing = false;
    if (startTimeRef.current !== null) {
      pausedElapsedRef.current += performance.now() - startTimeRef.current;
    }
    stopRaf();
    bumpUi(true);
  }, [bumpUi, stopRaf]);

  const resumeDrive = useCallback(() => {
    if (driveRef.current.phase !== 'driving' || driveRef.current.playing) return;
    driveRef.current.playing = true;
    startTimeRef.current = performance.now();
    bumpUi(true);

    const loop = (now: number) => {
      if (!driveRef.current.playing || startTimeRef.current === null) return;
      const elapsed = pausedElapsedRef.current + (now - startTimeRef.current);
      const progress = Math.min(elapsed / DRIVE_DURATION_MS, 1);
      driveRef.current.progress = progress;

      if (progress < 1) {
        bumpUi();
        rafRef.current = requestAnimationFrame(loop);
      } else {
        driveRef.current.phase = 'done';
        driveRef.current.playing = false;
        bumpUi(true);
        stopRaf();
      }
    };

    rafRef.current = requestAnimationFrame(loop);
  }, [bumpUi, stopRaf]);

  useEffect(() => () => stopRaf(), [stopRaf]);

  const { progress, phase, playing } = driveRef.current;

  return {
    driveRef,
    driveProgress: progress,
    drivePhase: phase,
    drivePlaying: playing,
    lightValue: ldrReadingForDriveProgress(progress),
    carZ: carZForDriveProgress(progress),
    startDrive,
    pauseDrive,
    resumeDrive,
    resetDrive,
  };
}
