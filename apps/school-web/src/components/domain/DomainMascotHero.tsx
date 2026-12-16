'use client';

import { useEffect, useMemo, useState } from 'react';
import type { DomainTheme } from '@/lib/domain-themes';
import { useDomainTheme } from '@/context/DomainThemeContext';
import { DomainHoloPlatform } from './DomainHoloPlatform';
import robotFallback from '../../assets/icons/Robot1.png';

interface DomainMascotHeroProps {
  theme: DomainTheme;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  showParticles?: boolean;
}

const sizeMap = {
  sm: { wrap: 'h-44 w-44', img: 'h-36 w-36' },
  md: { wrap: 'h-56 w-56', img: 'h-44 w-44' },
  lg: { wrap: 'h-72 w-72 md:h-80 md:w-80', img: 'h-56 w-56 md:h-64 md:w-64' },
  xl: {
    wrap: 'h-[20rem] w-full sm:h-[24rem] md:h-[28rem] lg:h-[32rem]',
    img: 'h-[16rem] w-auto sm:h-[20rem] md:h-[24rem] lg:h-[28rem] max-w-none',
  },
};

export function DomainMascotHero({
  theme,
  size = 'md',
  className = '',
  showParticles = true,
}: DomainMascotHeroProps) {
  const { domainId } = useDomainTheme();
  const [useFallback, setUseFallback] = useState(false);
  const dimensions = sizeMap[size];
  const mascotSrc = useFallback ? robotFallback.src : theme.mascot;

  useEffect(() => {
    setUseFallback(false);
  }, [domainId, theme.mascot]);

  const particles = useMemo(
    () =>
      Array.from({ length: 14 }, (_, index) => ({
        id: index,
        left: `${8 + (index * 13) % 84}%`,
        delay: `${index * 0.28}s`,
        duration: `${2.5 + (index % 5) * 0.4}s`,
        size: index % 3 === 0 ? 'h-2 w-2' : 'h-1.5 w-1.5',
      })),
    [],
  );

  return (
    <div className={`relative flex items-end justify-center ${dimensions.wrap} ${className}`}>
      <DomainHoloPlatform theme={theme} size={size} />

      {showParticles &&
        particles.map((particle) => (
          <span
            key={particle.id}
            className={`domain-rise-particle absolute rounded-full ${theme.particle} ${particle.size}`}
            style={{
              left: particle.left,
              bottom: '8%',
              animationDelay: particle.delay,
              animationDuration: particle.duration,
              boxShadow: `0 0 12px ${theme.starColor}`,
            }}
          />
        ))}

      <div key={domainId} className="domain-mascot-enter relative z-20 flex items-end justify-center">
        <img
          src={mascotSrc}
          alt={`${theme.hubTitle} mascot`}
          className={`domain-mascot-float domain-mascot-cutout object-contain object-bottom drop-shadow-[0_30px_60px_rgba(0,0,0,0.65)] ${dimensions.img}`}
          onError={() => setUseFallback(true)}
        />
      </div>
    </div>
  );
}
