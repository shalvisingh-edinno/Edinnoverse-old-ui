'use client';

import { Suspense, useEffect, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { FullScreenLoader, ThemeProvider, toast } from '@edinnoverse/ui';
import { useLmsNavLoader } from '@/components/LMS/LmsNavLoader';
import { ChapterScreen } from '@/components/LMS/ChapterScreen';
import { VideoScreen } from '@/components/LMS/VideoScreen';
import { EbookScreen } from '@/components/LMS/EbookScreen';
import { QuizScreen } from '@/components/LMS/QuizScreen';
import { MasterAssessmentScreen } from '@/components/LMS/MasterAssessmentScreen';
import { MASTER_ASSESSMENT_ENABLED } from '@/lib/lms-master-assessment-api';
import { MySpaceScreen } from '@/components/LMS/MySpaceScreen';
import { LmsDiyLabRenderer } from '@/components/LMS/LmsDiyLabRenderer';
import { BlockyCodeScreen } from '@/components/LMS/BlockyCodeScreen';
import { useLmsUser } from '@/context/LmsUserContext';
import { useResolveLmsChapter } from '@/hooks/useResolveLmsChapter';
import { useAdminLmsPreview } from '@/context/AdminLmsPreviewContext';
import { fetchLmsProjectById, fetchLmsTopicById, type LmsContentItem } from '@/lib/lms-api';
import { tokenManager } from '@/lib/auth';
import { lmsRoutes } from '@/lib/lms-routes';
import { parseLmsSlug, type LmsParsedRoute } from '@/lib/parse-lms-slug';
import { resolveClass5LabRoute } from '@/lib/class5-diy-projects';
import { isClass7LabRoute } from '@/lib/class7-diy-projects';
import { isClass8LabRoute } from '@/lib/class8-diy-projects';
import { MEDIA_UNAVAILABLE_MESSAGES } from '@/lib/chapter-media-display';
import { isAvailableDiyLabRoute } from '@/lib/lms-chapter-content';
import type { UserProfile } from '@/lib/user-profile';

function AdminPreviewAwareMySpace({
  onBack,
  userProfile,
}: {
  onBack: () => void;
  userProfile: UserProfile | null;
}) {
  const { isAdminPreview } = useAdminLmsPreview();
  const { navigate } = useLmsNavLoader();

  useEffect(() => {
    if (isAdminPreview) {
      navigate(lmsRoutes.home(), 'Returning to preview dashboard…');
    }
  }, [isAdminPreview, navigate]);

  if (isAdminPreview) {
    return <FullScreenLoader open message="Returning to preview dashboard…" />;
  }

  return <MySpaceScreen onBack={onBack} userProfile={userProfile} />;
}

function LmsStatus({
  message,
  showHomeLink = true,
}: {
  message: string;
  showHomeLink?: boolean;
}) {
  const router = useRouter();
  return (
    <div className="flex h-full min-h-[40vh] flex-col items-center justify-center gap-3 bg-slate-950 text-slate-300">
      <p>{message}</p>
      {showHomeLink && (
        <button
          type="button"
          className="rounded-lg bg-white/10 px-4 py-2 text-sm"
          onClick={() => router.push(lmsRoutes.home())}
        >
          Back to LMS
        </button>
      )}
    </div>
  );
}

function useLmsTopic(topicId: string | null) {
  const [topic, setTopic] = useState<LmsContentItem | null>(null);
  const [loading, setLoading] = useState(Boolean(topicId));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!topicId) return;

    let cancelled = false;
    setLoading(true);
    setError(null);
    setTopic(null);

    void (async () => {
      const token = tokenManager.getTokens().access_token ?? undefined;
      try {
        // Prefer topic endpoint first — avoids a noisy 404 from /projects/:topicId.
        try {
          const detailed = await fetchLmsTopicById(topicId, token);
          if (!cancelled) {
            setTopic(detailed);
            return;
          }
        } catch {
          // Fall through to project lookup (same route is used for project videos).
        }

        const project = await fetchLmsProjectById(topicId, token);
        if (!cancelled) {
          setTopic(project);
          return;
        }
      } catch (err) {
        if (!cancelled) {
          setTopic(null);
          setError(err instanceof Error ? err.message : 'Failed to load content.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [topicId]);

  return { topic, loading, error };
}

function ChapterRoute({
  route,
  classId,
  studentGrade,
}: {
  route: Extract<LmsParsedRoute, { kind: 'chapter' }>;
  classId?: string;
  studentGrade?: number;
}) {
  const { navigate } = useLmsNavLoader();
  const { isAdminPreview, grade: previewGrade } = useAdminLmsPreview();
  const { chapter, loading, error } = useResolveLmsChapter(route.chapterId);

  if (loading) return <FullScreenLoader open message="Edibot is getting things ready..." />;
  if (error || !chapter) return <LmsStatus message={error ?? 'Chapter not found'} />;

  const resolvedGrade = chapter.grade ?? studentGrade ?? (isAdminPreview ? Number(previewGrade) : undefined);

  const openLab = (labId: string, project?: LmsContentItem) => {
    // Activity DIY in the student chapter list opens Blockly. Project DIY keeps the lab route.
    if (labId === 'blockycode') {
      navigate(
        lmsRoutes.blockyCode({
          chapterId: route.chapterId,
          projectId: project?.progressProjectId ?? project?.id,
          highlight: 'hardware',
          start: Number(chapter.id) === 5 ? 'hardware' : undefined,
        }),
        'Opening BlockyCode…',
      );
      return;
    }

    const class6Route = resolveClass5LabRoute(labId);
    const resolvedRoute =
      class6Route ??
      (isClass7LabRoute(labId) || isClass8LabRoute(labId) ? labId : labId);

    if (!isAvailableDiyLabRoute(resolvedRoute)) {
      toast.info(MEDIA_UNAVAILABLE_MESSAGES.diy);
      return;
    }

    navigate(
      lmsRoutes.diy(resolvedRoute, {
        projectId: project?.progressProjectId ?? project?.id,
        domainId: project?.progressDomainId,
        classId: project?.progressClassId ?? classId,
        chapterId: route.chapterId,
      }),
      'Opening DIY lab…',
    );
  };

  return (
    <ChapterScreen
      chapter={{ ...chapter, grade: resolvedGrade }}
      onBack={() => navigate(lmsRoutes.home(), 'Edibot is getting things ready...')}
      onTopicAction={(topic, action, sectionCode) =>
        navigate(lmsRoutes[action](route.chapterId, topic.id, sectionCode), 'Opening lesson…')
      }
      onQuizStart={() => {
        if (isAdminPreview) {
          toast.info('Assessments are hidden in admin student preview.');
          return;
        }
        navigate(lmsRoutes.quiz(route.chapterId), 'Opening assessment…');
      }}
      onDIYLabClick={openLab}
    />
  );
}

function TopicRoute({
  route,
  screen,
}: {
  route: Extract<LmsParsedRoute, { kind: 'video' | 'ebook' }>;
  screen: 'video' | 'ebook';
}) {
  const { navigate } = useLmsNavLoader();
  const { topic, loading, error } = useLmsTopic(route.topicId);

  if (loading) {
    return <FullScreenLoader open message="Edibot is getting things ready..." />;
  }
  if (error || !topic) {
    return <LmsStatus message={error ?? `${screen} content not available`} />;
  }

  const onBack = () => navigate(lmsRoutes.chapter(route.chapterId), 'Edibot is getting things ready...');
  if (screen === 'video') {
    return <VideoScreen topic={topic} chapterId={route.chapterId} onBack={onBack} />;
  }
  return <EbookScreen topic={topic} chapterId={route.chapterId} onBack={onBack} />;
}

function QuizRoute({ route }: { route: Extract<LmsParsedRoute, { kind: 'quiz' }> }) {
  const { navigate } = useLmsNavLoader();
  const { chapter, loading, error } = useResolveLmsChapter(route.chapterId);

  if (loading) return <FullScreenLoader open message="Edibot is getting things ready..." />;
  if (error || !chapter) return <LmsStatus message={error ?? 'Chapter not found'} />;
  if (!chapter.apiId) {
    return <LmsStatus message={MEDIA_UNAVAILABLE_MESSAGES.assessment} />;
  }

  return (
    <QuizScreen
      chapter={chapter}
      onBack={() => navigate(lmsRoutes.chapter(route.chapterId), 'Edibot is getting things ready...')}
      onComplete={() => navigate(lmsRoutes.chapter(route.chapterId), 'Edibot is getting things ready...')}
    />
  );
}

export function LmsSlugScreen({ slug }: { slug: string[] }) {
  const { navigate } = useLmsNavLoader();
  const { userProfile } = useLmsUser();
  const { isAdminPreview, grade: previewGrade } = useAdminLmsPreview();
  const route = parseLmsSlug(slug);
  const studentGrade =
    userProfile?.grade ??
    userProfile?.classroom?.grade ??
    (isAdminPreview ? Number(previewGrade) : undefined);

  let content: ReactNode;

  switch (route.kind) {
    case 'my-space':
      content = (
        <AdminPreviewAwareMySpace
          onBack={() => navigate(lmsRoutes.home(), 'Edibot is getting things ready...')}
          userProfile={userProfile}
        />
      );
      break;
    case 'blockycode':
      content = <BlockyCodeScreen onBack={() => navigate(lmsRoutes.home(), 'Edibot is getting things ready...')} />;
      break;
    case 'diy':
      content = (
        <LmsDiyLabRenderer labRoute={route.labRoute} onBack={() => navigate(lmsRoutes.home(), 'Edibot is getting things ready...')} />
      );
      break;
    case 'chapter':
      content = (
        <ChapterRoute
          route={route}
          classId={userProfile?.classroom?.id}
          studentGrade={studentGrade}
        />
      );
      break;
    case 'video':
      content = <TopicRoute route={route} screen="video" />;
      break;
    case 'ebook':
      content = <TopicRoute route={route} screen="ebook" />;
      break;
    case 'quiz':
      content = isAdminPreview ? (
        <LmsStatus message="Assessments are hidden in admin student preview." />
      ) : (
        <QuizRoute route={route} />
      );
      break;
    case 'master-assessment':
      content = !MASTER_ASSESSMENT_ENABLED ? (
        <LmsStatus message="Master Assessment is not available right now." />
      ) : isAdminPreview ? (
        <LmsStatus message="Assessments are hidden in admin student preview." />
      ) : (
        <MasterAssessmentScreen
          onBack={() => navigate(lmsRoutes.home(), 'Edibot is getting things ready...')}
          onComplete={() => navigate(lmsRoutes.home(), 'Edibot is getting things ready...')}
        />
      );
      break;
    default:
      content = <LmsStatus message="Page not found" />;
  }

  return <ThemeProvider>{content}</ThemeProvider>;
}
