'use client';

import { DEFAULT_DOMAIN_ID, getDomainLabel, type DomainId } from '@edinnoverse/config';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { getDomainDesignTokens, type DomainDesignTokens } from '@/lib/domain-design-tokens';
import { getDomainTheme, type DomainTheme } from '@/lib/domain-themes';
import {
  getStoredDomainId,
  hasPersistedDomainChoice,
  setStoredDomainId,
} from '@/lib/domain-storage';

interface DomainThemeContextValue {
  domainId: DomainId;
  domainLabel: string;
  theme: DomainTheme;
  tokens: DomainDesignTokens;
  /** False until API profile sync finishes on first login (avoids aerospace default flash). */
  themeReady: boolean;
  setDomainId: (id: DomainId, options?: { persist?: boolean }) => void;
  completeThemeBootstrap: () => void;
}

const DomainThemeContext = createContext<DomainThemeContextValue | null>(null);

export function DomainThemeProvider({ children }: { children: ReactNode }) {
  // Keep SSR + first client paint identical — localStorage is applied after mount.
  const [domainId, setDomainIdState] = useState<DomainId>(DEFAULT_DOMAIN_ID);
  const [themeReady, setThemeReady] = useState(false);

  useEffect(() => {
    // School Admin LMS preview owns domain selection — skip student localStorage hydrate.
    if (typeof document !== 'undefined' && document.cookie.includes('lms_admin_preview=1')) {
      return;
    }
    if (hasPersistedDomainChoice()) {
      setDomainIdState(getStoredDomainId());
      setThemeReady(true);
    }
  }, []);

  const setDomainId = useCallback((id: DomainId, options?: { persist?: boolean }) => {
    if (options?.persist !== false) {
      setStoredDomainId(id);
    }
    setDomainIdState(id);
    setThemeReady(true);
  }, []);

  const completeThemeBootstrap = useCallback(() => {
    setThemeReady(true);
  }, []);

  const value = useMemo<DomainThemeContextValue>(
    () => ({
      domainId,
      domainLabel: getDomainLabel(domainId),
      theme: getDomainTheme(domainId),
      tokens: getDomainDesignTokens(domainId),
      themeReady,
      setDomainId,
      completeThemeBootstrap,
    }),
    [domainId, themeReady, setDomainId, completeThemeBootstrap],
  );

  return <DomainThemeContext.Provider value={value}>{children}</DomainThemeContext.Provider>;
}

export function useDomainTheme() {
  const context = useContext(DomainThemeContext);
  if (!context) {
    return {
      domainId: DEFAULT_DOMAIN_ID,
      domainLabel: getDomainLabel(DEFAULT_DOMAIN_ID),
      theme: getDomainTheme(DEFAULT_DOMAIN_ID),
      tokens: getDomainDesignTokens(DEFAULT_DOMAIN_ID),
      themeReady: true,
      setDomainId: () => undefined,
      completeThemeBootstrap: () => undefined,
    };
  }
  return context;
}
