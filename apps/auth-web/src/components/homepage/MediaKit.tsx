'use client';

import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CutoutImg } from './CutoutImg';
import { EDIBOT, MEDIA } from './assets';

export const GENERATED_SCENES = [
  {
    src: '/scenes/sim.png',
    video: MEDIA.simVideo,
    title: '3D Simulation Studio',
    caption: 'Test robots in physics-accurate worlds before they hit hardware.' },
  {
    src: '/scenes/mentor.png',
    video: MEDIA.mentorVideo,
    title: 'Edibot Mentoring',
    caption: 'A personal AI coach that guides without giving away the answer.' },
  {
    src: '/scenes/hardware.png',
    video: MEDIA.hardwareVideo,
    title: 'DIY Hardware Lab',
    caption: 'From kit assembly to sensors — real engineering for every grade.' },
] as const;

/** Real MP4 — always muted autoplay loop. */
export function AutoPlayVideo({
  src = MEDIA.platformVideo,
  className = '',
  label = 'Edinnoverse platform',
  poster }: {
  src?: string;
  className?: string;
  label?: string;
  poster?: string;
}) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.muted = true;
    el.defaultMuted = true;
    el.playsInline = true;
    const attempt = () => {
      const p = el.play();
      if (p && typeof p.catch === 'function') p.catch(() => undefined);
    };
    attempt();
    el.addEventListener('loadeddata', attempt);
    el.addEventListener('canplay', attempt);
    const onVis = () => {
      if (document.visibilityState === 'visible') attempt();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      el.removeEventListener('loadeddata', attempt);
      el.removeEventListener('canplay', attempt);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [src]);

  return (
    <video
      ref={ref}
      className={className}
      src={src}
      poster={poster}
      autoPlay
      muted
      loop
      playsInline
      preload="auto"
      aria-label={label}
    />
  );
}

/** Autoplaying cinematic video reel from generated Edinnoverse scenes. */
export function AutoPlaySceneReel({
  className = '',
  intervalMs = 5200 }: {
  className?: string;
  intervalMs?: number;
}) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      setIndex((v) => (v + 1) % GENERATED_SCENES.length);
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs]);

  const scene = GENERATED_SCENES[index];

  return (
    <div className={`relative overflow-hidden rounded-[1.5rem] bg-black ${className}`}>
      <AnimatePresence mode="wait">
        <motion.div
          key={scene.video}
          className="absolute inset-0"
          initial={{ opacity: 0, scale: 1.08 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 1.04 }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        >
          <AutoPlayVideo
            src={scene.video}
            poster={scene.src}
            className="h-full w-full object-cover"
            label={scene.title}
          />
        </motion.div>
      </AnimatePresence>
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
      <div className="absolute left-3 top-3 z-10 flex items-center gap-2 rounded-full bg-black/45 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white backdrop-blur">
        <span className="relative flex h-2 w-2">
          <span className="absolute inset-0 animate-ping rounded-full bg-red-400 opacity-75" />
          <span className="relative h-2 w-2 rounded-full bg-red-500" />
        </span>
        Autoplay
      </div>
      <div className="absolute bottom-0 left-0 right-0 z-10 p-4">
        <p className="hp-display text-lg font-bold text-white">{scene.title}</p>
        <p className="mt-1 text-xs text-white/80">{scene.caption}</p>
        <div className="mt-3 flex gap-1.5">
          {GENERATED_SCENES.map((s, i) => (
            <span
              key={s.src}
              className={`h-1 flex-1 rounded-full ${i === index ? 'bg-[var(--hp-cta)]' : 'bg-white/30' }`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

/** Movable Edibots that bounce / orbit around a section. */
export function MovingEdibotParade({ className = '' }: { className?: string }) {
  const bots = [
    { src: EDIBOT.smile, x: '4%', y: '12%', size: 72, delay: 0 },
    { src: EDIBOT.playful, x: '78%', y: '8%', size: 88, delay: 0.3 },
    { src: EDIBOT.happy, x: '12%', y: '58%', size: 80, delay: 0.6 },
    { src: EDIBOT.love, x: '82%', y: '55%', size: 76, delay: 0.9 },
    { src: EDIBOT.confident, x: '46%', y: '70%', size: 70, delay: 1.1 },
  ];

  return (
    <div aria-hidden className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}>
      {bots.map((bot, i) => (
        <motion.div
          key={bot.src + i}
          className="absolute"
          style={{ left: bot.x, top: bot.y, width: bot.size, height: bot.size }}
          animate={{
            y: [0, -28, 10, -18, 0],
            x: [0, 22, -14, 16, 0],
            rotate: [0, 14, -12, 8, 0],
            scale: [1, 1.12, 0.92, 1.08, 1]}}
          transition={{
            duration: 4.8 + i * 0.45,
            delay: bot.delay,
            repeat: Infinity,
            ease: 'easeInOut' }}
        >
          <CutoutImg src={bot.src} alt="" className="h-full w-full object-contain drop-shadow-[0_18px_30px_rgba(26,43,140,0.35)]" />
        </motion.div>
      ))}
    </div>
  );
}

export function BouncyEdibot({
  src,
  className = '',
  size = 96 }: {
  src: string;
  className?: string;
  size?: number;
}) {
  return (
    <motion.div
      className={className}
      style={{ width: size, height: size }}
      animate={{ y: [0, -18, 0], rotate: [0, 10, -8, 0], scale: [1, 1.06, 1] }}
      transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
      whileHover={{ scale: 1.2, rotate: 14 }}
      whileTap={{ scale: 0.92 }}
      drag
      dragConstraints={{ left: -80, right: 80, top: -60, bottom: 60 }}
      dragElastic={0.55}
    >
      <CutoutImg src={src} alt="" className="pointer-events-none h-full w-full object-contain drop-shadow-xl" />
    </motion.div>
  );
}

/** Edibots that walk horizontally across a strip. */
export function WalkingEdibotStrip({ className = '' }: { className?: string }) {
  const walkers = [
    { src: EDIBOT.smile, delay: 0 },
    { src: EDIBOT.playful, delay: 1.2 },
    { src: EDIBOT.happy, delay: 2.4 },
    { src: EDIBOT.love, delay: 3.6 },
  ];

  return (
    <div className={`relative h-28 overflow-hidden ${className}`}>
      {walkers.map((w, i) => (
        <motion.div
          key={w.src + i}
          className="absolute bottom-2"
          style={{ width: 64, height: 64 }}
          initial={{ left: '-10%' }}
          animate={{ left: ['-10%', '110%'], y: [0, -10, 0, -8, 0], rotate: [0, 6, -6, 4, 0] }}
          transition={{ duration: 14 + i * 1.5, delay: w.delay, repeat: Infinity, ease: 'linear' }}
        >
          <CutoutImg src={w.src} alt="" className="h-full w-full object-contain drop-shadow-lg" />
        </motion.div>
      ))}
    </div>
  );
}
