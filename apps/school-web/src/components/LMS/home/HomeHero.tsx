'use client';

import type { ReactNode } from 'react';
import { useDomainTheme } from '@/context/DomainThemeContext';
import { getFigmaDomainDesign } from '@/lib/figma-domain-design';
import { LmsAppHeader } from '@/components/LMS/LmsAppHeader';

interface HomeHeroProps {
  studentName: string;
  welcomeMessage?: string;
  /** "Your interest domain is … made for you." */
  interestSubtitle: string;
  /** Optional notices (admin preview) rendered under the copy. */
  children?: ReactNode;
  /**
   * Optional right-hand column (unused on home: the Resume / BlockyCode cards
   * sit under the hero so the Figma landscape stays uncovered).
   */
  actions?: ReactNode;
}

/** Pulls "Alex" out of API copy like "Welcome, Alex! …"; falls back to the profile name. */
function resolveGreetingName(message: string | undefined, fallbackName: string) {
  const trimmed = message?.trim();
  if (!trimmed) return fallbackName;
  const bang = trimmed.indexOf('!');
  const greeting = bang >= 0 ? trimmed.slice(0, bang + 1) : trimmed;
  const match = greeting.match(/^Welcome(?: back)?,?\s+(.+?)!?$/i);
  return match?.[1]?.trim() || fallbackName;
}

/**
 * Figma home hero (Home screen frame): welcome copy at x 63 / y 80
 * (26 / 33.8 Bold, 14 / 18.9 Medium), the domain Edibot with its speech
 * bubble from x 443, header floating on top. Hero band height 310.
 */
export function HomeHero({ studentName, welcomeMessage, interestSubtitle, children, actions }: HomeHeroProps) {
  const { domainId } = useDomainTheme();
  const design = getFigmaDomainDesign(domainId);
  const name = resolveGreetingName(welcomeMessage, studentName.trim() || 'Student');

  return (
    <section className="fg-hero relative shrink-0" aria-label="Welcome">
      <LmsAppHeader variant="hero" />

      <div
        className={`relative mx-auto grid w-full grid-cols-1 items-start gap-4 px-4 pb-6 pt-[92px] sm:px-8 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:h-[310px] lg:gap-6 lg:px-[63px] lg:pb-0 lg:pt-[80px] ${
          actions ? 'lg:grid-cols-[minmax(0,0.85fr)_minmax(0,0.75fr)_minmax(380px,1fr)]' : 'lg:grid-cols-[356px_minmax(0,1fr)]'
        }`}
      >
        <div className="fg-hero-copy max-w-xl p-4 sm:p-5 md:bg-none md:p-0 md:[background:none]">
          <h1 className="text-[26px] font-bold leading-[33.8px] text-[#172D55]">Welcome, {name}!</h1>
          <p className="mt-[9px] max-w-[360px] text-[14px] font-medium leading-[18.9px] text-[#172D55]">
            {interestSubtitle}
          </p>
          {children ? <div className="mt-4">{children}</div> : null}
        </div>

        <div className="relative hidden min-h-[200px] md:block" aria-hidden />

        {actions ? <div className="flex min-w-0 flex-col gap-2.5 md:col-span-2 lg:col-span-1">{actions}</div> : null}
      </div>

      {/* Feet sit on the bottom edge of the landscape, not floating in the sky. */}
      <div className="pointer-events-none absolute bottom-0 left-8 hidden items-end gap-3 sm:left-12 md:flex lg:left-[430px]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={design.edibot}
          alt="Edibot"
          className="fg-float h-[220px] w-auto object-bottom drop-shadow-[0_10px_16px_rgba(16,28,86,0.22)] lg:h-[248px]"
        />
        <div className="fg-speech pointer-events-auto mb-[74px] w-[176px] px-3.5 py-3 text-[12px] leading-[16px] text-[#172D55] lg:mb-[90px]">
          <p className="fg-speech-title mb-1 text-[13px] font-bold leading-none text-[#7B4BE0]">Hi! I&apos;m Edibot!</p>
          <p>Follow your journey. Watch, open, and complete!</p>
        </div>
      </div>
    </section>
  );
}
