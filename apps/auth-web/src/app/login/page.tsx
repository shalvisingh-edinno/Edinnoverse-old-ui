'use client';

import { useSearchParams, useRouter } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { LoginScreen } from '@edinnoverse/ui';
import { authService } from '@/lib/static-users';
import { handleAuthLogin } from '@/lib/post-login';

function LoginPageContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [redirectAfterLogin, setRedirectAfterLogin] = useState<string | null>(null);

  useEffect(() => {
    const redirect = searchParams.get('redirect');
    if (redirect) {
      setRedirectAfterLogin(redirect);
    }
  }, [searchParams]);

  return (
    <div className="relative">
      <a
        href="/"
        className="absolute left-4 top-4 z-20 rounded-full border border-white/40 bg-white/80 px-3 py-1.5 text-xs font-semibold text-[#1A2B8C] shadow-sm backdrop-blur transition hover:bg-white sm:left-6 sm:top-6"
      >
        ← Home
      </a>
      <LoginScreen
        onLogin={(response) => handleAuthLogin(response, redirectAfterLogin)}
        onRegister={() => router.push('/register')}
        onForgotPassword={() => router.push('/forgot-password')}
        authService={authService}
      />
    </div>
  );
}

function LoginPageLoading() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
        <p className="text-gray-600">Loading...</p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<LoginPageLoading />}>
      <LoginPageContent />
    </Suspense>
  );
}
