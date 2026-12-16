'use client';

import { useEffect, useRef } from 'react';
import gsap from 'gsap';

/** Premium custom cursor — desktop only. */
export function CustomCursor() {
  const dot = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fine = window.matchMedia('(pointer: fine)').matches;
    if (!fine || !dot.current || !ring.current) return;

    document.documentElement.classList.add('hp-cursor-none');

    const xTo = gsap.quickTo(dot.current, 'x', { duration: 0.15, ease: 'power3' });
    const yTo = gsap.quickTo(dot.current, 'y', { duration: 0.15, ease: 'power3' });
    const rxTo = gsap.quickTo(ring.current, 'x', { duration: 0.35, ease: 'power3' });
    const ryTo = gsap.quickTo(ring.current, 'y', { duration: 0.35, ease: 'power3' });

    const onMove = (e: MouseEvent) => {
      xTo(e.clientX);
      yTo(e.clientY);
      rxTo(e.clientX);
      ryTo(e.clientY);
    };

    const onOver = (e: MouseEvent) => {
      const t = e.target as HTMLElement | null;
      const interactive = t?.closest('a, button, [data-cursor="magnetic"]');
      if (interactive && ring.current) {
        gsap.to(ring.current, { scale: 2.4, borderColor: '#F5A623', duration: 0.35 });
      }
    };
    const onOut = (e: MouseEvent) => {
      const t = e.target as HTMLElement | null;
      const interactive = t?.closest('a, button, [data-cursor="magnetic"]');
      if (interactive && ring.current) {
        gsap.to(ring.current, { scale: 1, borderColor: 'rgba(26,43,140,0.45)', duration: 0.35 });
      }
    };

    window.addEventListener('mousemove', onMove);
    document.addEventListener('mouseover', onOver);
    document.addEventListener('mouseout', onOut);

    return () => {
      document.documentElement.classList.remove('hp-cursor-none');
      window.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseover', onOver);
      document.removeEventListener('mouseout', onOut);
    };
  }, []);

  return (
    <>
      <div
        ref={dot}
        className="pointer-events-none fixed left-0 top-0 z-[90] hidden h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#F5A623] mix-blend-difference md:block"
      />
      <div
        ref={ring}
        className="pointer-events-none fixed left-0 top-0 z-[89] hidden h-10 w-10 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[rgba(26,43,140,0.45)] md:block"
      />
    </>
  );
}
