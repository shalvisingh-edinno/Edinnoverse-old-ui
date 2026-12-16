'use client';

import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { EDIBOT_GALLERY } from '../assets';
import { CutoutImg } from '../CutoutImg';

gsap.registerPlugin(ScrollTrigger);

export function InfiniteMarquee() {
  const root = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const row = [...EDIBOT_GALLERY, ...EDIBOT_GALLERY, ...EDIBOT_GALLERY];

  useEffect(() => {
    const el = root.current;
    const rail = track.current;
    if (!el || !rail) return;

    const ctx = gsap.context(() => {
      gsap.to(rail, {
        xPercent: -33.333,
        ease: 'none',
        duration: 22,
        repeat: -1,
      });

      gsap.fromTo(
        el,
        { scale: 0.92, rotateX: 12 },
        {
          scale: 1.04,
          rotateX: 0,
          ease: 'none',
          scrollTrigger: {
            trigger: el,
            start: 'top 90%',
            end: 'top 30%',
            scrub: 1,
          },
        },
      );

      gsap.utils.toArray<HTMLElement>('.hp-mq-item').forEach((item, i) => {
        gsap.to(item, {
          y: i % 2 === 0 ? -14 : 14,
          rotate: i % 2 === 0 ? 8 : -8,
          ease: 'sine.inOut',
          duration: 2 + (i % 4) * 0.25,
          yoyo: true,
          repeat: -1,
        });
      });
    }, el);

    return () => ctx.revert();
  }, []);

  return (
    <div
      ref={root}
      className="relative z-10 overflow-hidden border-y border-[#1A2B8C]/10 bg-white/70 py-7 will-change-transform [transform-style:preserve-3d]"
      style={{ perspective: 900 }}
    >
      <div ref={track} className="flex w-max gap-8 will-change-transform">
        {row.map((src, i) => (
          <div
            key={`${src}-${i}`}
            className="hp-mq-item flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl border border-[#D1D5DB] bg-white shadow-[0_16px_40px_-24px_rgba(26,43,140,0.45)]"
          >
            <CutoutImg src={src} alt="" className="h-14 w-14 object-contain" />
          </div>
        ))}
      </div>
    </div>
  );
}
