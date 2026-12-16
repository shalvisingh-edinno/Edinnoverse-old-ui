'use client';

import { useEffect, useState } from 'react';
import { useDomainTheme } from '@/context/DomainThemeContext';
import robotFallback from '../../assets/icons/Robot1.png';

interface DomainMascotBadgeProps {
  className?: string;
}

export function DomainMascotBadge({ className = '' }: DomainMascotBadgeProps) {
  const { domainId, theme } = useDomainTheme();
  const [useFallback, setUseFallback] = useState(false);

  useEffect(() => {
    setUseFallback(false);
  }, [domainId, theme.mascot]);

  return (
    <div
      className={`domain-mascot-badge relative flex h-11 w-11 shrink-0 items-end justify-center overflow-visible rounded-full border ${theme.accentBorder} ${theme.accentSoft} ${className}`}
    >
      <div className={`absolute inset-0 rounded-full bg-gradient-to-br opacity-50 blur-sm ${theme.ring} domain-aurora-pulse`} />
      <img
        src={useFallback ? robotFallback.src : theme.mascot}
        alt=""
        className="domain-mascot-float domain-mascot-cutout relative z-10 h-10 w-10 object-contain object-bottom"
        onError={() => setUseFallback(true)}
      />
    </div>
  );
}
