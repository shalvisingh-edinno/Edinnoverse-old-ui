'use client';

import { Suspense, useCallback, useEffect, useLayoutEffect, useState, type ReactNode } from 'react';

/** Frames to let the renderer draw (compile, upload) between two pieces. */
const FRAMES_BETWEEN = 2;

function Resolved({ onResolved }: { onResolved: () => void }) {
  useLayoutEffect(() => {
    onResolved();
  }, [onResolved]);
  return null;
}

/**
 * Mount heavy scene pieces one at a time, each in its own Suspense boundary.
 *
 * Putting many GLB-backed components under a single Suspense means none of
 * them appears until the slowest has loaded, and then all of them clone,
 * compile their shaders and upload their textures in the same frame — a
 * multi-second freeze right after the loading cover has gone. Here each piece
 * commits alone and the renderer gets a couple of frames before the next, so
 * that cost is spread thinly enough to keep the page responsive.
 *
 * Pieces mount in array order: put what the student looks at first. Start the
 * matching GLB preloads beforehand so downloads still run in parallel — only
 * the mount (clone / compile / upload) is serialised.
 *
 * Never put lights in a staggered piece: each mount would change the scene's
 * light count and recompile every material. Keep lights always mounted.
 */
export function StaggeredMount({
  enabled = true,
  pieces,
}: {
  /** Hold everything back until true (e.g. first wave on screen). */
  enabled?: boolean;
  pieces: readonly ReactNode[];
}) {
  const [count, setCount] = useState(0);
  const [resolved, setResolved] = useState(0);

  const markResolved = useCallback((index: number) => {
    setResolved((prev) => Math.max(prev, index + 1));
  }, []);

  // Mount the next piece a few frames after the previous one resolved.
  useEffect(() => {
    if (!enabled || count >= pieces.length || resolved < count) return;
    let frames = 0;
    let id = 0;
    const tick = () => {
      frames += 1;
      if (frames >= FRAMES_BETWEEN) setCount((c) => Math.max(c, resolved + 1));
      else id = window.requestAnimationFrame(tick);
    };
    id = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(id);
  }, [enabled, count, resolved, pieces.length]);

  return (
    <>
      {pieces.slice(0, count).map((piece, i) => (
        <Suspense key={i} fallback={null}>
          {piece}
          <ResolvedAt index={i} onResolved={markResolved} />
        </Suspense>
      ))}
    </>
  );
}

function ResolvedAt({ index, onResolved }: { index: number; onResolved: (index: number) => void }) {
  const handle = useCallback(() => onResolved(index), [index, onResolved]);
  return <Resolved onResolved={handle} />;
}
