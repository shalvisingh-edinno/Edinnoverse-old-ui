'use client';

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { showApiErrorToast } from '@edinnoverse/ui';
import { useDomainTheme } from '@/context/DomainThemeContext';
import { tokenManager } from '@/lib/auth';
import { applyApiDomainTheme } from '@/lib/domain-theme-sync';
import {
  fetchCurrentUserProfile,
  uploadCurrentUserAvatar,
  updateCurrentUserProfile,
  type UpdateUserProfilePayload,
  type UserProfile,
} from '@/lib/user-profile';
import {
  mergeProfileWithSession,
  mergeSessionUsers,
  parseSessionUserFromToken,
  readStoredSessionUser,
} from '@/lib/session-user';
import { useAdminLmsPreview } from '@/context/AdminLmsPreviewContext';

interface LmsUserContextValue {
  userProfile: UserProfile | null;
  handleUpdateProfile: (payload: UpdateUserProfilePayload) => Promise<void>;
  handleUpdateAvatar: (file: File) => Promise<void>;
}

const LmsUserContext = createContext<LmsUserContextValue | null>(null);

export function LmsUserProvider({ children }: { children: ReactNode }) {
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const { setDomainId, completeThemeBootstrap } = useDomainTheme();
  const { isAdminPreview } = useAdminLmsPreview();

  useEffect(() => {
    // Admin preview: no student profile — domain comes from preview params.
    if (isAdminPreview) {
      setUserProfile(null);
      completeThemeBootstrap();
      return;
    }

    const { access_token } = tokenManager.getTokens();
    if (!access_token) {
      completeThemeBootstrap();
      return;
    }

    const sessionUser = mergeSessionUsers(
      readStoredSessionUser(),
      parseSessionUserFromToken(access_token),
      tokenManager.getUser(),
    );
    if (Object.keys(sessionUser).length > 0) {
      tokenManager.setUser(sessionUser);
      setUserProfile((prev) => mergeProfileWithSession(prev, sessionUser));
    }

    let cancelled = false;
    fetchCurrentUserProfile(access_token)
      .then((profile) => {
        if (!cancelled) {
          const merged = mergeProfileWithSession(profile, sessionUser);
          setUserProfile(merged);
          if (merged) applyApiDomainTheme(merged.interested_domain, setDomainId);
        }
      })
      .catch((error) => {
        showApiErrorToast(error, 'API Error', 'Failed to load your profile.');
        console.warn('[school-web] failed to load user profile:', error);
      })
      .finally(() => {
        if (!cancelled) completeThemeBootstrap();
      });

    return () => {
      cancelled = true;
    };
  }, [completeThemeBootstrap, isAdminPreview, setDomainId]);

  const handleUpdateProfile = async (payload: UpdateUserProfilePayload) => {
    const { access_token } = tokenManager.getTokens();
    if (!access_token) throw new Error('Missing access token');

    const updated = await updateCurrentUserProfile(access_token, payload);
    const sessionUser = mergeSessionUsers(
      readStoredSessionUser(),
      parseSessionUserFromToken(access_token),
      tokenManager.getUser(),
    );
    setUserProfile(mergeProfileWithSession(updated, sessionUser));
  };

  const handleUpdateAvatar = async (file: File) => {
    const { access_token } = tokenManager.getTokens();
    if (!access_token) throw new Error('Missing access token');

    const updated = await uploadCurrentUserAvatar(access_token, file);
    const sessionUser = mergeSessionUsers(
      readStoredSessionUser(),
      parseSessionUserFromToken(access_token),
      tokenManager.getUser(),
    );
    setUserProfile(mergeProfileWithSession(updated, sessionUser));
  };

  return (
    <LmsUserContext.Provider value={{ userProfile, handleUpdateProfile, handleUpdateAvatar }}>
      {children}
    </LmsUserContext.Provider>
  );
}

export function useLmsUser() {
  const value = useContext(LmsUserContext);
  if (!value) {
    throw new Error('useLmsUser must be used within LmsUserProvider');
  }
  return value;
}
