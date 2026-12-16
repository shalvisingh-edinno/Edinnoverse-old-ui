'use client';

import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { AnimatePresence, motion } from 'framer-motion';
import { FOOTER, HOW_IT_WORKS, SCHOOLS } from '../content';
import { SplitHeading } from '../motion/SplitHeading';
import { Magnetic } from '../motion/Magnetic';
import { FinalCtaSection } from './FinalCtaSection';

gsap.registerPlugin(ScrollTrigger);

const STEP_MS = 2000;

function DiyLabCinema() {
  const cards = HOW_IT_WORKS.cards;
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const card = cards[active];

  useEffect(() => {
    if (paused) return;
    const id = window.setInterval(() => {
      setActive((i) => (i + 1) % cards.length);
    }, STEP_MS);
    return () => window.clearInterval(id);
  }, [paused, cards.length]);

  return (
    <div
      className="hp-diy-stage mt-6 flex min-h-0 flex-1 flex-col border border-white/10 p-2.5 sm:mt-8 sm:p-3 md:p-4"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="grid min-h-0 flex-1 gap-3 lg:grid-cols-[1.45fr_0.9fr] lg:gap-4">
        {/* Cinema viewport */}
        <div className="flex min-h-0 min-w-0 flex-col">
          <div className="mb-2 flex shrink-0 items-center justify-between gap-3 px-1">
            <div className="hp-diy-chrome" aria-hidden>
              <span className="bg-[#ff5f57]" />
              <span className="bg-[#febc2e]" />
              <span className="bg-[#28c840]" />
            </div>
            <p className="truncate text-[11px] font-semibold tracking-[0.14em] text-white/45 uppercase">
              DIY Lab · Edinnoverse Journey
            </p>
            <span className="rounded-full border border-white/15 bg-white/5 px-2.5 py-1 text-[10px] font-bold tracking-wide text-[#F5A623]">
              LIVE DEMO
            </span>
          </div>

          <div className="hp-diy-screen relative min-h-0 flex-1 overflow-hidden">
            <AnimatePresence mode="wait">
              <motion.img
                key={card.image}
                src={card.image}
                alt=""
                className="absolute inset-0 h-full w-full object-cover object-top"
                initial={{ opacity: 0, scale: 1.04 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 1.01 }}
                transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                draggable={false}
              />
            </AnimatePresence>

            <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-end justify-between gap-3">
              <div className="rounded-xl border border-white/15 bg-[#0b1229]/65 px-3 py-1.5 backdrop-blur-md">
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#F5A623]">{card.tag}</p>
                <p className="text-sm font-semibold text-white">
                  Step {card.step} · {card.title}
                </p>
              </div>
              <div className="hidden rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[10px] font-semibold text-white/80 backdrop-blur-md sm:block">
                {paused ? 'Paused' : 'Autoplay'}
              </div>
            </div>
          </div>
        </div>

        {/* Story panel */}
        <div className="flex min-h-0 min-w-0 flex-col justify-between rounded-2xl border border-white/10 bg-white/[0.04] p-4 backdrop-blur-sm sm:p-5">
          <div className="min-h-0 overflow-hidden">
            <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-white/45">Journey chapter</p>
            <AnimatePresence mode="wait">
              <motion.div
                key={card.step}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              >
                <div className="mt-2.5 flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-[#F5A623] to-orange-600 text-sm font-bold text-[#1A2B8C] shadow-lg shadow-orange-500/30">
                    {card.step}
                  </span>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#F5A623]">{card.tag}</p>
                    <h3 className="hp-display text-xl font-semibold text-white sm:text-2xl">{card.title}</h3>
                  </div>
                </div>
                <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-white/70">{card.body}</p>
                <p className="mt-3 line-clamp-3 rounded-xl border border-[#F5A623]/25 bg-[#F5A623]/10 px-3 py-2.5 text-sm leading-relaxed text-white/85">
                  {card.detail}
                </p>
              </motion.div>
            </AnimatePresence>
          </div>

          <div className="mt-4 flex shrink-0 items-center gap-2">
            <button
              type="button"
              aria-label="Previous step"
              onClick={() => setActive((i) => (i - 1 + cards.length) % cards.length)}
              className="rounded-full border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-white/80 transition hover:bg-white/10"
            >
              Prev
            </button>
            <button
              type="button"
              aria-label="Next step"
              onClick={() => setActive((i) => (i + 1) % cards.length)}
              className="rounded-full bg-[#F5A623] px-3 py-2 text-xs font-bold text-[#1A2B8C] transition hover:bg-orange-400"
            >
              Next
            </button>
            <p className="ml-auto text-xs font-medium text-white/40">
              {active + 1} / {cards.length}
            </p>
          </div>
        </div>
      </div>

      {/* Filmstrip — compact so stage fits one viewport */}
      <div className="hp-diy-step-rail mt-3 flex shrink-0 gap-2 overflow-x-auto pb-0.5">
        {cards.map((item, i) => {
          const on = i === active;
          return (
            <button
              key={item.step}
              type="button"
              onClick={() => setActive(i)}
              className={`group relative min-w-[112px] flex-1 overflow-hidden rounded-lg border text-left transition duration-500 ${
                on
                  ? 'border-[#F5A623]/70 bg-white/10 shadow-[0_0_0_1px_rgba(245,166,35,0.25)]'
                  : 'border-white/10 bg-white/[0.03] hover:border-white/25 hover:bg-white/[0.06]'
              }`}
            >
              <div className="relative aspect-[16/9] max-h-[64px] overflow-hidden sm:max-h-[72px]">
                <img
                  src={item.image}
                  alt=""
                  className={`h-full w-full object-cover object-top transition duration-700 ${
                    on ? 'scale-105' : 'scale-100 opacity-70 group-hover:opacity-90'
                  }`}
                  draggable={false}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0b1229] via-transparent to-transparent" />
                <span
                  className={`absolute left-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded text-[9px] font-bold ${
                    on ? 'bg-[#F5A623] text-[#1A2B8C]' : 'bg-black/50 text-white'
                  }`}
                >
                  {item.step}
                </span>
              </div>
              <div className="px-2 py-1.5">
                <p className={`truncate text-[10px] font-semibold leading-snug ${on ? 'text-white' : 'text-white/55'}`}>
                  {item.title}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function ShowcaseSchoolsFinale({
  loginHref,
  registerHref,
}: {
  loginHref: string;
  registerHref: string;
}) {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.hp-diy-stage',
        { y: 64, opacity: 0, scale: 0.97 },
        {
          y: 0,
          opacity: 1,
          scale: 1,
          ease: 'none',
          scrollTrigger: {
            trigger: '.hp-diy-stage',
            start: 'top 88%',
            end: 'top 52%',
            scrub: 1.1,
          },
        },
      );

      gsap.fromTo(
        '.hp-schools-form',
        { x: 80, rotateY: -20, opacity: 0.3 },
        {
          x: 0,
          rotateY: 0,
          opacity: 1,
          ease: 'none',
          scrollTrigger: { trigger: '#schools', start: 'top 80%', end: 'top 35%', scrub: 1.2 },
        },
      );
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={root} className="relative z-10">
      <div id="platform" className="flex min-h-[100svh] flex-col px-5 pb-10 pt-20 md:px-8 md:pb-12 md:pt-24">
        <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col">
          <div className="shrink-0">
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[#1A2B8C]/65">{HOW_IT_WORKS.eyebrow}</p>
            <SplitHeading
              text={HOW_IT_WORKS.title}
              className="hp-display mt-3 max-w-3xl text-3xl font-semibold text-[#1A2B8C] sm:text-5xl"
              mode="words"
            />
            <p className="mt-4 max-w-2xl text-base text-[#6B7280] sm:text-lg">{HOW_IT_WORKS.subtitle}</p>
          </div>

          <DiyLabCinema />
        </div>
      </div>

      <div id="schools" className="relative flex min-h-[100svh] items-center overflow-hidden px-5 py-6 md:px-8 md:py-8">
        <div
          aria-hidden
          className="pointer-events-none absolute -left-24 top-20 h-72 w-72 rounded-full bg-sky-200/40 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -right-20 bottom-10 h-80 w-80 rounded-full bg-orange-200/35 blur-3xl"
        />

        <div className="relative mx-auto grid max-h-[calc(100svh-5.5rem)] w-full max-w-6xl overflow-hidden rounded-[1.5rem] border border-white/60 shadow-[0_40px_120px_-50px_rgba(15,23,60,0.55)] lg:grid-cols-[1.05fr_0.95fr]">
          {/* Left brand panel */}
          <div className="relative flex flex-col justify-center overflow-hidden bg-[linear-gradient(155deg,#15257a_0%,#1A2B8C_42%,#0f1a4a_100%)] px-6 py-6 text-white sm:px-8 sm:py-7">
            <div
              aria-hidden
              className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-[#F5A623]/20 blur-2xl"
            />
            <div
              aria-hidden
              className="pointer-events-none absolute -bottom-20 left-10 h-48 w-48 rounded-full bg-sky-400/20 blur-2xl"
            />
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 opacity-30"
              style={{
                backgroundImage:
                  'linear-gradient(rgba(255,255,255,0.07) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.07) 1px, transparent 1px)',
                backgroundSize: '28px 28px',
                maskImage: 'radial-gradient(ellipse at 30% 20%, black 20%, transparent 75%)',
              }}
            />

            <div className="relative">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.22em] text-white/85 backdrop-blur-md">
                <span className="h-1.5 w-1.5 rounded-full bg-[#F5A623]" />
                {SCHOOLS.eyebrow}
              </span>
              <SplitHeading
                text={SCHOOLS.title}
                className="hp-display mt-2.5 text-2xl font-semibold text-white sm:text-[1.85rem]"
                mode="words"
              />
              <p className="mt-2.5 max-w-md text-sm leading-snug text-white/75">{SCHOOLS.body}</p>

              <ul className="mt-4 space-y-2">
                {SCHOOLS.highlights.map((item, i) => (
                  <li
                    key={item.title}
                    className="flex gap-2.5 rounded-xl border border-white/15 bg-white/5 p-2.5 backdrop-blur-sm transition hover:bg-white/10"
                  >
                    <span
                      className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[10px] font-bold ${
                        i === 1
                          ? 'bg-gradient-to-br from-orange-400 to-orange-600 text-[#1A2B8C]'
                          : 'bg-white/15 text-white'
                      }`}
                    >
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-white">{item.title}</p>
                      <p className="mt-0.5 text-xs leading-snug text-white/65">{item.body}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Right form panel */}
          <div className="relative flex flex-col justify-center overflow-y-auto bg-gradient-to-br from-[#F8FBFF] via-white to-[#FFF8EF] px-5 py-6 sm:px-7 sm:py-7">
            <div className="mb-3.5">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#1A2B8C]/55">Partnership inquiry</p>
              <p className="mt-0.5 text-base font-semibold text-[#1A2B8C]">Tell us about your school</p>
            </div>

            <form
              className="hp-schools-form"
              onSubmit={(e) => {
                e.preventDefault();
                window.location.href = loginHref;
              }}
            >
              <div className="grid gap-2.5 sm:grid-cols-2">
                {SCHOOLS.fields.map((field) => {
                  const full = field === 'Message';
                  const fieldClass =
                    'w-full rounded-lg border border-[#D1D5DB]/90 bg-white/90 px-3 py-2 text-sm text-[#1A2B8C] shadow-sm outline-none transition focus:border-[#1A2B8C] focus:ring-2 focus:ring-[#1A2B8C]/15';

                  if (field === 'Message') {
                    return (
                      <label key={field} className={`block ${full ? 'sm:col-span-2' : ''}`}>
                        <span className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#1A2B8C]/55">
                          {field}
                        </span>
                        <textarea name={field} placeholder="Share goals, grades, or timelines…" rows={2} className={fieldClass} />
                      </label>
                    );
                  }

                  if (field === 'School Type') {
                    return (
                      <label key={field} className="block">
                        <span className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#1A2B8C]/55">
                          {field}
                        </span>
                        <select name={field} defaultValue="" className={fieldClass}>
                          <option value="" disabled>
                            Select school type
                          </option>
                          <option>Public</option>
                          <option>Private</option>
                          <option>International</option>
                          <option>Other</option>
                        </select>
                      </label>
                    );
                  }

                  return (
                    <label key={field} className="block">
                      <span className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#1A2B8C]/55">
                        {field}
                      </span>
                      <input
                        name={field}
                        type={field.includes('Email') ? 'email' : field.includes('Phone') ? 'tel' : 'text'}
                        placeholder={field}
                        className={fieldClass}
                      />
                    </label>
                  );
                })}
              </div>

              <Magnetic className="mt-3.5 block">
                <button
                  type="submit"
                  data-cursor="magnetic"
                  className="group relative w-full overflow-hidden rounded-lg bg-gradient-to-r from-orange-500 to-[#F5A623] px-5 py-2.5 text-sm font-bold text-[#1A2B8C] shadow-lg shadow-orange-200/70 transition hover:from-orange-600 hover:to-orange-500"
                >
                  <span className="relative z-10">{SCHOOLS.submit}</span>
                  <span
                    aria-hidden
                    className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/35 to-transparent transition duration-700 group-hover:translate-x-full"
                  />
                </button>
              </Magnetic>
              <p className="mt-2 text-center text-[10px] text-[#6B7280]">
                We’ll respond with a tailored rollout plan for your campus.
              </p>
            </form>
          </div>
        </div>
      </div>

      <FinalCtaSection loginHref={loginHref} registerHref={registerHref} />

      <footer className="border-t border-[#E5E7EB] bg-[#F7F8FA] px-5 py-12 md:px-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center text-center">
          <p className="max-w-md text-sm text-[#6B7280]">{FOOTER.tagline}</p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-sm text-[#6B7280]">
            {FOOTER.links.map((link) => {
              const href =
                link === 'Home'
                  ? '#top'
                  : link === 'Learning Journey'
                    ? '#journey'
                    : link === 'Platform'
                      ? '#platform'
                      : link === 'For Schools'
                        ? '#schools'
                        : '#top';
              return (
                <a key={link} href={href} className="transition hover:text-[#1A2B8C]">
                  {link}
                </a>
              );
            })}
          </div>

          <p className="mt-8 text-xs text-[#9CA3AF]">{FOOTER.note}</p>
        </div>
      </footer>
    </section>
  );
}
