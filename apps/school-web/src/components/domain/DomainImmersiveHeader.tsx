'use client';

import type { ReactNode } from 'react';
import { useDomainTheme } from '@/context/DomainThemeContext';
import { Menu } from '../icons';
import { DomainMascotBadge } from './DomainMascotBadge';

interface DomainImmersiveHeaderProps {
  onMenuClick?: () => void;
  rightSlot?: ReactNode;
}

export function DomainImmersiveHeader({ onMenuClick, rightSlot }: DomainImmersiveHeaderProps) {
  const { domainLabel, theme } = useDomainTheme();

  return (
    <header className="domain-navbar sticky top-0 z-40 backdrop-blur-xl">
      <div className="grid h-16 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 px-3 sm:gap-3 sm:px-6 lg:px-8">
        {/* Left */}
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={onMenuClick}
            className="domain-icon-wrap h-10 w-10 shrink-0 transition-colors hover:opacity-90"
            aria-label="Menu"
          >
            <Menu className="h-5 w-5" style={{ color: 'var(--icon-color)' }} />
          </button>
          <DomainMascotBadge className="hidden sm:flex" />
        </div>

        {/* Center — in grid flow so it never overlaps right actions */}
        <div className="hidden min-w-0 items-center justify-center gap-2 md:flex">
          <span
            className="domain-badge inline-flex items-center gap-2 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold sm:px-4 sm:py-2 sm:text-sm"
            title={domainLabel}
          >
            <span className="shrink-0">{theme.icon}</span>
            <span>{domainLabel}</span>
          </span>
        </div>

        {/* Right */}
        <div className="flex min-w-0 items-center justify-end gap-1.5 sm:gap-2">
          {rightSlot}
        </div>
      </div>
    </header>
  );
}

export function DomainHeaderBrand() {
  const { theme } = useDomainTheme();

  return (
    <div className="flex items-center gap-3">
      <DomainMascotBadge />
      <div className="hidden sm:block">
        <p className="domain-text-muted text-[10px] uppercase tracking-wider">Student Portal</p>
      </div>
    </div>
  );
}
