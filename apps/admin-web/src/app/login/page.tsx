'use client';

import { getAuthLoginUrl } from '@edinnoverse/config';
import { useEffect } from 'react';

// Login is now handled by auth-web (central login page)
// This page redirects to the auth domain
export default function LoginRedirect() {
  useEffect(() => {
    window.location.href = getAuthLoginUrl();
  }, []);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <p className="text-gray-600">Redirecting to login...</p>
    </div>
  );
}
