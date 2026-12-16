'use client';

import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { motion } from 'framer-motion';
import { ADVANTAGE, JOURNEY } from '../content';
import { JOURNEY_MEDIA, MEDIA } from '../assets';
import { SplitHeading } from '../motion/SplitHeading';
import { AutoPlayVideo } from '../MediaKit';

gsap.registerPlugin(ScrollTrigger);

const FEATURED_CLIPS = [
  { src: MEDIA.hardwareVideo, label: 'Build lab' },
  { src: MEDIA.simVideo, label: 'Simulate' },
  { src: MEDIA.mentorVideo, label: 'Mentor' },
] as const;

function JourneyCardMedia({
  image,
  video,
  kind,
  label,
  fit = 'cover',
  stage = 'dark',
}: {
  image: string;
  video: string;
  kind: 'image' | 'video';
  label: string;
  fit?: 'cover' | 'contain';
  stage?: 'dark' | 'light';
}) {
  const objectClass = fit === 'contain' ? 'object-contain object-center' : 'object-cover object-center';
  const stageBg = stage === 'light' ? 'bg-white' : 'bg-[#0b1229]';
  return (
    <div
      className={`relative aspect-[16/11] h-full min-h-[200px] overflow-hidden rounded-2xl sm:aspect-[5/4] md:aspect-auto md:min-h-[320px] ${stageBg}`}
    >
      {kind === 'video' ? (
        <AutoPlayVideo
          src={video}
          poster={image}
          className={`absolute inset-0 h-full w-full scale-105 ${objectClass}`}
          label={label}
        />
      ) : (
        <img
          src={image}
          alt=""
          className={`absolute inset-0 h-full w-full ${objectClass} ${
            fit === 'contain' ? 'p-1.5 sm:p-2' : ''
          }`}
        />
      )}
      {kind === 'video' && (
        <>
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#1A2B8C]/35 via-transparent to-white/5"
          />
          <span className="absolute left-2.5 top-2.5 z-10 inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-[#1A2B8C]/55 px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.16em] text-white backdrop-blur-md">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inset-0 animate-ping rounded-full bg-[#F5A623] opacity-75" />
              <span className="relative h-1.5 w-1.5 rounded-full bg-[#F5A623]" />
            </span>
            Play
          </span>
        </>
      )}
      <div aria-hidden className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-black/5" />
    </div>
  );
}

function FeaturedJourneyReel() {
  const [index, setIndex] = useState(0);
  const clip = FEATURED_CLIPS[index];

  useEffect(() => {
    const id = window.setInterval(() => {
      setIndex((v) => (v + 1) % FEATURED_CLIPS.length);
    }, 5600);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div className="hp-adv-featured relative overflow-hidden rounded-3xl border border-white/50 bg-white/80 p-2 shadow-2xl shadow-sky-200/40 backdrop-blur-md sm:p-2.5">
      <div className="relative aspect-[16/9] overflow-hidden rounded-[1.25rem] bg-[#0f1a4a] sm:aspect-[21/9]">
        <motion.div
          key={clip.src}
          className="absolute inset-0"
          initial={{ opacity: 0, scale: 1.08 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        >
          <AutoPlayVideo src={clip.src} className="h-full w-full object-cover" label={clip.label} />
        </motion.div>
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#1A2B8C]/55 via-transparent to-orange-500/20"
        />
        <div className="absolute bottom-3 left-3 right-3 z-10 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-white/70">Journey in motion</p>
            <p className="mt-1 text-sm font-semibold text-white sm:text-base">{clip.label}</p>
          </div>
          <div className="flex gap-1.5">
            {FEATURED_CLIPS.map((c, i) => (
              <button
                key={c.src}
                type="button"
                aria-label={`Show ${c.label}`}
                onClick={() => setIndex(i)}
                className={`h-1.5 rounded-full transition-all ${
                  i === index ? 'w-6 bg-[#F5A623]' : 'w-1.5 bg-white/45 hover:bg-white/70'
                }`}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function JourneyAdvantageSection() {
  const root = useRef<HTMLElement>(null);
  const pathFill = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.hp-journey-copy',
        { y: 48, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          ease: 'none',
          scrollTrigger: { trigger: '.hp-journey-copy', start: 'top 88%', end: 'top 55%', scrub: 1 },
        },
      );

      gsap.fromTo(
        '.hp-adv-featured',
        { y: 56, opacity: 0, scale: 0.97 },
        {
          y: 0,
          opacity: 1,
          scale: 1,
          ease: 'none',
          scrollTrigger: { trigger: '.hp-adv-featured', start: 'top 92%', end: 'top 58%', scrub: 1.05 },
        },
      );

      const path = pathFill.current;
      if (path) {
        gsap.fromTo(
          path,
          { scaleY: 0 },
          {
            scaleY: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: '.hp-journey-path',
              start: 'top 65%',
              end: 'bottom 35%',
              scrub: 0.85,
            },
          },
        );
      }

      gsap.utils.toArray<HTMLElement>('.hp-journey-stop').forEach((stop, i) => {
        const mediaLeft = i % 2 === 0;
        const media = stop.querySelector('.hp-journey-media');
        const text = stop.querySelector('.hp-journey-text');
        const node = stop.querySelector('.hp-journey-node');
        const label = stop.querySelector('.hp-journey-label');

        if (media) {
          gsap.fromTo(
            media,
            {
              x: mediaLeft ? -90 : 90,
              y: 36,
              opacity: 0,
              rotate: mediaLeft ? -2.5 : 2.5,
              scale: 0.94,
            },
            {
              x: 0,
              y: 0,
              opacity: 1,
              rotate: 0,
              scale: 1,
              ease: 'none',
              scrollTrigger: {
                trigger: stop,
                start: 'top 88%',
                end: 'top 48%',
                scrub: 1.15,
              },
            },
          );
        }

        if (text) {
          gsap.fromTo(
            text,
            {
              x: mediaLeft ? 90 : -90,
              y: 28,
              opacity: 0,
              scale: 0.96,
            },
            {
              x: 0,
              y: 0,
              opacity: 1,
              scale: 1,
              ease: 'none',
              scrollTrigger: {
                trigger: stop,
                start: 'top 86%',
                end: 'top 46%',
                scrub: 1.2,
              },
            },
          );

          gsap.fromTo(
            text.querySelectorAll('.hp-journey-line'),
            { y: 18, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              stagger: 0.08,
              ease: 'none',
              scrollTrigger: {
                trigger: stop,
                start: 'top 78%',
                end: 'top 42%',
                scrub: 1.1,
              },
            },
          );
        }

        if (node) {
          gsap.fromTo(
            node,
            { scale: 0.4, opacity: 0.25 },
            {
              scale: 1,
              opacity: 1,
              ease: 'none',
              scrollTrigger: {
                trigger: stop,
                start: 'top 80%',
                end: 'top 45%',
                scrub: 1,
                onEnter: () => setActive(i),
                onEnterBack: () => setActive(i),
              },
            },
          );
        }

        if (label) {
          gsap.fromTo(
            label,
            { opacity: 0, y: 16 },
            {
              opacity: 1,
              y: 0,
              ease: 'none',
              scrollTrigger: {
                trigger: stop,
                start: 'top 85%',
                end: 'top 55%',
                scrub: 1,
              },
            },
          );
        }
      });
    }, root);

    return () => ctx.revert();
  }, []);

  return (
    <section id="journey" ref={root} className="relative z-10 overflow-hidden px-5 py-24 md:px-8 md:py-28">
      <div
        aria-hidden
        className="pointer-events-none absolute -left-24 top-40 h-72 w-72 rounded-full bg-sky-200/40 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -right-16 bottom-24 h-80 w-80 rounded-full bg-orange-200/30 blur-3xl"
      />

      <div className="relative mx-auto max-w-6xl">
        <div className="hp-journey-copy max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[#1A2B8C]/65">{JOURNEY.eyebrow}</p>
          <SplitHeading
            text={JOURNEY.title}
            className="mt-3 text-3xl font-bold leading-tight text-[#1A2B8C] sm:text-4xl lg:text-[2.75rem]"
            mode="words"
          />
          <p className="mt-5 text-base leading-relaxed text-[#6B7280] sm:text-lg">{JOURNEY.body}</p>
        </div>

        <div id="experience" className="mt-14 md:mt-16">
          <FeaturedJourneyReel />

          <div className="mt-14 md:mt-16">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[#1A2B8C]/65">{ADVANTAGE.eyebrow}</p>
                <p className="mt-2 text-sm text-[#6B7280]">Follow the path — each stop unlocks as you scroll.</p>
              </div>
              <motion.div
                key={active}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="inline-flex items-center gap-2 rounded-full border border-white/60 bg-white/90 px-4 py-2 text-sm font-semibold text-[#1A2B8C] shadow-lg shadow-sky-100/60 backdrop-blur-md"
              >
                <span
                  className={`flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold text-white ${
                    active % 2 === 0
                      ? 'bg-gradient-to-br from-sky-500 to-[#1A2B8C]'
                      : 'bg-gradient-to-br from-orange-400 to-orange-600'
                  }`}
                >
                  {active + 1}
                </span>
                Now: {ADVANTAGE.steps[active]}
              </motion.div>
            </div>

            <div className="hp-journey-path relative mt-12">
              <div
                aria-hidden
                className="absolute bottom-8 left-6 top-8 w-px bg-[#1A2B8C]/15 md:left-1/2 md:-translate-x-1/2"
              >
                <div
                  ref={pathFill}
                  className="origin-top h-full w-full bg-gradient-to-b from-sky-500 via-[#1A2B8C] to-orange-500"
                  style={{ transform: 'scaleY(0)' }}
                />
              </div>

              <ol className="relative space-y-12 md:space-y-20">
                {ADVANTAGE.items.map((item, i) => {
                  const media = JOURNEY_MEDIA[i];
                  const orange = i % 2 === 1;
                  const mediaLeft = i % 2 === 0;

                  const mediaBlock = (
                    <div className="hp-journey-media relative z-10">
                      <motion.div
                        className="overflow-hidden rounded-3xl border border-white/55 bg-white/90 p-2.5 shadow-xl shadow-sky-100/40 backdrop-blur-md sm:p-3"
                        whileHover={{ y: -4, scale: 1.01 }}
                        transition={{ type: 'spring', stiffness: 320, damping: 22 }}
                      >
                        <JourneyCardMedia
                          image={media.image}
                          video={media.video}
                          kind={media.kind}
                          fit={media.fit}
                          stage={media.stage}
                          label={item.title}
                        />
                      </motion.div>
                    </div>
                  );

                  const textBlock = (
                    <div className="hp-journey-text relative z-10 flex items-center">
                      <div
                        className={`w-full rounded-3xl border border-white/55 bg-white/92 p-5 shadow-xl shadow-sky-100/40 backdrop-blur-md sm:p-6 ${
                          mediaLeft ? 'md:ml-2' : 'md:mr-2'
                        }`}
                      >
                        <div className="mb-3 flex flex-wrap items-center gap-2">
                          <span
                            className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-white ${
                              orange
                                ? 'bg-gradient-to-r from-orange-400 to-orange-600'
                                : 'bg-gradient-to-r from-sky-500 to-[#1A2B8C]'
                            }`}
                          >
                            {ADVANTAGE.steps[i]}
                          </span>
                          <span className="text-xs font-semibold text-[#1A2B8C]/35">
                            Step {String(i + 1).padStart(2, '0')}
                          </span>
                        </div>

                        <div className="relative">
                          <span
                            aria-hidden
                            className="pointer-events-none absolute -right-1 -top-3 text-5xl font-bold tabular-nums tracking-tight text-[#1A2B8C]/[0.07] sm:text-6xl"
                          >
                            {String(i + 1).padStart(2, '0')}
                          </span>
                          <h3 className="relative text-xl font-bold text-[#1A2B8C] sm:text-2xl">{item.title}</h3>
                        </div>

                        <p className="mt-3 text-sm leading-relaxed text-[#6B7280] sm:text-base">{item.body}</p>

                        <ul className="mt-4 space-y-2.5">
                          {item.lines.map((line) => (
                            <li key={line} className="hp-journey-line flex gap-2.5 text-sm leading-relaxed text-[#4B5563] sm:text-[15px]">
                              <span
                                aria-hidden
                                className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${
                                  orange ? 'bg-orange-400' : 'bg-sky-500'
                                }`}
                              />
                              <span>{line}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  );

                  return (
                    <li key={item.title} className="hp-journey-stop relative">
                      <div
                        className={`hp-journey-node absolute left-6 top-8 z-20 flex h-12 w-12 -translate-x-1/2 items-center justify-center rounded-full border-4 border-white shadow-xl md:left-1/2 md:top-1/2 md:-translate-y-1/2 ${
                          orange
                            ? 'bg-gradient-to-br from-orange-400 to-orange-600 shadow-orange-200/70'
                            : 'bg-gradient-to-br from-sky-500 to-[#1A2B8C] shadow-sky-200/70'
                        }`}
                      >
                        <span className="text-sm font-bold text-white">{i + 1}</span>
                        <span
                          aria-hidden
                          className={`absolute inset-0 -z-10 animate-ping rounded-full opacity-30 ${
                            orange ? 'bg-orange-400' : 'bg-sky-400'
                          }`}
                          style={{ animationDuration: '2.4s' }}
                        />
                      </div>

                      <p className="hp-journey-label mb-3 pl-16 text-xs font-bold uppercase tracking-[0.2em] text-[#1A2B8C]/55 md:hidden">
                        {ADVANTAGE.steps[i]}
                      </p>

                      <div className="relative grid items-stretch gap-5 pl-16 md:grid-cols-2 md:gap-x-16 md:pl-0">
                        {mediaLeft ? (
                          <>
                            {mediaBlock}
                            {textBlock}
                          </>
                        ) : (
                          <>
                            <div className="order-2 md:order-1">{textBlock}</div>
                            <div className="order-1 md:order-2">{mediaBlock}</div>
                          </>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ol>

              <motion.div
                className="relative z-10 mx-auto mt-12 flex w-fit items-center gap-3 rounded-full border border-orange-200/80 bg-gradient-to-r from-orange-400 to-orange-600 px-5 py-3 text-sm font-bold text-white shadow-xl shadow-orange-200/60"
                initial={{ opacity: 0, scale: 0.9 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true, amount: 0.8 }}
                transition={{ duration: 0.5 }}
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/20">✓</span>
                Journey Completed — Excellence Unlocked
              </motion.div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
