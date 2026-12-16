'use client';

import React, { useState, useEffect } from 'react';
import { useDomainTheme } from '@/context/DomainThemeContext';
import { DomainThemedShell } from '@/components/domain/DomainThemedShell';
import { DomainCommandHero } from '@/components/domain/DomainCommandHero';
import { LmsAppHeader } from '@/components/LMS/LmsAppHeader';
import { type DomainChapter } from '@/lib/domain-content';
import { DomainChapterCard } from '@/components/domain/DomainChapterCard';
import { DomainContinueLearningCard } from '@/components/domain/DomainContinueLearningCard';
import { type Class5LabRoute } from '@/lib/class5-diy-projects';
import { type Class7LabRoute } from '@/lib/class7-diy-projects';
import { type UserProfile } from '@/lib/user-profile';
import { FullScreenLoader, showApiErrorToast } from '@edinnoverse/ui';
import { getDomainCareerPathTitle, getDomainInterestSubtitle } from '@/lib/domain-dashboard-copy';
import { clearLmsChaptersCache, loadLmsChapters, peekLmsChaptersCache, updateLmsChaptersCache } from '@/lib/lms-bootstrap';
import { tokenManager } from '@/lib/auth';
import {
  fetchResumeActivity,
  getResumeCtaLabel,
  getResumeProgressPct,
  getResumeStatusBadge,
  type ResumeActivityData,
} from '@/lib/lms-resume-activity-api';
import { hydrateChaptersWithProgress } from '@/lib/lms-chapter-progress-api';
import {
  fetchMasterAssessment,
  fetchMasterAssessmentAttempts,
  MASTER_ASSESSMENT_ENABLED,
  type MasterAssessmentAttemptsHistory,
  type MasterAssessmentPaper,
} from '@/lib/lms-master-assessment-api';
import { resolveResumeHref } from '@/lib/map-resume-path';
import { MasterAssessmentCard } from '@/components/LMS/MasterAssessmentCard';
import { useAdminLmsPreview } from '@/context/AdminLmsPreviewContext';
import { getDomainLabel } from '@edinnoverse/config';

/** Prefer an in-progress unlocked chapter; otherwise the first unlocked (or first) API chapter. */
function pickResumeChapter(chapters: DomainChapter[]): DomainChapter | null {
  if (chapters.length === 0) return null;
  const inProgress = chapters.find(
    (chapter) => chapter.isUnlocked !== false && (chapter.progress ?? 0) > 0 && (chapter.progress ?? 0) < 100,
  );
  if (inProgress) return inProgress;
  const unlocked = chapters.find((chapter) => chapter.isUnlocked !== false);
  return unlocked ?? chapters[0] ?? null;
}

interface DashboardScreenProps {
  onChapterClick: (chapter: DomainChapter) => void;
  onResumeNavigate?: (href: string) => void;
  onBlockyCodeClick?: () => void;
  onMasterAssessmentClick?: () => void;
  onPrefetchChapter?: (chapter: DomainChapter) => void;
  onPrefetchBlockyCode?: () => void;
  onPrefetchMasterAssessment?: () => void;
  userProfile?: UserProfile | null;
  onClass6ProjectClick?: (labRoute: Class5LabRoute) => void;
  onClass7ProjectClick?: (labRoute: Class7LabRoute) => void;
}

