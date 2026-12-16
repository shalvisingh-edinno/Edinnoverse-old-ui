'use client';

import { OtpVerificationScreen, useToast } from '@edinnoverse/ui';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { authService } from '@/lib/static-users';
import { handleRegistrationVerifySuccess, isRegistrationAlreadyVerified } from '@/lib/post-login';

function VerifyOtpContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { showToast } = useToast();
  const email = searchParams.get('email') || '';
  const mode = searchParams.get('mode') === 'password-reset' ? 'password-reset' : 'registration';
  const [checkedVerified, setCheckedVerified] = useState(mode !== 'registration');

  useEffect(() => {
    if (mode !== 'registration') return undefined;
    const leaveIfVerified = () => {
      if (isRegistrationAlreadyVerified(email)) {
        router.replace('/login');
        return;
      }
      setCheckedVerified(true);
    };
    leaveIfVerified();
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) leaveIfVerified();
    };
    window.addEventListener('pageshow', onPageShow);
    return () => window.removeEventListener('pageshow', onPageShow);
  }, [email, mode, router]);

  const registrationAuthService = {
    verifyOtp: authService.verifyRegistrationOtp,
    resendCode: authService.resendRegistrationOtp,
    resetPassword: authService.resetPassword,
  };

  const passwordResetAuthService = {
    verifyOtp: authService.verifyOtp,
    resendCode: authService.resendForgotPasswordOtp,
    resetPassword: authService.resetPassword,
  };

  const handleRegistrationSuccess = (response?: unknown) => {
    const redirected = handleRegistrationVerifySuccess(response, email);
    if (!redirected) {
      showToast({
        type: 'error',
        title: 'Sign-in failed',
        message: 'Verification succeeded but we could not sign you in. Please try logging in.',
      });
    }
  };

  const handlePasswordResetVerified = ({
    resetToken,
    otp,
  }: {
    resetToken: string;
    otp: string;
  }) => {
    const params = new URLSearchParams({
      email,
      reset_token: resetToken,
      otp,
    });
    router.push(`/reset-password?${params.toString()}`);
  };

  if (!checkedVerified) return null;

  return (
    <OtpVerificationScreen
      email={email}
      mode={mode}
      authService={mode === 'password-reset' ? passwordResetAuthService : registrationAuthService}
      onSuccess={mode === 'registration' ? handleRegistrationSuccess : undefined}
      onPasswordResetVerified={
        mode === 'password-reset' ? handlePasswordResetVerified : undefined
      }
    />
  );
}

export default function VerifyOtpPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center">Loading...</div>
      }
    >
      <VerifyOtpContent />
    </Suspense>
  );
}
