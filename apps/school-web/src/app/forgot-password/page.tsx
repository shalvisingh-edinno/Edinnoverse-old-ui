'use client';

import { getAuthUrl } from '@edinnoverse/config';
import { useEffect } from 'react';

export default function SchoolForgotPasswordRedirect() {
  useEffect(() => {
    window.location.href = getAuthUrl('/forgot-password');
  }, []);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <p className="text-gray-600">Redirecting to forgot password...</p>
    </div>
  );
}
