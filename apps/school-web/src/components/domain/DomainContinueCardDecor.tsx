'use client';

import { useMemo } from 'react';
import { useDomainTheme } from '@/context/DomainThemeContext';
import { getDomainSceneConfig } from '@/lib/domain-scene-config';
import type { DomainId } from '@edinnoverse/config';

/** Per-domain floating decorations for the Continue Learning card (no generic clouds). */
const CONTINUE_DECOR: Record<
  DomainId,
  { emoji: string; top: string; left: string; size: string; delay: string }[]
> = {
  agritech: [
    { emoji: '🌾', top: '8%', left: '62%', size: 'text-4xl', delay: '0s' },
    { emoji: '🌻', top: '55%', left: '72%', size: 'text-3xl', delay: '0.6s' },
    { emoji: '🚜', top: '20%', left: '78%', size: 'text-4xl', delay: '1.2s' },
    { emoji: '☀️', top: '5%', left: '88%', size: 'text-3xl', delay: '0.3s' },
  ],
  'smart-infra': [
    { emoji: '🤖', top: '10%', left: '65%', size: 'text-4xl', delay: '0s' },
    { emoji: '🎛️', top: '50%', left: '75%', size: 'text-3xl', delay: '0.5s' },
    { emoji: '🔧', top: '18%', left: '82%', size: 'text-3xl', delay: '1s' },
    { emoji: '📡', top: '60%', left: '58%', size: 'text-3xl', delay: '0.8s' },
    { emoji: '⚡', top: '8%', left: '90%', size: 'text-2xl', delay: '0.2s' },
  ],
  mobility: [
    { emoji: '🏎️', top: '12%', left: '68%', size: 'text-4xl', delay: '0s' },
    { emoji: '🛞', top: '55%', left: '78%', size: 'text-3xl', delay: '0.7s' },
    { emoji: '🚦', top: '25%', left: '85%', size: 'text-3xl', delay: '1.1s' },
  ],
  defence: [
    { emoji: '🛡️', top: '10%', left: '70%', size: 'text-4xl', delay: '0s' },
    { emoji: '📡', top: '52%', left: '80%', size: 'text-3xl', delay: '0.6s' },
    { emoji: '🚁', top: '22%', left: '58%', size: 'text-3xl', delay: '1s' },
  ],
  aerospace: [
    { emoji: '🚀', top: '8%', left: '72%', size: 'text-4xl', delay: '0s' },
    { emoji: '🛰️', top: '50%', left: '82%', size: 'text-3xl', delay: '0.5s' },
    { emoji: '🌙', top: '15%', left: '88%', size: 'text-3xl', delay: '0.3s' },
    { emoji: '⭐', top: '65%', left: '62%', size: 'text-2xl', delay: '0.9s' },
  ],
  'it-ai': [
    { emoji: '🤖', top: '10%', left: '70%', size: 'text-4xl', delay: '0s' },
    { emoji: '💻', top: '55%', left: '78%', size: 'text-3xl', delay: '0.6s' },
    { emoji: '🧠', top: '20%', left: '85%', size: 'text-3xl', delay: '1s' },
    { emoji: '⚡', top: '8%', left: '58%', size: 'text-2xl', delay: '0.4s' },
  ],
  health: [
    { emoji: '🏥', top: '10%', left: '68%', size: 'text-4xl', delay: '0s' },
    { emoji: '🩺', top: '52%', left: '78%', size: 'text-3xl', delay: '0.5s' },
    { emoji: '❤️', top: '22%', left: '86%', size: 'text-3xl', delay: '0.8s' },
  ],
};

export function DomainContinueCardDecor() {
  const { domainId } = useDomainTheme();
  const { sceneTone } = getDomainSceneConfig(domainId);

  const items = useMemo(() => CONTINUE_DECOR[domainId], [domainId]);

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {/* Subtle domain pattern wash — not clouds */}
      <div
        className="absolute inset-0 opacity-[0.12]"
        style={{
          backgroundImage: 'var(--page-bg-pattern)',
          backgroundSize: '48px 48px',
        }}
      />
      {items.map((item, index) => (
        <span
          key={`${item.emoji}-${index}`}
          className={`domain-decor-float absolute ${item.size} ${sceneTone === 'light' ? 'opacity-35' : 'opacity-25'}`}
          style={{
            top: item.top,
            left: item.left,
            animationDelay: item.delay,
          }}
        >
          {item.emoji}
        </span>
      ))}
    </div>
  );
}
