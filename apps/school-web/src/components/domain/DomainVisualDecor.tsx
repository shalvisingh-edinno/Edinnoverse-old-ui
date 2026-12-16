'use client';

import { useMemo } from 'react';
import { useDomainTheme } from '@/context/DomainThemeContext';
import { getDomainSceneConfig } from '@/lib/domain-scene-config';

interface DomainVisualDecorProps {
  variant?: 'hero' | 'card';
}

export function DomainVisualDecor({ variant = 'hero' }: DomainVisualDecorProps) {
  const { domainId } = useDomainTheme();
  const { equipmentIcons } = getDomainSceneConfig(domainId);
  const pool = Array.from(new Set(equipmentIcons));

  const items = useMemo(
    () =>
      pool.slice(0, variant === 'hero' ? 8 : 5).map((emoji, index) => ({
        emoji,
        id: index,
        top: `${8 + (index * 14) % 72}%`,
        left: variant === 'hero' ? `${4 + (index * 16) % 88}%` : `${6 + (index * 22) % 80}%`,
        size: variant === 'hero' ? 'text-2xl md:text-3xl' : 'text-xl',
        delay: `${index * 0.6}s`,
      })),
    [equipmentIcons, variant],
  );

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {items.map((item) => (
        <span
          key={item.id}
          className={`domain-decor-float absolute opacity-30 ${item.size}`}
          style={{ top: item.top, left: item.left, animationDelay: item.delay }}
          aria-hidden
        >
          {item.emoji}
        </span>
      ))}
    </div>
  );
}
