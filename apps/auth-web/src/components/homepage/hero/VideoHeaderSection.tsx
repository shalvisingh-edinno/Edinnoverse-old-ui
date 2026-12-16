'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { VIDEO_HEADER } from '../content';
import { MEDIA } from '../assets';

gsap.registerPlugin(ScrollTrigger);

const ease = [0.22, 1, 0.36, 1] as const;
const TITLE_CHARS = Array.from(VIDEO_HEADER.title);

function seededParticles(count: number) {
  return Array.from({ length: count }, (_, i) => {
    const n = (i * 9973) % 1000;
    return {
      id: i,
      left: `${(n % 97) + 1.5}%`,
      bottom: `${(i * 17) % 55}%`,
      size: 1.5 + (n % 5) * 0.45,
      delay: (i % 12) * 0.55,
      duration: 5.5 + (n % 40) / 10,
      color: i % 3 === 0 ? 'rgba(245,166,35,0.85)' : 'rgba(160,190,255,0.75)',
    };
  });
}

const METEORS = [
  { top: '8%', left: '-5%', delay: '0s', dur: '5.2s' },
  { top: '22%', left: '15%', delay: '2.1s', dur: '4.6s' },
  { top: '12%', left: '40%', delay: '3.8s', dur: '5.8s' },
];

function SideCue({
  href,
  label,
  side,
  accent,
}: {
  href: string;
  label: string;
  side: 'left' | 'right';
  accent: 'orange' | 'blue';
}) {
  const isLeft = side === 'left';
  const color = accent === 'orange' ? '#F5A623' : '#8eb0ff';

  return (
    <motion.a
      href={href}
      data-cursor="magnetic"
      className={`vh-side-cue absolute top-[38%] z-20 hidden w-[7.5rem] flex-col items-center gap-3 md:flex ${
        isLeft ? 'left-2 lg:left-4' : 'right-2 lg:right-4'
      }`}
      initial={{ opacity: 0, y: -12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.7, ease, delay: isLeft ? 0.75 : 0.9 }}
    >
      <span
        className="text-center text-[11px] font-semibold uppercase tracking-[0.22em] transition hover:opacity-100"
        style={{ color, writingMode: 'horizontal-tb' }}
      >
        {label}
      </span>

      {/* Pointer shaft down to the bottom */}
      <span className="relative flex h-[min(28vh,220px)] w-px flex-col items-center">
        <span
          className="vh-side-line absolute inset-0 origin-top"
          style={{
            background: `linear-gradient(to bottom, ${color}, transparent)`,
          }}
        />
        <span
          className="vh-side-dot absolute left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full"
          style={{
            background: color,
            boxShadow: `0 0 10px ${color}`,
            animationDelay: isLeft ? '0s' : '1.1s',
          }}
        />
      </span>

      <span className="vh-side-chevron flex flex-col items-center gap-0.5" style={{ color }} aria-hidden>
        <span className="text-xs leading-none opacity-40">˅</span>
        <span className="text-sm leading-none">˅</span>
      </span>
    </motion.a>
  );
}

