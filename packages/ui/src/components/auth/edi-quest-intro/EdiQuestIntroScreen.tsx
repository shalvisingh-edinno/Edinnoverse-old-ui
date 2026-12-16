'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Sun, Moon, ArrowRight, SkipForward, Sparkles, Leaf, Building2, Car, Shield, Rocket, Cpu, Heart,
  ChevronRight, ChevronLeft, Globe, type LucideIcon,
} from 'lucide-react';
import { useTheme } from '../../theme/ThemeProvider';
import cloudsIcon from '../../../assets/login/Clouds.png';
import cloud2Icon from '../../../assets/login/Cloud2.png';
import ellipseIcon from '../../../assets/login/Ellipse 933.png';
import agritechRobot from '../../../assets/domains/Agri-Tech.png';
import smartinfraRobot from '../../../assets/domains/Smart-Infra.png';
import mobilityRobot from '../../../assets/domains/Automotive-Tech.png';
import defenceRobot from '../../../assets/domains/Defence-Tech.png';
import aerospaceRobot from '../../../assets/domains/Aerospace.png';
import itAiRobot from '../../../assets/domains/ai-it.png';
import healthRobot from '../../../assets/domains/Health-Tech.png';

export interface EdiQuestIntroScreenProps {
  onSkip?: () => void;
  onStartQuest: () => void;
}

type DomainId = 'agritech' | 'smartinfra' | 'mobility' | 'defence' | 'aerospace' | 'it-ai' | 'health';

interface DomainCard {
  id: DomainId;
  name: string;
  shortName: string;
  tagline: string;
  description: string;
  icon: React.ReactNode;
  LucideIcon: LucideIcon;
  heroImage: { src: string };
  heroImageZoom?: number;
  heroImagePosition?: string;
  gradient: string;
  accentColor: string;
  particleColor: string;
  features: string[];
}

// Styled icon components for isometric look
const StyledIcon = ({ icon: Icon, color }: { icon: any; color: string }) => (
  <div className="relative">
    <div 
      className="absolute inset-0 rounded-2xl blur-xl opacity-50"
      style={{ backgroundColor: color }}
    />
    <div 
      className="relative w-14 h-14 rounded-2xl flex items-center justify-center"
      style={{
        background: `linear-gradient(135deg, ${color}40 0%, ${color}20 100%)`,
        boxShadow: `0 8px 32px -8px ${color}60, inset 0 1px 0 rgba(255,255,255,0.2)`,
        border: `1px solid ${color}40`,
      }}
    >
      <Icon className="w-7 h-7" style={{ color }} />
    </div>
  </div>
);

