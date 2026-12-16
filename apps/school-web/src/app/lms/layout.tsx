'use client';

import { Suspense, type ReactNode } from 'react';
import { RoleGuard } from '@/components/auth/RoleGuard';
import { LmsNavLoaderProvider } from '@/components/LMS/LmsNavLoader';
import { AdminLmsPreviewProvider } from '@/context/AdminLmsPreviewContext';
import { DomainThemeProvider } from '@/context/DomainThemeContext';
import { LmsUserProvider } from '@/context/LmsUserContext';

function LmsProviders({ children }: { children: ReactNode }) {
  return (
    <DomainThemeProvider>
      <Suspense fallback={null}>
        <AdminLmsPreviewProvider>
          <LmsUserProvider>
            <LmsNavLoaderProvider>{children}</LmsNavLoaderProvider>
          </LmsUserProvider>
        </AdminLmsPreviewProvider>
      </Suspense>
    </DomainThemeProvider>
  );
}

export default function LmsLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={null}>
      <RoleGuard allowedRole="school">
        <LmsProviders>{children}</LmsProviders>
      </RoleGuard>
    </Suspense>
  );
}
