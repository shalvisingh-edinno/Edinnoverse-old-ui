'use client';

import { OtpVerificationScreen } from '@edinnoverse/ui';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { authService } from '@/lib/static-users';
import { handleAuthLogin } from '@/lib/post-login';

function ResetPasswordContent() {
  const searchParams = useSearchParams();
  const email = searchParams.get('email') || '';
  const resetToken = searchParams.get('reset_token') || '';
  const otp = searchParams.get('otp') || '';

  if (!email || !resetToken || !otp) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center space-y-4">
          <p className="text-gray-600">Invalid reset link. Please start again.</p>
          <Link href="/forgot-password" className="text-orange-600 hover:text-orange-700 font-medium">
            Go to Forgot Password
          </Link>
        </div>
      </div>
    );
  }

  return (
    <OtpVerificationScreen
      email={email}
      mode="password-reset"
      passwordResetOnly
      initialResetToken={resetToken}
      initialOtp={otp}
      authService={{
        verifyOtp: authService.verifyOtp,
        resendCode: authService.resendForgotPasswordOtp,
        resetPassword: authService.resetPassword,
      }}
      onSuccess={(response) => handleAuthLogin(response)}
    />
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center">Loading...</div>
      }
    >
      <ResetPasswordContent />
    </Suspense>
  );
}