export const DashboardScreen = ({
  onChapterClick,
  onResumeNavigate,
  onClass6ProjectClick,
  onClass7ProjectClick,
  onBlockyCodeClick,
  onMasterAssessmentClick,
  onPrefetchChapter,
  onPrefetchBlockyCode,
  onPrefetchMasterAssessment,
  userProfile,
}: DashboardScreenProps) => {
  const [animateCards, setAnimateCards] = useState(false);
  const { domainId, theme: domainTheme, themeReady } = useDomainTheme();
  const { isAdminPreview, grade: previewGrade } = useAdminLmsPreview();
  const cached = peekLmsChaptersCache();
  const [apiChapters, setApiChapters] = useState<DomainChapter[] | null>(
    isAdminPreview ? null : cached?.chapters ?? null,
  );
  const [welcomeMessage, setWelcomeMessage] = useState<string | undefined>(
    isAdminPreview ? undefined : cached?.welcomeMessage,
  );
  const [isLoadingChapters, setIsLoadingChapters] = useState(isAdminPreview ? true : !cached);
  const [previewAuthMissing, setPreviewAuthMissing] = useState(false);
  const interestSubtitle = getDomainInterestSubtitle(domainId);
  const careerPathTitle = getDomainCareerPathTitle(domainId);
  const chapters = apiChapters ?? [];
  const fallbackResumeChapter = pickResumeChapter(chapters);
  const [resumeActivity, setResumeActivity] = useState<ResumeActivityData | null>(null);
  const [masterPaper, setMasterPaper] = useState<MasterAssessmentPaper | null>(null);
  const [masterLocked, setMasterLocked] = useState(false);
  const [masterLockedMessage, setMasterLockedMessage] = useState<string | null>(null);
  const [masterLoading, setMasterLoading] = useState(true);
  const [masterAttempts, setMasterAttempts] = useState<MasterAssessmentAttemptsHistory | null>(null);
  const [masterAttemptsLoading, setMasterAttemptsLoading] = useState(false);
  const profileName = isAdminPreview ? 'Student Preview' : userProfile?.name || 'Student';
  // Doc: if hasResume === true, ignore fallback — use tracked chapter/content only.
  const resumeChapter = isAdminPreview
    ? null
    : resumeActivity?.hasResume
      ? resumeActivity.chapter
        ? {
            id: resumeActivity.chapter.chapterNumber,
            apiId: resumeActivity.chapter.id,
            title: resumeActivity.chapter.title,
            description: resumeActivity.chapter.description,
            progress: getResumeProgressPct(resumeActivity) ?? undefined,
          }
        : null
      : resumeActivity?.fallback?.chapter
        ? {
            id: resumeActivity.fallback.chapter.chapterNumber,
            apiId: resumeActivity.fallback.chapter.id,
            title: resumeActivity.fallback.chapter.title,
            description: resumeActivity.fallback.chapter.description,
          }
        : fallbackResumeChapter;
  const showResumeCard =
    !isAdminPreview &&
    Boolean(
      (resumeActivity?.hasResume && resumeChapter) ||
        (!resumeActivity?.hasResume && (resumeActivity?.fallback?.chapter || fallbackResumeChapter)),
    );
  const resumeProgressPct =
    getResumeProgressPct(resumeActivity) ?? resumeChapter?.progress ?? null;
  const resumeStatusBadge = getResumeStatusBadge(resumeActivity);
  const resumeContentName = resumeActivity?.hasResume
    ? resumeActivity.contentName || null
    : resumeActivity?.chapterProgress?.enableContinueLearning
      ? resumeActivity.contentName ||
        resumeActivity.chapterProgress.nextChapter?.title ||
        null
      : resumeActivity?.contentName;

  React.useEffect(() => {
    console.log('[school-web] dashboard build marker: resume+progress-2026-08-26');
    setTimeout(() => setAnimateCards(true), 100);
  }, []);

  useEffect(() => {
    let cancelled = false;

    const loadChapters = async () => {
      const { access_token } = tokenManager.getTokens();
      if (!access_token) {
        if (!cancelled) {
          setApiChapters([]);
          setIsLoadingChapters(false);
          setPreviewAuthMissing(isAdminPreview);
        }
        return;
      }

      try {
        if (isAdminPreview) {
          clearLmsChaptersCache();
        }
        const result = await loadLmsChapters(access_token, {
          force: isAdminPreview,
        });
        if (cancelled) return;

        setPreviewAuthMissing(false);
        setWelcomeMessage(isAdminPreview ? undefined : result.welcomeMessage);

        if (isAdminPreview) {
          // Preview: show full catalog without student progress %.
          setApiChapters(
            result.chapters.map((chapter) => ({
              ...chapter,
              progress: 0,
              isUnlocked: true,
            })),
          );
          return;
        }

        // Paint the dashboard from the chapter list. Progress % fills in afterwards.
        setApiChapters(result.chapters);
        setIsLoadingChapters(false);

        const withProgress = await hydrateChaptersWithProgress(result.chapters);
        if (cancelled) return;
        setApiChapters(withProgress);
        updateLmsChaptersCache(withProgress);
      } catch (error) {
        if (!cancelled) {
          showApiErrorToast(error, 'API Error', 'Failed to load chapters.');
          console.warn('[school-web] failed to load LMS chapters:', error);
          setApiChapters([]);
        }
      } finally {
        if (!cancelled) {
          setIsLoadingChapters(false);
        }
      }
    };

    void loadChapters();

    return () => {
      cancelled = true;
    };
  }, [domainId, isAdminPreview, previewGrade]);

  // GET resume-activity only when dashboard is shown (mount + return to /lms).
  // Concurrent triggers share one in-flight request via fetchResumeActivity().
  useEffect(() => {
    if (isAdminPreview) return;

    let cancelled = false;

    const loadResume = () => {
      const { access_token } = tokenManager.getTokens();
      if (!access_token) return;

      void fetchResumeActivity(access_token)
        .then((data) => {
          if (!cancelled) setResumeActivity(data);
        })
        .catch((error) => {
          console.warn('[school-web] failed to load resume activity:', error);
        });
    };

    const refreshChapterProgress = () => {
      const current = peekLmsChaptersCache()?.chapters ?? [];
      if (current.length === 0) return;
      void hydrateChaptersWithProgress(current).then((withProgress) => {
        if (cancelled) return;
        setApiChapters(withProgress);
        updateLmsChaptersCache(withProgress);
      });
    };

    loadResume();

    const onLmsRouteChange = (e: Event) => {
      const detail = (e as CustomEvent<string>).detail;
      // Layout stays mounted; only refetch when navigation lands back on dashboard.
      if (detail === '/lms') {
        loadResume();
        refreshChapterProgress();
      }
    };
    window.addEventListener('lms-route-change', onLmsRouteChange);

    return () => {
      cancelled = true;
      window.removeEventListener('lms-route-change', onLmsRouteChange);
    };
  }, [isAdminPreview]);

  // GET /lms/master-assessment — 200 unlocked paper, 403 locked (shown on card).
  // GET /lms/master-assessment/attempts — history when unlocked.
  useEffect(() => {
    if (isAdminPreview || !MASTER_ASSESSMENT_ENABLED) {
      setMasterLoading(false);
      setMasterAttemptsLoading(false);
      setMasterPaper(null);
      setMasterLocked(false);
      return;
    }

    let cancelled = false;

    const loadMasterAssessment = async () => {
      const { access_token } = tokenManager.getTokens();
      if (!access_token) {
        setMasterLoading(false);
        setMasterAttemptsLoading(false);
        return;
      }

      setMasterLoading(true);
      setMasterAttemptsLoading(true);
      try {
        const result = await fetchMasterAssessment(access_token);
        if (cancelled) return;

        if (result.state === 'locked') {
          setMasterLocked(true);
          setMasterLockedMessage(result.message);
          setMasterPaper(null);
          setMasterAttempts(null);
          setMasterAttemptsLoading(false);
        } else {
          setMasterLocked(false);
          setMasterLockedMessage(null);
          setMasterPaper(result.paper);

          try {
            const history = await fetchMasterAssessmentAttempts(access_token);
            if (!cancelled) setMasterAttempts(history);
          } catch (attemptsError) {
            if (!cancelled) {
              setMasterAttempts(null);
              console.warn('[school-web] failed to load master assessment attempts:', attemptsError);
            }
          } finally {
            if (!cancelled) setMasterAttemptsLoading(false);
          }
        }
      } catch (error) {
        if (!cancelled) {
          setMasterPaper(null);
          setMasterLocked(false);
          setMasterLockedMessage(null);
          setMasterAttempts(null);
          setMasterAttemptsLoading(false);
          showApiErrorToast(error, 'API Error', 'Failed to load Master Assessment.');
          console.warn('[school-web] failed to load master assessment:', error);
        }
      } finally {
        if (!cancelled) setMasterLoading(false);
      }
    };

    void loadMasterAssessment();

    const onLmsRouteChange = (e: Event) => {
      const detail = (e as CustomEvent<string>).detail;
      if (detail === '/lms') void loadMasterAssessment();
    };
    window.addEventListener('lms-route-change', onLmsRouteChange);

    return () => {
      cancelled = true;
      window.removeEventListener('lms-route-change', onLmsRouteChange);
    };
  }, [isAdminPreview]);

  useEffect(() => {
    if (!onPrefetchChapter || chapters.length === 0) return;
    // Warm chapter routes after the dashboard is on screen, so a return from DIY
    // is not competing with on-demand compiles.
    const prefetchId = window.setTimeout(() => {
      chapters.slice(0, 8).forEach((chapter) => onPrefetchChapter(chapter));
    }, 1500);
    return () => window.clearTimeout(prefetchId);
  }, [chapters, onPrefetchChapter]);

  return (
    <DomainThemedShell waitForTheme={false}>
      <FullScreenLoader
        open={!themeReady || isLoadingChapters}
        message="Edibot is getting things ready..."
      />
      <LmsAppHeader />

      {/* Enhanced Main Content */}
      <main className="relative z-10 w-full px-4 py-4 sm:px-5 lg:px-6">
        {isAdminPreview ? (
          <div className="mb-4 rounded-2xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-950">
            <strong>Student Preview Mode</strong>
            <span className="ml-2">
              Grade {previewGrade} · {getDomainLabel(domainId)}. Profile, progress, assessments and
              certificates are hidden — content browsing does not affect student analytics.
            </span>
          </div>
        ) : null}

        {isAdminPreview && previewAuthMissing ? (
          <div className="mb-6 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-4 text-sm text-amber-950">
            <p className="font-semibold">Sign in to school-web to load the full chapter catalog.</p>
            <p className="mt-1 opacity-90">
              Admin preview uses the live LMS curriculum. Open school-web once with a school/student
              session, then reopen Student View from Courses.
            </p>
          </div>
        ) : null}

        <DomainCommandHero
          studentName={profileName}
          welcomeMessage={
            isAdminPreview
              ? `Welcome to Grade ${previewGrade} preview! Explore chapters, topics, videos and DIY labs.`
              : welcomeMessage
          }
          interestSubtitle={interestSubtitle}
        />

        {showResumeCard && resumeChapter && (
          <DomainContinueLearningCard
            widgetTitle={resumeActivity?.widgetTitle}
            chapterTitle={resumeChapter.title}
            chapterNumber={resumeChapter.id}
            contentName={resumeContentName}
            activityTypeLabel={resumeActivity?.activityTypeLabel}
            statusBadge={resumeStatusBadge}
            ctaLabel={resumeActivity ? getResumeCtaLabel(resumeActivity) : 'Resume Chapter'}
            description={resumeChapter.description}
            progressPct={resumeProgressPct}
            animateIn={animateCards}
            onResume={() => {
              if (resumeActivity && onResumeNavigate) {
                void resolveResumeHref(resumeActivity).then(onResumeNavigate);
                return;
              }
              onChapterClick(resumeChapter as DomainChapter);
            }}
            onPrefetch={() => onPrefetchChapter?.(resumeChapter as DomainChapter)}
          />
        )}

        {onBlockyCodeClick && (
          <button
            type="button"
            onClick={onBlockyCodeClick}
            onMouseEnter={onPrefetchBlockyCode}
            onFocus={onPrefetchBlockyCode}
            className={`mb-4 flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left transition-all duration-200 hover:scale-[1.01] ${domainTheme.accentBorder} ${domainTheme.accentSoft}`}
          >
            <span className="domain-icon-wrap flex h-10 w-10 shrink-0 items-center justify-center text-lg shadow-lg">
              🧩
            </span>
            <span className="min-w-0 flex-1">
              <span className="domain-text-muted block text-xs font-bold uppercase tracking-[0.18em]">
                Advanced coding
              </span>
              <span className={`block text-base font-bold ${domainTheme.accent}`}>
                BlockyCode Studio
              </span>
              <span className={`mt-0.5 block text-sm ${domainTheme.headerSubtext}`}>
                Scratch-style Blockly for higher classes — sprites, games, physics & more
              </span>
            </span>
            <span className={`shrink-0 text-sm font-semibold ${domainTheme.accent}`}>Open →</span>
          </button>
        )}

        {/* Premium Chapters Section with PNG Images */}
        <div className="mb-4">
          <div className="mb-3 flex items-center gap-2">
            <div className="domain-icon-wrap h-10 w-10 text-xl shadow-lg">
              {domainTheme.icon}
            </div>
            <div>
              <p className="domain-text-muted text-xs font-bold uppercase tracking-[0.2em]">Learning Path</p>
              <h2 className="domain-heading text-lg font-bold md:text-xl">
                {careerPathTitle}
              </h2>
            </div>
          </div>
          
          <div className="grid grid-cols-1 gap-3 transition-all duration-500 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {chapters.length === 0 && !isLoadingChapters ? (
              <p className={`col-span-full text-sm ${domainTheme.headerSubtext}`}>
                No chapters available yet.
              </p>
            ) : (
              chapters.map((chapter, index) => (
                <DomainChapterCard
                  key={chapter.apiId ?? chapter.id}
                  chapter={chapter}
                  theme={domainTheme}
                  index={index}
                  animateIn={animateCards}
                  hideProgress={isAdminPreview}
                  onClick={() => onChapterClick(chapter)}
                  onPrefetch={() => onPrefetchChapter?.(chapter)}
                />
              ))
            )}
          </div>
        </div>

        {MASTER_ASSESSMENT_ENABLED && !isAdminPreview && (masterLoading || masterLocked || masterPaper) && (
          <MasterAssessmentCard
            loading={masterLoading}
            locked={masterLocked}
            lockedMessage={masterLockedMessage}
            paper={masterPaper}
            attempts={masterAttempts}
            attemptsLoading={masterAttemptsLoading}
            animateIn={animateCards}
            onStart={() => {
              onMasterAssessmentClick?.();
            }}
            onPrefetch={onPrefetchMasterAssessment}
          />
        )}

        {/*
          DIY Projects grid removed intentionally.
          If you want it back later, re-add DomainDIYProjectsSection here.
        */}

      </main>


      <style jsx>{`
        .animate-dashboard-breathe {
          animation: dashboard-breathe 7s ease-in-out infinite;
        }

        .animate-dashboard-breathe-slow {
          animation: dashboard-breathe 9s ease-in-out infinite;
          animation-delay: -3s;
        }

        .animate-dashboard-drift {
          animation: dashboard-drift 9s ease-in-out infinite;
        }

        .animate-dashboard-drift-slow {
          animation: dashboard-drift 11s ease-in-out infinite;
          animation-delay: -3s;
        }

        .animate-dashboard-float {
          animation: dashboard-float 4.8s ease-in-out infinite;
        }

        .animate-dashboard-float-delayed {
          animation: dashboard-float 5.2s ease-in-out infinite;
          animation-delay: -1.6s;
        }

        .animate-dashboard-float-slow {
          animation: dashboard-float 6.4s ease-in-out infinite;
          animation-delay: -2.8s;
        }

        @keyframes dashboard-breathe {
          0%,
          100% {
            transform: scale(1);
            opacity: 0.42;
          }

          50% {
            transform: scale(1.04);
            opacity: 0.68;
          }
        }

        @keyframes dashboard-drift {
          0%,
          100% {
            transform: translateX(0);
          }

          50% {
            transform: translateX(24px);
          }
        }

        @keyframes dashboard-float {
          0%,
          100% {
            transform: translateY(0) rotate(-2deg);
          }

          50% {
            transform: translateY(-12px) rotate(3deg);
          }
        }
      `}</style>
    </DomainThemedShell>
  );
};
