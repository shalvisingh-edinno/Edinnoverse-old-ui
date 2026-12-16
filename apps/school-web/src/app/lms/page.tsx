'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { ThemeProvider } from '@edinnoverse/ui';
import { DashboardScreen } from '@/components/LMS/DashboardScreen';
import { useLmsNavLoader } from '@/components/LMS/LmsNavLoader';
import { useLmsUser } from '@/context/LmsUserContext';
import { getClass5ProjectByLabRoute, type Class5LabRoute } from '@/lib/class5-diy-projects';
import { getClass7ProjectByLabRoute, type Class7LabRoute } from '@/lib/class7-diy-projects';
import { mapDomainIdToApiCode } from '@/lib/domain-api-mapping';
import { getChapterRouteId, lmsRoutes } from '@/lib/lms-routes';
import { resolveDiyProgressContext } from '@/lib/resolve-diy-progress-context';

export default function LmsPage() {
  const router = useRouter();
  const { userProfile } = useLmsUser();
  const { navigate, show, hide } = useLmsNavLoader();

  useEffect(() => {
    // Warm common LMS destinations so local first-open is less cold-compile heavy.
    router.prefetch(lmsRoutes.blockyCode());
    router.prefetch(lmsRoutes.mySpace());
  }, [router]);

  const openDiyLab = async (labRoute: Class5LabRoute | Class7LabRoute) => {
    show('Opening DIY lab…');
    try {
      const classId = userProfile?.classroom?.id;
      const staticProject =
        getClass5ProjectByLabRoute(labRoute) ?? getClass7ProjectByLabRoute(labRoute);
      const fallbackDomainId = staticProject
        ? mapDomainIdToApiCode(staticProject.domainId)
        : undefined;

      const resolved = classId
        ? await resolveDiyProgressContext(labRoute, classId)
        : null;

      navigate(
        lmsRoutes.diy(labRoute, {
          projectId: resolved?.projectId,
          domainId: resolved?.domainId ?? fallbackDomainId,
          classId: resolved?.classId ?? classId,
          chapterId: resolved?.chapterId,
        }),
        'Opening DIY lab…',
      );
    } catch {
      hide();
    }
  };

  return (
    <ThemeProvider>
      <DashboardScreen
        onChapterClick={(chapter) =>
          navigate(lmsRoutes.chapter(getChapterRouteId(chapter)), 'Opening chapter…')
        }
        onResumeNavigate={(href) => navigate(href, 'Resuming activity…')}
        onBlockyCodeClick={() => navigate(lmsRoutes.blockyCode(), 'Opening BlockyCode…')}
        onPrefetchChapter={(chapter) => {
          router.prefetch(lmsRoutes.chapter(getChapterRouteId(chapter)));
        }}
        onPrefetchBlockyCode={() => {
          router.prefetch(lmsRoutes.blockyCode());
        }}
        onMasterAssessmentClick={() =>
          navigate(lmsRoutes.masterAssessment(), 'Opening Master Assessment…')
        }
        onPrefetchMasterAssessment={() => {
          router.prefetch(lmsRoutes.masterAssessment());
        }}
        userProfile={userProfile}
        onClass6ProjectClick={(labRoute) => {
          void openDiyLab(labRoute);
        }}
        onClass7ProjectClick={(labRoute) => {
          void openDiyLab(labRoute);
        }}
      />
    </ThemeProvider>
  );
}
