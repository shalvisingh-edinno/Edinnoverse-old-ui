'use client';

import { useMemo } from 'react';
import type { DomainTheme } from '@/lib/domain-themes';

interface DomainStarfieldProps {
  theme: DomainTheme;
}

export function DomainStarfield({ theme }: DomainStarfieldProps) {
  const stars = useMemo(
    () =>
      Array.from({ length: 140 }, (_, index) => ({
        id: index,
        left: `${(index * 13) % 100}%`,
        top: `${(index * 19) % 100}%`,
        size: index % 7 === 0 ? 3 : index % 4 === 0 ? 2 : 1.5,
        delay: `${(index % 14) * 0.25}s`,
        duration: `${1.8 + (index % 7) * 0.35}s`,
      })),
    [],
  );

  const shootingStars = useMemo(
    () =>
      Array.from({ length: 5 }, (_, index) => ({
        id: index,
        left: `${10 + index * 18}%`,
        top: `${5 + (index * 11) % 30}%`,
        delay: `${index * 2.4}s`,
        duration: `${3.5 + index * 0.5}s`,
      })),
    [],
  );

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {stars.map((star) => (
        <span
          key={star.id}
          className="domain-star absolute rounded-full"
          style={{
            left: star.left,
            top: star.top,
            width: star.size,
            height: star.size,
            color: theme.starColor,
            backgroundColor: theme.starColor,
            animationDelay: star.delay,
            animationDuration: star.duration,
          }}
        />
      ))}
      {shootingStars.map((star) => (
        <span
          key={`shoot-${star.id}`}
          className="domain-shooting-star absolute h-[2px] w-16 rounded-full"
          style={{
            left: star.left,
            top: star.top,
            background: `linear-gradient(90deg, transparent, ${theme.starColor}, transparent)`,
            animationDelay: star.delay,
            animationDuration: star.duration,
          }}
        />
      ))}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(255,255,255,0.08),transparent_50%)]" />
      <div
        className="absolute inset-0 opacity-30"
        style={{
          background: `radial-gradient(circle at 70% 60%, ${theme.starColor}, transparent 45%)`,
        }}
      />
    </div>
  );
}
