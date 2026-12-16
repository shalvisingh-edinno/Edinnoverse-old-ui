'use client';

import { useEffect, useRef, useState } from 'react';
import { useProgress } from '@react-three/drei';
import {
  registerDiyLoadingCover,
  useDiyShaderCompilePending,
} from './simulation/shaderWarmupStore';

export type DiyModelsLoadingCoverProps = {
  /**
   * When set, controls visibility explicitly (e.g. wait for a scene-ready flag).
   * When omitted, auto-shows during GLB downloads and latches hidden after the
   * first complete load so later assets don’t reopen the overlay.
   */
  visible?: boolean;
  /** Optional accent for the bar / spinner (defaults to emerald). */
  accent?: string;
};

/**
 * Full-bleed % loader for DIY canvases (drei DefaultLoadingManager).
 * Place as a DOM sibling above the Canvas (outside the R3F tree).
 * Used by Assemble and Simulation for Class 6 & 7 — spinner + percent only.
 */
export function DiyModelsLoadingCover({
  visible: visibleProp,
  accent = '#34d399',
}: DiyModelsLoadingCoverProps) {
  const { progress, active, loaded, total } = useProgress();
  const [autoDismissed, setAutoDismissed] = useState(false);
  const [showCompletionFrame, setShowCompletionFrame] = useState(false);
  /** Displayed % never decreases while the cover is open (drei % dips when total grows). */
  const [displayPct, setDisplayPct] = useState(0);
  const sawActive = useRef(false);
  const wasVisible = useRef(false);

  // A controlled canvas cover must never claim completion while its scene gate
  // is still waiting for essential geometry. Keep a short 100% frame when the
  // gate finishes, then remove the overlay.
  useEffect(() => {
    if (visibleProp !== false) {
      setShowCompletionFrame(false);
      return;
    }
    setShowCompletionFrame(true);
    const id = window.setTimeout(() => setShowCompletionFrame(false), 180);
    return () => window.clearTimeout(id);
  }, [visibleProp]);

  useEffect(() => {
    if (visibleProp !== undefined) return;
    if (active || loaded > 0) sawActive.current = true;
    const finished =
      sawActive.current &&
      !active &&
      (progress >= 100 || (total > 0 && loaded >= total));
    if (finished) setAutoDismissed(true);
  }, [visibleProp, active, progress, loaded, total]);

  // Production: download can hit 100% while Meshopt/Draco decode (or a stuck
  // LoadingManager `active` flag) still runs — don't leave the cover forever.
  useEffect(() => {
    if (visibleProp !== undefined) return;
    if (progress < 100 && !(total > 0 && loaded >= total)) return;
    const id = window.setTimeout(() => setAutoDismissed(true), 2500);
    return () => window.clearTimeout(id);
  }, [visibleProp, progress, loaded, total]);

  // Labs with no GLB traffic — don’t leave the cover up forever.
  useEffect(() => {
    if (visibleProp !== undefined) return;
    const id = window.setTimeout(() => {
      if (!sawActive.current) setAutoDismissed(true);
    }, 3000);
    return () => window.clearTimeout(id);
  }, [visibleProp]);

  const controlled = visibleProp !== undefined;
  const compilePending = useDiyShaderCompilePending();
  const wasShowing = useRef(false);
  /** Real loading state — excludes the cosmetic 100% completion frame. */
  const loading = controlled ? Boolean(visibleProp) : !autoDismissed;
  // A shader compile started while this cover was up is holding the canvas
  // blank; stay until it lands. Latched on `wasShowing` so a later compile can
  // never bring a dismissed cover back.
  const holdingForCompile = compilePending && wasShowing.current;
  const visible =
    (controlled ? visibleProp || showCompletionFrame : !autoDismissed) || holdingForCompile;

  useEffect(() => {
    wasShowing.current = visible;
  }, [visible]);

  // Tell the in-canvas warm-up it may pause rendering behind us. Not during the
  // completion frame: that is about to disappear and must not start a hold.
  useEffect(() => {
    if (!loading) return;
    return registerDiyLoadingCover();
  }, [loading]);

  // Monotonic progress: drei's LoadingManager % drops when new URLs join mid-load.
  useEffect(() => {
    if (!visible) {
      wasVisible.current = false;
      return;
    }
    if (!wasVisible.current) {
      wasVisible.current = true;
      setDisplayPct(0);
    }
    const raw = Math.round(progress);
    const next =
      controlled && visibleProp === false
        ? 100
        : Math.min(100, Math.max(0, raw));
    setDisplayPct((prev) => (next >= prev ? next : prev));
  }, [visible, visibleProp, controlled, progress]);

  if (!visible) return null;

  const pct = displayPct;

  return (
    <div
      className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-3"
      style={{ background: 'linear-gradient(180deg, #0a1628 0%, #12324a 100%)' }}
      role="status"
      aria-live="polite"
      aria-label={`${pct}%`}
    >
      <div
        className="h-10 w-10 animate-spin rounded-full border-2"
        style={{
          borderColor: `${accent}4d`,
          borderTopColor: accent,
        }}
        aria-hidden
      />
      <p className="m-0 text-2xl font-extrabold tabular-nums tracking-tight text-white">
        {pct}%
      </p>
      <div className="h-1.5 w-52 overflow-hidden rounded-full bg-white/10">
        <div
          className="h-full rounded-full transition-[width] duration-300 ease-out"
          style={{ width: `${pct}%`, background: accent }}
        />
      </div>
    </div>
  );
}

/** @deprecated Prefer DiyModelsLoadingCover — kept for existing simulation imports. */
export function SimulationModelsLoadingCover(props: DiyModelsLoadingCoverProps) {
  return <DiyModelsLoadingCover {...props} />;
}
