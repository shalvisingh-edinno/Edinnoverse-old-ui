'use client';

import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import {
  canAccessPath,
  canRead,
  resolveSchoolAdminActor,
  type SchoolAdminActor,
} from '@/lib/school-admin-access';

type ModuleAccessGateProps = {
  /** Require read access for this module_key (e.g. `grades`). */
  moduleKey?: string;
  /** When set, require write access instead of (or in addition to) read. */
  requireWrite?: boolean;
  children: ReactNode;
  fallback?: ReactNode;
  /** Redirect when access is denied. Defaults to `/school-admin`. */
  redirectTo?: string | null;
};

/**
 * Route / section guard using Login API permissions.
 * Prefer moduleKey for page-level checks; omit it to allow any readable path.
 */
export function ModuleAccessGate({
  moduleKey,
  requireWrite = false,
  children,
  fallback = null,
  redirectTo = '/school-admin',
}: ModuleAccessGateProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [allowed, setAllowed] = useState<boolean | null>(null);

  useEffect(() => {
    const actor = resolveSchoolAdminActor();
    let ok = false;
    if (moduleKey) {
      ok = requireWrite
        ? actor.modulePermissions.some(
            (p) => p.module_key === moduleKey && p.rd_permission === 1 && p.wr_permission === 1,
          )
        : canRead(moduleKey, actor);
    } else {
      ok = canAccessPath(pathname, actor);
    }
    setAllowed(ok);
    if (!ok && redirectTo) {
      router.replace(redirectTo);
    }
  }, [moduleKey, requireWrite, pathname, redirectTo, router]);

  if (allowed !== true) return <>{fallback}</>;
  return <>{children}</>;
}

/** Hook for action-level buttons (Create / Edit / Delete). */
export function useModuleAccess(moduleKey: string) {
  const [actor, setActor] = useState<SchoolAdminActor | null>(null);

  useEffect(() => {
    setActor(resolveSchoolAdminActor());
  }, []);

  return useMemo(() => {
    if (!actor) {
      return { ready: false, canRead: false, canWrite: false, actor: null };
    }
    const row = actor.modulePermissions.find((p) => p.module_key === moduleKey);
    return {
      ready: true,
      canRead: row?.rd_permission === 1,
      canWrite: row?.rd_permission === 1 && row?.wr_permission === 1,
      actor,
    };
  }, [actor, moduleKey]);
}
