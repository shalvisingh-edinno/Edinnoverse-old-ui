'use client';

import { getAuthUrl } from '@edinnoverse/config';
import { useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';

function RedirectToAuthRegister() {
  const searchParams = useSearchParams();

  useEffect(() => {
    const query = searchParams.toString();
    const target = query ? `${getAuthUrl('/register')}?${query}` : getAuthUrl('/register');
    window.location.href = target;
  }, [searchParams]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <p className="text-gray-600">Redirecting to register...</p>
    </div>
  );
}

export default function SchoolRegisterRedirect() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center">Loading...</div>}>
      <RedirectToAuthRegister />
    </Suspense>
  );
}
