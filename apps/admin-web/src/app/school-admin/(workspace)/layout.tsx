'use client';

import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { SchoolAdminShell } from '@/components/school-admin/SchoolAdminShell';
import { isSchoolAdminPreviewActive } from '@/lib/school-admin-auth';
import {
  buildNavItemsFromPermissions,
  canAccessPath,
  resolveSchoolAdminActor,
} from '@/lib/school-admin-access';
import { redirectToLogin, tokenManager } from '@/lib/auth';

export default function SchoolAdminWorkspaceLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [allowed, setAllowed] = useState(false);

  useEffect(() => {
    if (!tokenManager.isAuthenticated() && !isSchoolAdminPreviewActive()) {
      redirectToLogin(pathname);
      return;
    }

    const actor = resolveSchoolAdminActor();
    // Live login without a session payload yet — do not bounce until permissions hydrate.
    if (!actor.isPreview && actor.modulePermissions.length === 0) {
      setAllowed(true);
      return;
    }

    if (!canAccessPath(pathname, actor)) {
      const first = buildNavItemsFromPermissions(actor.modulePermissions)[0];
      if (!first) {
        redirectToLogin(pathname);
        return;
      }
      router.replace(first.href);
      return;
    }

    setAllowed(true);
  }, [router, pathname]);

  if (!allowed) {
    return <div className="min-h-screen bg-[#F4F9FC]" />;
  }

  return <SchoolAdminShell>{children}</SchoolAdminShell>;
}
