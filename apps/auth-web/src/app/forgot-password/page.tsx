'use client';

import { ForgotPasswordPage } from '@edinnoverse/ui';
import { useRouter } from 'next/navigation';
import { authService } from '@/lib/static-users';

export default function ForgotPasswordPageRoute() {
  const router = useRouter();

  return (
    <ForgotPasswordPage
      authService={authService}
      onSuccess={(email) => {
        router.push(
          `/verify-otp?email=${encodeURIComponent(email)}&mode=password-reset`,
        );
      }}
    />
  );
}
