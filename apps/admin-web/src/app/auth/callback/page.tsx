'use client';

import { getAuthLoginUrl } from '@edinnoverse/config';
import { Suspense, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { tokenManager } from '@/lib/auth';
import { exitSchoolAdminPreview } from '@/lib/school-admin-auth';
import {
  decodeAdminSessionPayload,
  normalizeModulePermissions,
  type AdminRolePayload,
  type AdminSessionUser,
} from '@/lib/school-admin-permissions';

function AuthCallbackContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    const token = searchParams.get('token');
    const refreshToken = searchParams.get('refresh_token') ?? '';
    const sessionParam = searchParams.get('session');

    console.log('[admin-web] auth callback token present:', !!token);

    if (!token) {
      window.location.href = getAuthLoginUrl();
      return;
    }

    // Store token in cookie (accessible by middleware)
    document.cookie = `access_token=${token}; path=/; max-age=86400`;

    // Drop leftover preview cookie/session so the sidebar never falls back to
    // the static demo module list after a real login.
    exitSchoolAdminPreview();

    tokenManager.setTokens({
      access_token: token,
      refresh_token: refreshToken,
    });

    let sessionUser: AdminSessionUser | null = null;

    if (sessionParam) {
      const decoded = decodeAdminSessionPayload(sessionParam) as {
        user?: AdminSessionUser;
        role?: AdminRolePayload;
        role_assignments?: AdminSessionUser['role_assignments'];
      } | null;

      if (decoded?.user || decoded?.role) {
        const role = decoded.role
          ? {
              ...decoded.role,
              permission: normalizeModulePermissions(decoded.role.permission),
            }
          : undefined;
        sessionUser = {
          ...(decoded.user ?? {}),
          role: role ?? decoded.user?.role,
          role_detail: role,
          role_assignments: decoded.role_assignments ?? decoded.user?.role_assignments,
        };
      }
    }

    // Fallback: JWT claims only (no permission array in the token today).
    if (!sessionUser) {
      try {
        const payload = token.split('.')[1];
        if (payload) {
          const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
          const userData = JSON.parse(atob(base64)) as {
            email?: string;
            role?: string;
            name?: string;
            sub?: string;
          };
          sessionUser = {
            id: userData.sub,
            email: userData.email,
            role: userData.role,
            name: userData.name,
          };
        }
      } catch {
        console.warn('[admin-web] JWT decode failed, continuing with redirect');
      }
    }

    if (sessionUser) {
      tokenManager.setUser(sessionUser);
      console.log(
        '[admin-web] stored user:',
        sessionUser.email,
        'permissions:',
        normalizeModulePermissions(
          (sessionUser.role_detail ?? (typeof sessionUser.role === 'object' ? sessionUser.role : null))
            ?.permission,
        ).length,
      );
    }

    console.log('[admin-web] redirecting to /school-admin');
    router.replace('/school-admin');
  }, [router, searchParams]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
        <p className="text-gray-600 text-lg">Signing you in...</p>
      </div>
    </div>
  );
}

export default function AuthCallbackPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-gray-50">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600 text-lg">Loading...</p>
          </div>
        </div>
      }
    >
      <AuthCallbackContent />
    </Suspense>
  );
}
