'use client';

import { RoleGuard } from '@/components/auth/RoleGuard';
import { DomainThemeProvider } from '@/context/DomainThemeContext';
import { LmsUserProvider } from '@/context/LmsUserContext';

export default function ChaptersLayout({ children }: { children: React.ReactNode }) {
  return (
    <RoleGuard allowedRole="school">
      <DomainThemeProvider>
        <LmsUserProvider>{children}</LmsUserProvider>
      </DomainThemeProvider>
    </RoleGuard>
  );
}
