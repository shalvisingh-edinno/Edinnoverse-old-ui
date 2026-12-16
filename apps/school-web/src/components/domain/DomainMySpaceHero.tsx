'use client';

import { useDomainTheme } from '@/context/DomainThemeContext';
import { getDomainSceneConfig } from '@/lib/domain-scene-config';
import { DomainSceneBackground } from './DomainSceneBackground';
import { DomainMySpaceDecor } from './DomainMySpaceDecor';
import { DomainMascotHero } from './DomainMascotHero';
import { Activity, Trophy } from '../icons';
import type { UserProfile } from '@/lib/user-profile';

interface DomainMySpaceHeroProps {
  animateIn: boolean;
  userProfile?: UserProfile | null;
}

export function DomainMySpaceHero({ animateIn, userProfile }: DomainMySpaceHeroProps) {
  const { theme } = useDomainTheme();
  const scene = getDomainSceneConfig(theme.id);
  const profileName = userProfile?.name || 'Student';
  const profileGrade = userProfile?.grade ? `Grade ${userProfile.grade}` : 'Grade N/A';

  return (
    <div
      className={`domain-border-animated domain-hero-enter mb-8 rounded-[1.5rem] p-[1px] shadow-2xl transform transition-all duration-500 ${
        animateIn ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'
      }`}
    >
      <section className="domain-hero-panel relative min-h-[200px] overflow-hidden rounded-[calc(1.5rem-1px)] backdrop-blur-xl md:min-h-[220px]">
        <DomainSceneBackground variant="detail" compact />
        <DomainMySpaceDecor variant="hero" />
        <div className="domain-panel-overlay absolute inset-0 opacity-50" />
        <div className="domain-panel-shine pointer-events-none absolute inset-0 opacity-20" />

        <div className="relative z-10 flex flex-col items-center justify-between gap-6 p-6 md:flex-row md:p-8">
          <div className="domain-fade-up flex flex-col gap-4">
            <span className="domain-badge domain-badge-pulse inline-flex w-fit items-center gap-2 px-4 py-2 text-xs font-bold uppercase tracking-[0.18em]">
              <span>{theme.icon}</span>
              {scene.sceneLabel}
            </span>
            <div>
              <p className="domain-text-muted text-xs font-bold uppercase tracking-[0.2em]">Personal Command Deck</p>
              <h1 className="domain-heading text-3xl font-bold md:text-4xl">My Space</h1>
              <p className="domain-text-muted mt-2 max-w-lg text-sm md:text-base" style={{ color: 'var(--color-text-primary)', opacity: 0.88 }}>
                Track your {theme.focusArea.split(',')[0].toLowerCase()} journey, badges, and field activity.
              </p>
              <p className="domain-text-muted mt-1 text-xs md:text-sm">
                {profileName} • {profileGrade}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <span className="domain-badge inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold">
                <Trophy className="h-3.5 w-3.5" style={{ color: 'var(--color-accent)' }} />
                Level 3
              </span>
              <span className="domain-badge inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold">
                <Activity className="h-3.5 w-3.5" style={{ color: 'var(--color-accent)' }} />
                {theme.statusLabel.split('•')[0].trim()}
              </span>
            </div>
          </div>

          <div className="domain-mascot-enter hidden shrink-0 md:block">
            <DomainMascotHero theme={theme} size="sm" showParticles />
          </div>
        </div>
      </section>
    </div>
  );
}
