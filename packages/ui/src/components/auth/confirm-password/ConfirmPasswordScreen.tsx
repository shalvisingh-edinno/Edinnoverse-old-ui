'use client';

/**
 * Confirm Password Screen — Web (FE2 W2)
 * Design: Same split layout as login/register with animated background and consistent UI
 * TODO W3: Wire to AWS Amplify Auth.confirmForgotPassword(code, newPassword) → Success page
 */
import React, { useState } from 'react';
import { Lock, Mail, KeyRound, Sun, Moon, Bot, CheckCircle, Eye, EyeOff } from 'lucide-react';
import Link from 'next/link';
import { useTheme } from '../../theme/ThemeProvider';
import { useToast } from '../../ui/toast';
import { FullScreenLoader } from '../../ui/full-screen-loader';
import cloudsIcon from '../../../assets/login/Clouds.png';
import cloud2Icon from '../../../assets/login/Cloud2.png';
import ellipseIcon from '../../../assets/login/Ellipse 933.png';

interface ConfirmPasswordScreenProps {
  email?: string;
  code?: string;
  authService?: {
    confirmPassword: (email: string, code: string, newPassword: string) => Promise<any>;
  };
  onSuccess?: () => void;
  /** Invitation link: New Password, Confirm New Password, and Save. No email or OTP fields. */
  mode?: 'reset' | 'invite';
  inviteSummary?: string;
  onInviteSubmit?: (password: string, confirmPassword: string) => Promise<void>;
}

function invitePasswordError(password: string, confirm: string): string | null {
  if (password.length < 8) return 'Password must be at least 8 characters.';
  if (!/[A-Z]/.test(password)) return 'Password needs at least 1 uppercase letter.';
  if (!/[a-z]/.test(password)) return 'Password needs at least 1 lowercase letter.';
  if (!/[0-9]/.test(password)) return 'Password needs at least 1 number.';
  if (password !== confirm) return 'Confirm password must match the new password.';
  return null;
}

