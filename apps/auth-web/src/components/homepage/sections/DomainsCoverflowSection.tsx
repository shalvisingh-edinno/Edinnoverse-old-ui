'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { DOMAINS } from '../content';

export const DOMAIN_CARDS = [
  {
    id: 'agritech',
    title: 'AgriTech and Environmental Sustainability',
    image: '/domains/agri-tech.png',
  },
  {
    id: 'smart-infra',
    title: 'Smart Infra and Automation',
    image: '/domains/smart-infra.png',
  },
  {
    id: 'mobility',
    title: 'Mobility and Automotive Tech',
    image: '/domains/automotive-tech.png',
  },
  {
    id: 'defence',
    title: 'Defence Tech, Security & Disaster Management',
    image: '/domains/defence-tech.png',
  },
  {
    id: 'aerospace',
    title: 'Aerospace Tech',
    image: '/domains/aerospace.png',
  },
  {
    id: 'it-ai',
    title: 'Information Technology & AI',
    image: '/domains/ai-it.png',
  },
  {
    id: 'health',
    title: 'Health Tech',
    image: '/domains/health-tech.png',
  },
] as const;

const HOLD_MS = 1000;
const SETTLE_EPS = 0.002;
const CENTER_SCALE = 1.2;
const SIDE_SCALE = 0.72;

