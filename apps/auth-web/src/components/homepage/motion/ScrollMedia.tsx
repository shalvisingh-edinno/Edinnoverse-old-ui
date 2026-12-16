'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export type ScrollMediaVariant =
  | 'wipe-up'
  | 'wipe-side'
  | 'circle'
  | 'zoom-out'
  | 'tilt-in'
  | 'curtain'
  | 'diamond'
  | 'spin-in';

const FROM: Record<ScrollMediaVariant, gsap.TweenVars> = {
  'wipe-up': {
    clipPath: 'inset(96% 0% 0% 0% round 28px)',
    scale: 1.4,
    y: 120,
    rotate: 4,
  },
  'wipe-side': {
    clipPath: 'inset(0% 94% 0% 0% round 28px)',
    scale: 1.3,
    x: -100,
    rotateY: -32,
  },
  circle: {
    clipPath: 'circle(4% at 50% 55%)',
    scale: 1.5,
    rotate: -8,
  },
  'zoom-out': {
    clipPath: 'inset(28% 32% 28% 32% round 80px)',
    scale: 0.55,
    rotate: -8,
  },
  'tilt-in': {
    clipPath: 'inset(20% 14% 20% 14% round 40px)',
    rotateX: 42,
    rotateY: -34,
    y: 140,
    scale: 0.78,
    opacity: 0.4,
  },
  curtain: {
    clipPath: 'inset(0% 0% 100% 0% round 24px)',
    scale: 1.25,
    y: 60,
  },
  diamond: {
    clipPath: 'polygon(50% 50%, 50% 50%, 50% 50%, 50% 50%)',
    scale: 0.6,
    rotate: 45,
  },
  'spin-in': {
    clipPath: 'inset(30% 30% 30% 30% round 100px)',
    scale: 0.5,
    rotate: -28,
    opacity: 0.3,
  },
};

const TO: Record<ScrollMediaVariant, gsap.TweenVars> = {
  'wipe-up': { clipPath: 'inset(0% 0% 0% 0% round 24px)', scale: 1, y: 0, rotate: 0, opacity: 1 },
  'wipe-side': { clipPath: 'inset(0% 0% 0% 0% round 24px)', scale: 1, x: 0, rotateY: 0, opacity: 1 },
  circle: { clipPath: 'circle(85% at 50% 50%)', scale: 1, rotate: 0, opacity: 1 },
  'zoom-out': { clipPath: 'inset(0% 0% 0% 0% round 24px)', scale: 1, rotate: 0, opacity: 1 },
  'tilt-in': {
    clipPath: 'inset(0% 0% 0% 0% round 24px)',
    rotateX: 0,
    rotateY: 0,
    y: 0,
    scale: 1,
    opacity: 1,
  },
  curtain: { clipPath: 'inset(0% 0% 0% 0% round 24px)', scale: 1, y: 0, opacity: 1 },
  diamond: {
    clipPath: 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)',
    scale: 1,
    rotate: 0,
    opacity: 1,
  },
  'spin-in': {
    clipPath: 'inset(0% 0% 0% 0% round 24px)',
    scale: 1,
    rotate: 0,
    opacity: 1,
  },
};

/** Cinematic scroll reveal for photos / media frames — sharp, high-transform. */
export function ScrollMedia({
  children,
  className = '',
  variant = 'wipe-up',
  parallax = 0.22,
}: {
  children: ReactNode;
  className?: string;
  variant?: ScrollMediaVariant;
  parallax?: number;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = wrap.current;
    const media = inner.current;
    if (!el || !media) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        el,
        { ...FROM[variant] },
        {
          ...TO[variant],
          ease: 'none',
          scrollTrigger: {
            trigger: el,
            start: 'top 95%',
            end: 'top 22%',
            scrub: 1.25,
          },
        },
      );

      if (parallax !== 0) {
        gsap.fromTo(
          media,
          { yPercent: -parallax * 120, scale: 1.18 },
          {
            yPercent: parallax * 120,
            scale: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: el,
              start: 'top bottom',
              end: 'bottom top',
              scrub: true,
            },
          },
        );
      }
    }, el);

    return () => ctx.revert();
  }, [variant, parallax]);

  return (
    <div
      ref={wrap}
      className={`relative overflow-hidden will-change-transform [transform-style:preserve-3d] ${className}`}
      style={{ perspective: 1400 }}
    >
      <div ref={inner} className="h-full w-full will-change-transform">
        {children}
      </div>
    </div>
  );
}
