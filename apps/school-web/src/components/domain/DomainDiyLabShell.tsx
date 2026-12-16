'use client';

import type { DomainId } from '@edinnoverse/config';
import type { ReactNode } from 'react';
import { DiyLabThemeProvider } from '@/context/DiyLabThemeContext';
import { getDomainDesignTokens, tokensToCssProperties } from '@/lib/domain-design-tokens';
import { getDomainSceneConfig } from '@/lib/domain-scene-config';

interface DomainDiyLabShellProps {
  domainId: DomainId;
  children: ReactNode;
}

/** DIY-only theme scope — circuit lab UI uses project domain without changing LMS theme. */
export function DomainDiyLabShell({ domainId, children }: DomainDiyLabShellProps) {
  const tokens = getDomainDesignTokens(domainId);
  const scene = getDomainSceneConfig(domainId);

  return (
    <DiyLabThemeProvider domainId={domainId}>
      <div
        data-domain={domainId}
        data-diy-lab="true"
        data-scene-tone={scene.sceneTone}
        data-icon-style={tokens.iconStyle}
        className="diy-lab-root domain-token-root fixed inset-0 z-0 isolate overflow-hidden"
        style={tokensToCssProperties(tokens)}
      >
        <div className="diy-lab-ambient pointer-events-none absolute inset-0" aria-hidden />
        <div className="relative z-10 flex h-full min-h-0 flex-col overflow-hidden">{children}</div>
      </div>
    </DiyLabThemeProvider>
  );
}
