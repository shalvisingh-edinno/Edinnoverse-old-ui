'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ThemeProvider } from '@edinnoverse/ui';
import { useAuth } from '@/hooks/useAuth';
import { Sparkles, Compass, Wrench, Code, ArrowRight } from 'lucide-react';
import { EdiQuestResultShell } from '@/components/domain/EdiQuestResultShell';
import { fetchEdiQuestResult, type EdiQuestResultData } from '@/lib/edi-quest-api';
import { getDomainSceneConfig } from '@/lib/domain-scene-config';
import { getDomainTheme } from '@/lib/domain-themes';
import {
  getCareerSectorDisplay,
  getEdiQuestActivityTag,
  getTopCareerSectors,
  normalizeEdiQuestResult,
  resolveEdiQuestDomainId,
} from '@/lib/edi-quest-result';
import { applyInterestedDomainFromApi } from '@/lib/domain-storage';

export default function EdiQuestResultsPage() {
  const router = useRouter();
  const { isAuthenticated, isLoading: isAuthLoading } = useAuth(true);
  const [result, setResult] = useState<EdiQuestResultData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function loadResult() {
      const stored = localStorage.getItem('edi_quest_result');
      if (stored) {
        try {
          const parsed = normalizeEdiQuestResult(JSON.parse(stored));
          if (parsed && !cancelled) {
            setResult(parsed);
            setLoading(false);
            return;
          }
        } catch {
          console.error('Failed to parse results');
        }
      }

      try {
        const data = await fetchEdiQuestResult();
        if (!cancelled) {
          setResult(normalizeEdiQuestResult(data) ?? data);
          localStorage.setItem('edi_quest_result', JSON.stringify(data));
        }
      } catch {
        /* no result */
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadResult();
    return () => {
      cancelled = true;
    };
  }, []);

  if (isAuthLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-emerald-500 mx-auto mb-6" />
          <p className="text-xl font-semibold text-gray-700">
            {isAuthLoading ? 'Checking authentication...' : 'Creating your learning universe...'}
          </p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) return null;

  if (!result) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-xl p-8 max-w-md w-full text-center">
          <h2 className="text-xl font-bold text-gray-800 mb-2">No Results Found</h2>
          <p className="text-gray-600 mb-6">Complete the Edi-Quest to discover your personalized universe.</p>
          <button
            type="button"
            onClick={() => router.push('/edi-quest/quiz')}
            className="w-full py-3 bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-xl font-semibold hover:from-blue-600 hover:to-purple-700 transition-all"
          >
            Start Edi-Quest
          </button>
        </div>
      </div>
    );
  }

  const domainId = resolveEdiQuestDomainId(result);
  const theme = getDomainTheme(domainId);
  const scene = getDomainSceneConfig(domainId);
  const isDarkScene = scene.sceneTone === 'dark';

  const topSectors = getTopCareerSectors(result);
  const activityTag = getEdiQuestActivityTag(result);

  // Light domains (agritech/health) keep light panels even when the app is in dark mode.
  // Avoid text-gray-* there — global .dark overrides make those colors too pale on light panels.
  const titleClass = theme.headerText;
  const bodyClass = theme.headerSubtext;
  const panelClass = isDarkScene
    ? `${theme.panelBg} backdrop-blur-xl ${theme.panelBorder} border`
    : `domain-panel-tokens domain-panel-overlay border ${theme.panelBorder} ${theme.panelBg} backdrop-blur-xl`;
  const cardClass = isDarkScene
    ? `${theme.accentSoft} ${theme.accentBorder} border`
    : `domain-panel-tokens border bg-white/90 ${theme.accentBorder}`;
  const mutedClass = theme.accentMuted;
  const speechTextClass = theme.headerText;

  const sectorKey = topSectors[0];
  const sectorConfig = getCareerSectorDisplay(sectorKey);

  return (
    <ThemeProvider>
      <EdiQuestResultShell domainId={domainId}>
        <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12 pb-28">
          {/* Header */}
          <div className="text-center mb-8">
            <div
              className="relative mx-auto mb-6 w-16 h-16 animate-icon-pop"
              style={{ animationDelay: '0.1s' }}
            >
              <div
                className={`absolute inset-0 flex items-center justify-center rounded-2xl shadow-lg animate-glow-pulse bg-gradient-to-br ${theme.titleGradient}`}
              >
                <Sparkles className="w-8 h-8 text-white animate-sparkle-spin" />
              </div>
            </div>

            <h1
              className={`text-3xl sm:text-4xl lg:text-5xl font-bold mb-4 bg-gradient-to-r ${theme.titleGradient} bg-clip-text text-transparent animate-fade-up`}
              style={{ animationDelay: '0.35s' }}
            >
              Your Learning Universe is Ready!
            </h1>

            <div
              className={`mx-auto h-1 rounded-full bg-gradient-to-r ${theme.buttonGradient} animate-divider-grow`}
              style={{ animationDelay: '0.45s' }}
            />
          </div>

          {/* Edi Mascot Message */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-6 mb-10">
            <div
              className="relative w-36 h-36 sm:w-44 sm:h-44 shrink-0 animate-edibot-bounce"
              style={{ animationDelay: '0.5s' }}
            >
              <img
                src={theme.mascot}
                alt=""
                className="w-full h-full object-contain drop-shadow-2xl animate-ediquest-float"
              />
            </div>

            <div
              className={`rounded-2xl shadow-xl p-6 sm:p-8 max-w-lg relative ${panelClass} ${theme.cardGlow} animate-fade-up`}
              style={{ animationDelay: '0.65s' }}
            >
              <p className={`text-lg sm:text-xl leading-relaxed ${speechTextClass}`}>
                <span className={`font-semibold ${theme.accent}`}>Hi! I&apos;m Edibot.</span> You seem most excited about{' '}
                <span className={`font-semibold ${theme.accent}`}>
                  {getCareerSectorDisplay(topSectors[0]).name}
                </span>
                . And you love building things!
                <span className={`block mt-2 text-base ${bodyClass}`}>Here is your personalised universe.</span>
              </p>
            </div>
          </div>

          {/* Interest Map Summary Card */}
          <div
            className={`rounded-3xl shadow-2xl p-6 sm:p-10 mb-8 ${panelClass} ${theme.cardGlow} animate-splash-pop`}
            style={{ animationDelay: '0.75s' }}
          >
            <h2
              className={`text-xl sm:text-2xl font-bold mb-6 flex items-center gap-3 ${titleClass} animate-fade-up`}
              style={{ animationDelay: '0.85s' }}
            >
              <Compass className={`w-6 h-6 ${theme.accent} animate-ediquest-pulse`} />
              Your Interest Map
            </h2>

            {/* Top Interest Area */}
            <div className="mb-6 animate-fade-up" style={{ animationDelay: '0.92s' }}>
              <div className={`relative p-6 rounded-2xl shadow-lg ${cardClass}`}>
                <div className="absolute -top-3 left-6">
                  <span
                    className={`text-xs font-bold px-3 py-1 rounded-full shadow-md bg-gradient-to-r ${theme.buttonGradient} text-white`}
                  >
                    Your Top Interest Area
                  </span>
                </div>
                <div className="flex items-center gap-5">
                  <span className="text-5xl">{sectorConfig.emoji}</span>
                  <div className="flex-1">
                    <h3 className={`font-bold text-xl ${isDarkScene ? theme.accent : sectorConfig.colorClass}`}>
                      {sectorConfig.name}
                    </h3>
                  </div>
                </div>
              </div>
            </div>

            {/* Activity Preference Tag */}
            <div className="flex flex-wrap items-center gap-3 mb-6 animate-fade-up" style={{ animationDelay: '1s' }}>
              <span className={`font-medium ${bodyClass}`}>You are a:</span>
              <div className="flex flex-wrap gap-2">
                <span
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-full font-semibold shadow-md bg-gradient-to-r ${theme.buttonGradient} text-white`}
                >
                  <Wrench className="w-4 h-4" />
                  {activityTag.split(' + ')[0] || 'Builder'}
                </span>
                {activityTag.includes('+') && (
                  <span
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-full font-semibold shadow-md ${theme.badgeBg} ${theme.badgeText} border`}
                  >
                    <Code className="w-4 h-4" />
                    {activityTag.split(' + ')[1] || 'Coder'}
                  </span>
                )}
              </div>
            </div>

            {/* Explanation */}
            <div
              className={`rounded-xl p-5 border ${theme.accentBorder} ${theme.accentSoft} animate-fade-up`}
              style={{ animationDelay: '1.08s' }}
            >
              <p className={`text-sm leading-relaxed ${bodyClass}`}>
                <span className={`font-semibold ${theme.accent}`}>
                  Your home, your recommendations, and your missions
                </span>{' '}
                will be shaped around your interests. You can always change these from your profile settings.
              </p>
            </div>
          </div>

          {/* CTA Button */}
          <div className="relative z-20 text-center animate-slide-up" style={{ animationDelay: '1.25s' }}>
            <button
              type="button"
              onClick={() => {
                applyInterestedDomainFromApi(domainId);
                router.push('/lms');
              }}
              className={`group relative inline-flex items-center gap-3 px-8 py-4 rounded-2xl font-bold text-lg text-white shadow-xl hover:shadow-2xl hover:scale-105 transition-all duration-300 bg-gradient-to-r ${theme.buttonGradient} ${theme.glow}`}
            >
              <Compass className="w-6 h-6 shrink-0 animate-ediquest-pulse" aria-hidden />
              <span>Explore My Universe</span>
              <ArrowRight className="w-5 h-5 shrink-0 group-hover:translate-x-1 transition-transform" aria-hidden />
            </button>

            <p className={`mt-4 text-sm ${mutedClass} animate-fade-up`} style={{ animationDelay: '1.35s' }}>
              Your personalized learning journey begins now!
            </p>
          </div>
        </div>
      </EdiQuestResultShell>
    </ThemeProvider>
  );
}
