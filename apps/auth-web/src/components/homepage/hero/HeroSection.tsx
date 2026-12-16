'use client';

import { HERO } from '../content';
import { INTRO_ILLUSTRATION } from '../assets';

export function HeroSection() {
  return (
    <section
      id="intro"
      className="relative overflow-hidden px-5 py-16 md:px-8 md:py-20"
      style={{ background: 'linear-gradient(180deg, #E8F4FD 0%, #F7FAFC 50%, #E8F4FD 100%)' }}
    >
      <div className="mx-auto grid max-w-7xl items-center gap-6 lg:grid-cols-[1.15fr_0.85fr] lg:gap-2 xl:gap-4">
        {/* Content — more than half, no card */}
        <div className="relative z-10 max-w-xl lg:max-w-none">
          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[#1A2B8C]/65">{HERO.brand}</p>

          <h1 className="hp-display mt-3 text-3xl font-semibold leading-tight text-[#1A2B8C] sm:text-4xl lg:text-[2.65rem]">
            {HERO.mainHeading}
          </h1>

          <p className="mt-4 max-w-lg text-base font-medium leading-snug text-[#1A2B8C]/80 sm:text-lg">
            A playful STEM and Robotics universe where students{' '}
            <span className="font-semibold text-[#F5A623]">learn, build, code, and simulate</span>
          </p>

          <p className="mt-5 max-w-lg text-sm leading-relaxed text-[#6B7280] sm:text-base">{HERO.body}</p>

          <div className="mt-8 flex flex-wrap gap-2.5">
            {HERO.tags.map((tag) => {
              const isOrange = tag.accent === 'orange';
              return (
                <a
                  key={tag.label}
                  href={tag.href}
                  className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-[12px] font-semibold tracking-wide transition ${
                    isOrange
                      ? 'bg-[#FFF4E0] text-[#1A2B8C] hover:bg-[#F5A623] hover:text-white'
                      : 'bg-[#EEF4FF] text-[#1A2B8C] hover:bg-[#1A2B8C] hover:text-white'
                  }`}
                >
                  <span
                    aria-hidden
                    className={`h-1.5 w-1.5 rounded-full ${isOrange ? 'bg-[#F5A623]' : 'bg-sky-500'}`}
                  />
                  {tag.label}
                </a>
              );
            })}
          </div>
        </div>

        {/* Illustration — pulled slightly left to tighten spacing */}
        <div className="relative flex items-center justify-center lg:-ml-4 lg:justify-start xl:-ml-6">
          <img
            src={INTRO_ILLUSTRATION}
            alt="Edibot and STEM learning tools in Edinnoverse"
            className="h-auto w-full max-w-[480px] object-contain drop-shadow-[0_16px_36px_rgba(26,43,140,0.12)] lg:max-w-[540px]"
            draggable={false}
          />
        </div>
      </div>
    </section>
  );
}
