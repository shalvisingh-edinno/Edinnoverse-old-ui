'use client';

import type { DomainTheme } from '@/lib/domain-themes';

interface DomainHoloPlatformProps {
  theme: DomainTheme;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

const platformSizes = {
  sm: 'h-40 w-40',
  md: 'h-52 w-52',
  lg: 'h-72 w-72',
  xl: 'h-[28rem] w-[28rem] md:h-[32rem] md:w-[32rem]',
};

export function DomainHoloPlatform({ theme, size = 'xl' }: DomainHoloPlatformProps) {
  const dimensions = platformSizes[size];

  return (
    <div className={`pointer-events-none absolute bottom-0 left-1/2 -translate-x-1/2 ${dimensions}`}>
      <div className={`absolute inset-[8%] rounded-full border-2 opacity-80 ${theme.orbit} domain-holo-ring domain-holo-ring-1`} />
      <div className={`absolute inset-[18%] rounded-full border opacity-60 ${theme.orbit} domain-holo-ring domain-holo-ring-2`} />
      <div className={`absolute inset-[28%] rounded-full border opacity-45 ${theme.orbit} domain-holo-ring domain-holo-ring-3`} />
      <div className={`absolute inset-[2%] rounded-full bg-gradient-to-br opacity-50 blur-2xl ${theme.ring} domain-platform-glow`} />
      <div className="domain-platform-sweep absolute inset-[12%] rounded-full" style={{ borderColor: theme.starColor }} />
    </div>
  );
}
