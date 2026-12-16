'use client';

import React, { useState } from 'react';
import { Button } from '../ui/Button';
import { Card, CardContent } from '../ui/Card';
import { useTheme } from '../ThemeProvider';
import { useDomainTheme } from '@/context/DomainThemeContext';
import { useAdminLmsPreview } from '@/context/AdminLmsPreviewContext';
import { DomainThemedShell } from '@/components/domain/DomainThemedShell';
import { LmsAppHeader } from '@/components/LMS/LmsAppHeader';
import { buildLmsCrumbs, lmsChapterCrumb, lmsHomeCrumb } from '@/components/LMS/LmsBreadcrumbs';
import { getChapterRouteId } from '@/lib/lms-routes';
import { DomainPanel } from '@/components/domain/DomainPanel';
import {
  fetchLmsChapterAssessment,
  fetchLmsChapterAssessmentAttempts,
  formatAssessmentScore,
  getAssessmentActionLabel,
  getAssessmentStatusLabel,
  type ChapterAssessment,
  type ChapterAssessmentHistory,
} from '@/lib/lms-assessment-api';
import { AssessmentAttemptHistory } from '@/components/LMS/AssessmentAttemptHistory';
import {
  isEbookContentAvailable,
  isVideoContentAvailable,
  MEDIA_UNAVAILABLE_MESSAGES,
  activityShowsDiy,
  projectShowsDiy,
  projectShowsEbook,
  projectShowsVideo,
  topicShowsEbook,
  topicShowsVideo,
} from '@/lib/chapter-media-display';
import {
  fetchChapterProgress,
  fetchChapterProgressConfiguration,
  isChapterProgressComplete,
  upsertComponentProgress,
  type ChapterProgressConfiguration,
  type ChapterProgressSnapshot,
} from '@/lib/lms-chapter-progress-api';
import { refreshResumeActivityAfterComplete } from '@/lib/lms-resume-activity-api';
import { awardXpCompleteInBackground, isXpUuid } from '@/lib/lms-xp-api';
import { clampProgressPct, formatProgressPct } from '@/lib/format-progress-pct';
import {
  fetchLmsChapterById,
  fetchLmsChapterProjects,
  fetchLmsChapterTopics,
  fetchLmsProjectById,
  fetchLmsTopicById,
  isAvailableDiyLabRoute,
  mapLmsProjectToContentItem,
  mapLmsTopicToContentItem,
  resolveContentItemLabRoute,
  type LmsContentItem,
} from '@/lib/lms-api';
import {
  fetchVideosByChapter,
  findChapterVideoForTopic,
  getCachedVideosByChapter,
  mergeChapterVideoIntoContentItem,
  mergeChapterVideosIntoContentItems,
} from '@/lib/lms-videos-api';
import { tokenManager } from '@/lib/auth';
import { FullScreenLoader, showApiErrorToast, toast } from '@edinnoverse/ui';
import { CustomIcon } from '../ui/CustomIcon';
import robotHero from '../../assets/icons/Robot1.png';
import aeroplaneIcon from '../../assets/icons/aeroplane.png';
import learningIcon from '../../assets/icons/learning-icon.svg';
import educationIcon from '../../assets/icons/education-icon.svg';
import {
  Play,
  BookOpen,
  Target,
  Star,
  TrendingUp,
  Zap,
  Sun,
  Moon,
  Clock,
  ChevronDown,
  Filter,
} from '../icons';

interface Chapter {
  id: number;
  apiId?: string;
  title: string;
  icon: string;
  topics: number;
  quizzes: number;
  projects?: number;
  progress?: number;
  description?: string;
  grade?: number;
}

interface ChapterScreenProps {
  chapter: Chapter;
  onBack: () => void;
  onTopicAction: (
    topic: LmsContentItem,
    action: 'video' | 'ebook',
    sectionCode: 'TOPIC' | 'PROJECT',
  ) => void;
  onQuizStart: () => void;
  onDIYLabClick?: (labId: string, project?: LmsContentItem) => void;
}

function domainsMatch(a: string, b: string): boolean {
  const normalize = (value: string) =>
    value
      .toLowerCase()
      .replace(/environmental/g, 'environment')
      .replace(/[^a-z0-9]+/g, '');
  const left = normalize(a);
  const right = normalize(b);
  if (!left || !right) return false;
  return left === right || left.includes(right) || right.includes(left);
}

/** Match a preferred label to an option from the projects API (exact, then soft). */
function resolveDomainInOptions(
  preferred: string | null | undefined,
  options: string[],
): string | undefined {
  if (!preferred || options.length === 0) return undefined;
  if (options.includes(preferred)) return preferred;
  return options.find((option) => domainsMatch(preferred, option));
}

function uniqueProjectDomains(projects: LmsContentItem[] | null | undefined): string[] {
  return Array.from(
    new Set(projects?.map((project) => project.domain).filter(Boolean) ?? []),
  ).sort((a, b) => a.localeCompare(b));
}

