'use client';

import { getAuthUrl } from '@edinnoverse/config';
import { useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';

function RedirectToAuthResetPassword() {
  const searchParams = useSearchParams();

  useEffect(() => {
    const email = searchParams.get('email') || '';
    const resetToken = searchParams.get('reset_token') || searchParams.get('code') || '';
    const otp = searchParams.get('otp') || '';

    const params = new URLSearchParams();
    if (email) params.set('email', email);
    if (resetToken) params.set('reset_token', resetToken);
    if (otp) params.set('otp', otp);

    const query = params.toString();
    const target = query
      ? `${getAuthUrl('/reset-password')}?${query}`
      : getAuthUrl('/reset-password');
    window.location.href = target;
  }, [searchParams]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <p className="text-gray-600">Redirecting to reset password...</p>
    </div>
  );
}

export default function SchoolConfirmPasswordRedirect() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center">Loading...</div>}>
      <RedirectToAuthResetPassword />
    </Suspense>
  );
}