const DOMAINS: DomainCard[] = [
  {
    id: 'agritech',
    name: 'AgriTech & Environment Sustainability',
    shortName: 'AgriTech',
    tagline: 'Growing Tomorrow',
    description: 'Revolutionize agriculture with smart farming, drone monitoring, and sustainable water management solutions.',
    icon: <StyledIcon icon={Leaf} color="#10B981" />,
    LucideIcon: Leaf,
    heroImage: agritechRobot,
    heroImageZoom: 1.15,
    gradient: 'from-emerald-400 via-green-500 to-teal-600',
    accentColor: '#10B981',
    particleColor: 'rgba(16, 185, 129, 0.4)',
    features: [],
  },
  {
    id: 'smartinfra',
    name: 'Smart Infra & Automation',
    shortName: 'Smart Infra',
    tagline: 'Building Intelligence',
    description: 'Create intelligent buildings, automated cities, and IoT-enabled infrastructure for a connected future.',
    icon: <StyledIcon icon={Building2} color="#3B82F6" />,
    LucideIcon: Building2,
    heroImage: smartinfraRobot,
    heroImageZoom: 1.1,
    gradient: 'from-blue-400 via-cyan-500 to-indigo-600',
    accentColor: '#3B82F6',
    particleColor: 'rgba(59, 130, 246, 0.4)',
    features: [],
  },
  {
    id: 'mobility',
    name: 'Mobility and Automotive Tech',
    shortName: 'Mobility',
    tagline: 'Future of Transport',
    description: 'Explore electric vehicles, autonomous transport, and smart mobility systems reshaping how we move.',
    icon: <StyledIcon icon={Car} color="#F97316" />,
    LucideIcon: Car,
    heroImage: mobilityRobot,
    heroImageZoom: 1.2,
    gradient: 'from-orange-400 via-red-500 to-rose-600',
    accentColor: '#F97316',
    particleColor: 'rgba(249, 115, 22, 0.4)',
    features: [],
  },
  {
    id: 'defence',
    name: 'Defence Tech, Security & Disaster Management',
    shortName: 'Defence',
    tagline: 'Secure & Protect',
    description: 'Master cybersecurity, disaster response systems, and cutting-edge defence technologies.',
    icon: <StyledIcon icon={Shield} color="#64748B" />,
    LucideIcon: Shield,
    heroImage: defenceRobot,
    heroImageZoom: 1.15,
    gradient: 'from-slate-400 via-gray-500 to-zinc-600',
    accentColor: '#64748B',
    particleColor: 'rgba(100, 116, 139, 0.4)',
    features: [],
  },
  {
    id: 'aerospace',
    name: 'Aerospace Tech',
    shortName: 'Aerospace',
    tagline: 'Reach for Stars',
    description: 'Launch into space technology, satellite systems, drones, and the final frontier of exploration.',
    icon: <StyledIcon icon={Rocket} color="#8B5CF6" />,
    LucideIcon: Rocket,
    heroImage: aerospaceRobot,
    heroImageZoom: 1.25,
    gradient: 'from-purple-400 via-violet-500 to-indigo-600',
    accentColor: '#8B5CF6',
    particleColor: 'rgba(139, 92, 246, 0.4)',
    features: [],
  },
  {
    id: 'it-ai',
    name: 'Information Technology & AI',
    shortName: 'IT & AI',
    tagline: 'Digital Revolution',
    description: 'Shape the future with artificial intelligence, machine learning, and transformative software solutions.',
    icon: <StyledIcon icon={Cpu} color="#06B6D4" />,
    LucideIcon: Cpu,
    heroImage: itAiRobot,
    heroImageZoom: 1.15,
    gradient: 'from-cyan-400 via-blue-500 to-purple-600',
    accentColor: '#06B6D4',
    particleColor: 'rgba(6, 182, 212, 0.4)',
    features: [],
  },
  {
    id: 'health',
    name: 'Health Tech',
    shortName: 'Health',
    tagline: 'Healing Innovation',
    description: 'Transform healthcare with medical technology, biotechnology, and wellness innovation.',
    icon: <StyledIcon icon={Heart} color="#EC4899" />,
    LucideIcon: Heart,
    heroImage: healthRobot,
    heroImageZoom: 1.0,
    heroImagePosition: 'center center',
    gradient: 'from-pink-400 via-rose-500 to-red-600',
    accentColor: '#EC4899',
    particleColor: 'rgba(236, 72, 153, 0.4)',
    features: [],
  },
];

