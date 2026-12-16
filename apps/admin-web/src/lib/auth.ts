import { getAuthLoginUrl } from '@edinnoverse/config';

// Token management utilities for admin-web
export const tokenManager = {
  setTokens: (tokens: {
    access_token?: string;
    refresh_token?: string;
  }) => {
    if (tokens.access_token) {
      localStorage.setItem('access_token', tokens.access_token);
    }
    if (tokens.refresh_token) {
      localStorage.setItem('refresh_token', tokens.refresh_token);
    }
  },

  getTokens: () => ({
    access_token: localStorage.getItem('access_token'),
    refresh_token: localStorage.getItem('refresh_token'),
  }),

  clearTokens: () => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    localStorage.removeItem('user');
  },

  setUser: (user: any) => {
    localStorage.setItem('user', JSON.stringify(user));
  },

  getUser: () => {
    const userStr = localStorage.getItem('user');
    return userStr ? JSON.parse(userStr) : null;
  },

  isAuthenticated: () => {
    return !!localStorage.getItem('access_token');
  },
};

export function redirectToLogin(nextPath?: string) {
  tokenManager.clearTokens();
  document.cookie = 'access_token=; path=/; max-age=0';
  if (typeof window === 'undefined') return;
  const login = new URL(getAuthLoginUrl());
  const path =
    nextPath ?? `${window.location.pathname}${window.location.search}`;
  if (path && path !== '/') login.searchParams.set('redirect', path);
  window.location.replace(login.toString());
}

/** A stored token the API rejected. Preview mode has no token and stays local. */
export function sessionRejected(status: number): boolean {
  if (status !== 401 || typeof window === 'undefined') return false;
  if (!window.localStorage.getItem('access_token')) return false;
  redirectToLogin();
  return true;
}

export function performLogout() {
  redirectToLogin();
}
