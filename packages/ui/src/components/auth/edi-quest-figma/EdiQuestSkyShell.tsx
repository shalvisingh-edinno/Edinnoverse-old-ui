'use client';

/**
 * Figma Edi-Quest frames (Desktop - 25 welcome, Desktop - 13 results):
 * sky + hills art, logo left, and the learner on the right.
 * Presentation only.
 */

import React from 'react';
import { UserRound } from 'lucide-react';
import skyBg from '../../../assets/edi-quest-figma/sky-bg.jpg';
import logoImg from '../../../assets/login/figma/logo.png';
import { EDI_QUEST_FIGMA_CSS } from './edi-quest-figma-css';

export interface EdiQuestSkyShellProps {
  children: React.ReactNode;
  /** Shown top-right as "Hi, {name}!" (results frame). */
  userName?: string;
  overlay?: React.ReactNode;
}

export function EdiQuestSkyShell({ children, userName, overlay }: EdiQuestSkyShellProps) {
  const firstName = userName?.trim().split(/\s+/)[0];

  return (
    <div className="eqs-root" style={{ ['--eqs-bg' as string]: `url("${skyBg.src}")` }}>
      <style dangerouslySetInnerHTML={{ __html: EDI_QUEST_FIGMA_CSS }} />
      {overlay}
      <div className="eqs-bg" aria-hidden />
      <header className="eqs-header">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={logoImg.src} alt="edinno Tech Labs" className="eqs-logo" draggable={false} />
        <div className="eqs-header-right">
          {firstName ? (
            <div className="eqs-user">
              <span className="eqs-user-avatar" aria-hidden>
                <UserRound className="h-5 w-5" />
              </span>
              <span className="eqs-user-text">
                <span className="eqs-user-name">Hi, {firstName}!</span>
                <span className="eqs-user-role">Explorer</span>
              </span>
            </div>
          ) : null}
        </div>
      </header>
      <main className="eqs-main">{children}</main>
    </div>
  );
}
