'use client';

import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

type Mode = 'chars' | 'words';

export function SplitHeading({
  text,
  as: Tag = 'h2',
  className = '',
  mode = 'chars',
  delay = 0,
  scrub }: {
  text: string;
  as?: 'h1' | 'h2' | 'h3' | 'p';
  className?: string;
  mode?: Mode;
  delay?: number;
  scrub?: boolean | number;
}) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const parts =
      mode === 'words'
        ? text.split(/(\s+)/).filter(Boolean)
        : Array.from(text);

    el.innerHTML = parts
      .map((part) => {
        if (mode === 'words' && /^\s+$/.test(part)) return part;
        const safe = part.replace(/</g, '&lt;').replace(/>/g, '&gt;');
        return `<span class="hp-split-unit inline-block will-change-transform">${safe === ' ' ? '&nbsp;' : safe}</span>`;
      })
      .join('');

    const units = el.querySelectorAll('.hp-split-unit');
    gsap.set(units, { yPercent: 120, rotateX: -70, opacity: 0 });

    const tween = gsap.to(units, {
      yPercent: 0,
      rotateX: 0,
      opacity: 1,
      duration: 1.1,
      stagger: mode === 'chars' ? 0.018 : 0.06,
      ease: 'power4.out',
      delay,
      scrollTrigger: scrub
        ? {
            trigger: el,
            start: 'top 85%',
            end: 'top 35%',
            scrub: typeof scrub === 'number' ? scrub : 1 }
        : {
            trigger: el,
            start: 'top 88%',
            once: true }});

    return () => {
      tween.scrollTrigger?.kill();
      tween.kill();
    };
  }, [text, mode, delay, scrub]);

  return <Tag ref={ref as never} className={`perspective-[800px] ${className}`} />;
}
