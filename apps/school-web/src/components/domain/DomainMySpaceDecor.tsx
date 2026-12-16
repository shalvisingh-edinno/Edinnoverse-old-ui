'use client';

import { useMemo } from 'react';
import { useDomainTheme } from '@/context/DomainThemeContext';
import { getDomainSceneConfig } from '@/lib/domain-scene-config';
import type { DomainId } from '@edinnoverse/config';

type DecorVariant = 'hero' | 'section';

const HERO_DECOR: Record<DomainId, { emoji: string; top: string; left: string; size: string; delay: string }[]> = {
  agritech: [
    { emoji: '🌾', top: '6%', left: '58%', size: 'text-5xl', delay: '0s' },
    { emoji: '🚜', top: '45%', left: '78%', size: 'text-4xl', delay: '0.8s' },
    { emoji: '🌻', top: '18%', left: '88%', size: 'text-3xl', delay: '0.4s' },
  ],
  'smart-infra': [
    { emoji: '🎛️', top: '8%', left: '62%', size: 'text-5xl', delay: '0s' },
    { emoji: '🤖', top: '48%', left: '80%', size: 'text-4xl', delay: '0.6s' },
    { emoji: '📡', top: '20%', left: '72%', size: 'text-3xl', delay: '1s' },
    { emoji: '⚡', top: '55%', left: '55%', size: 'text-3xl', delay: '0.3s' },
  ],
  mobility: [
    { emoji: '🏎️', top: '10%', left: '65%', size: 'text-5xl', delay: '0s' },
    { emoji: '🛞', top: '50%', left: '82%', size: 'text-4xl', delay: '0.7s' },
    { emoji: '🚦', top: '22%', left: '55%', size: 'text-3xl', delay: '1.1s' },
  ],
  defence: [
    { emoji: '🛡️', top: '8%', left: '68%', size: 'text-5xl', delay: '0s' },
    { emoji: '🚁', top: '48%', left: '78%', size: 'text-4xl', delay: '0.5s' },
    { emoji: '📡', top: '18%', left: '58%', size: 'text-3xl', delay: '0.9s' },
  ],
  aerospace: [
    { emoji: '🚀', top: '6%', left: '70%', size: 'text-5xl', delay: '0s' },
    { emoji: '🛰️', top: '45%', left: '85%', size: 'text-4xl', delay: '0.5s' },
    { emoji: '⭐', top: '15%', left: '58%', size: 'text-3xl', delay: '0.8s' },
  ],
  'it-ai': [
    { emoji: '🤖', top: '8%', left: '66%', size: 'text-5xl', delay: '0s' },
    { emoji: '💻', top: '50%', left: '80%', size: 'text-4xl', delay: '0.6s' },
    { emoji: '🧠', top: '20%', left: '55%', size: 'text-3xl', delay: '1s' },
  ],
  health: [
    { emoji: '🏥', top: '10%', left: '64%', size: 'text-5xl', delay: '0s' },
    { emoji: '🩺', top: '48%', left: '78%', size: 'text-4xl', delay: '0.5s' },
    { emoji: '❤️', top: '20%', left: '88%', size: 'text-3xl', delay: '0.8s' },
  ],
};

interface DomainMySpaceDecorProps {
  variant?: DecorVariant;
}

export function DomainMySpaceDecor({ variant = 'section' }: DomainMySpaceDecorProps) {
  const { domainId } = useDomainTheme();
  const { sceneTone, equipmentIcons } = getDomainSceneConfig(domainId);

  const items = useMemo(() => {
    if (variant === 'hero') return HERO_DECOR[domainId];
    return equipmentIcons.slice(0, 4).map((emoji, i) => ({
      emoji,
      top: `${8 + i * 22}%`,
      left: `${70 + (i % 2) * 12}%`,
      size: i === 0 ? 'text-4xl' : 'text-3xl',
      delay: `${i * 0.5}s`,
    }));
  }, [domainId, variant, equipmentIcons]);

  const opacity = variant === 'hero'
    ? sceneTone === 'light' ? 'opacity-30' : 'opacity-[0.22]'
    : sceneTone === 'light' ? 'opacity-20' : 'opacity-[0.12]';

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      <div
        className="absolute inset-0 opacity-[0.08]"
        style={{
          backgroundImage: 'var(--page-bg-pattern)',
          backgroundSize: '40px 40px',
        }}
      />
      {variant === 'hero' && (
        <div className="domain-myspace-scanline absolute inset-0 opacity-[0.06]" />
      )}
      {items.map((item, index) => (
        <span
          key={`${item.emoji}-${index}`}
          className={`domain-decor-float absolute ${item.size} ${opacity}`}
          style={{ top: item.top, left: item.left, animationDelay: item.delay }}
        >
          {item.emoji}
        </span>
      ))}
    </div>
  );
}
