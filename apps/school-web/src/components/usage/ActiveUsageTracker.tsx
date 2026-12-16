'use client';

import { useEffect } from 'react';
import {
  isStudentUsageSession,
  postPlatformUsageHeartbeat,
  takeActiveSeconds,
  USAGE_HEARTBEAT_MS,
} from '@/lib/platform-usage';
import { USAGE_FLUSH_EVENT } from '@/lib/usage-flush-event';

/**
 * Records platform time only while this browser tab is the one in front.
 * Switching to another tab stops the timer. No on-screen UI.
 */
export function ActiveUsageTracker() {
  useEffect(() => {
    let visibleSince: number | null =
      document.visibilityState === 'visible' && isStudentUsageSession() ? Date.now() : null;

    const flush = (keepalive: boolean) => {
      const stillTracking = document.visibilityState === 'visible' && isStudentUsageSession();
      const slice = takeActiveSeconds(visibleSince, Date.now(), stillTracking);
      visibleSince = isStudentUsageSession() ? slice.nextVisibleSince : null;
      if (slice.seconds > 0 && isStudentUsageSession()) {
        postPlatformUsageHeartbeat(slice.seconds, { keepalive });
      }
    };

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        if (visibleSince == null && isStudentUsageSession()) {
          visibleSince = Date.now();
        }
        return;
      }
      flush(true);
    };

    const onPageHide = () => flush(true);
    const onLogoutFlush = () => flush(true);

    const intervalId = window.setInterval(() => {
      if (document.visibilityState !== 'visible' || !isStudentUsageSession()) return;
      flush(false);
    }, USAGE_HEARTBEAT_MS);

    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', onPageHide);
    window.addEventListener(USAGE_FLUSH_EVENT, onLogoutFlush);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', onPageHide);
      window.removeEventListener(USAGE_FLUSH_EVENT, onLogoutFlush);
      flush(true);
    };
  }, []);

  return null;
}