export const ChapterScreen = ({ chapter, onBack, onTopicAction, onQuizStart, onDIYLabClick }: ChapterScreenProps) => {
  const { theme: domainTheme, domainLabel: currentDomainLabel } = useDomainTheme();
  const { isAdminPreview } = useAdminLmsPreview();
  const [selectedProjectDomains, setSelectedProjectDomains] = useState<string[]>([currentDomainLabel]);
  const [domainFilterOpen, setDomainFilterOpen] = useState(false);
  const [isLoadingChapter, setIsLoadingChapter] = useState(Boolean(chapter.apiId));
  const [loadedChapter, setLoadedChapter] = useState<Chapter | null>(null);
  const [apiTopics, setApiTopics] = useState<LmsContentItem[] | null>(null);
  const [apiProjects, setApiProjects] = useState<LmsContentItem[] | null>(null);
  const [projectDomainOptions, setProjectDomainOptions] = useState<string[]>([]);
  const [chapterInterestedDomain, setChapterInterestedDomain] = useState<string | null>(null);
  const [topicActionLoading, setTopicActionLoading] = useState<string | null>(null);
  const [projectActionLoading, setProjectActionLoading] = useState<string | null>(null);
  const [topicFallbackDomain, setTopicFallbackDomain] = useState('Core Learning');
  const [assessment, setAssessment] = useState<ChapterAssessment | null>(null);
  const [assessmentLoading, setAssessmentLoading] = useState(
    Boolean(chapter.apiId) && !isAdminPreview,
  );
  const [assessmentError, setAssessmentError] = useState<string | null>(null);
  const [assessmentHistory, setAssessmentHistory] = useState<ChapterAssessmentHistory | null>(null);
  const [historyLoading, setHistoryLoading] = useState(Boolean(chapter.apiId) && !isAdminPreview);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [progressConfiguration, setProgressConfiguration] =
    useState<ChapterProgressConfiguration | null>(null);
  const [chapterProgress, setChapterProgress] = useState<ChapterProgressSnapshot | null>(null);
  const domainFilterRef = React.useRef<HTMLDivElement>(null);
  const [animateContent, setAnimateContent] = useState(false);
  const { theme, toggleTheme } = useTheme();

  const displayChapter = loadedChapter ?? chapter;

  React.useLayoutEffect(() => {
    window.scrollTo(0, 0);
  }, [chapter.id, chapter.apiId, isLoadingChapter]);

  React.useEffect(() => {
    if (projectDomainOptions.length === 0) {
      const fallback = chapterInterestedDomain || currentDomainLabel;
      setSelectedProjectDomains(fallback ? [fallback] : []);
      return;
    }
    const preferred = chapterInterestedDomain || currentDomainLabel;
    const matched = resolveDomainInOptions(preferred, projectDomainOptions);
    setSelectedProjectDomains([matched ?? projectDomainOptions[0]]);
  }, [chapterInterestedDomain, currentDomainLabel, projectDomainOptions]);

  React.useEffect(() => {
    setTimeout(() => setAnimateContent(true), 100);
  }, []);

  React.useEffect(() => {
    if (!chapter.apiId || isAdminPreview) {
      setAssessment(null);
      setAssessmentLoading(false);
      setAssessmentError(null);
      return;
    }

    let cancelled = false;
    setAssessmentLoading(true);
    setAssessmentError(null);

    void (async () => {
      try {
        const { access_token } = tokenManager.getTokens();
        const result = await fetchLmsChapterAssessment(
          chapter.apiId!,
          access_token ?? undefined,
        );
        if (!cancelled) setAssessment(result);
      } catch (error) {
        if (!cancelled) {
          setAssessment(null);
          setAssessmentError(
            error instanceof Error ? error.message : 'Failed to load assessment.',
          );
        }
      } finally {
        if (!cancelled) setAssessmentLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [chapter.apiId, isAdminPreview]);

  React.useEffect(() => {
    if (!chapter.apiId || isAdminPreview) {
      setAssessmentHistory(null);
      setHistoryLoading(false);
      setHistoryError(null);
      return;
    }

    let cancelled = false;
    setHistoryLoading(true);
    setHistoryError(null);

    void (async () => {
      try {
        const { access_token } = tokenManager.getTokens();
        const result = await fetchLmsChapterAssessmentAttempts(
          chapter.apiId!,
          access_token ?? undefined,
        );
        if (!cancelled) setAssessmentHistory(result);
      } catch (error) {
        if (!cancelled) {
          setAssessmentHistory(null);
          setHistoryError(
            error instanceof Error ? error.message : 'Failed to load assessment history.',
          );
        }
      } finally {
        if (!cancelled) setHistoryLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [chapter.apiId, isAdminPreview]);

  React.useEffect(() => {
    if (!chapter.apiId) {
      setIsLoadingChapter(false);
      setLoadedChapter(null);
      setApiTopics(null);
      setApiProjects(null);
      setProjectDomainOptions([]);
      setChapterInterestedDomain(null);
      setProgressConfiguration(null);
      setChapterProgress(null);
      return;
    }

    let cancelled = false;
    setIsLoadingChapter(true);

    const loadChapterDetail = async () => {
      const { access_token } = tokenManager.getTokens();
      if (!access_token) {
        if (!cancelled) setIsLoadingChapter(false);
        return;
      }

      try {
        const [chapterSettled, topicsSettled, projectsSettled, videosSettled] =
          await Promise.allSettled([
            fetchLmsChapterById(chapter.apiId!, access_token),
            fetchLmsChapterTopics(chapter.apiId!, access_token),
            fetchLmsChapterProjects(chapter.apiId!, access_token),
            fetchVideosByChapter(chapter.apiId!, access_token),
          ]);
        if (cancelled) return;

        let configSettled:
          | PromiseFulfilledResult<ChapterProgressConfiguration>
          | PromiseRejectedResult
          | null = null;
        let progressSettled:
          | PromiseFulfilledResult<ChapterProgressSnapshot>
          | PromiseRejectedResult
          | null = null;

        if (!isAdminPreview) {
          const progressAlreadyComplete = isChapterProgressComplete(chapter.apiId!);
          const [configResult, progressResult] = await Promise.allSettled([
            fetchChapterProgressConfiguration(chapter.apiId!, access_token),
            progressAlreadyComplete
              ? Promise.resolve<ChapterProgressSnapshot>({
                  chapterId: chapter.apiId!,
                  progressPct: 100,
                  status: 'completed',
                  sections: [],
                })
              : fetchChapterProgress(chapter.apiId!, access_token),
          ]);
          configSettled = configResult;
          progressSettled = progressResult;
        }

        if (topicsSettled.status === 'rejected') {
          console.warn('[school-web] topics endpoint failed:', topicsSettled.reason);
        }
        if (projectsSettled.status === 'rejected') {
          console.warn('[school-web] projects endpoint failed:', projectsSettled.reason);
        }
        if (videosSettled.status === 'rejected') {
          console.warn('[school-web] videos by-chapter failed:', videosSettled.reason);
        }
        if (chapterSettled.status === 'rejected') {
          console.warn('[school-web] chapter detail failed:', chapterSettled.reason);
        }
        if (configSettled?.status === 'rejected') {
          console.warn('[school-web] progress configuration failed:', configSettled.reason);
        }
        if (progressSettled?.status === 'rejected') {
          console.warn('[school-web] chapter progress failed:', progressSettled.reason);
        }

        if (configSettled?.status === 'fulfilled') {
          setProgressConfiguration(configSettled.value);
        } else {
          setProgressConfiguration(null);
        }
        if (progressSettled?.status === 'fulfilled') {
          setChapterProgress(progressSettled.value);
        } else {
          setChapterProgress(null);
        }

        const firstFailure =
          chapterSettled.status === 'rejected'
            ? chapterSettled.reason
            : topicsSettled.status === 'rejected'
              ? topicsSettled.reason
              : projectsSettled.status === 'rejected'
                ? projectsSettled.reason
                : null;

        if (firstFailure) {
          showApiErrorToast(firstFailure, 'API Error', 'Failed to load chapter content.');
        }

        // Only use successful API payloads — never invent static topics/projects.
        const result = chapterSettled.status === 'fulfilled' ? chapterSettled.value : null;
        const topicsFromEndpoint =
          topicsSettled.status === 'fulfilled' ? topicsSettled.value.topics : [];
        const projectsFromEndpoint =
          projectsSettled.status === 'fulfilled' ? projectsSettled.value.projects : [];

        const fallbackDomain =
          result?.interestedDomain ?? result?.availableDomains?.[0] ?? 'Core Learning';
        // Prefer dedicated endpoints; only use nested detail data when that endpoint succeeded.
        const topicsToMap =
          topicsSettled.status === 'fulfilled'
            ? topicsFromEndpoint
            : result
              ? (result.topics ?? [])
              : [];
        const projectsToMap =
          projectsSettled.status === 'fulfilled'
            ? projectsFromEndpoint
            : result
              ? (result.projects ?? [])
              : [];

        if (result) {
          setLoadedChapter({
            id: result.chapter.id,
            apiId: result.chapter.apiId,
            title: result.chapter.title,
            icon: result.chapter.icon,
            topics:
              topicsSettled.status === 'fulfilled' ? topicsToMap.length : result.chapter.topics,
            quizzes: result.chapter.quizzes,
            projects:
              projectsSettled.status === 'fulfilled'
                ? projectsToMap.length
                : result.chapter.projects,
            progress: result.chapter.progress,
            description: result.chapter.description,
            grade: result.chapter.grade,
          });
        }

        const chapterVideos = videosSettled.status === 'fulfilled' ? videosSettled.value : [];
        setApiTopics(
          mergeChapterVideosIntoContentItems(
            topicsToMap.map((topic) => mapLmsTopicToContentItem(topic, fallbackDomain)),
            chapterVideos,
          ),
        );
        setTopicFallbackDomain(fallbackDomain);

        const mappedProjects = mergeChapterVideosIntoContentItems(
          projectsToMap
            .slice()
            .sort((a, b) => a.orderIndex - b.orderIndex)
            .map((project) =>
              mapLmsProjectToContentItem(project, result?.chapter.grade ?? chapter.grade),
            ),
          chapterVideos,
        );
        setApiProjects(mappedProjects);
        setProjectDomainOptions(uniqueProjectDomains(mappedProjects));
        setChapterInterestedDomain(result?.interestedDomain ?? null);
      } catch (error) {
        if (!cancelled) {
          showApiErrorToast(error, 'API Error', 'Failed to load chapter details.');
          console.warn('[school-web] failed to load chapter detail:', error);
          setApiTopics([]);
          setApiProjects([]);
          setProjectDomainOptions([]);
        }
      } finally {
        if (!cancelled) setIsLoadingChapter(false);
      }
    };

    void loadChapterDetail();
    return () => {
      cancelled = true;
    };
  }, [chapter.apiId, isAdminPreview]);

  React.useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (domainFilterRef.current && !domainFilterRef.current.contains(event.target as Node)) {
        setDomainFilterOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const chapterTopics: LmsContentItem[] = apiTopics ?? [];
  const chapterProjects: LmsContentItem[] = (apiProjects ?? []).filter((project) => {
    if (!chapter.apiId || !project.chapterId) return true;
    return project.chapterId === chapter.apiId;
  });
  const domainOptions =
    projectDomainOptions.length > 0
      ? projectDomainOptions
      : uniqueProjectDomains(chapterProjects);
  const resolvedCurrentDomain =
    resolveDomainInOptions(chapterInterestedDomain || currentDomainLabel, domainOptions) ??
    domainOptions[0] ??
    chapterInterestedDomain ??
    currentDomainLabel;
  const isAllDomainsSelected =
    domainOptions.length > 0 &&
    selectedProjectDomains.length === domainOptions.length &&
    domainOptions.every((domain) => selectedProjectDomains.includes(domain));

  const filteredProjects =
    selectedProjectDomains.length === 0
      ? []
      : isAllDomainsSelected
        ? chapterProjects
        : chapterProjects.filter((project) =>
            selectedProjectDomains.some((domain) => domainsMatch(domain, project.domain)),
          );

  const toggleProjectDomain = (domain: string) => {
    setSelectedProjectDomains((prev) =>
      prev.includes(domain) ? prev.filter((item) => item !== domain) : [...prev, domain],
    );
  };

  const handleSelectAllDomains = () => {
    setSelectedProjectDomains(isAllDomainsSelected ? [resolvedCurrentDomain] : [...domainOptions]);
  };

  const resetProjectDomainFilter = () => {
    setSelectedProjectDomains([resolvedCurrentDomain]);
  };

  const domainFilterLabel = isAllDomainsSelected
    ? 'All domains'
    : selectedProjectDomains.length === 0
      ? 'No domains'
      : selectedProjectDomains.length === 1
        ? selectedProjectDomains[0]
        : `${selectedProjectDomains.length} selected`;

  // Chapter progress card uses GET /lms/chapters/{id}/progress only.
  const progressPercentage =
    chapterProgress == null ? null : clampProgressPct(chapterProgress.progressPct);
  const assessmentCount = assessment ? 1 : 0;

  const isApiResourceId = (id: string) =>
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);

  const openMediaIfAvailable = (
    item: LmsContentItem,
    action: 'video' | 'ebook',
    sectionCode: 'TOPIC' | 'PROJECT',
  ) => {
    if (action === 'video' && !isVideoContentAvailable(item)) {
      toast.info(MEDIA_UNAVAILABLE_MESSAGES.video);
      return;
    }
    if (action === 'ebook' && !isEbookContentAvailable(item)) {
      toast.info(MEDIA_UNAVAILABLE_MESSAGES.ebook);
      return;
    }
    onTopicAction(item, action, sectionCode);
  };

  const handleActivityDiy = (topic: LmsContentItem) => {
    if (chapter.apiId && !isAdminPreview) {
      void upsertComponentProgress({
        chapterId: chapter.apiId,
        entityId: topic.id,
        sectionCode: 'TOPIC',
        componentCode: 'DIY',
        progressPercentage: 100,
      })
        .then((result) => {
          if (result.chapterProgress) setChapterProgress(result.chapterProgress);
          refreshResumeActivityAfterComplete();
        })
        .catch((error) => {
          console.warn('[school-web] activity DIY progress save failed:', error);
        });

      awardXpCompleteInBackground({
        type: 'activity_diy',
        entity_id: isXpUuid(topic.id) ? topic.id : undefined,
        chapter_id: chapter.apiId,
        domain_id: topic.progressDomainId,
        grade: displayChapter.grade ?? undefined,
      });
    }
    onDIYLabClick?.('blockycode', topic);
  };

  const handleDiyClick = (project: LmsContentItem) => {
    const labId = resolveContentItemLabRoute(project, displayChapter.grade);
    if (!labId || !isAvailableDiyLabRoute(labId)) {
      toast.info(MEDIA_UNAVAILABLE_MESSAGES.diy);
      return;
    }
    // DIY chapter progress is saved only when the student clicks "Complete Project" in the lab.
    onDIYLabClick?.(labId, project);
  };

  const retakeBlocked = Boolean(
    assessmentHistory && assessmentHistory.attemptCount > 0 && !assessmentHistory.canRetake,
  );

  const handleAssessmentClick = () => {
    if (!chapter.apiId) {
      toast.info(MEDIA_UNAVAILABLE_MESSAGES.assessment);
      return;
    }
    if (assessmentError || !assessment) {
      showApiErrorToast(
        assessmentError ?? 'Assessment is not available yet.',
        'API Error',
        MEDIA_UNAVAILABLE_MESSAGES.assessment,
      );
      return;
    }
    if (retakeBlocked) {
      toast.info('You have used all the attempts allowed for this assessment.');
      return;
    }
    onQuizStart();
  };

  const handleTopicClick = async (topic: LmsContentItem, action: 'video' | 'ebook') => {
    const loadingKey = `${topic.id}:${action}`;
    setTopicActionLoading(loadingKey);

    try {
      if (!isApiResourceId(topic.id)) {
        openMediaIfAvailable(topic, action, 'TOPIC');
        return;
      }

      const { access_token } = tokenManager.getTokens();
      if (!access_token) {
        openMediaIfAvailable(topic, action, 'TOPIC');
        return;
      }

      const detailedTopic = await fetchLmsTopicById(
        topic.id,
        access_token,
        topic.domain || topicFallbackDomain,
      );
      const chapterVideos = chapter.apiId
        ? getCachedVideosByChapter(chapter.apiId) ?? []
        : [];
      openMediaIfAvailable(
        mergeChapterVideoIntoContentItem(
          detailedTopic,
          findChapterVideoForTopic(chapterVideos, detailedTopic),
        ),
        action,
        'TOPIC',
      );
    } catch (error) {
      showApiErrorToast(error, 'API Error', 'Failed to load topic details.');
      console.warn('[school-web] failed to load topic detail:', error);
      openMediaIfAvailable(topic, action, 'TOPIC');
    } finally {
      setTopicActionLoading(null);
    }
  };

  const handleProjectClick = async (project: LmsContentItem, action: 'video' | 'ebook') => {
    const loadingKey = `${project.id}:${action}`;
    setProjectActionLoading(loadingKey);

    try {
      if (!isApiResourceId(project.id)) {
        openMediaIfAvailable(project, action, 'PROJECT');
        return;
      }

      const { access_token } = tokenManager.getTokens();
      if (!access_token) {
        openMediaIfAvailable(project, action, 'PROJECT');
        return;
      }

      const detailedProject = await fetchLmsProjectById(project.id, access_token);
      const chapterVideos = chapter.apiId ? getCachedVideosByChapter(chapter.apiId) ?? [] : [];
      openMediaIfAvailable(
        mergeChapterVideoIntoContentItem(
          detailedProject,
          findChapterVideoForTopic(chapterVideos, detailedProject),
        ),
        action,
        'PROJECT',
      );
    } catch (error) {
      showApiErrorToast(error, 'API Error', 'Failed to load project details.');
      console.warn('[school-web] failed to load project detail:', error);
      openMediaIfAvailable(project, action, 'PROJECT');
    } finally {
      setProjectActionLoading(null);
    }
  };

  const isActionLoading = Boolean(topicActionLoading || projectActionLoading);
  const loaderMessage = topicActionLoading
    ? 'Opening lesson…'
    : projectActionLoading
      ? 'Opening project…'
      : 'Edibot is getting things ready...';

  return (
    <DomainThemedShell sceneVariant="detail">
      <FullScreenLoader open={isLoadingChapter || isActionLoading} message={loaderMessage} />
      <LmsAppHeader
        breadcrumbs={buildLmsCrumbs(
          lmsHomeCrumb(),
          lmsChapterCrumb(getChapterRouteId(chapter), chapter.title),
        )}
      />

      {/* Enhanced Chapter Content */}
      <main className="relative z-10 w-full px-4 py-4 sm:px-5 lg:px-6">
        {/* Chapter hero */}
        <div className={`mb-5 transform transition-all duration-700 ${animateContent ? 'translate-y-0 opacity-100' : 'translate-y-8 opacity-0'}`}>
          <DomainPanel glow className="relative overflow-hidden">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_20%,rgba(255,255,255,0.05),transparent_40%)]" />
            <div className="relative p-4 sm:p-5">
              <div className="flex flex-col items-center gap-4 lg:flex-row">
                <div className="flex-shrink-0">
                  <div className="relative">
                    <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-white/25 shadow-lg ring-1 ring-white/40 backdrop-blur-sm">
                      <img src={robotHero.src} alt="" className="h-16 w-16 object-contain" />
                    </div>
                    <div className="absolute -right-1 -top-1 flex h-6 w-6 items-center justify-center rounded-full bg-yellow-400">
                      <Star className="h-3.5 w-3.5 text-white" />
                    </div>
                  </div>
                </div>

                <div className="min-w-0 flex-1 domain-panel-fg">
                  <div className="mb-2 flex items-center gap-2">
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium backdrop-blur-sm ${domainTheme.accentSoft} ${domainTheme.headerText}`}>
                      Chapter {displayChapter.id}
                    </span>
                    <CustomIcon name="learning" size={22} />
                  </div>

                  <h1 className={`mb-1.5 text-xl font-bold sm:text-2xl ${domainTheme.headerText}`}>
                    {displayChapter.title}
                  </h1>

                  <p className={`mb-3 text-xs leading-snug sm:text-sm ${domainTheme.headerSubtext}`}>
                    {displayChapter.description ||
                      'Master each topic with short videos, practical reading, and friendly robotics visuals that keep the lesson connected to your learning journey.'}
                  </p>

                  <div
                    className={`grid gap-2 ${
                      isAdminPreview ? 'grid-cols-2' : 'grid-cols-2 lg:grid-cols-4'
                    }`}
                  >
                    <div className={`rounded-lg border px-2 py-2 text-center ${domainTheme.panelBorder} ${domainTheme.accentSoft}`}>
                      <BookOpen className={`mx-auto mb-1 h-4 w-4 ${domainTheme.accent}`} />
                      <p className={`text-base font-bold ${domainTheme.headerText}`}>
                        {apiTopics === null ? '…' : chapterTopics.length}
                      </p>
                      <p className={`text-[11px] ${domainTheme.accentMuted}`}>Topics/Activity</p>
                    </div>
                    <div className={`rounded-lg border px-2 py-2 text-center ${domainTheme.panelBorder} ${domainTheme.accentSoft}`}>
                      <Zap className={`mx-auto mb-1 h-4 w-4 ${domainTheme.accent}`} />
                      <p className={`text-base font-bold ${domainTheme.headerText}`}>
                        {apiProjects === null ? '…' : chapterProjects.length}
                      </p>
                      <p className={`text-[11px] ${domainTheme.accentMuted}`}>Projects</p>
                    </div>
                    {!isAdminPreview ? (
                      <div className={`rounded-lg border px-2 py-2 text-center ${domainTheme.panelBorder} ${domainTheme.accentSoft}`}>
                        <Target className={`mx-auto mb-1 h-4 w-4 ${domainTheme.accent}`} />
                        <p className={`text-base font-bold ${domainTheme.headerText}`}>
                          {assessmentLoading ? '…' : assessmentCount}
                        </p>
                        <p className={`text-[11px] ${domainTheme.accentMuted}`}>Assessment</p>
                      </div>
                    ) : null}
                    {!isAdminPreview ? (
                      <div className={`rounded-lg border px-2 py-2 text-center ${domainTheme.panelBorder} ${domainTheme.accentSoft}`}>
                        <TrendingUp className={`mx-auto mb-1 h-4 w-4 ${domainTheme.accent}`} />
                        <p className={`text-base font-bold ${domainTheme.headerText}`}>
                          {isLoadingChapter && progressPercentage == null
                            ? '…'
                            : progressPercentage == null
                              ? '—'
                              : `${formatProgressPct(progressPercentage)}%`}
                        </p>
                        <p className={`text-[11px] ${domainTheme.accentMuted}`}>Progress</p>
                      </div>
                    ) : null}
                  </div>
                </div>
                <img
                  src={aeroplaneIcon.src}
                  alt=""
                  className="pointer-events-none absolute right-4 top-3 hidden w-24 object-contain drop-shadow-xl lg:block"
                />
              </div>
            </div>
          </DomainPanel>
        </div>

        {/* Topics Section */}
        <section className="mb-5">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="domain-heading text-base font-bold sm:text-lg">Topics/Activity</h2>
            <span className="domain-badge rounded-full px-2.5 py-0.5 text-[11px] font-semibold">{chapterTopics.length}</span>
          </div>
          <div className="flex flex-col gap-2">
            {chapterTopics.length === 0 && !isLoadingChapter ? (
              <p className={`rounded-xl border px-4 py-6 text-center text-sm ${domainTheme.panelBorder} ${domainTheme.headerSubtext}`}>
                No topics or activities available for this chapter.
              </p>
            ) : (
              chapterTopics.map((topic, index) => (
              <Card key={topic.id} className={`border-2 ${domainTheme.panelBorder} ${domainTheme.panelBg}`}>
                <CardContent className="p-3">
                  <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
                    <div className="flex min-w-0 flex-1 items-center gap-2">
                      <img src={index % 2 === 0 ? learningIcon.src : educationIcon.src} alt="" className="h-8 w-8 shrink-0 object-contain" />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className={`text-sm font-bold ${domainTheme.headerText}`}>{topic.title}</h3>
                          {!isAdminPreview && topic.completed && (
                            <span className="rounded-full bg-green-500/20 px-2 py-0.5 text-[10px] font-bold text-green-300">
                              Completed
                            </span>
                          )}
                        </div>
                        <p className={`mt-0.5 text-xs ${domainTheme.headerSubtext}`}>{topic.description}</p>
                      </div>
                    </div>
                    <div className="flex shrink-0 flex-wrap gap-1.5">
                      {topicShowsVideo(topic, progressConfiguration) && (
                        <button
                          type="button"
                          disabled={topicActionLoading === `${topic.id}:video`}
                          onClick={() => void handleTopicClick(topic, 'video')}
                          className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-white disabled:opacity-60 ${domainTheme.buttonGradient} bg-gradient-to-r`}
                        >
                          <Play className="h-3.5 w-3.5" />
                          <span>Video</span>
                          {topic.duration && (
                            <span className="rounded-full bg-black/20 px-2 py-0.5 text-xs font-medium">{topic.duration}</span>
                          )}
                        </button>
                      )}
                      {topicShowsEbook(topic, progressConfiguration) && (
                        <button
                          type="button"
                          disabled={topicActionLoading === `${topic.id}:ebook`}
                          onClick={() => void handleTopicClick(topic, 'ebook')}
                          className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-white disabled:opacity-60 ${domainTheme.buttonGradient} bg-gradient-to-r`}
                        >
                          <BookOpen className="h-3.5 w-3.5" />
                          <span>Ebook</span>
                          {typeof topic.pages === 'number' && topic.pages > 0 && (
                            <span className="rounded-full bg-black/20 px-2 py-0.5 text-xs font-medium">{topic.pages} pages</span>
                          )}
                        </button>
                      )}
                      {activityShowsDiy(topic, displayChapter.id) && (
                        <button
                          type="button"
                          onClick={() => handleActivityDiy(topic)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-emerald-500 to-teal-600 px-2.5 py-1.5 text-xs font-semibold text-white"
                        >
                          <Zap className="h-3.5 w-3.5" />
                          DIY
                        </button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
            )}
          </div>
        </section>

        {/* Project Section */}
        <section className="mb-5">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <h2 className="domain-heading text-base font-bold sm:text-lg">Projects</h2>
            <div ref={domainFilterRef} className="relative">
              <button
                type="button"
                onClick={() => setDomainFilterOpen((open) => !open)}
                className={`inline-flex min-w-[10rem] items-center justify-between gap-2 rounded-lg border px-3 py-1.5 text-xs font-semibold ${domainTheme.accentBorder} ${domainTheme.accentSoft} ${domainTheme.headerText}`}
              >
                <span className="flex items-center gap-2">
                  <Filter className={`h-4 w-4 ${domainTheme.accent}`} />
                  Domain Filter
                </span>
                <span className="flex items-center gap-1 text-xs font-medium opacity-80">
                  {domainFilterLabel}
                  <ChevronDown className={`h-4 w-4 transition-transform ${domainFilterOpen ? 'rotate-180' : ''}`} />
                </span>
              </button>
              {domainFilterOpen && (
                <div className={`absolute right-0 z-50 mt-2 w-64 rounded-xl border p-3 shadow-2xl backdrop-blur-xl ${domainTheme.panelBorder} ${domainTheme.panelBg}`}>
                  <p className={`mb-2 px-1 text-xs font-semibold uppercase tracking-wide ${domainTheme.accentMuted}`}>
                    Select domains
                  </p>
                  <div className="max-h-56 space-y-1 overflow-y-auto">
                    <label
                      className={`flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-sm font-semibold transition-colors hover:bg-white/10 ${domainTheme.headerText}`}
                    >
                      <input
                        type="checkbox"
                        checked={isAllDomainsSelected}
                        onChange={handleSelectAllDomains}
                        className={`h-4 w-4 rounded accent-[var(--color-accent)] ${domainTheme.accentBorder}`}
                      />
                      <span>Select All</span>
                    </label>
                    <div className={`my-1 border-t ${domainTheme.accentBorder}`} />
                    {domainOptions.map((domain) => {
                      const checked = selectedProjectDomains.includes(domain);
                      return (
                        <label
                          key={domain}
                          className={`flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors hover:bg-white/10 ${domainTheme.headerText}`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleProjectDomain(domain)}
                            className={`h-4 w-4 rounded accent-[var(--color-accent)] ${domainTheme.accentBorder}`}
                          />
                          <span>{domain}</span>
                        </label>
                      );
                    })}
                  </div>
                  {!isAllDomainsSelected && selectedProjectDomains.length > 0 && (
                    <button
                      type="button"
                      onClick={resetProjectDomainFilter}
                      className={`mt-2 w-full rounded-lg px-3 py-2 text-xs font-semibold ${domainTheme.accentSoft} ${domainTheme.headerSubtext}`}
                    >
                      Reset to current domain
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
          <div className="flex flex-col gap-2">
            {filteredProjects.length === 0 ? (
              <Card className={`border-2 ${domainTheme.panelBorder} ${domainTheme.panelBg}`}>
                <CardContent className="p-6 text-center">
                  <p className={`text-sm ${domainTheme.headerSubtext}`}>
                    {chapterProjects.length === 0
                      ? 'No projects available for this chapter.'
                      : 'No projects match the selected domains.'}
                  </p>
                </CardContent>
              </Card>
            ) : (
              filteredProjects.map((project, index) => (
                <Card key={project.id} className={`border-2 ${domainTheme.panelBorder} ${domainTheme.panelBg}`}>
                  <CardContent className="p-3">
                    <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
                      <div className="flex min-w-0 flex-1 items-center gap-2">
                        <img src={educationIcon.src} alt="" className="h-8 w-8 shrink-0 object-contain" />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className={`text-sm font-bold ${domainTheme.headerText}`}>{project.title}</h3>
                            {project.isRecommended && (
                              <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-200">
                                Recommended
                              </span>
                            )}
                          </div>
                          <p className={`mt-0.5 text-xs ${domainTheme.accentMuted}`}>{project.domain}</p>
                          <p className={`mt-0.5 text-xs ${domainTheme.headerSubtext}`}>{project.description}</p>
                        </div>
                      </div>
                      <div className="flex shrink-0 flex-wrap gap-2">
                        {projectShowsVideo(project, progressConfiguration) && (
                          <button
                            type="button"
                            disabled={projectActionLoading === `${project.id}:video`}
                            onClick={() => void handleProjectClick(project, 'video')}
                            className={`inline-flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-white disabled:opacity-60 sm:text-sm ${domainTheme.buttonGradient} bg-gradient-to-r`}
                          >
                            <Play className="h-3.5 w-3.5" />
                            <span>Video</span>
                            {project.duration && (
                              <span className="rounded-full bg-black/20 px-2 py-0.5 text-[10px] font-medium sm:text-xs">{project.duration}</span>
                            )}
                          </button>
                        )}
                        {projectShowsEbook(project, progressConfiguration) && (
                          <button
                            type="button"
                            disabled={projectActionLoading === `${project.id}:ebook`}
                            onClick={() => void handleProjectClick(project, 'ebook')}
                            className={`inline-flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-white disabled:opacity-60 sm:text-sm ${domainTheme.buttonGradient} bg-gradient-to-r`}
                          >
                            <BookOpen className="h-3.5 w-3.5" />
                            <span>Ebook</span>
                            {typeof project.pages === 'number' && project.pages > 0 && (
                              <span className="rounded-full bg-black/20 px-2 py-0.5 text-[10px] font-medium sm:text-xs">{project.pages} pages</span>
                            )}
                          </button>
                        )}
                        {projectShowsDiy(displayChapter.id) && (
                          <button
                            type="button"
                            onClick={() => handleDiyClick(project)}
                            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 px-3 py-2 text-xs font-semibold text-white sm:text-sm"
                          >
                            <Zap className="h-3.5 w-3.5" />
                            DIY
                          </button>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </section>

        {/* Assessment Section — hidden in admin student preview */}
        {!isAdminPreview ? (
        <div className={`transform transition-all duration-700 ${animateContent ? 'translate-y-0 opacity-100' : 'translate-y-8 opacity-0'}`}>
          <div
            className={`domain-panel-tokens domain-panel-fg relative z-10 overflow-hidden rounded-2xl border-2 ${domainTheme.panelBorder}`}
            style={{ background: 'var(--navbar-bg, #0d0518)' }}
          >
            <div className="p-4 sm:p-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-center gap-3">
                  <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${domainTheme.accentBorder} ${domainTheme.accentSoft}`}>
                    <Target className={`h-5 w-5 ${domainTheme.accent}`} />
                  </div>
                  <div className="min-w-0">
                    <h2 className="domain-heading text-base font-bold">Assessment</h2>
                    <p className={`text-xs ${domainTheme.headerSubtext}`}>
                      Test your understanding across all topics and projects.
                    </p>
                  </div>
                </div>
                <Button
                  onClick={handleAssessmentClick}
                  disabled={assessmentLoading || !assessment || retakeBlocked}
                  className={`w-full shrink-0 rounded-lg px-4 py-1.5 text-xs font-bold text-white shadow-md transition-all duration-200 hover:scale-[1.02] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto ${domainTheme.buttonGradient} bg-gradient-to-r`}
                >
                  <Target className="mr-2 h-4 w-4" />
                  {retakeBlocked
                    ? 'No retakes left'
                    : assessment
                      ? getAssessmentActionLabel(assessment.status, assessment.actionLabel)
                      : 'Start Assessment'}
                </Button>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                <div className={`rounded-lg border px-3 py-2 ${domainTheme.accentBorder} ${domainTheme.accentSoft}`}>
                  <p className={`text-[10px] font-semibold uppercase tracking-wide ${domainTheme.accentMuted}`}>Questions</p>
                  <p className={`mt-0.5 text-base font-bold ${domainTheme.headerText}`}>
                    {assessmentLoading ? '…' : assessment?.questionCount ?? '—'}
                  </p>
                </div>
                <div className={`rounded-lg border px-3 py-2 ${domainTheme.accentBorder} ${domainTheme.accentSoft}`}>
                  <p className={`text-[10px] font-semibold uppercase tracking-wide ${domainTheme.accentMuted}`}>Latest score</p>
                  <p className={`mt-0.5 text-base font-bold ${domainTheme.headerText}`}>
                    {assessmentLoading
                      ? '…'
                      : assessmentHistory
                        ? assessmentHistory.latestScoreDisplay ?? 'NA'
                        : formatAssessmentScore(
                            assessment?.latestScore,
                            assessment?.totalMarks,
                            assessment?.latestScoreDisplay,
                          )}
                  </p>
                </div>
                <div className={`rounded-lg border px-3 py-2 ${domainTheme.accentBorder} ${domainTheme.accentSoft}`}>
                  <p className={`text-[10px] font-semibold uppercase tracking-wide ${domainTheme.accentMuted}`}>Highest score</p>
                  <p className={`mt-0.5 text-base font-bold ${domainTheme.headerText}`}>
                    {assessmentLoading
                      ? '…'
                      : assessmentHistory
                        ? assessmentHistory.highestScoreDisplay ?? 'NA'
                        : formatAssessmentScore(
                            assessment?.highestScore,
                            assessment?.totalMarks,
                            assessment?.highestScoreDisplay,
                          )}
                  </p>
                </div>
                <div className={`rounded-lg border px-3 py-2 ${domainTheme.accentBorder} ${domainTheme.accentSoft}`}>
                  <p className={`text-[10px] font-semibold uppercase tracking-wide ${domainTheme.accentMuted}`}>Status</p>
                  <p className={`mt-0.5 truncate text-base font-bold ${domainTheme.headerText}`}>
                    {assessmentLoading
                      ? '…'
                      : assessment
                        ? getAssessmentStatusLabel(assessment.status)
                        : 'Unavailable'}
                  </p>
                </div>
              </div>

              <AssessmentAttemptHistory
                className="mt-4"
                history={assessmentHistory}
                loading={historyLoading}
                error={historyError}
              />
            </div>
          </div>
        </div>
        ) : null}
      </main>

      <style jsx>{`
        .animate-chapter-breathe {
          animation: chapter-breathe 7s ease-in-out infinite;
        }

        .animate-chapter-breathe-slow {
          animation: chapter-breathe 9s ease-in-out infinite;
          animation-delay: -3s;
        }

        .animate-chapter-drift {
          animation: chapter-drift 9s ease-in-out infinite;
        }

        .animate-chapter-drift-slow {
          animation: chapter-drift 11s ease-in-out infinite;
          animation-delay: -3s;
        }

        .animate-chapter-float {
          animation: chapter-float 4.8s ease-in-out infinite;
        }

        @keyframes chapter-breathe {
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

        @keyframes chapter-drift {
          0%,
          100% {
            transform: translateX(0);
          }

          50% {
            transform: translateX(24px);
          }
        }

        @keyframes chapter-float {
          0%,
          100% {
            transform: translateY(0) rotate(-2deg);
          }

          50% {
            transform: translateY(-10px) rotate(3deg);
          }
        }
      `}</style>
    </DomainThemedShell>
  );
};
