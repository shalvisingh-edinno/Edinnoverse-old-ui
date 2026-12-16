/**
 * Sidebar — role-based left navigation
 * Source: specs/uiux.md §3.2 Web App screens, §4 Key UI Patterns
 * TODO: Replace static role check with real Cognito JWT role in W3
 */
'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '../../lib/utils';
export type UserRole = 'student' | 'teacher' | 'school_admin' | 'super_admin';

interface NavItem {
  label: string;
  href: string;
  icon: string;
}

const navByRole: Record<UserRole, NavItem[]> = {
  student: [
    { label: 'Dashboard',    href: '/student/dashboard',  icon: '🏠' },
    { label: 'DIY Lab',      href: '/student/diy-lab',    icon: '🔬' },
    { label: 'Edi-Quest',    href: '/student/edi-quest',  icon: '🧭' },
    { label: 'Leaderboard',  href: '/student/leaderboard',icon: '🏆' },
    { label: 'My Space',     href: '/student/my-space',   icon: '🎒' },
    { label: 'Forum',        href: '/student/forum',      icon: '💬' },
    { label: 'Events',       href: '/student/events',     icon: '📅' },
  ],
  teacher: [
    { label: 'Classes',      href: '/teacher/classes',    icon: '🏫' },
    { label: 'Assignments',  href: '/teacher/assignments',icon: '📋' },
    { label: 'Analytics',    href: '/teacher/analytics',  icon: '📊' },
    { label: 'Forum',        href: '/teacher/forum',      icon: '💬' },
    { label: 'Events',       href: '/teacher/events',     icon: '📅' },
  ],
  school_admin: [
    { label: 'Overview',     href: '/admin/overview',     icon: '📈' },
    { label: 'Users',        href: '/admin/users',        icon: '👥' },
    { label: 'Classes',      href: '/admin/classes',      icon: '🏫' },
    { label: 'Devices',      href: '/admin/devices',      icon: '🔌' },
    { label: 'Support',      href: '/admin/support',      icon: '🎫' },
  ],
  super_admin: [
    { label: 'Global',       href: '/super/dashboard',   icon: '🌐' },
    { label: 'Tenants',      href: '/super/tenants',     icon: '🏢' },
    { label: 'Content',      href: '/super/content',     icon: '📦' },
    { label: 'Billing',      href: '/super/billing',     icon: '💳' },
    { label: 'Audit Log',    href: '/super/audit',       icon: '🔍' },
  ],
};

interface SidebarProps {
  role?: UserRole;
  collapsed?: boolean;
}

export function Sidebar({ role = 'student', collapsed = false }: SidebarProps) {
  const pathname = usePathname();
  const items = navByRole[role];

  return (
    <aside
      className={cn(
        'flex flex-col h-screen sticky top-0 bg-[var(--color-brand-blue)] transition-all duration-250',
        collapsed ? 'w-16' : 'w-60'
      )}
    >
      <nav className="flex-1 overflow-y-auto py-4 px-2 flex flex-col gap-1">
        {items.map((item) => {
          const isActive = pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'flex items-center gap-3 rounded-[var(--radius-md)] px-3 py-2.5',
                'text-sm font-medium transition-colors',
                isActive
                  ? 'bg-white/20 text-white'
                  : 'text-white/70 hover:bg-white/10 hover:text-white'
              )}
            >
              <span className="text-base shrink-0">{item.icon}</span>
              {!collapsed && <span>{item.label}</span>}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
