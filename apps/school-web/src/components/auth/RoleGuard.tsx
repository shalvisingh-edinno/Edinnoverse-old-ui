'use client';

import { Suspense, useEffect, type ReactNode } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { tokenManager } from '@/lib/auth';
import { resolveAppRole, type AppRole } from '@/lib/static-auth';
import {
  ADMIN_LMS_PREVIEW_PARAM,
  readStoredAdminLmsPreview,
} from '@/lib/admin-lms-preview';

interface RoleGuardProps {
  children: ReactNode;
  allowedRole: AppRole;
  fallbackPath?: string;
}

function isAdminLmsPreviewActive(searchParams: URLSearchParams): boolean {
  if (searchParams.get('preview') === ADMIN_LMS_PREVIEW_PARAM) return true;
  return Boolean(readStoredAdminLmsPreview()?.active);
}

function RoleGuardInner({ children, allowedRole, fallbackPath = '/login' }: RoleGuardProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    if (isAdminLmsPreviewActive(searchParams)) {
      return;
    }

    const user = tokenManager.getUser();

    if (!tokenManager.isAuthenticated() || !user?.role) {
      router.replace(fallbackPath);
      return;
    }

    // JWT/API roles are student|teacher|school_admin|… — map them to the
    // app buckets ('school' | 'admin') before comparing with allowedRole.
    // Comparing raw roles made every refresh of /lms/* (except /lms itself)
    // look like a mismatch and replace('/lms') → Dashboard.
    const appRole = resolveAppRole(user.role);
    if (appRole !== allowedRole) {
      router.replace(appRole === 'admin' ? '/admin/dashboard' : '/lms');
    }
  }, [allowedRole, fallbackPath, router, searchParams]);

  return <>{children}</>;
}

/**
 * Next.js static generation requires `useSearchParams()` under a Suspense
 * boundary (admin / student layouts use this guard).
 */
export function RoleGuard(props: RoleGuardProps) {
  return (
    <Suspense fallback={null}>
      <RoleGuardInner {...props} />
    </Suspense>
  );
}
