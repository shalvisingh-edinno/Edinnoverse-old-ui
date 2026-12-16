'use client';

import type { ReactNode } from 'react';
import { useDomainTheme } from '@/context/DomainThemeContext';
import { getDomainDesignTokens, tokensToCssProperties } from '@/lib/domain-design-tokens';

interface DomainTokenRootProps {
  children: ReactNode;
  className?: string;
}

export function DomainTokenRoot({ children, className = '' }: DomainTokenRootProps) {
  const { domainId } = useDomainTheme();
  const tokens = getDomainDesignTokens(domainId);

  return (
    <div
      data-domain={domainId}
      data-icon-style={tokens.iconStyle}
      data-btn-chrome={tokens.btnChrome}
      data-particle={tokens.animParticleType}
      className={`domain-token-root relative min-h-full ${className}`}
      style={tokensToCssProperties(tokens)}
    >
      {children}
    </div>
  );
}