export default function EdiQuestIntroScreen({ onSkip, onStartQuest }: EdiQuestIntroScreenProps) {
  const { theme, toggleTheme } = useTheme();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [visitedDomains, setVisitedDomains] = useState<Set<number>>(new Set([0]));
  const [showWelcome, setShowWelcome] = useState(true);

  const handleStartDomains = useCallback(() => {
    setShowWelcome(false);
  }, []);

  const currentDomain = DOMAINS[currentIndex];
  const isLastDomain = currentIndex >= DOMAINS.length - 3;

  const [direction, setDirection] = useState(0);
  const touchStartX = React.useRef<number | null>(null);

  const handleNext = useCallback(() => {
    setDirection(1);
    if (!isLastDomain) {
      const nextIndex = currentIndex + 1;
      setCurrentIndex(nextIndex);
      setVisitedDomains(prev => new Set(Array.from(prev).concat(nextIndex)));
    }
  }, [isLastDomain, currentIndex]);

  const handlePrev = useCallback(() => {
    if (currentIndex > 0) {
      setDirection(-1);
      const prevIndex = currentIndex - 1;
      setCurrentIndex(prevIndex);
      setVisitedDomains(prev => new Set(Array.from(prev).concat(prevIndex)));
    }
  }, [currentIndex]);

  const handleSkip = useCallback(() => {
    onSkip?.();
    onStartQuest();
  }, [onSkip, onStartQuest]);

  const handleStartQuest = useCallback(() => {
    onStartQuest();
  }, [onStartQuest]);

  const handleDotClick = useCallback((index: number) => {
    setDirection(index > currentIndex ? 1 : -1);
    setCurrentIndex(index);
    setVisitedDomains(prev => new Set(Array.from(prev).concat(index)));
  }, [currentIndex]);

  const handleTouchStart = (clientX: number) => {
    touchStartX.current = clientX;
  };

  const handleTouchEnd = (clientX: number) => {
    if (touchStartX.current === null) return;
    const delta = clientX - touchStartX.current;
    if (Math.abs(delta) > 50) {
      if (delta < 0) handleNext();
      else handlePrev();
    }
    touchStartX.current = null;
  };

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') handleNext();
      if (e.key === 'ArrowLeft') handlePrev();
      if (e.key === 'Escape') handleSkip();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleNext, handlePrev, handleSkip]);

  const isDark = theme === 'dark';

  return (
    <div className="relative min-h-screen overflow-hidden flex flex-col bg-gradient-to-br from-sky-50 via-cyan-50 to-orange-50 dark:from-gray-900 dark:via-slate-900 dark:to-gray-900">

      {/* Dashboard-style background */}
      <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
        <img
          src={ellipseIcon.src}
          alt=""
          className="absolute -right-36 top-20 h-[540px] w-[540px] max-w-none object-contain opacity-45 animate-ediquest-breathe dark:opacity-25"
        />
        <img
          src={ellipseIcon.src}
          alt=""
          className="absolute -left-44 bottom-10 h-[420px] w-[420px] max-w-none object-contain opacity-30 animate-ediquest-breathe-slow dark:opacity-15"
        />
        <img
          src={cloudsIcon.src}
          alt=""
          className="absolute left-10 top-28 w-44 object-contain drop-shadow-xl animate-ediquest-drift"
        />
        <img
          src={cloud2Icon.src}
          alt=""
          className="absolute right-12 top-32 w-40 object-contain drop-shadow-xl animate-ediquest-drift-slow"
        />
        <img
          src={cloudsIcon.src}
          alt=""
          className="absolute left-[46%] top-[500px] hidden w-36 object-contain drop-shadow-xl animate-ediquest-drift md:block"
        />
        <img
          src={cloud2Icon.src}
          alt=""
          className="absolute left-[18%] top-[620px] hidden w-32 object-contain opacity-80 drop-shadow-xl animate-ediquest-drift-slow md:block"
        />
        <img
          src={cloudsIcon.src}
          alt=""
          className="absolute right-[30%] bottom-16 hidden w-40 object-contain opacity-75 drop-shadow-xl animate-ediquest-drift lg:block"
        />
        <img
          src={cloud2Icon.src}
          alt=""
          className="absolute left-[58%] top-24 hidden w-28 object-contain opacity-70 drop-shadow-xl animate-ediquest-drift-slow xl:block"
        />
      </div>

      {/* Header */}
      <header className="relative z-20 flex items-center justify-end px-6 py-4">
        {/* Actions */}
        <div className="flex items-center gap-2">
          <button
            onClick={toggleTheme}
            className={`p-2.5 rounded-xl transition-all ${isDark
                ? 'bg-white/5 border border-white/10 text-white/70 hover:bg-white/10 hover:text-white'
                : 'bg-white/50 border border-gray-200 text-gray-600 hover:bg-white hover:text-gray-800'
              }`}
          >
            {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
          </button>
          <button
            onClick={handleSkip}
            className={`px-4 py-2 rounded-xl text-sm font-medium transition-all flex items-center gap-2 ${isDark
                ? 'bg-white/5 border border-white/10 text-white/70 hover:bg-white/10 hover:text-white'
                : 'bg-white/50 border border-gray-200 text-gray-600 hover:bg-white hover:text-gray-800'
              }`}
          >
            <SkipForward className="w-4 h-4" />
            <span className="hidden sm:inline">Skip</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col items-center justify-center px-4 py-8 relative z-10">
        {showWelcome ? (
          /* Welcome Screen with Splash Animation */
          <div className="w-full max-w-2xl mx-auto text-center">
            <div className={`rounded-[2rem] border p-8 shadow-2xl backdrop-blur-md sm:p-12 animate-splash-pop ${
              isDark
                ? 'border-white/10 bg-slate-900/80'
                : 'border-white/60 bg-white/85'
            }`}>
              {/* Welcome Icon with Floating Edibot */}
              <div className="relative mx-auto mb-8 w-24 h-24 animate-icon-pop" style={{ animationDelay: '0.1s' }}>
                <div className="absolute inset-0 bg-gradient-to-br from-blue-500 to-purple-600 rounded-2xl flex items-center justify-center shadow-lg shadow-blue-500/30 animate-glow-pulse">
                  <Sparkles className="w-10 h-10 text-white animate-sparkle-spin" />
                </div>
                {/* Floating Edibot with bounce-in */}
                <div className="absolute -right-16 -bottom-8 w-28 h-28 animate-edibot-bounce" style={{ animationDelay: '0.3s' }}>
                  <img 
                    src="/assets/login/Robot1.png" 
                    alt="Edibot"
                    className="w-full h-full object-contain drop-shadow-lg animate-float"
                  />
                </div>
              </div>

              {/* Welcome Text with staggered fade */}
              <h1 className={`text-2xl sm:text-3xl font-bold mb-4 animate-fade-up ${isDark ? 'text-white' : 'text-gray-800'}`} style={{ animationDelay: '0.4s' }}>
                Welcome to Edinnoverse!
              </h1>
              <p className={`text-lg mb-2 animate-fade-up ${isDark ? 'text-white/80' : 'text-gray-700'}`} style={{ animationDelay: '0.5s' }}>
                Your learning journey starts here.
              </p>

              {/* Small Divider Line */}
              <div className="mx-auto my-6 w-16 h-1 rounded-full bg-gradient-to-r from-blue-500 to-orange-500 animate-fade-up" style={{ animationDelay: '0.6s' }} />

              {/* Edi-Quest Info with fade */}
              <p className={`text-base leading-relaxed max-w-lg mx-auto mb-8 animate-fade-up ${isDark ? 'text-white/60' : 'text-gray-600'}`} style={{ animationDelay: '0.7s' }}>
                You will be attempting <span className="text-orange-500 font-semibold">Edi-Quest</span>, the assessment that helps you understand your interests and the domain that fits you best.
              </p>

              {/* Start Button with slide-up */}
              <button
                onClick={handleStartDomains}
                className={`group inline-flex items-center gap-3 px-10 py-4 rounded-2xl bg-gradient-to-r from-orange-500 to-orange-600 text-white font-bold text-lg transition-all duration-300 hover:scale-105 hover:from-orange-600 hover:to-orange-700 shadow-2xl shadow-orange-500/30 animate-slide-up ${isDark ? '' : ''}`}
                style={{ animationDelay: '0.9s' }}
              >
                Get Started
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </button>
            </div>
          </div>
        ) : (
          <>
            <h1 className={`mb-4 max-w-2xl text-center text-2xl font-bold leading-tight sm:text-3xl md:text-4xl ${isDark ? 'text-white' : 'text-[#1A2B8C]'}`}>
              Explore the Worlds of{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 via-purple-600 to-orange-500 dark:from-blue-400 dark:via-purple-400 dark:to-orange-400">
                Edinnoverse
              </span>
            </h1>

            <p className={`mb-8 text-center max-w-lg ${isDark ? 'text-white/70' : 'text-gray-600'}`}>
              Before we begin Edi-Quest, let me show you the 7 domains you can explore inside Edinnoverse.
            </p>

            {/* 3 Cards in a row carousel */}
            <div className="relative w-full max-w-7xl mx-auto overflow-hidden px-4">
              <div
                className="flex gap-4 py-2 transition-transform duration-700 ease-out"
                style={{
                  transform: `translateX(-${currentIndex * 33.333}%)`,
                }}
                onTouchStart={(e) => handleTouchStart(e.touches[0].clientX)}
                onTouchEnd={(e) => handleTouchEnd(e.changedTouches[0].clientX)}
              >
                {DOMAINS.map((domain, index) => {
                  const isActive = index >= currentIndex && index < currentIndex + 3;

                  return (
                    <div
                      key={domain.id}
                      className="w-[calc(33.333%-11px)] max-w-[400px] shrink-0 transition-all duration-500"
                    >
                      <div
                        className={`relative flex h-[440px] flex-col overflow-hidden rounded-[2rem] border shadow-2xl backdrop-blur-md transition-all duration-500 cursor-pointer hover:scale-[1.02] ${
                          isDark
                            ? 'border-white/10 bg-slate-900/80'
                            : 'border-white/60 bg-white/85'
                        }`}
                        style={{
                          boxShadow: isActive
                            ? '0 24px 48px -12px rgba(26,43,140,0.18), 0 8px 24px rgba(245,166,35,0.12)'
                            : '0 8px 24px rgba(26,43,140,0.08)',
                        }}
                        onClick={() => handleDotClick(index)}
                      >
                        {isActive && (
                          <div className="absolute left-0 top-8 bottom-8 z-10 w-1 rounded-full bg-gradient-to-b from-orange-400 to-orange-600" />
                        )}

                        {/* Robotics hero — light sky gradient zone (dashboard style) */}
                        <div className="relative h-[52%] shrink-0 overflow-hidden">
                          <div
                            className={`absolute inset-0 bg-gradient-to-br from-sky-100 via-cyan-50 to-orange-50 dark:from-slate-800 dark:via-slate-900 dark:to-gray-900`}
                          />
                          <div
                            className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full opacity-40 blur-2xl"
                            style={{ backgroundColor: domain.accentColor }}
                          />
                          {/* Edibot with floating animation and white background mask */}
                          <div className="relative z-[1] mx-auto h-full w-full p-5 animate-edibot-float">
                            <img
                              src={domain.heroImage.src}
                              alt=""
                              aria-hidden
                              className="mx-auto h-full w-full object-contain drop-shadow-xl"
                              style={{
                                objectPosition: domain.heroImagePosition ?? 'center bottom',
                                transform: `scale(${domain.heroImageZoom ?? 1.05})`,
                                mixBlendMode: 'multiply',
                              }}
                            />
                          </div>
                          <div
                            className={`pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t ${
                              isDark ? 'from-slate-900/90' : 'from-white/90'
                            } to-transparent`}
                          />
                        </div>

                        {/* Content */}
                        <div className="flex flex-1 flex-col justify-center px-6 pb-6 pt-2 sm:px-7">
                          <h2
                            className={`text-lg font-bold leading-snug sm:text-xl ${
                              isDark ? 'text-white' : 'text-[#1A2B8C]'
                            }`}
                          >
                            {domain.name}
                          </h2>
                          <p
                            className={`mt-2 line-clamp-3 text-sm leading-relaxed ${
                              isDark ? 'text-slate-300' : 'text-gray-600'
                            }`}
                          >
                            {domain.description}
                          </p>
                          <div
                            className="mt-4 h-1 w-12 rounded-full"
                            style={{ backgroundColor: domain.accentColor }}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="mt-6 flex items-center justify-center gap-5">
                <button
                  onClick={handlePrev}
                  disabled={currentIndex === 0}
                  aria-label="Previous"
                  className={`flex h-11 w-11 items-center justify-center rounded-full border transition-all disabled:opacity-30 ${
                    isDark
                      ? 'border-white/15 bg-slate-800/80 text-white hover:bg-slate-700'
                      : 'border-white/80 bg-white/90 text-[#1A2B8C] shadow-md hover:bg-white'
                  }`}
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>

                <div className="flex gap-2">
                  {DOMAINS.map((_, index) => (
                    <button
                      key={DOMAINS[index].id}
                      onClick={() => handleDotClick(index)}
                      aria-label={DOMAINS[index].name}
                      className="h-2 rounded-full transition-all duration-300"
                      style={{
                        width: index === currentIndex ? 24 : 8,
                        backgroundColor:
                          index === currentIndex
                            ? '#F5A623'
                            : isDark
                              ? 'rgba(255,255,255,0.25)'
                              : 'rgba(26,43,140,0.2)',
                      }}
                    />
                  ))}
                </div>

                <button
                  onClick={handleNext}
                  disabled={isLastDomain}
                  aria-label="Next"
                  className={`flex h-11 w-11 items-center justify-center rounded-full border transition-all disabled:opacity-30 disabled:cursor-not-allowed ${
                    isDark
                      ? 'border-white/15 bg-slate-800/80 text-white hover:bg-slate-700'
                      : 'border-white/80 bg-white/90 text-[#1A2B8C] shadow-md hover:bg-white'
                  }`}
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Start Edi-Quest Button */}
            <button
              onClick={handleStartQuest}
              className="mt-8 group inline-flex items-center gap-3 px-10 py-4 rounded-2xl bg-gradient-to-r from-orange-500 to-orange-600 text-white font-bold text-lg transition-all duration-300 hover:scale-105 hover:from-orange-600 hover:to-orange-700 shadow-2xl shadow-orange-500/30"
            >
              <Globe className="w-6 h-6 animate-pulse" />
              Start Edi-Quest
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </button>
          </>
        )}
      </main>

      <style>{`
        .animate-ediquest-breathe {
          animation: ediquest-breathe 7s ease-in-out infinite;
        }

        .animate-ediquest-breathe-slow {
          animation: ediquest-breathe 9s ease-in-out infinite;
          animation-delay: -3s;
        }

        .animate-ediquest-drift {
          animation: ediquest-drift 9s ease-in-out infinite;
        }

        .animate-ediquest-drift-slow {
          animation: ediquest-drift 11s ease-in-out infinite;
          animation-delay: -3s;
        }

        .animate-ediquest-float {
          animation: ediquest-float 4.8s ease-in-out infinite;
        }

        @keyframes ediquest-breathe {
          0%, 100% { transform: scale(1); opacity: 0.42; }
          50% { transform: scale(1.04); opacity: 0.68; }
        }

        @keyframes ediquest-drift {
          0%, 100% { transform: translateX(0); }
          50% { transform: translateX(24px); }
        }

        @keyframes ediquest-float {
          0%, 100% { transform: translateY(0) rotate(-2deg); }
          50% { transform: translateY(-12px) rotate(3deg); }
        }

        @keyframes fade-in {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }

        .animate-fade-in {
          animation: fade-in 0.6s ease-out forwards;
        }

        /* High Impact Splash Animations */
        @keyframes splash-pop {
          0% { opacity: 0; transform: scale(0.3) translateY(100px) rotateX(45deg); }
          40% { transform: scale(1.1) translateY(-20px) rotateX(-5deg); }
          60% { transform: scale(0.95) translateY(10px) rotateX(2deg); }
          80% { transform: scale(1.02) translateY(-5px) rotateX(-1deg); }
          100% { opacity: 1; transform: scale(1) translateY(0) rotateX(0); }
        }

        .animate-splash-pop {
          animation: splash-pop 1s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
        }

        @keyframes icon-explode {
          0% { opacity: 0; transform: scale(0) rotate(-180deg) translateY(50px); }
          50% { transform: scale(1.3) rotate(10deg) translateY(-20px); }
          70% { transform: scale(0.9) rotate(-5deg) translateY(10px); }
          100% { opacity: 1; transform: scale(1) rotate(0) translateY(0); }
        }

        .animate-icon-pop {
          animation: icon-explode 0.9s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
        }

        @keyframes edibot-super-bounce {
          0% { opacity: 0; transform: translateY(100px) scale(0) rotate(-30deg); }
          40% { transform: translateY(-40px) scale(1.2) rotate(10deg); }
          55% { transform: translateY(20px) scale(0.9) rotate(-5deg); }
          70% { transform: translateY(-15px) scale(1.05) rotate(3deg); }
          85% { transform: translateY(5px) scale(0.98) rotate(-2deg); }
          100% { opacity: 1; transform: translateY(0) scale(1) rotate(0); }
        }

        .animate-edibot-bounce {
          animation: edibot-super-bounce 1.2s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
        }

        @keyframes glow-pulse {
          0%, 100% { box-shadow: 0 0 30px rgba(59, 130, 246, 0.6), 0 0 60px rgba(139, 92, 246, 0.3); transform: scale(1); }
          50% { box-shadow: 0 0 60px rgba(59, 130, 246, 0.8), 0 0 100px rgba(139, 92, 246, 0.5); transform: scale(1.05); }
        }

        .animate-glow-pulse {
          animation: glow-pulse 1.5s ease-in-out infinite;
        }

        @keyframes sparkle-spin {
          0% { transform: rotate(0deg) scale(1); filter: brightness(1); }
          25% { transform: rotate(90deg) scale(1.2); filter: brightness(1.5); }
          50% { transform: rotate(180deg) scale(1); filter: brightness(1); }
          75% { transform: rotate(270deg) scale(1.2); filter: brightness(1.5); }
          100% { transform: rotate(360deg) scale(1); filter: brightness(1); }
        }

        .animate-sparkle-spin {
          animation: sparkle-spin 2s linear infinite;
        }

        @keyframes text-fade-up {
          0% { opacity: 0; transform: translateY(40px) scale(0.9); filter: blur(10px); }
          50% { filter: blur(0); }
          100% { opacity: 1; transform: translateY(0) scale(1); filter: blur(0); }
        }

        .animate-fade-up {
          animation: text-fade-up 0.7s cubic-bezier(0.22, 1, 0.36, 1) forwards;
          opacity: 0;
        }

        @keyframes divider-grow {
          0% { width: 0; opacity: 0; transform: scaleX(0); }
          50% { transform: scaleX(1.2); }
          100% { width: 6rem; opacity: 1; transform: scaleX(1); }
        }

        .animate-divider-grow {
          animation: divider-grow 0.8s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }

        @keyframes button-slide-up {
          0% { opacity: 0; transform: translateY(60px) scale(0.8); }
          60% { transform: translateY(-10px) scale(1.05); }
          100% { opacity: 1; transform: translateY(0) scale(1); }
        }

        .animate-slide-up {
          animation: button-slide-up 0.8s cubic-bezier(0.22, 1, 0.36, 1) forwards;
          opacity: 0;
        }

        @keyframes domain-enter {
          from { opacity: 0; transform: translateX(var(--slide-x, 24px)); }
          to { opacity: 1; transform: translateX(0); }
        }

        .animate-domain-enter {
          --slide-x: 24px;
          animation: domain-enter 0.5s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }

        .animate-domain-enter-delay {
          --slide-x: 24px;
          animation: domain-enter 0.5s cubic-bezier(0.22, 1, 0.36, 1) 0.08s both;
        }

        .domain-from-left {
          --slide-x: -32px;
        }

        .domain-from-right {
          --slide-x: 32px;
        }

        @keyframes ediquest-pulse {
          0%, 100% { transform: scale(1); opacity: 0.5; }
          50% { transform: scale(1.15); opacity: 0.8; }
        }

        .animate-ediquest-pulse {
          animation: ediquest-pulse 3s ease-in-out infinite;
        }

        .scrollbar-hide {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }

        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }
      `}</style>
    </div>
  );
}
