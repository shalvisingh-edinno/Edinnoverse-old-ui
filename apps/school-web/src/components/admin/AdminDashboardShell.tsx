'use client';

import { AppShell } from '@edinnoverse/ui';
import { performLogout } from '@/lib/auth';

export function AdminDashboardShell({ children }: { children: React.ReactNode }) {
  return (
    <AppShell role="student" onLogout={performLogout}>
      {children}
    </AppShell>
  );
}
