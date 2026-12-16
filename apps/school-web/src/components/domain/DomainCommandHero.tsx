'use client';

import { useDomainTheme } from '@/context/DomainThemeContext';
import { DomainMascotHero } from './DomainMascotHero';
import { DomainPanel } from './DomainPanel';
import { DomainVisualDecor } from './DomainVisualDecor';
import { DomainSceneBackground } from './DomainSceneBackground';

interface DomainCommandHeroProps {
  studentName?: string;
  welcomeMessage?: string;
  /** Domain-specific line under the greeting; updates when the user switches domain. */
  interestSubtitle: string;
}

function splitWelcomeMessage(message: string | undefined, fallbackName: string) {
  const trimmed = message?.trim();
  if (!trimmed) {
    return {
      greetingPrefix: 'Welcome back, ',
      name: fallbackName,
      greetingSuffix: '.',
      subtitle: 'Continue your journey from where you left off.',
    };
  }

  const bangIndex = trimmed.indexOf('!');
  if (bangIndex >= 0) {
    const greeting = trimmed.slice(0, bangIndex + 1);
    const subtitle = trimmed.slice(bangIndex + 1).trim();
    const nameMatch = greeting.match(/^Welcome,?\s+(.+)!$/i);
    const name = nameMatch?.[1]?.trim() || fallbackName;
    const greetingPrefix = nameMatch ? greeting.slice(0, greeting.indexOf(name)) : 'Welcome, ';

    return {
      greetingPrefix,
      name,
      greetingSuffix: '!',
      subtitle: subtitle || 'Continue your journey from where you left off.',
    };
  }

  return {
    greetingPrefix: '',
    name: trimmed,
    greetingSuffix: '',
    subtitle: 'Continue your journey from where you left off.',
  };
}

export function DomainCommandHero({
  studentName,
  welcomeMessage,
  interestSubtitle,
}: DomainCommandHeroProps) {
  const { theme } = useDomainTheme();
  const fallbackName = studentName?.trim() || 'Student';
  const { greetingPrefix, name, greetingSuffix } = splitWelcomeMessage(welcomeMessage, fallbackName);

  return (
    <div className="domain-hero-enter domain-border-animated mb-4 rounded-[1.25rem] p-[1px] shadow-lg">
      <section className="domain-hero-panel relative overflow-hidden rounded-[calc(2rem-1px)] backdrop-blur-xl">
        <DomainSceneBackground variant="hub" compact />
        <DomainVisualDecor variant="hero" />
        <div className="domain-panel-overlay absolute inset-0" />
        <div className="domain-panel-shine pointer-events-none absolute inset-0 opacity-25" />

        <div className="relative z-10 grid grid-cols-1 items-center gap-3 p-3 sm:p-4 lg:grid-cols-[1fr_auto]">
          <div className="domain-fade-up flex max-w-2xl flex-col gap-2">
            <DomainPanel balanced className="w-full">
              <p className="domain-hero-greeting domain-heading text-base font-semibold leading-snug sm:text-lg">
                {greetingPrefix}
                <span className="domain-hero-name-accent font-bold">{name}</span>
                {greetingSuffix}
              </p>
              <p
                className="domain-text-muted mt-1.5 text-xs leading-snug sm:text-sm"
                style={{ color: 'var(--color-text-primary)', opacity: 0.82 }}
              >
                {interestSubtitle}
              </p>
            </DomainPanel>

            <p
              className="domain-text-muted text-xs leading-snug sm:text-sm"
              style={{ color: 'var(--color-text-primary)', opacity: 0.9 }}
            >
              {theme.hubDescription}
            </p>
          </div>

          <div className="flex items-end justify-center lg:justify-end" style={{ perspective: '1000px' }}>
            <DomainMascotHero theme={theme} size="sm" />
          </div>
        </div>
      </section>
    </div>
  );
}
