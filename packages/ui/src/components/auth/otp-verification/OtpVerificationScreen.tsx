'use client';

/**
 * OTP Verification Screen — Web (FE2 W2)
 * Design: Same split layout as login/register with animated background and consistent UI
 * TODO W3: Wire to AWS Amplify Auth.confirmForgotPassword(code, newPassword) → Success page
 */
import React, { useState } from 'react';
import { Mail, Sun, Moon, Bot, CheckCircle, Eye, EyeOff, Lock } from 'lucide-react';
import Link from 'next/link';
import { useTheme } from '../../theme/ThemeProvider';
import { useToast } from '../../ui/toast';
import { FullScreenLoader } from '../../ui/full-screen-loader';
import cloudsIcon from '../../../assets/login/Clouds.png';
import cloud2Icon from '../../../assets/login/Cloud2.png';
import ellipseIcon from '../../../assets/login/Ellipse 933.png';

interface OtpVerificationScreenProps {
  email?: string;
  mode?: 'registration' | 'password-reset';
  authService?: {
    verifyOtp: (email: string, code: string) => Promise<any>;
    resendCode: (email: string) => Promise<any>;
    resetPassword: (email: string, resetToken: string, otp: string, newPassword: string, confirmPassword: string) => Promise<any>;
  };
  onPasswordResetVerified?: (data: { resetToken: string; otp: string }) => void;
  passwordResetOnly?: boolean;
  initialResetToken?: string;
  initialOtp?: string;
  onSuccess?: (response?: any) => void;
}

const OTP_LENGTH = 6;

