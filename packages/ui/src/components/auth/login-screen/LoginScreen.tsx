'use client';

import React, { useState } from 'react';
import { Lock, Mail, Eye, EyeOff, Sun, Moon } from 'lucide-react';
import { FullScreenLoader } from '../../ui/full-screen-loader';
import { useTheme } from '../../theme/ThemeProvider';
import { useToast } from '../../ui/toast';
import { getApiErrorMessage } from '../../../lib/api-error';
import robotHero from '../../../assets/login/Robot1.png';
import learningIcon from '../../../assets/login/learning-icon.svg';
import educationIcon from '../../../assets/login/education-icon.svg';
import certificateIcon from '../../../assets/login/certificate-icon.svg';
import cloudsIcon from '../../../assets/login/Clouds.png';
import cloud2Icon from '../../../assets/login/Cloud2.png';
import ellipseIcon from '../../../assets/login/Ellipse 933.png';
export interface DomainSelectorOption {
  id: string;
  label: string;
  icon?: string;
}

export interface LoginScreenProps {
  onLogin: (response: any) => void;
  onRegister: () => void;
  onForgotPassword?: () => void;
  authService?: {
    login: (credentials: { email: string; password: string }) => Promise<any>;
  };
  /** Temporary testing-only domain picker for school students */
  showDomainSelector?: boolean;
  domainOptions?: DomainSelectorOption[];
  selectedDomainId?: string;
  onDomainChange?: (domainId: string) => void;
}

