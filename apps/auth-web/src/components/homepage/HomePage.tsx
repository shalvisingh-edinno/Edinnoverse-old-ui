'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { motion } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { NAV_LINKS, PALETTE } from './content';
import { SmoothScroll } from './experience/SmoothScroll';
import { PageLoader } from './experience/PageLoader';
import { CustomCursor } from './experience/CustomCursor';
import { ScrollProgress } from './experience/ScrollProgress';
import { ScrollWorld } from './experience/ScrollWorld';
import { VideoHeaderSection } from './hero/VideoHeaderSection';
import { HeroSection } from './hero/HeroSection';
import { JourneyAdvantageSection } from './sections/JourneyAdvantageSection';
import { DomainsCoverflowSection } from './sections/DomainsCoverflowSection';
import { AudienceMethodSection } from './sections/AudienceMethodSection';
import { ShowcaseSchoolsFinale } from './sections/ShowcaseSchoolsFinale';
import { Magnetic } from './motion/Magnetic';

gsap.registerPlugin(ScrollTrigger);

function useLoginHref() {
  const params = useSearchParams();
  return useMemo(() => {
    const redirect = params.get('redirect');
    return redirect ? `/login?redirect=${encodeURIComponent(redirect)}` : '/login';
  }, [params]);
}

function useRegisterHref() {
  const params = useSearchParams();
  return useMemo(() => {
    const redirect = params.get('redirect');
    return redirect ? `/register?redirect=${encodeURIComponent(redirect)}` : '/register';
  }, [params]);
}

function SiteNav({ loginHref, registerHref }: { loginHref: string; registerHref: string }) {
  return (
    <motion.header
      className="fixed inset-x-0 top-0 z-50 border-b border-white/30 bg-white/70 backdrop-blur-md"
      initial={{ y: -40, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1], delay: 0.2 }}
    >
      <div className="grid w-full grid-cols-[auto_1fr_auto] items-center py-4 pl-3 pr-4 sm:pl-4 sm:pr-5 md:pl-5 md:pr-6">
        <span aria-hidden />
        <nav className="hidden items-center justify-center gap-7 md:flex">
          {NAV_LINKS.map((link) => (
            <a key={link.label} href={link.href} className="text-sm font-medium text-[#6B7280] transition hover:text-[#1A2B8C]">
              {link.label}
            </a>
          ))}
        </nav>
        <div className="col-start-3 flex items-center gap-2 sm:gap-3">
          <Link href={loginHref} className="rounded-xl px-3 py-2 text-sm font-semibold text-[#1A2B8C] transition hover:bg-sky-50">
            Sign In
          </Link>
          <Magnetic strength={0.2}>
            <Link
              href={registerHref}
              data-cursor="magnetic"
              className="inline-flex rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 px-4 py-2.5 text-xs font-semibold text-white shadow-lg shadow-orange-200 transition hover:from-orange-600 hover:to-orange-700 sm:px-5 sm:text-sm"
            >
              Sign Up
            </Link>
          </Magnetic>
        </div>
      </div>
    </motion.header>
  );
}

export function HomePage() {
  const loginHref = useLoginHref();
  const registerHref = useRegisterHref();
  const [ready, setReady] = useState(false);
  const onLoaderDone = useCallback(() => setReady(true), []);

  useEffect(() => {
    if (!ready) return;
    const id = window.requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => window.cancelAnimationFrame(id);
  }, [ready]);

  return (
    <div
      className="homepage-shell relative min-h-screen overflow-x-hidden text-[#1A2B8C]"
      style={{
        background: 'transparent',
        ['--hp-primary' as string]: PALETTE.primary,
        ['--hp-cta' as string]: PALETTE.cta,
        ['--hp-bg' as string]: PALETTE.background,
        ['--hp-surface' as string]: PALETTE.surface,
        ['--hp-muted' as string]: PALETTE.muted,
        ['--hp-body' as string]: PALETTE.body,
        ['--hp-border' as string]: PALETTE.border,
      }}
    >
      {!ready && <PageLoader onDone={onLoaderDone} />}
      <CustomCursor />
      <ScrollProgress />
      <ScrollWorld />

      <SmoothScroll>
        <SiteNav loginHref={loginHref} registerHref={registerHref} />
        <main className={`relative z-10 transition-opacity duration-500 ${ready ? 'opacity-100' : 'opacity-0'}`}>
          <VideoHeaderSection />
          <HeroSection />
          <JourneyAdvantageSection />
          <DomainsCoverflowSection />
          <AudienceMethodSection />
          <ShowcaseSchoolsFinale loginHref={loginHref} registerHref={registerHref} />
        </main>
      </SmoothScroll>
    </div>
  );
}
