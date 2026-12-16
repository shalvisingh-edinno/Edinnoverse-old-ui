'use client';

import { getAuthLoginUrl } from '@edinnoverse/config';
import { adoptChatbotSessionFromAuth } from '@edinnoverse/ui/chatbot';
import { Suspense, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { AuthLoadingScreen } from '@/components/auth/AuthLoadingScreen';
import { tokenManager } from '@/lib/auth';
import { bootstrapLmsSession } from '@/lib/lms-bootstrap';
import {
  mergeSessionUsers,
  parseSessionUserFromToken,
  persistSessionUser,
} from '@/lib/session-user';

function AuthCallbackContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    let cancelled = false;

    const run = async () => {
      const token = searchParams.get('token');
      const refreshToken = searchParams.get('refresh_token');
      const ediQuestCompleted = searchParams.get('edi_quest_completed');
      const gradeParam = searchParams.get('grade');

      // Carry Edibot conversation from pre-login (auth-web) into school-web storage.
      adoptChatbotSessionFromAuth({
        sessionId: searchParams.get('edibot_session'),
        userId: searchParams.get('edibot_user_id'),
      });

      if (!token) {
        window.location.href = getAuthLoginUrl();
        return;
      }

      document.cookie = `access_token=${encodeURIComponent(token)}; path=/; max-age=86400`;

      tokenManager.setTokens({
        access_token: token,
        ...(refreshToken ? { refresh_token: refreshToken } : {}),
      });

      try {
        const fromToken = parseSessionUserFromToken(token);
        const gradeFromQuery =
          gradeParam && Number.isFinite(Number(gradeParam)) ? Number(gradeParam) : undefined;
        const sessionUser = mergeSessionUsers(fromToken, {
          grade: gradeFromQuery ?? fromToken?.grade,
          classroom:
            fromToken?.classroom ?? (gradeFromQuery != null ? { grade: gradeFromQuery } : undefined),
        });

        if (Object.keys(sessionUser).length > 0) {
          persistSessionUser(sessionUser);
          tokenManager.setUser(sessionUser);
        }
      } catch {
        // Non-fatal: LMS will retry from stored token
      }

      const storedRedirect = localStorage.getItem('post_auth_redirect');
      const isEdiQuestCompleted = ediQuestCompleted === 'true';
      const redirectPath = storedRedirect
        || (isEdiQuestCompleted ? '/lms' : '/edi-quest/intro');

      if (storedRedirect) {
        localStorage.removeItem('post_auth_redirect');
      }

      // Stay on this screen until profile + chapters are ready (no blank LMS flash)
      if (
        isEdiQuestCompleted ||
        storedRedirect?.startsWith('/lms') ||
        storedRedirect?.startsWith('/chat-launch')
      ) {
        try {
          await bootstrapLmsSession(token);
        } catch (error) {
          console.warn('[school-web] LMS bootstrap failed:', error);
        }
      }

      if (!cancelled) {
        router.replace(redirectPath);
      }
    };

    void run();

    return () => {
      cancelled = true;
    };
  }, [router, searchParams]);

  return <AuthLoadingScreen />;
}

export default function AuthCallbackPage() {
  return (
    <Suspense fallback={<AuthLoadingScreen message="Loading..." />}>
      <AuthCallbackContent />
    </Suspense>
  );
}
