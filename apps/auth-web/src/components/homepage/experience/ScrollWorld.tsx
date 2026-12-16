'use client';

import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { PALETTE } from '../content';

gsap.registerPlugin(ScrollTrigger);

const SECTION_COLORS: { trigger: string; color: string }[] = [
  { trigger: '#top', color: '#f0f9ff' },
  { trigger: '#journey', color: '#ecfeff' },
  { trigger: '#experience', color: PALETTE.background },
  { trigger: '#domains', color: '#0c1640' },
  // Reset to light after domains — Audience/Method have transparent sections
  { trigger: '#audience', color: PALETTE.background },
  { trigger: '#platform', color: '#e7eef9' },
  { trigger: '#schools', color: PALETTE.muted },
  { trigger: '#final-cta', color: '#0a1433' },
];

export function ScrollWorld() {
  const shell = useRef<HTMLDivElement>(null);
  const orbA = useRef<HTMLDivElement>(null);
  const orbB = useRef<HTMLDivElement>(null);
  const grid = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      SECTION_COLORS.forEach(({ trigger, color }) => {
        ScrollTrigger.create({
          trigger,
          start: 'top 55%',
          end: 'bottom 45%',
          onEnter: () => gsap.to(shell.current, { backgroundColor: color, duration: 0.7, overwrite: 'auto' }),
          onEnterBack: () => gsap.to(shell.current, { backgroundColor: color, duration: 0.7, overwrite: 'auto' }),
        });
      });

      gsap.to(orbA.current, {
        xPercent: 45,
        yPercent: 70,
        scale: 1.7,
        ease: 'none',
        scrollTrigger: { scrub: 1.2, start: 'top top', end: 'bottom bottom', trigger: document.documentElement },
      });
      gsap.to(orbB.current, {
        xPercent: -55,
        yPercent: -45,
        scale: 1.5,
        ease: 'none',
        scrollTrigger: { scrub: 1.4, start: 'top top', end: 'bottom bottom', trigger: document.documentElement },
      });
      gsap.fromTo(
        grid.current,
        { backgroundPosition: '0px 0px' },
        {
          backgroundPosition: '160px 220px',
          ease: 'none',
          scrollTrigger: { scrub: true, start: 'top top', end: 'bottom bottom', trigger: document.documentElement },
        },
      );
    });

    return () => ctx.revert();
  }, []);

  return (
    <div ref={shell} className="pointer-events-none fixed inset-0 z-0 overflow-hidden" style={{ backgroundColor: PALETTE.background }}>
      <div
        ref={orbA}
        className="absolute left-[-10%] top-[10%] h-[55vmax] w-[55vmax] rounded-full opacity-50"
        style={{ background: 'radial-gradient(circle, rgba(26,43,140,0.28), transparent 62%)' }}
      />
      <div
        ref={orbB}
        className="absolute bottom-[-15%] right-[-10%] h-[50vmax] w-[50vmax] rounded-full opacity-50"
        style={{ background: 'radial-gradient(circle, rgba(245,166,35,0.22), transparent 62%)' }}
      />
      <div
        ref={grid}
        className="absolute inset-0 opacity-20 will-change-transform"
        style={{
          backgroundImage:
            'linear-gradient(rgba(26,43,140,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(26,43,140,0.1) 1px, transparent 1px)',
          backgroundSize: '72px 72px',
          maskImage: 'radial-gradient(ellipse at center, black 25%, transparent 78%)',
        }}
      />
    </div>
  );
}
