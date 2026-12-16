'use client';

import { AppShell } from '@edinnoverse/ui';
import { performLogout } from '@/lib/auth';
import { RoleGuard } from '@/components/auth/RoleGuard';
import { Providers } from '../admin/providers';

export default function StudentLayout({ children }: { children: React.ReactNode }) {
  return (
    <Providers>
      <RoleGuard allowedRole="admin">
        <AppShell role="student" onLogout={performLogout}>
          {children}
        </AppShell>
      </RoleGuard>
    </Providers>
  );
}
