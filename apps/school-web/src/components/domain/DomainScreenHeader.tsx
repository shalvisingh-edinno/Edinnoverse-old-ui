'use client';

import type { ReactNode } from 'react';
import { ChevronLeft } from '../icons';
import { useDomainTheme } from '@/context/DomainThemeContext';
import { DomainMascotBadge } from './DomainMascotBadge';

interface DomainScreenHeaderProps {
  onBack: () => void;
  backLabel?: string;
  title?: string;
  subtitle?: string;
  rightSlot?: ReactNode;
}

export function DomainScreenHeader({
  onBack,
  backLabel = 'Back',
  title,
  subtitle,
  rightSlot,
}: DomainScreenHeaderProps) {
  const { domainLabel, theme } = useDomainTheme();

  return (
    <header className="domain-navbar sticky top-0 z-40 backdrop-blur-xl">
      <div className="flex h-16 items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onBack}
            className="domain-badge flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-colors hover:opacity-90"
          >
            <ChevronLeft className="h-4 w-4" style={{ color: 'var(--icon-color)' }} />
            <span className="hidden sm:inline">{backLabel}</span>
          </button>
          <DomainMascotBadge className="hidden md:flex" />
        </div>

        {title ? (
          <div className="hidden min-w-0 flex-1 text-center md:block">
            <p className="domain-heading truncate text-sm font-bold">{title}</p>
            {subtitle && <p className="domain-text-muted truncate text-xs">{subtitle}</p>}
          </div>
        ) : (
          <div className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-2 md:flex">
            <span className="domain-badge inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold">
              <span>{theme.icon}</span>
              {domainLabel}
            </span>
          </div>
        )}

        <div className="flex items-center gap-2">{rightSlot}</div>
      </div>
    </header>
  );
}
