'use client';

import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { AUDIENCE } from '../content';
import { AUDIENCE_IMAGES } from '../assets';
import { SplitHeading } from '../motion/SplitHeading';

gsap.registerPlugin(ScrollTrigger);

export function AudienceMethodSection() {
  const root = useRef<HTMLElement>(null);
  const [flippedAud, setFlippedAud] = useState<number | null>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.hp-aud-card',
        { y: 48, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          stagger: 0.1,
          ease: 'none',
          scrollTrigger: {
            trigger: '.hp-aud-grid',
            start: 'top 88%',
            end: 'top 52%',
            scrub: 1.05,
          },
        },
      );
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section
      id="audience"
      ref={root}
      className="relative z-10 overflow-hidden px-5 py-28 md:px-8"
      style={{ background: 'linear-gradient(180deg, #E8F4FD 0%, #F5F6FA 55%, #E8F4FD 100%)' }}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute -left-20 top-[42%] h-72 w-72 rounded-full bg-sky-200/35 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -right-16 bottom-16 h-80 w-80 rounded-full bg-orange-200/30 blur-3xl"
      />

      <div className="relative mx-auto max-w-6xl">
        <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[#1A2B8C]/65">{AUDIENCE.eyebrow}</p>
        <SplitHeading
          text={AUDIENCE.title}
          className="hp-display mt-3 max-w-3xl text-3xl font-semibold text-[#1A2B8C] sm:text-4xl"
          mode="words"
        />

        <div className="hp-aud-grid mt-12 grid items-stretch gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {AUDIENCE.items.map((item, i) => {
            const isFlipped = flippedAud === i;
            return (
              <div key={item.role} className="hp-aud-card h-full">
                <button
                  type="button"
                  aria-label={`${item.role} — hover or tap to flip`}
                  aria-pressed={isFlipped}
                  onClick={() => setFlippedAud((cur) => (cur === i ? null : i))}
                  onMouseLeave={() => setFlippedAud((cur) => (cur === i ? null : cur))}
                  className={`hp-flip-scene group h-full w-full text-left outline-none focus-visible:ring-2 focus-visible:ring-[#F5A623]/60 focus-visible:ring-offset-2 ${
                    isFlipped ? 'is-flipped' : ''
                  }`}
                >
                  <div className="hp-flip-card">
                    <div className="hp-flip-face border border-white/70 bg-white shadow-[0_24px_60px_-36px_rgba(26,43,140,0.45)]">
                      <img
                        src={AUDIENCE_IMAGES[i]}
                        alt=""
                        className="absolute inset-0 h-full w-full object-cover object-center"
                        draggable={false}
                      />
                      <div
                        aria-hidden
                        className="absolute inset-0 bg-gradient-to-t from-[#1A2B8C]/75 via-[#1A2B8C]/10 to-transparent"
                      />
                      <div className="absolute inset-x-0 bottom-0 p-5">
                        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/70">
                          Hover to explore
                        </p>
                        <h3 className="hp-display mt-1 text-2xl font-semibold text-white">{item.role}</h3>
                      </div>
                    </div>

                    <div className="hp-flip-face hp-flip-face-back flex flex-col justify-between border border-[#F5A623] bg-white p-5 shadow-[0_30px_80px_-40px_rgba(245,166,35,0.55)] sm:p-6">
                      <div>
                        <span className="inline-flex rounded-full bg-gradient-to-r from-sky-500 to-[#1A2B8C] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-white">
                          Experience
                        </span>
                        <h3 className="hp-display mt-3 text-xl font-semibold text-[#1A2B8C] sm:text-2xl">{item.role}</h3>
                        <p className="mt-2.5 text-sm leading-relaxed text-[#6B7280]">{item.body}</p>
                        <ul className="mt-4 space-y-2.5">
                          {item.lines.map((line) => (
                            <li key={line} className="flex gap-2.5 text-sm leading-relaxed text-[#4B5563]">
                              <span
                                aria-hidden
                                className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#F5A623]"
                              />
                              <span>{line}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                      <p className="mt-5 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#1A2B8C]/40">
                        Tap again to flip back
                      </p>
                    </div>
                  </div>
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
