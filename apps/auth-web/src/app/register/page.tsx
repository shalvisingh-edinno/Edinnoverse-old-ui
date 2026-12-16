'use client';

import { RegisterScreen } from '@edinnoverse/ui';
import { useRouter } from 'next/navigation';
import { authService } from '@/lib/static-users';

export default function RegisterPage() {
  const router = useRouter();

  return (
    <RegisterScreen
      onSuccess={() => router.push('/login')}
      onLogin={() => router.push('/login')}
      authService={authService}
      onRegistrationSuccess={(email) => {
        router.push(`/verify-otp?email=${encodeURIComponent(email)}&mode=registration`);
      }}
    />
  );
}