export function DomainsCoverflowSection() {
  const count = DOMAIN_CARDS.length;
  const angleStep = 360 / count;

  const display = useRef(0);
  const target = useRef(0);
  const direction = useRef<1 | -1>(1);
  const paused = useRef(false);
  const dragging = useRef(false);
  const settled = useRef(true);
  const dragStartX = useRef(0);
  const dragOrigin = useRef(0);
  const stageRef = useRef<HTMLDivElement>(null);
  const resumeTimer = useRef<number | null>(null);

  const [grabbing, setGrabbing] = useState(false);
  const [rx, setRx] = useState(340);
  const [rz, setRz] = useState(120);
  const [, setTick] = useState(0);
  const forcePaint = useCallback(() => setTick((t) => t + 1), []);

  const activeIndex = ((Math.round(display.current) % count) + count) % count;
  const isSettled = settled.current;

  useEffect(() => {
    const measure = () => {
      const w = window.innerWidth;
      setRx(Math.max(220, Math.min(520, w * 0.42)));
      setRz(Math.max(95, Math.min(140, w * 0.12)));
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, []);

  const bumpPause = useCallback((ms = 4500) => {
    paused.current = true;
    if (resumeTimer.current) window.clearTimeout(resumeTimer.current);
    resumeTimer.current = window.setTimeout(() => {
      paused.current = false;
    }, ms);
  }, []);

  const goTo = useCallback(
    (index: number, dir?: 1 | -1) => {
      const next = ((index % count) + count) % count;
      const cur = ((Math.round(display.current) % count) + count) % count;
      let delta = next - cur;
      if (delta > count / 2) delta -= count;
      if (delta < -count / 2) delta += count;
      if (dir === 1 && delta <= 0) delta += count;
      if (dir === -1 && delta >= 0) delta -= count;
      direction.current = dir ?? (delta >= 0 ? 1 : -1);
      target.current = Math.round(display.current) + delta;
      settled.current = false;
      forcePaint();
    },
    [count, forcePaint],
  );

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let settledAt = performance.now();
    const LERP = 8.5;

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      const diff = target.current - display.current;
      if (Math.abs(diff) > SETTLE_EPS) {
        settled.current = false;
        display.current += diff * Math.min(1, LERP * dt);
        forcePaint();
      } else {
        // Lock to exact integer — center card stays rock-solid while held
        const snapped = Math.round(target.current);
        const wasSettled = settled.current;
        if (!wasSettled || display.current !== snapped) {
          display.current = snapped;
          target.current = snapped;
          settled.current = true;
          settledAt = now;
          forcePaint();
        }
        if (!paused.current && !dragging.current && now - settledAt >= HOLD_MS) {
          target.current = snapped + direction.current;
          const idx = ((Math.round(target.current) % count) + count) % count;
          if (idx === count - 1) direction.current = -1;
          if (idx === 0) direction.current = 1;
          settled.current = false;
          settledAt = now;
          forcePaint();
        }
      }

      raf = window.requestAnimationFrame(loop);
    };

    raf = window.requestAnimationFrame(loop);
    return () => {
      window.cancelAnimationFrame(raf);
      if (resumeTimer.current) window.clearTimeout(resumeTimer.current);
    };
  }, [count, forcePaint]);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        bumpPause();
        goTo(activeIndex - 1, -1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        bumpPause();
        goTo(activeIndex + 1, 1);
      }
    };

    let wheelLock = false;
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) < 4 && Math.abs(e.deltaY) < 4) return;
      e.preventDefault();
      if (wheelLock) return;
      wheelLock = true;
      bumpPause();
      const dominant = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      const dir = (dominant > 0 ? 1 : -1) as 1 | -1;
      goTo(activeIndex + dir, dir);
      window.setTimeout(() => {
        wheelLock = false;
      }, 380);
    };

    el.addEventListener('keydown', onKey);
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      el.removeEventListener('keydown', onKey);
      el.removeEventListener('wheel', onWheel);
    };
  }, [activeIndex, bumpPause, goTo]);

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    dragging.current = true;
    settled.current = false;
    setGrabbing(true);
    bumpPause(5500);
    dragStartX.current = e.clientX;
    dragOrigin.current = display.current;
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging.current) return;
    const delta = e.clientX - dragStartX.current;
    display.current = dragOrigin.current - delta / 160;
    target.current = display.current;
    forcePaint();
  };

  const endDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging.current) return;
    dragging.current = false;
    setGrabbing(false);
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
    const delta = e.clientX - dragStartX.current;
    const nearest = Math.round(display.current);
    if (Math.abs(delta) > 40) {
      const dir = (delta < 0 ? 1 : -1) as 1 | -1;
      direction.current = dir;
      goTo(nearest + dir, dir);
    } else {
      target.current = nearest;
      settled.current = false;
      forcePaint();
    }
    bumpPause(4000);
  };

  const activeCard = DOMAIN_CARDS[activeIndex];
  // While settled, drive layout from integer index only — no float noise
  const orbit = isSettled ? activeIndex : display.current;

  return (
    <section
      id="domains"
      className="relative z-10 overflow-hidden py-10 md:py-12"
      style={{
        background:
          'radial-gradient(ellipse 80% 55% at 50% 45%, #2438a0 0%, #1A2B8C 50%, #101c66 100%)',
      }}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-[55%] h-40 w-[70%] max-w-3xl -translate-x-1/2 -translate-y-1/2 rounded-[100%] opacity-45 blur-3xl"
        style={{ background: 'radial-gradient(ellipse, rgba(245,166,35,0.35), transparent 70%)' }}
      />

      <div className="relative mx-auto max-w-7xl px-3 md:px-5">
        <div className="mx-auto mb-3 max-w-2xl text-center md:mb-4">
          <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-[#F5A623] sm:text-xs">
            {DOMAINS.eyebrow}
          </p>
          <h2 className="mt-1.5 text-xl font-bold text-white sm:text-2xl md:text-[1.75rem]">{DOMAINS.title}</h2>
        </div>

        <div
          ref={stageRef}
          tabIndex={0}
          role="region"
          aria-roledescription="carousel"
          aria-label="Domain oval"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          className={`relative mx-auto h-[230px] w-full touch-none select-none outline-none focus-visible:ring-2 focus-visible:ring-[#F5A623]/50 sm:h-[250px] md:h-[260px] ${
            grabbing ? 'cursor-grabbing' : 'cursor-grab'
          }`}
          style={{ perspective: '1100px' }}
        >
          <div aria-hidden className="pointer-events-none absolute left-1/2 top-1/2 z-0 -translate-x-1/2 -translate-y-1/2">
            <motion.div
              className="rounded-[50%] border border-white/12"
              style={{ width: rx * 2.05, height: rz * 2.05 }}
              animate={{ rotate: 360 }}
              transition={{ duration: 42, repeat: Infinity, ease: 'linear' }}
            />
            <motion.div
              className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-[50%] border border-[#F5A623]/28"
              style={{ width: rx * 1.78, height: rz * 1.78 }}
              animate={{ rotate: -360 }}
              transition={{ duration: 52, repeat: Infinity, ease: 'linear' }}
            />
          </div>

          <div className="absolute inset-0" style={{ transformStyle: 'preserve-3d' }}>
            {DOMAIN_CARDS.map((card, i) => {
              const thetaDeg = (i - orbit) * angleStep;
              const theta = (thetaDeg * Math.PI) / 180;
              // Pixel-snap so the center card does not micro-jitter
              const x = Math.round(rx * Math.sin(theta));
              const z = Math.round(rz * Math.cos(theta));

              let stepDist = i - orbit;
              stepDist = ((stepDist % count) + count) % count;
              if (stepDist > count / 2) stepDist -= count;
              const absDist = Math.abs(stepDist);

              // Only the locked center card gets the ring / highlight
              const isCenter = isSettled && i === activeIndex;

              const proximity = Math.max(0, 1 - absDist);
              const scale = isCenter ? CENTER_SCALE : SIDE_SCALE + proximity * (CENTER_SCALE - SIDE_SCALE - 0.08);
              const depthBoost = isCenter ? 30 : Math.round(proximity * 18);
              const base = 168;
              const half = base / 2;

              return (
                <button
                  key={card.id}
                  type="button"
                  aria-label={card.title}
                  aria-current={isCenter}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (Math.abs(e.clientX - dragStartX.current) > 12) return;
                    bumpPause();
                    goTo(i);
                  }}
                  className="absolute left-1/2 top-1/2 bg-transparent text-left outline-none"
                  style={{
                    width: base,
                    height: base,
                    marginLeft: -half,
                    marginTop: -half,
                    transform: `translate3d(${x}px, 0, ${z + depthBoost}px) scale(${scale})`,
                    transformStyle: 'preserve-3d',
                    zIndex: isCenter ? 80 : Math.round(15 + proximity * 40),
                    opacity: isCenter ? 1 : Math.max(0.4, 1 - absDist * 0.22),
                    willChange: 'transform',
                  }}
                >
                  {isCenter && <span aria-hidden className="hp-domain-spin-ring" />}

                  <div
                    className={`relative z-[1] h-full w-full overflow-hidden rounded-full border bg-black ${
                      isCenter ? 'border-transparent' : 'border-white/25'
                    }`}
                    style={{
                      boxShadow: isCenter
                        ? '0 18px 40px rgba(0,0,0,0.5)'
                        : '0 10px 22px rgba(0,0,0,0.4)',
                    }}
                  >
                    <div className="absolute inset-[3px] overflow-hidden rounded-full bg-[#0a1235]">
                      <img
                        src={card.image}
                        alt=""
                        className="h-full w-full object-contain object-center p-1"
                        draggable={false}
                      />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-2 min-h-[2.75rem] text-center sm:min-h-[3rem]">
          <p className="mx-auto max-w-lg px-3 text-sm font-bold leading-snug text-white sm:text-base md:text-lg">
            {activeCard.title}
          </p>
        </div>

        <div className="mt-3 flex items-center justify-center gap-2">
          {DOMAIN_CARDS.map((card, i) => {
            const on = i === activeIndex;
            return (
              <button
                key={card.id}
                type="button"
                aria-label={`Go to ${card.title}`}
                aria-current={on}
                onClick={() => {
                  bumpPause();
                  goTo(i);
                }}
                className={`rounded-full transition-all duration-500 ${
                  on
                    ? 'h-2 w-8 bg-[#F5A623]'
                    : 'h-2 w-2 border border-white/50 bg-transparent hover:bg-white/25'
                }`}
              />
            );
          })}
        </div>
      </div>
    </section>
  );
}
