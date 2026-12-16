'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { FullScreenLoader } from '@edinnoverse/ui';
import { releaseActiveWebGL } from '@/lib/release-active-webgl';

const DEFAULT_MESSAGE = 'Edibot is getting things ready...';

/** DIY lab listens and unmounts the 3D view before the route commit. */
export const LMS_DROP_HEAVY_VIEW = 'lms-drop-heavy-view';

type LmsNavLoaderContextValue = {
  show: (message?: string) => void;
  hide: () => void;
  navigate: (href: string, message?: string) => void;
};

const LmsNavLoaderContext = createContext<LmsNavLoaderContextValue | null>(null);

export function LmsNavLoaderProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState(DEFAULT_MESSAGE);
  const prevPath = useRef(pathname);
  const hideTimer = useRef<number | undefined>(undefined);
  const explicit = useRef(false);

  const clearHideTimer = useCallback(() => {
    if (hideTimer.current != null) {
      window.clearTimeout(hideTimer.current);
      hideTimer.current = undefined;
    }
  }, []);

  const hide = useCallback(() => {
    clearHideTimer();
    explicit.current = false;
    setOpen(false);
  }, [clearHideTimer]);

  const show = useCallback(
    (nextMessage?: string) => {
      clearHideTimer();
      explicit.current = true;
      setMessage(nextMessage?.trim() || DEFAULT_MESSAGE);
      setOpen(true);
    },
    [clearHideTimer],
  );

  const navigate = useCallback(
    (href: string, nextMessage?: string) => {
      show(nextMessage);
      const hasCanvas =
        typeof document !== 'undefined' && document.querySelector('canvas') != null;
      if (!hasCanvas) {
        router.push(href);
        return;
      }

      // Paint the loader first, release the simulation GPU context, then change route.
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => {
          releaseActiveWebGL();
          try {
            window.dispatchEvent(new Event(LMS_DROP_HEAVY_VIEW));
          } catch (error) {
            console.warn('[school-web] failed to release DIY view before navigation', error);
          }
          router.push(href);
        });
      });
    },
    [router, show],
  );

  useEffect(() => {
    if (prevPath.current === pathname) return;
    prevPath.current = pathname;
    if (!explicit.current) {
      setMessage(DEFAULT_MESSAGE);
      setOpen(true);
    }
    explicit.current = false;
    clearHideTimer();
    hideTimer.current = window.setTimeout(() => setOpen(false), 400);

    // Soft-nav may restore /lms without remounting DashboardScreen — signal once per path change.
    window.dispatchEvent(new CustomEvent('lms-route-change', { detail: pathname }));

    return clearHideTimer;
  }, [pathname, clearHideTimer]);

  const value = useMemo(() => ({ show, hide, navigate }), [show, hide, navigate]);

  return (
    <LmsNavLoaderContext.Provider value={value}>
      {children}
      <FullScreenLoader open={open} message={message} />
    </LmsNavLoaderContext.Provider>
  );
}

export function useLmsNavLoader(): LmsNavLoaderContextValue {
  const ctx = useContext(LmsNavLoaderContext);
  const router = useRouter();
  return (
    ctx ?? {
      show: () => undefined,
      hide: () => undefined,
      navigate: (href: string) => {
        router.push(href);
      },
    }
  );
}
