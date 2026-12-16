'use client';

import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { getDiyPerformanceTier } from './devicePerformanceTier';

/** On by default in dev; in production opt in with ?perf=1 (or ?perf=0 to silence dev). */
export function isDiyPerfProbeEnabled(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const flag = new URLSearchParams(window.location.search).get('perf');
    if (flag === '1') return true;
    if (flag === '0') return false;
    return process.env.NODE_ENV !== 'production';
  } catch {
    return process.env.NODE_ENV !== 'production';
  }
}

type Snapshot = { programs: number; textures: number; geometries: number; calls: number; triangles: number };

/**
 * Attributes main-thread freezes to a cause: a jump in `programs` means shader
 * compilation, a jump in `textures` means GPU upload, and neither moving means
 * the time went to JavaScript (cloning, traversal, React commits).
 */
export function DiyPerfProbe() {
  const gl = useThree((s) => s.gl);
  const previous = useRef<Snapshot | null>(null);
  const current = useRef<Snapshot | null>(null);

  const read = (): Snapshot => ({
    programs: gl.info.programs?.length ?? 0,
    textures: gl.info.memory.textures,
    geometries: gl.info.memory.geometries,
    calls: gl.info.render.calls,
    triangles: gl.info.render.triangles,
  });

  const scene = useThree((s) => s.scene);
  const lightSignature = useRef<string | null>(null);
  const nextLightCheck = useRef(0);

  useFrame(({ clock }) => {
    current.current = read();

    // Light counts are part of every material's program key; a change here is
    // a full-scene recompile. Usually a light was unmounted or hidden on a
    // toggle — keep it mounted and visible, and set intensity 0 instead.
    const now = clock.getElapsedTime();
    // Scene root hidden = DiyShaderWarmup holding for a compile, not a toggle.
    if (now < nextLightCheck.current || !scene.visible) return;
    nextLightCheck.current = now + 0.5;
    const counts: Record<string, number> = {};
    scene.traverseVisible((object) => {
      const light = object as { isLight?: boolean; type: string };
      if (light.isLight) counts[light.type] = (counts[light.type] ?? 0) + 1;
    });
    const signature = Object.keys(counts)
      .sort()
      .map((type) => `${type}×${counts[type]}`)
      .join(' ');
    if (lightSignature.current !== null && signature !== lightSignature.current) {
      // eslint-disable-next-line no-console
      console.warn(
        `[diy-perf] visible light count changed: ${lightSignature.current || 'none'} → ${signature || 'none'}. ` +
          'Every material recompiles on this. Keep lights mounted + visible and drive intensity to 0.',
      );
    }
    lightSignature.current = signature;
  });

  useEffect(() => {
    // Console access for triangle / draw-call breakdowns while profiling.
    (window as unknown as { __diyScene?: unknown }).__diyScene = scene;
    previous.current = read();
    const tick = window.setInterval(() => {
      previous.current = current.current ?? read();
    }, 500);

    let observer: PerformanceObserver | null = null;
    try {
      observer = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (entry.duration < 150) continue;
          const before = previous.current ?? read();
          const after = read();
          const delta = (key: keyof Snapshot) => {
            const change = after[key] - before[key];
            return `${before[key]}→${after[key]}${change > 0 ? ` (+${change})` : ''}`;
          };
          // eslint-disable-next-line no-console
          console.warn(
            `[diy-perf] main thread blocked ${Math.round(entry.duration)}ms | ` +
              `shaders ${delta('programs')} | textures ${delta('textures')} | ` +
              `geometries ${delta('geometries')} | drawCalls ${after.calls} | tris ${after.triangles}`,
          );
          previous.current = after;
        }
      });
      observer.observe({ entryTypes: ['longtask'] });
    } catch {
      /* longtask unsupported (Safari/Firefox) — interval log below still helps */
    }

    // eslint-disable-next-line no-console
    console.info(
      `[diy-perf] probe active — tier "${getDiyPerformanceTier()}", ` +
        `dpr ${gl.getPixelRatio()}, shadows ${gl.shadowMap.enabled ? 'on' : 'off'}. ` +
        'Reproduce the freeze, then copy the [diy-perf] lines.',
    );

    return () => {
      window.clearInterval(tick);
      observer?.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gl]);

  return null;
}
