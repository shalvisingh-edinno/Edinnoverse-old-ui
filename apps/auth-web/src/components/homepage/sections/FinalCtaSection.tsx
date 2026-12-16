'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { FINAL_CTA } from '../content';
import { CTA_BACKGROUNDS } from '../assets';
import { Magnetic } from '../motion/Magnetic';

gsap.registerPlugin(ScrollTrigger);

const ease = [0.22, 1, 0.36, 1] as const;
const CYCLE_MS = 3000;

export function FinalCtaSection({
  loginHref,
  registerHref,
}: {
  loginHref: string;
  registerHref: string;
}) {
  const root = useRef<HTMLDivElement>(null);
  const [wordIdx, setWordIdx] = useState(0);
  const [opened, setOpened] = useState(false);

  useEffect(() => {
    const wordTimer = window.setInterval(() => {
      setWordIdx((i) => (i + 1) % CTA_BACKGROUNDS.length);
    }, CYCLE_MS);
    return () => window.clearInterval(wordTimer);
  }, []);

  useEffect(() => {
    const el = root.current;
    if (!el) return;

    const ctx = gsap.context(() => {
      gsap.set('.hp-final-curtain-l', { scaleX: 1, transformOrigin: 'left center' });
      gsap.set('.hp-final-curtain-r', { scaleX: 1, transformOrigin: 'right center' });
      gsap.set('.hp-final-iris', { scale: 0, opacity: 0.9 });
      gsap.set('.hp-final-canvas', { scale: 1.08, opacity: 0.4 });
      gsap.set('.hp-final-content > *', { y: 36, opacity: 0 });

      const tl = gsap.timeline({
        defaults: { ease: 'power3.out' },
        scrollTrigger: {
          trigger: el,
          start: 'top 78%',
          once: true,
          onEnter: () => setOpened(true),
        },
      });

      tl.to('.hp-final-iris', { scale: 2.6, opacity: 0, duration: 1.05, ease: 'power2.out' }, 0)
        .to('.hp-final-curtain-l', { scaleX: 0, duration: 0.95 }, 0.05)
        .to('.hp-final-curtain-r', { scaleX: 0, duration: 0.95 }, 0.05)
        .to('.hp-final-canvas', { scale: 1, opacity: 1, duration: 1.1 }, 0.1)
        .to('.hp-final-content > *', { y: 0, opacity: 1, duration: 0.65, stagger: 0.09 }, 0.35)
        .fromTo(
          '.hp-final-burst',
          { scale: 0.4, opacity: 0.7 },
          { scale: 1.8, opacity: 0, duration: 1.1, ease: 'power2.out' },
          0.2,
        );
    }, root);

    const refresh = window.setTimeout(() => ScrollTrigger.refresh(), 150);
    return () => {
      window.clearTimeout(refresh);
      ctx.revert();
    };
  }, []);

  const active = CTA_BACKGROUNDS[wordIdx];

  return (
    <div
      ref={root}
      id="final-cta"
      className="relative flex min-h-[min(88svh,640px)] items-center justify-center overflow-hidden px-5 py-14 md:px-8 md:py-16"
    >
      {/* Themed backgrounds synced to cycling word */}
      <div aria-hidden className="hp-final-canvas pointer-events-none absolute inset-0">
        <div className="absolute inset-0 bg-[#07102a]" />
        <AnimatePresence mode="sync">
          <motion.img
            key={active.src}
            src={active.src}
            alt=""
            className="absolute inset-0 h-full w-full object-cover"
            initial={{ opacity: 0, scale: 1.06 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.9, ease }}
            draggable={false}
          />
        </AnimatePresence>
        {/* Keep center dark so white/orange copy stays readable */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(7,16,42,0.78)_0%,rgba(7,16,42,0.55)_42%,rgba(7,16,42,0.72)_100%)]" />
        <div className="absolute inset-0 bg-gradient-to-b from-[#07102a]/55 via-transparent to-[#07102a]/75" />
      </div>

      {/* Open effect: curtains + iris burst */}
      <div aria-hidden className="pointer-events-none absolute inset-0 z-20">
        <div className="hp-final-curtain-l absolute inset-y-0 left-0 w-1/2 bg-[#050b1c]" />
        <div className="hp-final-curtain-r absolute inset-y-0 right-0 w-1/2 bg-[#050b1c]" />
        <div className="hp-final-iris absolute left-1/2 top-1/2 h-[40vmin] w-[40vmin] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,#F5A623_0%,#1A2B8C_45%,transparent_70%)]" />
        <div className="hp-final-burst absolute left-1/2 top-1/2 h-[28vmin] w-[28vmin] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#F5A623]/50" />
      </div>

      <div className="hp-final-content relative z-10 mx-auto flex w-full max-w-3xl flex-col items-center text-center">
        <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/20 bg-black/25 px-3.5 py-1.5 backdrop-blur-md">
          <span className="relative flex h-1.5 w-1.5">
            <span className="absolute inset-0 animate-ping rounded-full bg-[#F5A623] opacity-70" />
            <span className="relative h-1.5 w-1.5 rounded-full bg-[#F5A623]" />
          </span>
          <span className="text-[10px] font-bold uppercase tracking-[0.26em] text-white/90">
            {FINAL_CTA.eyebrow}
          </span>
        </div>

        <p className="hp-display text-sm font-semibold tracking-[0.2em] text-[#F5A623] uppercase sm:text-base">
          Edinnoverse
        </p>

        <h2 className="hp-display mt-2 text-4xl font-semibold leading-[1.08] text-white drop-shadow-[0_8px_24px_rgba(0,0,0,0.45)] sm:text-5xl md:text-6xl">
          Enter the
          <br />
          <span className="relative inline-block">
            <span className="bg-gradient-to-r from-white via-[#F5A623] to-white bg-clip-text text-transparent">
              Edinnoverse
            </span>
            <motion.span
              aria-hidden
              className="absolute -bottom-1 left-0 h-[3px] w-full origin-left rounded-full bg-gradient-to-r from-transparent via-[#F5A623] to-transparent"
              initial={{ scaleX: 0 }}
              animate={opened ? { scaleX: 1 } : { scaleX: 0 }}
              transition={{ duration: 0.85, ease, delay: 0.55 }}
            />
          </span>
        </h2>

        <div className="mt-5 flex h-10 items-center justify-center gap-2 text-sm text-white/80 sm:text-base">
          <span>Ready to</span>
          <span className="relative inline-flex h-9 min-w-[7.5rem] items-center justify-center overflow-hidden rounded-lg border border-white/20 bg-black/35 px-3 backdrop-blur-md">
            <AnimatePresence mode="wait">
              <motion.span
                key={active.word}
                className="absolute font-bold text-[#F5A623]"
                initial={{ y: 18, opacity: 0, scale: 0.92 }}
                animate={{ y: 0, opacity: 1, scale: 1 }}
                exit={{ y: -18, opacity: 0, scale: 1.04 }}
                transition={{ duration: 0.45, ease }}
              >
                {active.word}
              </motion.span>
            </AnimatePresence>
          </span>
        </div>

        <p className="mt-4 max-w-md text-sm leading-relaxed text-white/75 sm:text-[15px]">{FINAL_CTA.body}</p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link
            href={loginHref}
            className="rounded-xl border border-white/25 bg-black/25 px-5 py-2.5 text-sm font-semibold text-white/95 backdrop-blur-md transition hover:bg-white/15"
          >
            {FINAL_CTA.signIn}
          </Link>
          <Magnetic strength={0.24}>
            <Link
              href={registerHref}
              data-cursor="magnetic"
              className="group relative inline-flex overflow-hidden rounded-xl bg-gradient-to-r from-orange-500 to-[#F5A623] px-6 py-2.5 text-sm font-bold text-[#1A2B8C] shadow-[0_16px_40px_-12px_rgba(245,166,35,0.65)] transition hover:from-orange-400 hover:to-orange-500"
            >
              <span className="relative z-10">{FINAL_CTA.signUp}</span>
              <span
                aria-hidden
                className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/45 to-transparent transition duration-700 group-hover:translate-x-full"
              />
            </Link>
          </Magnetic>
        </div>

        <div className="mt-8 flex items-center gap-2" aria-hidden>
          {CTA_BACKGROUNDS.map((item, i) => (
            <motion.span
              key={item.word}
              className="h-1.5 rounded-full"
              animate={{
                width: i === wordIdx ? 22 : 6,
                backgroundColor: i === wordIdx ? '#F5A623' : 'rgba(255,255,255,0.28)',
              }}
              transition={{ duration: 0.35, ease }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
