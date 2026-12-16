'use client';

import type { ReactNode } from 'react';
import type { SceneVariant } from '@/lib/domain-scene-config';
import { FullScreenLoader } from '@edinnoverse/ui';
import { useDomainTheme } from '@/context/DomainThemeContext';
import { DomainSceneBackground } from './DomainSceneBackground';
import { DomainTokenRoot } from './DomainTokenRoot';

interface DomainThemedShellProps {
  children: ReactNode;
  sceneVariant?: SceneVariant;
  /** When true, keep login-style screen until ready (default). */
  waitForTheme?: boolean;
  /** Less bottom padding for full-page flows without bottom nav (e.g. quiz). */
  compactFooter?: boolean;
}

export function DomainThemedShell({
  children,
  sceneVariant = 'hub',
  waitForTheme = true,
  compactFooter = false,
}: DomainThemedShellProps) {
  const { themeReady } = useDomainTheme();

  if (waitForTheme && !themeReady) {
    return <FullScreenLoader open message="Edibot is getting things ready..." />;
  }

  return (
    <DomainTokenRoot className={`min-h-screen overflow-x-hidden ${compactFooter ? 'pb-4' : 'pb-8'}`}>
      <DomainSceneBackground variant={sceneVariant} />
      <div className="relative z-10">{children}</div>
    </DomainTokenRoot>
  );
}
