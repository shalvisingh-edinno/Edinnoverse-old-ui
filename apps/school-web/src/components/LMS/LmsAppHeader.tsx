'use client';

import type { ReactNode } from 'react';
import { Menu, Moon, Sun, Bell } from '../icons';
import { useTheme } from '../ThemeProvider';
import { useDomainTheme } from '@/context/DomainThemeContext';
import { DomainMascotBadge } from '@/components/domain/DomainMascotBadge';
import { LmsProfileControls } from '@/components/LMS/LmsProfileControls';
import { LmsBreadcrumbs, type LmsCrumb } from '@/components/LMS/LmsBreadcrumbs';
import { useLmsUser } from '@/context/LmsUserContext';
import { useAdminLmsPreview } from '@/context/AdminLmsPreviewContext';
import { getProfileGradeLabel } from '@/lib/user-profile';

interface LmsAppHeaderProps {
  /** Clickable trail — replaces the back button when provided. */
  breadcrumbs?: LmsCrumb[];
  /** Page-specific actions shown before theme/profile controls */
  extraRightSlot?: ReactNode;
}

export function LmsAppHeader({ breadcrumbs, extraRightSlot }: LmsAppHeaderProps) {
  const { theme, toggleTheme } = useTheme();
  const { domainLabel, theme: domainTheme } = useDomainTheme();
  const { userProfile } = useLmsUser();
  const { isAdminPreview, grade: previewGrade } = useAdminLmsPreview();
  const profileGrade = isAdminPreview
    ? `Grade ${previewGrade}`
    : userProfile?.grade
      ? `Grade ${userProfile.grade}`
      : getProfileGradeLabel(userProfile) || 'Grade N/A';

  const actionButtonClass = `rounded-full border p-2.5 transition-colors ${domainTheme.accentBorder} ${domainTheme.accentSoft} hover:bg-white/10`;
  const hasCrumbs = Boolean(breadcrumbs?.length);

  return (
    <header className="domain-navbar sticky top-0 z-40 backdrop-blur-xl">
      <div className="grid h-12 grid-cols-[minmax(0,1fr)_auto] items-center gap-2 px-3 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:gap-2 sm:px-4 lg:px-6">
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          {hasCrumbs ? (
            <LmsBreadcrumbs items={breadcrumbs!} />
          ) : (
            <button
              type="button"
              className="domain-icon-wrap h-10 w-10 shrink-0 transition-colors hover:opacity-90"
              aria-label="Menu"
            >
              <Menu className="h-5 w-5" style={{ color: 'var(--icon-color)' }} />
            </button>
          )}
          {!hasCrumbs && <DomainMascotBadge className="hidden lg:flex" />}
        </div>

        <div className="hidden min-w-0 items-center justify-center md:flex">
          <span
            className="domain-badge inline-flex max-w-full items-center gap-2 truncate rounded-full px-3 py-1.5 text-xs font-semibold sm:px-4 sm:py-2 sm:text-sm"
            title={domainLabel}
          >
            <span className="shrink-0">{domainTheme.icon}</span>
            <span className="truncate">{domainLabel}</span>
          </span>
        </div>

        <div className="flex min-w-0 items-center justify-end gap-1.5 sm:gap-2">
          {extraRightSlot}
          {isAdminPreview ? (
            <span
              className={`hidden rounded-full border px-3 py-1 text-[10px] font-bold uppercase tracking-wide sm:inline ${domainTheme.accentBorder} ${domainTheme.accentSoft} ${domainTheme.accent}`}
            >
              Admin preview
            </span>
          ) : null}
          <button
            type="button"
            onClick={toggleTheme}
            className={actionButtonClass}
            title="Toggle Theme"
          >
            {theme === 'light' ? (
              <Moon className={`h-4 w-4 ${domainTheme.accent}`} />
            ) : (
              <Sun className={`h-4 w-4 ${domainTheme.accent}`} />
            )}
          </button>
          {!isAdminPreview ? (
            <button type="button" className={`relative ${actionButtonClass}`} title="Notifications">
              <Bell className={`h-4 w-4 ${domainTheme.accent}`} />
              <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-red-500" />
            </button>
          ) : null}
          <span
            className={`hidden rounded-full border px-3 py-1 text-xs font-semibold sm:inline ${domainTheme.accentBorder} ${domainTheme.accentSoft} ${domainTheme.accent}`}
          >
            {profileGrade}
          </span>
          {!isAdminPreview ? <LmsProfileControls /> : null}
        </div>
      </div>
    </header>
  );
}
