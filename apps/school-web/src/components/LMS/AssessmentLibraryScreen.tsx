'use client';

import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { FullScreenLoader, showApiErrorToast, toast } from '@edinnoverse/ui';
import { DomainThemedShell } from '@/components/domain/DomainThemedShell';
import { LmsAppHeader } from '@/components/LMS/LmsAppHeader';
import { LmsBreadcrumbs, buildLmsCrumbs, lmsHomeCrumb, withLmsOrigin } from '@/components/LMS/LmsBreadcrumbs';
import { useLmsNavLoader } from '@/components/LMS/LmsNavLoader';
import { AssessmentAttemptHistory } from '@/components/LMS/AssessmentAttemptHistory';
import { FgEyebrow, FigmaTwoPane, StatBox, TargetGlyph } from '@/components/LMS/figma/FigmaLayout';
import {
  LibraryChapterSide,
  LibraryProgressFooter,
  pad2,
  useLibraryChapters,
} from '@/components/LMS/figma/LibraryChapterSide';
import { useDomainTheme } from '@/context/DomainThemeContext';
import { useAdminLmsPreview } from '@/context/AdminLmsPreviewContext';
import { tokenManager } from '@/lib/auth';
import { MEDIA_UNAVAILABLE_MESSAGES } from '@/lib/chapter-media-display';
import { DOMAIN_FIGMA_NAME } from '@/lib/domain-dashboard-copy';
import {
  fetchLmsChapterAssessment,
  fetchLmsChapterAssessmentAttempts,
  formatAssessmentScore,
  getAssessmentActionLabel,
  getAssessmentStatusLabel,
  type ChapterAssessment,
  type ChapterAssessmentHistory,
} from '@/lib/lms-assessment-api';
import { getChapterRouteId, lmsRoutes } from '@/lib/lms-routes';

type AssessmentState = { status: 'ready'; data: ChapterAssessment } | { status: 'error'; message: string };
type HistoryState = { status: 'ready'; data: ChapterAssessmentHistory } | { status: 'error'; message: string };

const isAttempted = (assessment: ChapterAssessment | undefined) =>
  Boolean(assessment && (assessment.highestScore != null || getAssessmentStatusLabel(assessment.status) === 'Completed'));

/**
 * Assessments library — same Figma layout as the Videos library: chapters on
 * the left, the selected chapter's assessment on the right (status, scores,
 * attempt history and the existing Start / Retake flow).
 */