export const LoginScreen = ({
  onLogin,
  onRegister,
  onForgotPassword,
  authService,
  showDomainSelector = false,
  domainOptions = [],
  selectedDomainId,
  onDomainChange,
}: LoginScreenProps) => {
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });
  const [errors, setErrors] = useState({
    email: '',
    password: ''
  });
  const { theme, toggleTheme } = useTheme();
  const { showToast } = useToast();

  // Validation functions
  const validateEmail = (email: string): string => {
    if (!email) return 'Email is required';
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) return 'Please enter a valid email address';
    return '';
  };

  const validatePassword = (password: string): string => {
    if (!password) return 'Password is required';
    if (password.length < 8) return 'Password must be at least 8 characters long';
    if (!/(?=.*[a-z])/.test(password)) return 'Password must contain at least one lowercase letter';
    if (!/(?=.*[A-Z])/.test(password)) return 'Password must contain at least one uppercase letter';
    if (!/(?=.*\d)/.test(password)) return 'Password must contain at least one number';
    if (!/(?=.*[@$!%*?&])/.test(password)) return 'Password must contain at least one special character (@$!%*?&)';
    return '';
  };

  const validateForm = (): boolean => {
    const emailError = validateEmail(formData.email);
    const passwordError = validatePassword(formData.password);
    
    setErrors({
      email: emailError,
      password: passwordError
    });
    
    return !emailError && !passwordError;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    // Validate form before submission
    if (!validateForm()) {
      return;
    }

    setLoading(true);

    try {
      if (authService) {
        // Use the provided authService for API login
        const response = await authService.login({
          email: formData.email,
          password: formData.password
        });
        
        onLogin(response);
      } else {
        // Fallback to mock login for development
        onLogin({ data: { user: { email: formData.email, name: 'Demo User' } } });
      }
    } catch (err) {
      const message = getApiErrorMessage(err, 'Login failed. Please check your credentials.');
      setError(message);
      showToast({ type: 'error', title: 'API Error', message });
    } finally {
      setLoading(false);
    }
  };

  // Forgot password flow — navigate to dedicated routes
  const handleForgotPassword = () => {
    onForgotPassword?.();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-sky-50 via-cyan-50 to-orange-50 dark:from-gray-900 dark:via-slate-900 dark:to-gray-900 flex items-center justify-center p-4 relative overflow-hidden">
      <FullScreenLoader open={loading} />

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

        <img
          src={robotHero.src}
          alt=""
          className="absolute left-[-72px] bottom-[-140px] w-[440px] sm:left-8 sm:w-[520px] lg:left-28 lg:w-[560px] max-w-none object-contain drop-shadow-2xl animate-login-robot"
        />

        <img
          src={learningIcon.src}
          alt=""
          className="absolute left-[40%] top-36 hidden h-16 w-16 object-contain drop-shadow-xl animate-login-icon md:block"
        />
        <img
          src={educationIcon.src}
          alt=""
          className="absolute left-[30%] bottom-32 hidden h-14 w-14 object-contain drop-shadow-xl animate-login-icon-delayed lg:block"
        />
        <img
          src={certificateIcon.src}
          alt=""
          className="absolute right-[28%] bottom-24 hidden h-14 w-14 object-contain drop-shadow-xl animate-login-icon-slow lg:block"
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

      <div className="bg-white/90 backdrop-blur-md rounded-3xl shadow-2xl p-8 w-full max-w-md border border-white/20 dark:bg-gray-800/90 dark:border-gray-700/50 relative z-10">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent mb-2 dark:from-blue-400 dark:to-purple-400">
            Welcome to Edinnoverse
          </h1>
          <p className="text-gray-600 dark:text-gray-300 text-sm">Your AI-Powered Learning Journey Starts Here</p>
        </div>
        
        <form onSubmit={handleSubmit} className="space-y-5">
          {showDomainSelector && domainOptions.length > 0 ? (
            <div>
              {/* <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Learning Domain <span className="text-xs text-gray-500">(testing)</span>
              </label> */}
              <select
                value={selectedDomainId ?? domainOptions[0]?.id}
                onChange={(e) => onDomainChange?.(e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white transition-all duration-200"
              >
                {domainOptions.map((domain) => (
                  <option key={domain.id} value={domain.id}>
                    {domain.icon ? `${domain.icon} ` : ''}{domain.label}
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              <Mail className="w-4 h-4 inline mr-2 text-blue-500" />
             Email
            </label>
            <input
              type="text"
              value={formData.email}
              onChange={(e) => {
                setFormData({...formData, email: e.target.value});
                if (errors.email) {
                  setErrors({...errors, email: validateEmail(e.target.value)});
                }
              }}
              className={`w-full px-4 py-3 border rounded-xl focus:ring-2 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 transition-all duration-200 ${
                errors.email 
                  ? 'border-red-500 focus:ring-red-500' 
                  : 'border-gray-300 dark:border-gray-600 focus:ring-blue-500'
              }`}
              placeholder="Enter your email"
              required
            />
            {errors.email && (
              <p className="mt-1 text-sm text-red-500">{errors.email}</p>
            )}
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <Lock className="w-4 h-4 inline mr-2" />
              Password
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={formData.password}
                onChange={(e) => {
                  setFormData({...formData, password: e.target.value});
                  if (errors.password) {
                    setErrors({...errors, password: validatePassword(e.target.value)});
                  }
                }}
                className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:border-transparent pr-12 ${
                  errors.password 
                    ? 'border-red-500 focus:ring-red-500' 
                    : 'border-gray-300 focus:ring-orange-500'
                }`}
                placeholder="Enter your password"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-gray-700"
              >
                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
            {errors.password && (
              <p className="mt-1 text-sm text-red-500">{errors.password}</p>
            )}
          </div>
          
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
              {error}
            </div>
          )}
          
          <div className="flex items-center justify-between text-sm">
            <label className="flex items-center">
              <input type="checkbox" className="mr-2 rounded border-gray-300" />
              <span className="text-gray-600">Remember me</span>
            </label>
            <button
              type="button"
              onClick={handleForgotPassword}
              className="text-orange-600 hover:text-orange-700 font-medium"
            >
              Forgot password?
            </button>
          </div>
    
          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center rounded-lg font-medium transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-orange-500 bg-gradient-to-r from-orange-500 to-orange-600 text-white hover:from-orange-600 hover:to-orange-700 shadow-lg px-6 py-3 text-base disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Signing in...' : 'Login to Dashboard'}
          </button>
          
          <div className="text-center pt-4 border-t border-gray-200">
            <span className="text-gray-600">Don't have an account? </span>
            <button
              type="button"
              onClick={onRegister}
              className="text-orange-600 hover:text-orange-700 font-medium"                 
            >
              Register here
            </button>
          </div>
        </form>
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

        .animate-login-robot {
          transform-origin: 48% 82%;
          animation: login-robot-float 4.8s ease-in-out infinite;
        }

        .animate-login-icon {
          animation: login-icon-orbit 5.6s ease-in-out infinite;
        }

        .animate-login-icon-delayed {
          animation: login-icon-orbit 5.6s ease-in-out infinite;
          animation-delay: -1.8s;
        }

        .animate-login-icon-slow {
          animation: login-icon-orbit 5.6s ease-in-out infinite;
          animation-delay: -3.4s;
        }

        @keyframes login-breathe {
          0%,
          100% {
            transform: scale(1);
            opacity: 0.75;
          }

          50% {
            transform: scale(1.04);
            opacity: 1;
          }
        }

        @keyframes login-robot-float {
          0%,
          100% {
            transform: translateY(0) rotate(-2deg);
          }

          50% {
            transform: translateY(-16px) rotate(1deg);
          }
        }

        @keyframes login-icon-orbit {
          0%,
          100% {
            transform: translate(0, 0) rotate(-5deg);
          }

          50% {
            transform: translate(12px, -14px) rotate(7deg);
          }
        }

        @keyframes login-drift {
          0%,
          100% {
            margin-left: 0;
          }

          50% {
            margin-left: 28px;
          }
        }
      `}} />
    </div>
  );
};
