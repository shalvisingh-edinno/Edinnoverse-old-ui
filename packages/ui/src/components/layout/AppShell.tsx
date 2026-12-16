/**
 * AppShell — top-level layout wrapper: Sidebar + TopNav + content area
 * Source: specs/uiux.md §3.2 Web App, §5 Responsive Matrix
 * Usage: Wrap each role's layout.tsx with this component
 */
'use client';

import * as React from 'react';
import { Sidebar, type UserRole } from './Sidebar';
import { TopNav } from './TopNav';
import { cn } from '../../lib/utils';

interface AppShellProps {
  children: React.ReactNode;
  role?: UserRole;
  userName?: string;
  xp?: number;
  notificationCount?: number;
  className?: string;
  onLogout?: () => void;
}

export function AppShell({
  children,
  role = 'student',
  userName,
  xp,
  notificationCount,
  className,
  onLogout,
}: AppShellProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = React.useState(false);

  return (
    <div className={cn('flex h-screen overflow-hidden bg-[var(--color-bg-primary)]', className)}>
      <Sidebar role={role} collapsed={sidebarCollapsed} />

      <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
        <TopNav
          userName={userName}
          xp={xp}
          notificationCount={notificationCount}
          onLogout={onLogout}
        />
        <div className="flex-1 overflow-y-auto">
          {children}
        </div>
      </div>

      <button
        type="button"
        onClick={() => setSidebarCollapsed((v) => !v)}
        className="fixed bottom-6 left-4 z-50 h-8 w-8 rounded-full bg-[var(--color-brand-blue)] text-white text-xs shadow-lg flex items-center justify-center"
        aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
      >
        {sidebarCollapsed ? '→' : '←'}
      </button>
    </div>
  );
}
