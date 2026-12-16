'use client';

import {
  createContext,
  Suspense,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import {
  clearStoredAdminLmsPreview,
  parseAdminLmsPreviewFromSearch,
  readStoredAdminLmsPreview,
  writeStoredAdminLmsPreview,
  type AdminLmsPreviewState,
} from '@/lib/admin-lms-preview';
import { useDomainTheme } from '@/context/DomainThemeContext';

type AdminLmsPreviewContextValue = {
  isAdminPreview: boolean;
  grade: string;
  domainId: AdminLmsPreviewState['domainId'];
  exitPreview: () => void;
};

const AdminLmsPreviewContext = createContext<AdminLmsPreviewContextValue | null>(null);

function AdminLmsPreviewDomainSync({ domainId }: { domainId: AdminLmsPreviewState['domainId'] }) {
  const { setDomainId, domainId: currentId, completeThemeBootstrap } = useDomainTheme();

  useEffect(() => {
    if (currentId !== domainId) {
      setDomainId(domainId, { persist: false });
    } else {
      completeThemeBootstrap();
    }
  }, [completeThemeBootstrap, currentId, domainId, setDomainId]);

  return null;
}

function AdminLmsPreviewProviderInner({ children }: { children: ReactNode }) {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const [state, setState] = useState<AdminLmsPreviewState | null>(() => readStoredAdminLmsPreview());

  useEffect(() => {
    const fromUrl = parseAdminLmsPreviewFromSearch(searchParams);
    if (fromUrl) {
      writeStoredAdminLmsPreview(fromUrl);
      setState(fromUrl);
      return;
    }
    if (pathname.startsWith('/lms')) {
      const stored = readStoredAdminLmsPreview();
      if (stored) setState(stored);
    }
  }, [pathname, searchParams]);

  const value = useMemo<AdminLmsPreviewContextValue>(
    () => ({
      isAdminPreview: Boolean(state?.active),
      grade: state?.grade ?? '6',
      domainId: state?.domainId ?? 'agritech',
      exitPreview: () => {
        clearStoredAdminLmsPreview();
        setState(null);
      },
    }),
    [state],
  );

  return (
    <AdminLmsPreviewContext.Provider value={value}>
      {value.isAdminPreview ? <AdminLmsPreviewDomainSync domainId={value.domainId} /> : null}
      {children}
    </AdminLmsPreviewContext.Provider>
  );
}

export function AdminLmsPreviewProvider({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={null}>
      <AdminLmsPreviewProviderInner>{children}</AdminLmsPreviewProviderInner>
    </Suspense>
  );
}

export function useAdminLmsPreview(): AdminLmsPreviewContextValue {
  const ctx = useContext(AdminLmsPreviewContext);
  if (!ctx) {
    return {
      isAdminPreview: false,
      grade: '6',
      domainId: 'agritech',
      exitPreview: () => undefined,
    };
  }
  return ctx;
}
