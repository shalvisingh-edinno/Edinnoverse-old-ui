'use client';

import type { DomainId } from '@edinnoverse/config';
import { getDomainLabel } from '@edinnoverse/config';
import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { getDomainDesignTokens, type DomainDesignTokens } from '@/lib/domain-design-tokens';
import { getDomainTheme, type DomainTheme } from '@/lib/domain-themes';

export interface DiyLabThemeValue {
  domainId: DomainId;
  domainLabel: string;
  theme: DomainTheme;
  tokens: DomainDesignTokens;
}

const DiyLabThemeContext = createContext<DiyLabThemeValue | null>(null);

/** Isolated domain theme for DIY circuit labs — does not change LMS / localStorage. */
export function DiyLabThemeProvider({
  domainId,
  children,
}: {
  domainId: DomainId;
  children: ReactNode;
}) {
  const value = useMemo<DiyLabThemeValue>(
    () => ({
      domainId,
      domainLabel: getDomainLabel(domainId),
      theme: getDomainTheme(domainId),
      tokens: getDomainDesignTokens(domainId),
    }),
    [domainId],
  );

  return <DiyLabThemeContext.Provider value={value}>{children}</DiyLabThemeContext.Provider>;
}

export function useDiyLabTheme(): DiyLabThemeValue | null {
  return useContext(DiyLabThemeContext);
}
