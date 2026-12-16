'use client';

/**
 * Figma "login" section shell (Desktop - 1 / 2 / 5 / 6 / 7 / 8).
 *
 * - `split`  — hero art on the left ("Your Portal …", feature badges, Edibot), form on the right.
 * - `center` — same sky art shifted left, single centred column (register details, verify email).
 *
 * Pure presentation: screens keep all of their own state and handlers.
 */

import React from 'react';
import { BarChart3, GraduationCap, Lightbulb, Moon, Play, Sun } from 'lucide-react';
import { useTheme } from '../../theme/ThemeProvider';
import authBg from '../../../assets/login/figma/auth-bg.jpg';
import robotWave from '../../../assets/login/figma/robot-wave.png';
import logoImg from '../../../assets/login/figma/logo.png';
import { AUTH_FIGMA_CSS } from './auth-figma-css';

export interface AuthFigmaShellProps {
  variant?: 'split' | 'center';
  /** Tighter vertical rhythm so a long form fits the viewport. */
  density?: 'regular' | 'compact';
  children: React.ReactNode;
  /** Where the logo (and "Watch overview") lead — the marketing home page. */
  homeHref?: string;
  /** Optional overlay (e.g. a full-screen loader). */
  overlay?: React.ReactNode;
}

function AuthHero({ homeHref }: { homeHref?: string }) {
  return (
    <div className="afs-hero" aria-hidden={false}>
      <div className="afs-hero-copy">
        <h1 className="afs-hero-title">
          Your Portal
          <span className="afs-hero-title-accent">to endless discovery</span>
        </h1>
        <p className="afs-hero-sub">Personalized learning. Brighter tomorrows.</p>
        {homeHref ? (
          <a href={homeHref} className="afs-hero-watch">
            <Play className="afs-hero-watch-icon" strokeWidth={2.2} aria-hidden />
            Watch overview
          </a>
        ) : null}
        <p className="afs-hero-note">Built for students, teachers, and institutions.</p>
      </div>

      <svg className="afs-hero-connector" viewBox="0 0 760 1024" preserveAspectRatio="none" aria-hidden>
        <path d="M600 488 C 602 522, 560 528, 556 566" />
        <path d="M594 634 C 628 684, 612 724, 590 752" />
      </svg>

      <div className="afs-badge afs-badge--build">
        <Lightbulb className="afs-badge-icon" aria-hidden />
        <span className="afs-badge-title">Build</span>
        <span className="afs-badge-sub">Your Future</span>
      </div>
      <div className="afs-badge afs-badge--track">
        <BarChart3 className="afs-badge-icon" aria-hidden />
        <span className="afs-badge-title">Track</span>
        <span className="afs-badge-sub">Progress</span>
      </div>
      <div className="afs-badge afs-badge--learn">
        <GraduationCap className="afs-badge-icon" aria-hidden />
        <span className="afs-badge-title">Learn</span>
        <span className="afs-badge-sub">Anywhere</span>
      </div>

      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={robotWave.src} alt="Edibot waving — Hi! Let's learn!" className="afs-hero-robot" draggable={false} />
    </div>
  );
}

export function AuthFigmaShell({ variant = 'split', density = 'regular', children, homeHref = '/', overlay }: AuthFigmaShellProps) {
  const { theme, toggleTheme } = useTheme();
  const logo = (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={logoImg.src} alt="edinno Tech Labs" className="afs-logo" draggable={false} />
  );

  return (
    <div className={`afs-root afs--${variant}${density === 'compact' ? ' afs--compact' : ''}`} style={{ ['--afs-bg' as string]: `url("${authBg.src}")` }}>
      <style dangerouslySetInnerHTML={{ __html: AUTH_FIGMA_CSS }} />
      {overlay}
      <div className="afs-bg" aria-hidden />

      <header className="afs-header">
        {homeHref ? (
          <a href={homeHref} aria-label="edinno home">
            {logo}
          </a>
        ) : (
          logo
        )}
        <button type="button" onClick={toggleTheme} className="afs-theme" title="Toggle theme" aria-label="Toggle theme">
          {theme === 'light' ? <Moon className="h-[22px] w-[22px]" /> : <Sun className="h-[22px] w-[22px]" />}
        </button>
      </header>

      {variant === 'split' ? <AuthHero homeHref={homeHref} /> : null}

      <main className="afs-main">
        <div className="afs-panel">{children}</div>
      </main>
    </div>
  );
}

/* ── Figma form primitives ─────────────────────────────────────────── */

export function AuthHeading({
  title,
  subtitle,
  tone = 'ink',
}: {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  tone?: 'ink' | 'navy';
}) {
  return (
    <div className="afs-heading">
      <h2 className={`afs-title ${tone === 'navy' ? 'afs-title--navy' : ''}`}>{title}</h2>
      {subtitle ? <p className="afs-sub">{subtitle}</p> : null}
    </div>
  );
}

export function AuthLabel({ children, htmlFor }: { children: React.ReactNode; htmlFor?: string }) {
  return (
    <label className="afs-label" htmlFor={htmlFor}>
      {children}
    </label>
  );
}

export function AuthError({ children }: { children?: React.ReactNode }) {
  if (!children) return null;
  return <p className="afs-error">{children}</p>;
}
