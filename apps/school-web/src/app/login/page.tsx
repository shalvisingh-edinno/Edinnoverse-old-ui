'use client';

import { getAuthLoginUrl } from '@edinnoverse/config';
import { useEffect } from 'react';

// Login is now handled by auth-web (central login page)
// This page redirects to the auth domain
export default function LoginRedirect() {
  useEffect(() => {
    const authUrl = new URL(getAuthLoginUrl());
    const redirect = new URLSearchParams(window.location.search).get('redirect');
    if (redirect) {
      authUrl.searchParams.set('redirect', redirect);
    }
    window.location.href = authUrl.toString();
  }, []);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <p className="text-gray-600">Redirecting to login...</p>
    </div>
  );
}