export default function ConfirmPasswordScreen({ 
  email: initialEmail = '', 
  code: initialCode = '',
  authService, 
  onSuccess,
  mode = 'reset',
  inviteSummary = '',
  onInviteSubmit,
}: ConfirmPasswordScreenProps) {
  const [email, setEmail] = useState(initialEmail);
  const [code, setCode] = useState(initialCode);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const { theme, toggleTheme } = useTheme();
  const { showToast } = useToast();
  const fullScreenLoading = loading;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (mode === 'invite') {
      const local = invitePasswordError(newPassword, confirmPassword);
      if (local) {
        setError(local);
        return;
      }
      if (!onInviteSubmit) {
        setError('Could not activate this account.');
        return;
      }
      setError('');
      setLoading(true);
      try {
        await onInviteSubmit(newPassword, confirmPassword);
        setSuccess(true);
        showToast({
          type: 'success',
          title: 'Account activated',
          message: 'Your password is saved. Opening your dashboard.',
        });
      } catch (err: any) {
        const errMsg = err?.message || 'Could not activate this account.';
        setError(errMsg);
        showToast({ type: 'error', message: errMsg });
      } finally {
        setLoading(false);
      }
      return;
    }
    
    if (!newPassword.trim()) {
      setError('Please enter a new password');
      return;
    }
    
    if (newPassword.length < 6) {
      setError('Password must be at least 6 characters long');
      return;
    }
    
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (!email.trim()) {
      setError('Please enter your email address');
      return;
    }

    if (!code.trim()) {
      setError('Please enter the OTP code');
      return;
    }
    
    setError('');
    setLoading(true);

    try {
      if (authService) {
        await authService.confirmPassword(email, code, newPassword);
        setSuccess(true);
        showToast({
          type: 'success',
          title: 'Password Reset',
          message: 'Your password has been reset successfully. You can now log in.',
        });
        setTimeout(() => {
          onSuccess?.();
        }, 1500);
      } else {
        setSuccess(true);
        showToast({
          type: 'success',
          title: 'Password Reset',
          message: 'Your password has been reset successfully. You can now log in.',
        });
      }
    } catch (error: any) {
      const errMsg = error.message || 'Failed to reset password. Please try again.';
      setError(errMsg);
      showToast({ type: 'error', message: errMsg });
      console.error('Password reset error:', error);
    } finally {
      setLoading(false);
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
              <Lock className="w-16 h-16 text-white" />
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
            {mode === 'invite' ? 'Set ' : 'Reset '}
            <span className="bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              Password
            </span>
          </h1>
          <p className="text-gray-500 dark:text-gray-400 text-base">
            {mode === 'invite' ? 'Create your password to join the school' : 'Create your new secure password'}
          </p>
        </div>
      </div>

      {/* Right Panel - Form */}
      <div className="flex flex-1 items-center justify-center p-6 relative z-10">
        <div className="bg-white/90 backdrop-blur-md rounded-3xl shadow-2xl p-8 w-full max-w-md border border-white/20 dark:bg-gray-800/90 dark:border-gray-700/50">
          
          <div className="text-center mb-8">
            {/* Robot Icon Section */}
            <div className="relative mb-6">
              <div className="w-32 h-32 mx-auto relative">
                <div className="absolute inset-0 bg-gradient-to-br from-blue-500 to-purple-600 rounded-2xl transform hover:rotate-6 transition-transform duration-300 shadow-xl">
                  <div className="absolute inset-2 bg-gradient-to-br from-blue-400 to-purple-500 rounded-xl">
                    <div className="absolute inset-0 flex items-center justify-center">
                      <Lock className="w-16 h-16 text-white" />
                    </div>
                    <div className="absolute top-6 left-6 w-3 h-3 bg-white rounded-full animate-pulse"></div>
                    <div className="absolute top-6 right-6 w-3 h-3 bg-white rounded-full animate-pulse delay-200"></div>
                  </div>
                </div>
                <div className="absolute -top-2 -right-2 w-4 h-4 bg-yellow-400 rounded-full animate-bounce"></div>
                <div className="absolute -bottom-2 -left-2 w-3 h-3 bg-green-400 rounded-full animate-bounce delay-300"></div>
              </div>
            </div>
            
            <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent mb-2 dark:from-blue-400 dark:to-purple-400">
              New Password
            </h1>
            <p className="text-gray-600 dark:text-gray-300 text-sm">
              {mode === 'invite' ? (
                inviteSummary || email
              ) : (
                <>
                  Enter your new password for <span className="font-semibold text-blue-600 dark:text-blue-400">{email}</span>
                </>
              )}
            </p>
          </div>

          {success ? (
            <div className="text-center space-y-6">
              <div className="w-16 h-16 bg-gradient-to-br from-green-400 to-emerald-500 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg shadow-green-200 dark:shadow-green-900/30 animate-reg-pulse">
                <CheckCircle className="w-8 h-8 text-white" />
              </div>
              <h2 className="text-xl font-bold text-gray-800 dark:text-white">
                {mode === 'invite' ? 'Password saved' : 'Password Reset Successful!'}
              </h2>
              <p className="text-gray-600 dark:text-gray-300 text-sm">
                {mode === 'invite'
                  ? 'Your account is active. Opening your dashboard.'
                  : 'Your password has been reset successfully. You can now login with your new password.'}
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              {mode === 'invite' ? null : (
              <>
              {/* Email */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  <Mail className="w-4 h-4 inline mr-2 text-blue-500" />
                  Email Address
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => { setEmail(e.target.value); setError(''); }}
                  className={`w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 transition-all duration-200
                    ${error && error.includes('email') ? 'border-red-400 bg-red-50 dark:bg-red-900/20' : 'border-gray-300 dark:border-gray-600'}`}
                  placeholder="Enter your email"
                  autoComplete="email"
                  required
                />
              </div>

              {/* OTP Code */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  <KeyRound className="w-4 h-4 inline mr-2 text-blue-500" />
                  OTP Code
                </label>
                <input
                  type="text"
                  value={code}
                  onChange={(e) => { setCode(e.target.value); setError(''); }}
                  className={`w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 transition-all duration-200
                    ${error && error.includes('OTP') ? 'border-red-400 bg-red-50 dark:bg-red-900/20' : 'border-gray-300 dark:border-gray-600'}`}
                  placeholder="Enter OTP from your email"
                  inputMode="numeric"
                  maxLength={6}
                  required
                />
              </div>
              </>
              )}

              {/* New Password */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  New Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => { setNewPassword(e.target.value); setError(''); }}
                    className={`w-full px-4 py-3 pr-12 border rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 transition-all duration-200
                      ${error && error.includes('password') ? 'border-red-400 bg-red-50 dark:bg-red-900/20' : 'border-gray-300 dark:border-gray-600'}`}
                    placeholder="Enter new password"
                    autoComplete="new-password"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
              </div>

              {/* Confirm Password */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  {mode === 'invite' ? 'Confirm New Password' : 'Confirm Password'}
                </label>
                <div className="relative">
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => { setConfirmPassword(e.target.value); setError(''); }}
                    className={`w-full px-4 py-3 pr-12 border rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 transition-all duration-200
                      ${error && error.includes('match') ? 'border-red-400 bg-red-50 dark:bg-red-900/20' : 'border-gray-300 dark:border-gray-600'}`}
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

              {error && <p className="text-red-500 text-xs">{error}</p>}
              
              <button
                type="submit"
                disabled={loading}
                className="w-full inline-flex items-center justify-center rounded-lg font-medium transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-orange-500 bg-gradient-to-r from-orange-500 to-orange-600 text-white hover:from-orange-600 hover:to-orange-700 shadow-lg px-6 py-3 text-base disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {mode === 'invite' ? 'Save' : 'Reset Password'}
              </button>
            </form>
          )}
          
          <div className="text-center pt-6 border-t border-gray-200 dark:border-gray-700">
            <span className="text-gray-600 dark:text-gray-300 text-sm">Remember your password? </span>
            <Link href="/login" className="text-orange-600 hover:text-orange-700 font-medium text-sm">
              Back to Login
            </Link>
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
