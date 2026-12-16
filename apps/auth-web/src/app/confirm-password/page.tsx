'use client';

import { useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense } from 'react';

function ConfirmPasswordAliasContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  useEffect(() => {
    const params = new URLSearchParams();
    const email = searchParams.get('email');
    const resetToken = searchParams.get('reset_token') || searchParams.get('code');
    const otp = searchParams.get('otp');

    if (email) params.set('email', email);
    if (resetToken) params.set('reset_token', resetToken);
    if (otp) params.set('otp', otp);

    const query = params.toString();
    router.replace(query ? `/reset-password?${query}` : '/reset-password');
  }, [router, searchParams]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <p className="text-gray-600">Redirecting...</p>
    </div>
  );
}

export default function ConfirmPasswordAliasPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center">Loading...</div>}>
      <ConfirmPasswordAliasContent />
    </Suspense>
  );
}