export default function OtpVerificationScreen({ 
  email = '', 
  mode = 'registration',
  authService, 
  onPasswordResetVerified,
  passwordResetOnly = false,
  initialResetToken = '',
  initialOtp = '',
  onSuccess 
}: OtpVerificationScreenProps) {
  const [otp, setOtp] = useState<string[]>(() => {
    if (passwordResetOnly && initialOtp) {
      return initialOtp.split('').concat(Array(OTP_LENGTH).fill('')).slice(0, OTP_LENGTH);
    }
    return ['', '', '', '', '', ''];
  });
  const [loading, setLoading] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);
  const [verified, setVerified] = useState(false);
  const [error, setError] = useState('');
  const [resetToken, setResetToken] = useState(initialResetToken);
  const [showResetForm, setShowResetForm] = useState(passwordResetOnly);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [resetLoading, setResetLoading] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const { theme, toggleTheme } = useTheme();
  const { showToast } = useToast();
  const fullScreenLoading = loading || resendLoading || resetLoading;

  const handleOtpChange = (index: number, value: string) => {
    if (value.length > 1) return; // Only allow single digit
    
    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);
    
    // Auto-focus next input
    if (value && index < OTP_LENGTH - 1) {
      const nextInput = document.getElementById(`otp-${index + 1}`) as HTMLInputElement;
      if (nextInput) nextInput.focus();
    }
    
    setError('');
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      const prevInput = document.getElementById(`otp-${index - 1}`) as HTMLInputElement;
      if (prevInput) {
        prevInput.focus();
        const newOtp = [...otp];
        newOtp[index - 1] = '';
        setOtp(newOtp);
      }
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData('text').slice(0, OTP_LENGTH);
    const newOtp = pastedData.split('').map(char => char.replace(/\D/g, ''));
    setOtp([...newOtp, ...Array(OTP_LENGTH - newOtp.length).fill('')]);
    
    // Focus last filled input
    const lastFilledIndex = newOtp.length - 1;
    if (lastFilledIndex >= 0) {
      const input = document.getElementById(`otp-${lastFilledIndex}`) as HTMLInputElement;
      if (input) input.focus();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const otpCode = otp.join('');
    if (otpCode.length !== OTP_LENGTH) {
      setError('Please enter the complete 6-digit code');
      return;
    }
    
    setError('');
    setLoading(true);

    try {
      if (authService) {
        const response = await authService.verifyOtp(email, otpCode);
        console.log('OTP verification successful:', response);
        
        if (mode === 'password-reset') {
          // For password reset, extract reset token and show reset form
          console.log('OTP Response:', response);
          
          // Try multiple possible paths for the reset token
          const token = response?.data?.reset_token || 
                       response?.reset_token || 
                       response?.data?.data?.reset_token ||
                       response?.data?.token;
          
          console.log('Extracted reset token:', token);
          
          if (token) {
            if (onPasswordResetVerified) {
              onPasswordResetVerified({ resetToken: token, otp: otpCode });
              return;
            }
            setResetToken(token);
            setShowResetForm(true);
            setError('');
            showToast({
              type: 'success',
              title: 'Verified',
              message: 'Verification successful. You can now reset your password.',
            });
          } else {
            console.error('Reset token not found in response:', response);
            const errMsg = 'Reset token not received. Please try again.';
            setError(errMsg);
            showToast({ type: 'error', message: errMsg });
          }
        } else {
          setVerified(true);
          showToast({
            type: 'success',
            title: 'Success',
            message: 'Email verified successfully!',
          });
          onSuccess?.(response);
        }
      } else {
        if (mode === 'password-reset') {
          setShowResetForm(true);
          showToast({
            type: 'success',
            title: 'Verified',
            message: 'Verification successful. You can now reset your password.',
          });
        } else {
          setVerified(true);
          showToast({
            type: 'success',
            title: 'Success',
            message: 'Email verified successfully!',
          });
        }
      }
    } catch (error: any) {
      const errMsg = error.message || 'Invalid code. Please try again.';
      setError(errMsg);
      showToast({ type: 'error', message: errMsg });
      console.error('OTP verification error:', error);
    } finally {
      setLoading(false);
    }
  };

  // Reset password handlers
  const validatePassword = (password: string): string => {
    if (!password) return 'Password is required';
    if (password.length < 8) return 'Password must be at least 8 characters long';
    if (!/(?=.*[a-z])/.test(password)) return 'Password must contain at least one lowercase letter';
    if (!/(?=.*[A-Z])/.test(password)) return 'Password must contain at least one uppercase letter';
    if (!/(?=.*\d)/.test(password)) return 'Password must contain at least one number';
    if (!/(?=.*[@$!%*?&])/.test(password)) return 'Password must contain at least one special character (@$!%*?&)';
    return '';
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError('');

    // Validate passwords
    const passwordValidationError = validatePassword(newPassword);
    if (passwordValidationError) {
      setPasswordError(passwordValidationError);
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError('Passwords do not match');
      return;
    }

    if (!authService) {
      setPasswordError('Authentication service not available');
      return;
    }

    if (!resetToken) {
      setPasswordError('Reset token not available. Please restart the process.');
      return;
    }

    setResetLoading(true);

    try {
      const otpCode = otp.join('');
      console.log('Resetting password with:', {
        email,
        resetToken: resetToken.substring(0, 10) + '...',
        otp: otpCode,
        newPassword: '***'
      });
      
      const response = await authService.resetPassword(
        email,
        resetToken,
        otpCode,
        newPassword,
        confirmPassword
      );
      
      console.log('Reset password response:', response);
      
      showToast({
        type: 'success',
        title: 'Password Reset',
        message: 'Password reset successfully! You are now logged in.',
      });
      onSuccess?.(response);
    } catch (error: any) {
      console.error('Reset password error:', error);
      const message = error.message || 'Failed to reset password. Please try again.';
      setPasswordError(message);
      showToast({ type: 'error', message });
    } finally {
      setResetLoading(false);
    }
  };

  const handleResendCode = async () => {
    setResendLoading(true);
    setError('');

    try {
      if (authService) {
        await authService.resendCode(email);
        showToast({
          type: 'success',
          title: 'Code Sent',
          message: 'A new verification code has been sent to your email.',
        });
      } else {
        showToast({
          type: 'success',
          title: 'Code Sent',
          message: 'A new verification code has been sent to your email.',
        });
      }
    } catch (error: any) {
      const errMsg = error.message || 'Failed to resend code. Please try again.';
      setError(errMsg);
      showToast({ type: 'error', message: errMsg });
      console.error('Resend code error:', error);
    } finally {
      setResendLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-sky-50 via-cyan-50 to-orange-50 dark:from-gray-900 dark:via-slate-900 dark:to-gray-900 flex items-center justify-center p-4 relative overflow-hidden">
      <FullScreenLoader open={fullScreenLoading} />
      
      {/* Background Decorations */}
      <div className="absolute inset-0 overflow-hidden">
        <img
          src={ellipseIcon.src}
          alt=""
          className="absolute top-0 right-0 w-96 h-96 opacity-20 animate-login-breathe"
        />
        <img
          src={cloudsIcon.src}
          alt=""
          className="login-cloud absolute top-20 right-10"
        />
        <img
          src={cloud2Icon.src}
          alt=""
          className="login-cloud absolute bottom-20 left-10"
        />
      </div>

      {/* Theme Toggle */}
      <button
        onClick={toggleTheme}
        className="absolute top-4 right-4 p-3 bg-white/20 backdrop-blur-sm rounded-full hover:bg-white/30 transition-all duration-300 hover:scale-110 dark:bg-gray-800/20 dark:hover:bg-gray-700/30"
        title="Toggle Theme"
      >
        {theme === 'light' ? <Moon className="w-5 h-5 text-gray-700 dark:text-gray-300" /> : <Sun className="w-5 h-5 text-yellow-500" />}
      </button>

      {/* Left Panel - Branding */}
      <div className="hidden lg:flex lg:w-[42%] flex-col items-center justify-center relative z-10 p-12 gap-8">
        
        {/* Robot Icon with animation */}
        <div className="relative animate-reg-float">
          <div className="w-36 h-36 bg-gradient-to-br from-blue-500 to-purple-600 rounded-3xl shadow-2xl flex items-center justify-center transform rotate-3">
            <div className="w-28 h-28 bg-gradient-to-br from-blue-400 to-purple-500 rounded-2xl flex items-center justify-center relative">
              <Bot className="w-16 h-16 text-white" />
              <div className="absolute top-5 left-5 w-3 h-3 bg-white rounded-full animate-pulse" />
              <div className="absolute top-5 right-5 w-3 h-3 bg-white rounded-full animate-pulse delay-150" />
            </div>
          </div>
          <div className="absolute -top-3 -right-3 w-5 h-5 bg-yellow-400 rounded-full animate-bounce" />
          <div className="absolute -bottom-3 -left-3 w-4 h-4 bg-green-400 rounded-full animate-bounce delay-300" />
          <div className="absolute top-1 -right-6 w-3 h-3 bg-pink-400 rounded-full animate-bounce delay-500" />
        </div>

        <div className="text-center">
          <h1 className="text-4xl font-bold text-gray-800 dark:text-white mb-2">
            {showResetForm ? 'Reset ' : 'Verify '}
            <span className="bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              {showResetForm ? 'Password' : 'Code'}
            </span>
          </h1>
          <p className="text-gray-500 dark:text-gray-400 text-base">
            {showResetForm
              ? 'Create your new secure password'
              : 'Enter the verification code sent to your email'}
          </p>
        </div>
      </div>

      {/* Right Panel - Form */}
      <div className="flex flex-1 items-center justify-center p-6 relative z-10">
        <div className="bg-white/90 backdrop-blur-md rounded-3xl shadow-2xl p-8 w-full max-w-md border border-white/20 dark:bg-gray-800/90 dark:border-gray-700/50">
          
          <div className="text-center mb-8">
            <div className="relative mb-6">
              <div className="w-32 h-32 mx-auto relative">
                <div className="absolute inset-0 bg-gradient-to-br from-orange-500 to-orange-600 rounded-2xl transform hover:rotate-6 transition-transform duration-300 shadow-xl">
                  <div className="absolute inset-2 bg-gradient-to-br from-orange-400 to-amber-500 rounded-xl">
                    <div className="absolute inset-0 flex items-center justify-center">
                      {showResetForm ? (
                        <Lock className="w-16 h-16 text-white" />
                      ) : (
                        <Mail className="w-16 h-16 text-white" />
                      )}
                    </div>
                    <div className="absolute top-6 left-6 w-3 h-3 bg-white rounded-full animate-pulse"></div>
                    <div className="absolute top-6 right-6 w-3 h-3 bg-white rounded-full animate-pulse delay-200"></div>
                  </div>
                </div>
                <div className="absolute -top-2 -right-2 w-4 h-4 bg-yellow-400 rounded-full animate-bounce"></div>
                <div className="absolute -bottom-2 -left-2 w-3 h-3 bg-green-400 rounded-full animate-bounce delay-300"></div>
              </div>
            </div>
            
            <h1 className="text-3xl font-bold bg-gradient-to-r from-orange-600 to-amber-500 bg-clip-text text-transparent mb-2 dark:from-orange-400 dark:to-amber-400">
              {showResetForm ? 'New Password' : 'Verify Code'}
            </h1>
            <p className="text-gray-600 dark:text-gray-300 text-sm">
              {showResetForm ? (
                <>Set a new password for <span className="font-semibold text-orange-600 dark:text-orange-400">{email}</span></>
              ) : (
                <>We&apos;ve sent a 6-digit code to <span className="font-semibold text-orange-600 dark:text-orange-400">{email}</span></>
              )}
            </p>
          </div>

          {showResetForm ? (
            <form onSubmit={handleResetPassword} className="space-y-5">
              <p className="text-sm text-gray-600 dark:text-gray-300">
                Enter your new password below.
              </p>
              
              {/* New Password */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  New Password
                </label>
                <div className="relative">
                  <input
                    type={showNewPassword ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => {
                      setNewPassword(e.target.value);
                      if (passwordError) setPasswordError('');
                    }}
                    className={`w-full px-4 py-3 pr-12 border rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 ${
                      passwordError ? 'border-red-500' : 'border-gray-300 dark:border-gray-600'
                    }`}
                    placeholder="Enter new password"
                    autoComplete="new-password"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
                    aria-label={showNewPassword ? 'Hide password' : 'Show password'}
                  >
                    {showNewPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
              </div>

              {/* Confirm Password */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Confirm New Password
                </label>
                <div className="relative">
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value);
                      if (passwordError) setPasswordError('');
                    }}
                    className={`w-full px-4 py-3 pr-12 border rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 ${
                      passwordError ? 'border-red-500' : 'border-gray-300 dark:border-gray-600'
                    }`}
                    placeholder="Confirm new password"
                    autoComplete="new-password"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
                    aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                  >
                    {showConfirmPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
              </div>

              
              {passwordError && (
                <p className="text-sm text-red-500">{passwordError}</p>
              )}

              <button
                type="submit"
                disabled={resetLoading}
                className="w-full inline-flex items-center justify-center rounded-lg font-medium transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-orange-500 bg-gradient-to-r from-orange-500 to-orange-600 text-white hover:from-orange-600 hover:to-orange-700 shadow-lg px-6 py-3 text-base disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Reset Password
              </button>
            </form>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              {/* OTP Input */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
                  Verification Code
                </label>
                <div className="flex justify-center gap-2">
                  {otp.map((digit, index) => (
                    <input
                      key={index}
                      id={`otp-${index}`}
                      type="text"
                      value={digit}
                      onChange={(e) => handleOtpChange(index, e.target.value)}
                      onKeyDown={(e) => handleKeyDown(index, e)}
                      onPaste={index === 0 ? handlePaste : undefined}
                      className="w-12 h-12 text-center text-xl font-semibold border-2 border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white transition-all duration-200"
                      maxLength={1}
                      inputMode="numeric"
                      pattern="[0-9]"
                      autoComplete="one-time-code"
                      required
                    />
                  ))}
                </div>
              </div>

              {error && <p className="text-red-500 text-xs">{error}</p>}
              
              <button
                type="submit"
                disabled={loading}
                className="w-full inline-flex items-center justify-center rounded-lg font-medium transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-orange-500 bg-gradient-to-r from-orange-500 to-orange-600 text-white hover:from-orange-600 hover:to-orange-700 shadow-lg px-6 py-3 text-base disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Verify Code
              </button>
            </form>
          )}
          
          <div className="text-center pt-6 border-t border-gray-200 dark:border-gray-700">
            <div className="space-y-3">
              {!showResetForm && (
                <button
                  type="button"
                  onClick={handleResendCode}
                  disabled={resendLoading}
                  className="text-orange-600 hover:text-orange-700 font-medium text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Didn't receive the code? Resend
                </button>
              )}
              <div>
                <span className="text-gray-600 dark:text-gray-300 text-sm">Remember your password? </span>
                <Link href="/login" className="text-orange-600 hover:text-orange-700 font-medium text-sm">
                  Back to Login
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>

      <style dangerouslySetInnerHTML={{ __html: `
        .login-cloud {
          position: absolute;
          width: 190px;
          height: auto;
          object-fit: contain;
          filter: drop-shadow(0 18px 22px rgba(255, 255, 255, 0.28));
          animation: login-drift 9s ease-in-out infinite;
        }

        .login-cloud-a {
          position: absolute;
          width: 120px;
          height: auto;
          object-fit: contain;
          filter: drop-shadow(0 18px 22px rgba(255, 255, 255, 0.28));
          animation: login-drift 9s ease-in-out infinite;
          animation-delay: 2s;
        }

        .animate-login-breathe {
          animation: login-breathe 7s ease-in-out infinite;
        }

        .animate-reg-float {
          animation: reg-float 4.5s ease-in-out infinite;
        }

        .animate-reg-pulse {
          animation: reg-icon-pulse 2s ease-in-out infinite;
        }

        @keyframes login-breathe {
          0%, 100% {
            transform: scale(1);
            opacity: 0.75;
          }
          50% {
            transform: scale(1.04);
            opacity: 1;
          }
        }

        @keyframes login-drift {
          0%, 100% {
            transform: translateX(0) translateY(0);
          }
          25% {
            transform: translateX(15px) translateY(-10px);
          }
          50% {
            transform: translateX(-10px) translateY(5px);
          }
          75% {
            transform: translateX(5px) translateY(-5px);
          }
        }

        @keyframes reg-float {
          0%, 100% {
            transform: translateY(0);
          }
          50% {
            transform: translateY(-20px);
          }
        }

        @keyframes reg-icon-pulse {
          0%, 100% {
            transform: scale(1);
          }
          50% {
            transform: scale(1.05);
          }
        }

        .delay-150 {
          animation-delay: 150ms;
        }

        .delay-300 {
          animation-delay: 300ms;
        }

        .delay-500 {
          animation-delay: 500ms;
        }
      `}} />
    </div>
  );
}