export function VideoHeaderSection() {
  const rootRef = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(true);
  const [ready, setReady] = useState(false);
  const particles = useMemo(() => seededParticles(28), []);

  useEffect(() => {
    const t = window.setTimeout(() => setReady(true), 80);
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = true;
    void v.play().catch(() => setPlaying(false));
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const ctx = gsap.context(() => {
      const exit = {
        trigger: root,
        start: 'top top',
        end: 'bottom top',
        scrub: 1.05,
      };

      gsap.to('.vh-copy', {
        yPercent: -28,
        opacity: 0,
        scale: 0.94,
        ease: 'none',
        scrollTrigger: exit,
      });

      gsap.to('.vh-stage', {
        yPercent: 12,
        scale: 0.88,
        opacity: 0.35,
        ease: 'none',
        scrollTrigger: exit,
      });

      gsap.to('.vh-bg-canvas', {
        opacity: 0.25,
        scale: 1.08,
        ease: 'none',
        scrollTrigger: exit,
      });

      gsap.to('.vh-side-cue', {
        opacity: 0,
        y: -40,
        ease: 'none',
        scrollTrigger: { ...exit, end: '55% top' },
      });

      gsap.fromTo(
        '.vh-exit-wash',
        { opacity: 0 },
        { opacity: 1, ease: 'none', scrollTrigger: { ...exit, start: '35% top', end: '85% top' } },
      );

      gsap.fromTo(
        '.vh-bridge-beam',
        { scaleX: 0.2, opacity: 0 },
        {
          scaleX: 1,
          opacity: 1,
          ease: 'none',
          scrollTrigger: { trigger: root, start: '60% top', end: 'bottom top', scrub: 1 },
        },
      );
    }, root);

    return () => ctx.revert();
  }, []);

  const togglePlay = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      void v.play();
      setPlaying(true);
    } else {
      v.pause();
      setPlaying(false);
    }
  };

  return (
    <section
      ref={rootRef}
      id="top"
      className="relative flex min-h-[100svh] flex-col overflow-hidden bg-[#070d24] pt-[4.5rem] sm:pt-[4.75rem]"
    >
      {/* Rich background canvas — sits behind everything, never on the video */}
      <div aria-hidden className="vh-bg-canvas pointer-events-none absolute inset-0 z-0 overflow-hidden">
        <div className="vh-bg-aurora absolute left-[-18%] top-[-22%] h-[52vmax] w-[52vmax] rounded-full bg-[radial-gradient(circle,rgba(26,43,140,0.7),transparent_68%)] blur-3xl" />
        <div className="vh-bg-aurora-b absolute right-[-16%] top-[8%] h-[44vmax] w-[44vmax] rounded-full bg-[radial-gradient(circle,rgba(245,166,35,0.28),transparent_68%)] blur-3xl" />
        <div className="vh-bg-aurora-c absolute bottom-[-20%] left-[18%] h-[40vmax] w-[40vmax] rounded-full bg-[radial-gradient(circle,rgba(80,120,255,0.35),transparent_70%)] blur-3xl" />

        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_35%,rgba(7,13,36,0.55)_100%)]" />

        <motion.div
          className="absolute inset-[-20%] opacity-[0.09]"
          style={{
            backgroundImage:
              'linear-gradient(rgba(255,255,255,0.45) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.45) 1px, transparent 1px)',
            backgroundSize: '56px 56px',
          }}
          animate={{ x: [0, 56], y: [0, 56] }}
          transition={{ duration: 22, repeat: Infinity, ease: 'linear' }}
        />

        <div className="absolute left-[-12%] top-[18%] h-[46vmin] w-[46vmin]">
          <div className="vh-bg-ring absolute inset-0 rounded-full border border-white/10">
            <span className="absolute left-1/2 top-0 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#F5A623] shadow-[0_0_14px_#F5A623]" />
          </div>
          <div className="vh-bg-ring-slow absolute inset-[12%] rounded-full border border-[#F5A623]/30 border-dashed">
            <span className="absolute bottom-0 left-1/2 h-1.5 w-1.5 -translate-x-1/2 translate-y-1/2 rounded-full bg-white/80 shadow-[0_0_8px_white]" />
          </div>
          <div className="vh-bg-ring-pulse absolute inset-[28%] rounded-full border border-[#5b7cff]/40" />
        </div>
        <div className="absolute right-[-10%] bottom-[8%] h-[38vmin] w-[38vmin]">
          <div className="vh-bg-ring-slow absolute inset-0 rounded-full border border-white/10">
            <span className="absolute left-1/2 top-0 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#8eb0ff] shadow-[0_0_12px_#8eb0ff]" />
          </div>
          <div className="vh-bg-ring absolute inset-[18%] rounded-full border border-[#5b7cff]/25 border-dashed">
            <span className="absolute bottom-0 left-1/2 h-1.5 w-1.5 -translate-x-1/2 translate-y-1/2 rounded-full bg-[#F5A623]/90 shadow-[0_0_10px_#F5A623]" />
          </div>
        </div>

        {particles.map((p) => (
          <span
            key={p.id}
            className="vh-bg-particle absolute rounded-full"
            style={{
              left: p.left,
              bottom: p.bottom,
              width: p.size,
              height: p.size,
              background: p.color,
              animationDelay: `${p.delay}s`,
              animationDuration: `${p.duration}s`,
              boxShadow: `0 0 ${p.size * 3}px ${p.color}`,
            }}
          />
        ))}

        {METEORS.map((m, i) => (
          <span
            key={i}
            className="vh-bg-meteor absolute h-px w-28 origin-left bg-gradient-to-r from-white via-[#F5A623] to-transparent"
            style={{
              top: m.top,
              left: m.left,
              animationDelay: m.delay,
              animationDuration: m.dur,
            }}
          />
        ))}

        <motion.div
          className="absolute left-0 top-[28%] h-px w-full bg-gradient-to-r from-transparent via-[#F5A623]/35 to-transparent"
          animate={{ opacity: [0.15, 0.7, 0.15], scaleX: [0.4, 1, 0.4] }}
          transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.div
          className="absolute left-0 top-[72%] h-px w-full bg-gradient-to-r from-transparent via-[#6b8fff]/30 to-transparent"
          animate={{ opacity: [0.1, 0.55, 0.1], scaleX: [0.55, 1, 0.55] }}
          transition={{ duration: 5.8, repeat: Infinity, ease: 'easeInOut', delay: 1.2 }}
        />

        <motion.div
          className="absolute left-1/2 top-[42%] h-[28vmax] w-[28vmax] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(245,166,35,0.12),transparent_70%)]"
          animate={{ scale: [0.85, 1.15, 0.85], opacity: [0.35, 0.7, 0.35] }}
          transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
        />
      </div>

      {/* Left / right side cues — text + line pointing down */}
      <SideCue
        href={VIDEO_HEADER.ctaHref}
        label={VIDEO_HEADER.cta}
        side="left"
        accent="orange"
      />
      <SideCue href="#platform" label="Platform" side="right" accent="blue" />

      <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col px-5 pb-5 md:px-8 md:pb-6">
        <div className="vh-copy mx-auto w-full max-w-3xl shrink-0 pt-2 text-center sm:pt-3">
          <h1
            className="hp-display whitespace-nowrap text-[clamp(2rem,6vw,3.75rem)] font-semibold tracking-tight text-white"
            style={{ perspective: 900 }}
          >
            {TITLE_CHARS.map((ch, i) => (
              <motion.span
                key={`${ch}-${i}`}
                className="inline-block origin-bottom will-change-transform"
                style={{ transformStyle: 'preserve-3d' }}
                initial={{ opacity: 0, y: '0.7em', rotateX: -80 }}
                animate={ready ? { opacity: 1, y: '0em', rotateX: 0 } : undefined}
                transition={{ duration: 0.65, ease, delay: 0.12 + i * 0.04 }}
              >
                {ch === ' ' ? '\u00A0' : ch}
              </motion.span>
            ))}
          </h1>

          <motion.div
            className="mx-auto mt-2.5 h-[2px] w-[min(180px,42%)] origin-center rounded-full bg-gradient-to-r from-transparent via-[#F5A623] to-transparent"
            initial={{ scaleX: 0, opacity: 0 }}
            animate={{ scaleX: 1, opacity: 1 }}
            transition={{ duration: 0.7, ease, delay: 0.7 }}
          />

          <motion.p
            className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-white sm:text-[15px]"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease, delay: 0.55 }}
          >
            {VIDEO_HEADER.body}
          </motion.p>

          {/* Mobile-only compact side cues */}
          <motion.div
            className="mt-4 flex items-start justify-between gap-4 px-1 md:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.7 }}
          >
            <a
              href={VIDEO_HEADER.ctaHref}
              className="flex flex-1 flex-col items-center gap-2 text-center"
            >
              <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F5A623]">
                {VIDEO_HEADER.cta}
              </span>
              <span className="relative h-10 w-px bg-gradient-to-b from-[#F5A623] to-transparent">
                <span className="vh-side-dot absolute left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-[#F5A623]" />
              </span>
              <span className="vh-side-chevron text-[#F5A623]" aria-hidden>
                ˅
              </span>
            </a>
            <a href="#platform" className="flex flex-1 flex-col items-center gap-2 text-center">
              <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#8eb0ff]">
                See the platform
              </span>
              <span className="relative h-10 w-px bg-gradient-to-b from-[#8eb0ff] to-transparent">
                <span
                  className="vh-side-dot absolute left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-[#8eb0ff]"
                  style={{ animationDelay: '1.1s' }}
                />
              </span>
              <span className="vh-side-chevron text-[#8eb0ff]" aria-hidden>
                ˅
              </span>
            </a>
          </motion.div>
        </div>

        {/* Video — clean, no motion overlays */}
        <div className="vh-stage relative mx-auto mt-4 flex min-h-0 w-full max-w-[920px] flex-1 flex-col will-change-transform sm:mt-5">
          <div className="relative min-h-0 flex-1 overflow-hidden rounded-xl border border-white/15 bg-[#0b1229] shadow-[0_22px_60px_-30px_rgba(0,0,0,0.85)] sm:rounded-2xl">
            <video
              ref={videoRef}
              className="absolute inset-0 h-full w-full object-cover"
              src={MEDIA.heroVideo}
              autoPlay
              muted
              loop
              playsInline
              preload="auto"
              onClick={togglePlay}
            />

            <div className="absolute left-3 top-3 z-10 flex items-center gap-1.5 rounded-full border border-white/15 bg-black/40 px-2.5 py-1 backdrop-blur-md">
              <span className="h-1.5 w-1.5 rounded-full bg-[#ff5f57]" />
              <span className="h-1.5 w-1.5 rounded-full bg-[#febc2e]" />
              <span className="h-1.5 w-1.5 rounded-full bg-[#28c840]" />
              <span className="ml-0.5 text-[9px] font-semibold uppercase tracking-[0.12em] text-white/55">
                Preview
              </span>
            </div>

            <button
              type="button"
              onClick={togglePlay}
              aria-label={playing ? 'Pause video' : 'Play video'}
              className="absolute bottom-3 right-3 z-10 inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-black/45 px-2.5 py-1.5 text-[11px] font-semibold text-white backdrop-blur-md transition hover:bg-black/60"
            >
              <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#F5A623] text-[8px] font-bold text-[#1A2B8C]">
                {playing ? 'II' : '▶'}
              </span>
              {playing ? 'Pause' : 'Play'}
            </button>
          </div>
        </div>
      </div>

      {/* Scroll-exit wash into the light intro */}
      <div
        aria-hidden
        className="vh-exit-wash pointer-events-none absolute inset-x-0 bottom-0 z-20 h-[42%] bg-gradient-to-b from-transparent via-[#E8F4FD]/55 to-[#E8F4FD] opacity-0"
      />
      <div
        aria-hidden
        className="vh-bridge-beam pointer-events-none absolute bottom-6 left-1/2 z-30 h-[2px] w-[min(420px,70%)] origin-center -translate-x-1/2 rounded-full bg-gradient-to-r from-transparent via-[#F5A623] to-transparent opacity-0"
      />
    </section>
  );
}
