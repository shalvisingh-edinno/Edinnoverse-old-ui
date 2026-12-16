'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getAuthLoginUrl, getUserApiUrl } from '@edinnoverse/config';
import { showApiErrorToast } from '@edinnoverse/ui';
import { getValidAccessToken } from '@/lib/auth';
import { fetchWithAuth } from '@/lib/fetch-with-auth';

interface AuthState {
  isAuthenticated: boolean;
  isLoading: boolean;
  user: {
    email?: string;
    role?: string;
    name?: string;
  } | null;
}

export function useAuth(requireAuth: boolean = true): AuthState {
  const router = useRouter();
  const [authState, setAuthState] = useState<AuthState>({
    isAuthenticated: false,
    isLoading: true,
    user: null,
  });

  useEffect(() => {
    const checkAuth = async () => {
      const accessToken = await getValidAccessToken();

      if (!accessToken) {
        setAuthState({
          isAuthenticated: false,
          isLoading: false,
          user: null,
        });

        if (requireAuth) {
          const currentPath = window.location.pathname + window.location.search;
          const authUrl = new URL(getAuthLoginUrl());
          authUrl.searchParams.set('redirect', currentPath);
          window.location.href = authUrl.toString();
        }
        return;
      }

      try {
        const payload = accessToken.split('.')[1];
        if (payload) {
          const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
          const userData = JSON.parse(atob(base64));
          setAuthState({
            isAuthenticated: true,
            isLoading: false,
            user: {
              email: userData.email,
              role: userData.role,
              name: userData.name,
            },
          });
        } else {
          setAuthState({
            isAuthenticated: true,
            isLoading: false,
            user: null,
          });
        }
      } catch {
        setAuthState({
          isAuthenticated: true,
          isLoading: false,
          user: null,
        });
      }
    };

    void checkAuth();
  }, [router, requireAuth]);

  return authState;
}

export function useEdiQuestCheck() {
  const router = useRouter();
  const [isChecking, setIsChecking] = useState(true);
  const [ediQuestCompleted, setEdiQuestCompleted] = useState<boolean | null>(null);

  useEffect(() => {
    const checkEdiQuestStatus = async () => {
      try {
        const response = await fetchWithAuth(getUserApiUrl('/interest-finder/result'), {
          method: 'GET',
          headers: { Accept: 'application/json' },
        });

        if (response.ok) {
          setEdiQuestCompleted(true);
        } else if (response.status === 404) {
          setEdiQuestCompleted(false);
        } else {
          const errorData = await response.json().catch(() => ({}));
          showApiErrorToast(
            new Error(errorData.message || `Failed to check Edi-Quest status: ${response.status}`),
            'API Error',
            'Failed to check Edi-Quest status.',
          );
          setEdiQuestCompleted(null);
        }
      } catch (error) {
        showApiErrorToast(error, 'API Error', 'Failed to check Edi-Quest status.');
        setEdiQuestCompleted(null);
      } finally {
        setIsChecking(false);
      }
    };

    void checkEdiQuestStatus();
  }, [router]);

  return { isChecking, ediQuestCompleted };
}
