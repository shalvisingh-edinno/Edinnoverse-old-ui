'use client';

import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/** Cinematic scroll-scrubbed video — mask, radius morph, parallax zoom. Sharp only. */
export function ScrollVideo({
  src,
  className = '',
  poster,
  intensity = 1,
}: {
  src: string;
  className?: string;
  poster?: string;
  intensity?: number;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const el = wrap.current;
    const vid = video.current;
    if (!el || !vid) return;

    vid.muted = true;
    vid.playsInline = true;
    const play = () => {
      const p = vid.play();
      if (p?.catch) p.catch(() => undefined);
    };
    play();
    vid.addEventListener('loadeddata', play);

    const ctx = gsap.context(() => {
      gsap.fromTo(
        el,
        {
          borderRadius: 64 * intensity,
          scale: 0.68,
          rotate: -4.5 * intensity,
          y: 110,
          clipPath: 'inset(22% 28% 22% 28% round 64px)',
          boxShadow: '0 0 0 rgba(26,43,140,0)',
        },
        {
          borderRadius: 16,
          scale: 1,
          rotate: 0,
          y: 0,
          clipPath: 'inset(0% 0% 0% 0% round 16px)',
          boxShadow: '0 50px 100px -40px rgba(15,23,60,0.55)',
          ease: 'none',
          scrollTrigger: {
            trigger: el,
            start: 'top 98%',
            end: 'top 20%',
            scrub: 1.3,
          },
        },
      );

      gsap.fromTo(
        vid,
        { scale: 1.45, yPercent: -12 },
        {
          scale: 1.02,
          yPercent: 10,
          ease: 'none',
          scrollTrigger: {
            trigger: el,
            start: 'top bottom',
            end: 'bottom top',
            scrub: true,
          },
        },
      );
    }, el);

    return () => {
      vid.removeEventListener('loadeddata', play);
      ctx.revert();
    };
  }, [src, intensity]);

  return (
    <div ref={wrap} className={`relative overflow-hidden will-change-transform ${className}`}>
      <video
        ref={video}
        src={src}
        poster={poster}
        muted
        loop
        playsInline
        preload="metadata"
        className="h-full w-full object-cover will-change-transform"
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-transparent" />
    </div>
  );
}
