'use client';

import { useSyncExternalStore } from 'react';

/**
 * Tiny cross-root store linking the DOM loading cover and the in-canvas shader
 * warm-up. They live in different React roots (react-dom vs the R3F
 * reconciler), so neither can read the other's state through context.
 *
 * - The cover registers while it is on screen, which tells the warm-up it may
 *   pause rendering without the student seeing a blank canvas.
 * - The warm-up reports in-flight async compiles, which keeps the cover up
 *   until the GPU driver has finished linking programs in parallel.
 */
let coversVisible = 0;
let compilesPending = 0;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Call while a DIY loading cover is visible; returns the matching release. */
export function registerDiyLoadingCover(): () => void {
  coversVisible += 1;
  emit();
  let released = false;
  return () => {
    if (released) return;
    released = true;
    coversVisible = Math.max(0, coversVisible - 1);
    emit();
  };
}

export function isDiyLoadingCoverVisible(): boolean {
  return coversVisible > 0;
}

/** Mark one async shader compile in flight; returns an idempotent `end`. */
export function beginDiyShaderCompile(): () => void {
  compilesPending += 1;
  emit();
  let ended = false;
  return () => {
    if (ended) return;
    ended = true;
    compilesPending = Math.max(0, compilesPending - 1);
    emit();
  };
}

function getPending() {
  return compilesPending > 0;
}

function getServerPending() {
  return false;
}

export function useDiyShaderCompilePending(): boolean {
  return useSyncExternalStore(subscribe, getPending, getServerPending);
}

function getCovered() {
  return coversVisible > 0;
}

function getServerCovered() {
  return true;
}

/** Re-renders while a DIY loading cover is on screen, i.e. the scene is still filling. */
export function useDiyLoadingCoverVisible(): boolean {
  return useSyncExternalStore(subscribe, getCovered, getServerCovered);
}