export function AssessmentLibraryScreen() {
  const searchParams = useSearchParams();
  const { navigate } = useLmsNavLoader();
  const { domainId } = useDomainTheme();
  const { isAdminPreview } = useAdminLmsPreview();
  const { chapters, selected, chapterNo, setSelectedId } = useLibraryChapters(searchParams.get('chapter'));

  const [assessments, setAssessments] = useState<Record<string, AssessmentState>>({});
  const [histories, setHistories] = useState<Record<string, HistoryState>>({});

  // One assessment summary per open chapter (left-list status + totals).
  useEffect(() => {
    if (!chapters?.length || isAdminPreview) return;
    const token = tokenManager.getTokens().access_token ?? undefined;
    let cancelled = false;
    chapters.forEach((chapter) => {
      const id = chapter.apiId;
      if (!id || chapter.isUnlocked === false) return;
      void fetchLmsChapterAssessment(id, token)
        .then((data) => {
          if (!cancelled) setAssessments((current) => ({ ...current, [id]: { status: 'ready', data } }));
        })
        .catch((error: unknown) => {
          if (!cancelled)
            setAssessments((current) => ({
              ...current,
              [id]: { status: 'error', message: error instanceof Error ? error.message : 'Failed to load assessment.' },
            }));
        });
    });
    return () => {
      cancelled = true;
    };
  }, [chapters, isAdminPreview]);

  // Attempt history for the selected chapter.
  const selectedApiId = selected?.apiId;
  const selectedLocked = selected?.isUnlocked === false;
  useEffect(() => {
    if (!selectedApiId || selectedLocked || isAdminPreview || histories[selectedApiId]) return;
    const token = tokenManager.getTokens().access_token ?? undefined;
    let cancelled = false;
    void fetchLmsChapterAssessmentAttempts(selectedApiId, token)
      .then((data) => {
        if (!cancelled) setHistories((current) => ({ ...current, [selectedApiId]: { status: 'ready', data } }));
      })
      .catch((error: unknown) => {
        if (!cancelled)
          setHistories((current) => ({
            ...current,
            [selectedApiId]: {
              status: 'error',
              message: error instanceof Error ? error.message : 'Failed to load assessment history.',
            },
          }));
      });
    return () => {
      cancelled = true;
    };
  }, [selectedApiId, selectedLocked, isAdminPreview, histories]);

  const assessmentOf = (apiId?: string) => {
    const state = apiId ? assessments[apiId] : undefined;
    return state?.status === 'ready' ? state.data : undefined;
  };

  const openChapters = (chapters ?? []).filter((chapter) => chapter.apiId && chapter.isUnlocked !== false);
  const attemptedCount = openChapters.filter((chapter) => isAttempted(assessmentOf(chapter.apiId))).length;
  // Only some chapters have a chapter assessment (DomainChapter.quizzes).
  const totalCount = (chapters ?? []).reduce((sum, chapter) => sum + (chapter.quizzes ?? 0), 0);

  const assessmentState = selectedApiId ? assessments[selectedApiId] : undefined;
  const assessment = assessmentState?.status === 'ready' ? assessmentState.data : null;
  const assessmentError = assessmentState?.status === 'error' ? assessmentState.message : null;
  const assessmentLoading = Boolean(selectedApiId && !selectedLocked && !isAdminPreview && !assessmentState);
  const historyState = selectedApiId ? histories[selectedApiId] : undefined;
  const history = historyState?.status === 'ready' ? historyState.data : null;
  const historyError = historyState?.status === 'error' ? historyState.message : null;
  const historyLoading = Boolean(selectedApiId && !selectedLocked && !isAdminPreview && !historyState);
  const retakeBlocked = Boolean(history && history.attemptCount > 0 && !history.canRetake);
  const statusLabel = assessmentLoading ? 'Loading…' : assessment ? getAssessmentStatusLabel(assessment.status) : 'Unavailable';

  // Same checks as the chapter screen's assessment panel, then the existing quiz route.
  const startAssessment = () => {
    if (!selected) return;
    if (isAdminPreview) {
      toast.info('Assessments are hidden in admin student preview.');
      return;
    }
    if (!selected.apiId) {
      toast.info(MEDIA_UNAVAILABLE_MESSAGES.assessment);
      return;
    }
    if (assessmentError || !assessment) {
      showApiErrorToast(assessmentError ?? 'Assessment is not available yet.', 'API Error', MEDIA_UNAVAILABLE_MESSAGES.assessment);
      return;
    }
    if (retakeBlocked) {
      toast.info('You have used all the attempts allowed for this assessment.');
      return;
    }
    navigate(withLmsOrigin(lmsRoutes.quiz(getChapterRouteId(selected)), 'assessments'), 'Opening assessment…');
  };

  const latestScore = assessmentLoading
    ? '…'
    : history
      ? history.latestScoreDisplay ?? 'NA'
      : formatAssessmentScore(assessment?.latestScore, assessment?.totalMarks, assessment?.latestScoreDisplay);
  const bestScore = assessmentLoading
    ? '…'
    : history
      ? history.highestScoreDisplay ?? 'NA'
      : formatAssessmentScore(assessment?.highestScore, assessment?.totalMarks, assessment?.highestScoreDisplay);

  return (
    <DomainThemedShell sceneVariant="detail">
      <FullScreenLoader open={chapters === null} message="Edibot is getting things ready..." />
      <LmsAppHeader />

      <FigmaTwoPane
        sideWidth="lg:grid-cols-[318px_minmax(0,1fr)]"
        mainClassName="lg:!px-[54px] lg:!pt-[30px]"
        side={
          <LibraryChapterSide
            title="Assessments"
            intro="Choose a chapter to see its assessment and your scores."
            chapters={chapters}
            selected={selected}
            onSelect={(chapter) => setSelectedId(chapter.apiId ?? null)}
            icon={<TargetGlyph />}
            meta={
              isAdminPreview
                ? undefined
                : (chapter) => {
                    const item = assessmentOf(chapter.apiId);
                    if (chapter.isUnlocked === false || !item) return '';
                    return item.highestScoreDisplay ?? (isAttempted(item) ? '✓' : '—');
                  }
            }
            footer={
              isAdminPreview ? null : (
                <LibraryProgressFooter
                  label={`${attemptedCount} of ${totalCount} assessments attempted`}
                  pct={totalCount ? (attemptedCount / totalCount) * 100 : 0}
                />
              )
            }
          />
        }
      >
        <div className="flex items-start justify-between gap-4 [&_ol]:!text-[14px]">
          <LmsBreadcrumbs
            items={buildLmsCrumbs(
              lmsHomeCrumb(),
              { label: 'Assessments', href: lmsRoutes.assessmentLibrary() },
              ...(selected?.apiId && chapterNo != null
                ? [{ label: `Chapter ${chapterNo}`, href: lmsRoutes.assessmentLibrary(selected.apiId) }]
                : []),
            )}
          />
        </div>

        <FgEyebrow className="mt-1">{DOMAIN_FIGMA_NAME[domainId]} · Assessment library</FgEyebrow>
        <h1 className="mt-[19px] text-[28px] font-bold leading-[1.2] text-[#191D23] lg:text-[34px]">
          {selected ? `${selected.title} Assessment` : 'Assessment library'}
        </h1>
        <p className="mt-3 text-[14px] leading-[22.4px] text-[#68758A]">
          Test your understanding of each chapter. Your best score is saved automatically.
        </p>

        <div className="mt-[26px] flex flex-wrap items-end justify-between gap-4 border-t border-[#E3E7EE] pt-7">
          <div>
            <h2 className="text-[19px] font-bold leading-none text-[#171A20]">
              {chapterNo != null ? `Chapter ${pad2(chapterNo)} assessment` : 'Assessment'}
            </h2>
            <p className="mt-[9px] inline-flex items-center gap-1.5 text-[12px] leading-none text-[#748096]">
              <TargetGlyph /> {assessmentLoading ? '…' : assessment?.questionCount ?? '—'} questions
              <span aria-hidden>·</span> {isAdminPreview ? 'Preview' : statusLabel}
            </p>
          </div>
        </div>

        {isAdminPreview ? (
          <p className="mt-8 rounded-2xl border border-[#E8ECF2] bg-white px-5 py-6 text-sm text-[var(--fg-body)]">
            Assessments are hidden in admin student preview.
          </p>
        ) : selectedLocked ? (
          <p className="mt-8 rounded-2xl border border-[#E8ECF2] bg-white px-5 py-6 text-sm text-[var(--fg-body)]">
            Complete the previous chapter to unlock this assessment.
          </p>
        ) : (
          <>
            <div className="mt-[26px] rounded-2xl border border-[#E8ECF2] bg-white px-6 py-6 shadow-[0_6px_18px_rgba(16,28,86,0.06)]">
              <p className="text-[17px] font-semibold text-[var(--fg-ink)]">Ready for the assessment?</p>
              <p className="mt-1 text-[14px] text-[var(--fg-body)]">
                Test your understanding across all topics and projects in this chapter.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <StatBox value={assessmentLoading ? '…' : assessment?.questionCount ?? '—'} label="questions" />
                <StatBox value={historyLoading ? '…' : history?.attemptCount ?? 0} label="attempts" />
                <StatBox value={latestScore} label="latest score" />
                <StatBox value={bestScore} label="best score" />
                <StatBox value={statusLabel} label="status" />
              </div>
              {assessmentError ? <p className="mt-4 text-[13px] text-[#C2343B]">{assessmentError}</p> : null}
              <button
                type="button"
                onClick={startAssessment}
                disabled={assessmentLoading || !assessment || retakeBlocked}
                className="fg-btn mt-6 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {retakeBlocked
                  ? 'No retakes left'
                  : assessment
                    ? getAssessmentActionLabel(assessment.status, assessment.actionLabel)
                    : 'Start assessment'}{' '}
                <span aria-hidden>→</span>
              </button>
            </div>

            <AssessmentAttemptHistory className="mt-8" history={history} loading={historyLoading} error={historyError} />
          </>
        )}

        <p className="mt-[60px] text-right text-[11px] leading-none text-[#62728A]">One assessment per chapter</p>
      </FigmaTwoPane>
    </DomainThemedShell>
  );
}
