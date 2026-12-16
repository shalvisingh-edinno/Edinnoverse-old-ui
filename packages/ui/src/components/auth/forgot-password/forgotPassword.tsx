'use client';

/**
 * Forgot Password Page — Web (FE2 W2)
 * Design: Same split layout as login/register with animated background and consistent UI
 * TODO W3: Wire to AWS Amplify Auth.forgotPassword(email) → OTP page
 */
import React, { useState } from 'react';
import { Mail, Sun, Moon, Bot, CheckCircle } from 'lucide-react';
import Link from 'next/link';
import { useTheme } from '../../theme/ThemeProvider';
import { useToast } from '../../ui/toast';
import { FullScreenLoader } from '../../ui/full-screen-loader';
import cloudsIcon from '../../../assets/login/Clouds.png';
import cloud2Icon from '../../../assets/login/Cloud2.png';
import ellipseIcon from '../../../assets/login/Ellipse 933.png';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface ForgotPasswordPageProps {
  authService?: {
    forgotPassword: (email: string) => Promise<any>;
  };
  onSuccess?: (email: string) => void;
}

export default function ForgotPasswordPage({ authService, onSuccess }: ForgotPasswordPageProps) {
  const [email, setEmail] = useState('');
  const [emailErr, setEmailErr] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const { theme, toggleTheme } = useTheme();
  const { showToast } = useToast();
  const fullScreenLoading = loading;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) { setEmailErr('Please fill this field'); return; }
    if (!EMAIL_REGEX.test(email)) { setEmailErr('Please enter a valid email address'); return; }
    setEmailErr('');
    setLoading(true);

    try {
      if (authService) {
        await authService.forgotPassword(email);
        showToast({
          type: 'success',
          title: 'Code Sent',
          message: `Reset code sent to ${email}. Check your inbox.`,
        });
        if (onSuccess) {
          onSuccess(email);
        }
      } else {
        showToast({
          type: 'success',
          title: 'Code Sent',
          message: `Reset code sent to ${email}. Check your inbox.`,
        });
        setSent(true);
      }
    } catch (error: any) {
      const errMsg = error.message || 'Failed to send reset code. Please try again.';
      setEmailErr(errMsg);
      showToast({ type: 'error', message: errMsg });
      console.error('Forgot password error:', error);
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
          className="absolute left-[42%] top-16 h-[620px] w-[620px] max-w-none object-contain opacity-70 animate-login-breathe dark:opacity-35"
        />
        <img src={cloudsIcon.src} alt="" className="login-cloud login-cloud-a" />
        <img src={cloud2Icon.src} alt="" className="login-cloud login-cloud-b" />
        <img src={cloudsIcon.src} alt="" className="login-cloud login-cloud-c" />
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
            Password{' '}
            <span className="bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              Recovery
            </span>
          </h1>
          <p className="text-gray-500 dark:text-gray-400 text-base">We'll help you regain access to your account</p>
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
                      <Bot className="w-16 h-16 text-white" />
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
              Forgot Password
            </h1>
            <p className="text-gray-600 dark:text-gray-300 text-sm">Enter your email to receive a reset code</p>
          </div>

          {sent ? (
            <div className="text-center space-y-6">
              <div className="w-16 h-16 bg-gradient-to-br from-green-400 to-emerald-500 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg shadow-green-200 dark:shadow-green-900/30 animate-reg-pulse">
                <CheckCircle className="w-8 h-8 text-white" />
              </div>
              <h2 className="text-xl font-bold text-gray-800 dark:text-white">Reset Code Sent!</h2>
              <p className="text-gray-600 dark:text-gray-300 text-sm">
                We've sent a password reset code to{' '}
                <span className="font-semibold text-blue-600 dark:text-blue-400">{email}</span>
              </p>
              <p className="text-gray-500 dark:text-gray-400 text-xs">
                Check your inbox and follow the instructions to reset your password.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  <Mail className="w-4 h-4 inline mr-2 text-blue-500" />
                  Email Address
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => { setEmail(e.target.value); setEmailErr(''); }}
                  className={`w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 transition-all duration-200
                    ${emailErr ? 'border-red-400 bg-red-50 dark:bg-red-900/20' : 'border-gray-300 dark:border-gray-600'}`}
                  placeholder="Enter your registered email"
                  autoComplete="email"
                  required
                />
                {emailErr && <p className="text-red-500 text-xs mt-1">{emailErr}</p>}
              </div>
              
              <button
                type="submit"
                disabled={loading}
            className="w-full inline-flex items-center justify-center rounded-lg font-medium transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-orange-500 bg-gradient-to-r from-orange-500 to-orange-600 text-white hover:from-orange-600 hover:to-orange-700 shadow-lg px-6 py-3 text-base disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Send Reset Code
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
          left: 74px;
          top: 154px;
        }

        .login-cloud-b {
          right: 49px;
          top: 122px;
          width: 170px;
          animation-delay: -2s;
        }

        .login-cloud-c {
          left: 43%;
          bottom: 92px;
          width: 165px;
          animation-delay: -5s;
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

        @keyframes reg-float {
          0%, 100% {
            transform: translateY(0) rotate(3deg);
          }
          50% {
            transform: translateY(-14px) rotate(-1deg);
          }
        }

        @keyframes login-drift {
          0%, 100% {
            margin-left: 0;
          }
          50% {
            margin-left: 28px;
          }
        }

        @keyframes reg-icon-pulse {
          0%, 100% {
            transform: scale(1);
            box-shadow: 0 0 0 0 rgba(52, 211, 153, 0.4);
          }
          50% {
            transform: scale(1.05);
            box-shadow: 0 0 0 12px rgba(52, 211, 153, 0);
          }
        }
      `}} />
    </div>
  );
}
