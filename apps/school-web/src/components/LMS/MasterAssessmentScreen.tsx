'use client';

import React, { useCallback, useMemo, useState } from 'react';
import { Button } from '../ui/Button';
import { Card, CardContent } from '../ui/Card';
import { useDomainTheme } from '@/context/DomainThemeContext';
import { DomainThemedShell } from '@/components/domain/DomainThemedShell';
import { LmsAppHeader } from '@/components/LMS/LmsAppHeader';
import { buildLmsCrumbs, lmsHomeCrumb } from '@/components/LMS/LmsBreadcrumbs';
import { DomainPanel } from '@/components/domain/DomainPanel';
import { tokenManager } from '@/lib/auth';
import { lmsRoutes } from '@/lib/lms-routes';
import {
  buildMasterAssessmentSubmitAnswers,
  fetchMasterAssessment,
  fetchMasterAssessmentAttempts,
  flattenMasterAssessmentQuestions,
  getMasterQuestionOptions,
  isMasterAnswerComplete,
  isMasterFillBlankQuestion,
  resolveMasterAssessmentImageUrl,
  submitMasterAssessment,
  type MasterAssessmentAttemptsHistory,
  type MasterAssessmentFlatItem,
  type MasterAssessmentPaper,
  type MasterAssessmentSubmitAnswer,
  type MasterAssessmentSubmitResult,
} from '@/lib/lms-master-assessment-api';
import { FullScreenLoader, showApiErrorToast } from '@edinnoverse/ui';
import { useTrackResumeActivity } from '@/hooks/useTrackResumeActivity';
import { Brain, CheckCircle, RotateCcw, Target, XCircle } from '../icons';
import { MasterAssessmentAttemptsList } from '@/components/LMS/MasterAssessmentAttemptsList';

interface MasterAssessmentScreenProps {
  onBack: () => void;
  onComplete: () => void;
}

function QuestionDiagram({
  imageUrl,
  imageS3Key,
}: {
  imageUrl: string | null;
  imageS3Key: string | null;
}) {
  const { theme: domainTheme } = useDomainTheme();

  const absoluteSrc = useMemo(() => {
    const raw = imageUrl?.trim();
    if (!raw) return null;
    try {
      const parsed = new URL(raw);
      // CDN objects use singular `master-assessment/…` (plural path 403s).
      parsed.pathname = parsed.pathname.replace(
        /^\/master-assessments\//,
        '/master-assessment/',
      );
      return parsed.toString();
    } catch {
      return raw;
    }
  }, [imageUrl]);

  const proxySrc = useMemo(
    () => resolveMasterAssessmentImageUrl(imageUrl, imageS3Key),
    [imageUrl, imageS3Key],
  );

  const [src, setSrc] = useState<string | null>(absoluteSrc || proxySrc);
  const [failed, setFailed] = useState(!absoluteSrc && !proxySrc);

  React.useEffect(() => {
    setSrc(absoluteSrc || proxySrc);
    setFailed(!absoluteSrc && !proxySrc);
  }, [absoluteSrc, proxySrc]);

  if (!src || failed) {
    return (
      <div
        className={`mb-4 flex min-h-[8rem] items-center justify-center rounded-xl border border-dashed px-4 py-6 text-center ${domainTheme.accentBorder} ${domainTheme.accentSoft}`}
      >
        <p className={`m-0 text-sm ${domainTheme.headerSubtext}`}>
          Diagram unavailable
          {imageS3Key ? (
            <>
              <br />
              <span className="text-xs opacity-70">{imageS3Key}</span>
            </>
          ) : null}
        </p>
      </div>
    );
  }

  return (
    <div className="mb-4 overflow-hidden rounded-xl border border-white/10 bg-black/20">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt="Question diagram"
        className="mx-auto max-h-56 w-auto object-contain p-3"
        onError={() => {
          if (proxySrc && src !== proxySrc) {
            setSrc(proxySrc);
            return;
          }
          setFailed(true);
        }}
      />
    </div>
  );
}

export function MasterAssessmentScreen({ onBack, onComplete }: MasterAssessmentScreenProps) {
  const { theme: domainTheme } = useDomainTheme();
  const [paper, setPaper] = useState<MasterAssessmentPaper | null>(null);
  const [attempts, setAttempts] = useState<MasterAssessmentAttemptsHistory | null>(null);
  const [attemptsLoading, setAttemptsLoading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [submitResult, setSubmitResult] = useState<MasterAssessmentSubmitResult | null>(null);
  const [completed, setCompleted] = useState(false);
  /** When paper is already completed, show history first until student chooses Retake. */
  const [quizStarted, setQuizStarted] = useState(false);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [drafts, setDrafts] = useState<Record<string, MasterAssessmentSubmitAnswer>>({});
  const [animateQuestion, setAnimateQuestion] = useState(false);
  const submittingRef = React.useRef(false);

  useTrackResumeActivity(
    paper?.id
      ? {
          activityType: 'master_assessment',
          assessmentId: paper.id,
        }
      : null,
  );

  const items = useMemo(
    () => (paper ? flattenMasterAssessmentQuestions(paper) : []),
    [paper],
  );
  const current = items[currentIndex] as MasterAssessmentFlatItem | undefined;
  const currentDraft = current ? drafts[current.question.id] : undefined;

  const refreshAttempts = useCallback(async (accessToken?: string) => {
    setAttemptsLoading(true);
    try {
      const history = await fetchMasterAssessmentAttempts(accessToken);
      setAttempts(history);
      return history;
    } catch (error) {
      console.warn('[school-web] failed to load master assessment attempts:', error);
      return null;
    } finally {
      setAttemptsLoading(false);
    }
  }, []);

  React.useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError(null);
    setSubmitResult(null);
    setCompleted(false);
    setQuizStarted(false);
    setDrafts({});
    setCurrentIndex(0);
    submittingRef.current = false;

    void (async () => {
      try {
        const { access_token } = tokenManager.getTokens();
        const result = await fetchMasterAssessment(access_token ?? undefined);
        if (cancelled) return;

        if (result.state === 'locked') {
          setPaper(null);
          setAttempts(null);
          setLoadError(result.message);
          return;
        }

        setPaper(result.paper);
        const alreadyCompleted = result.paper.status.toLowerCase() === 'completed';
        setQuizStarted(!alreadyCompleted);

        try {
          const history = await fetchMasterAssessmentAttempts(access_token ?? undefined);
          if (!cancelled) setAttempts(history);
        } catch (attemptsError) {
          console.warn('[school-web] failed to load master assessment attempts:', attemptsError);
        }
      } catch (error) {
        if (cancelled) return;
        setPaper(null);
        setLoadError(error instanceof Error ? error.message : 'Failed to load Master Assessment.');
        showApiErrorToast(error, 'API Error', 'Failed to load Master Assessment.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [reloadToken]);

  React.useEffect(() => {
    setAnimateQuestion(true);
  }, [currentIndex]);

  const finishAssessment = useCallback(
    async (nextDrafts: Record<string, MasterAssessmentSubmitAnswer>) => {
      if (submittingRef.current || items.length === 0) return;
      submittingRef.current = true;
      setSubmitting(true);

      try {
        const answers = buildMasterAssessmentSubmitAnswers(items, nextDrafts);
        const { access_token } = tokenManager.getTokens();
        const result = await submitMasterAssessment(answers, access_token ?? undefined);
        setSubmitResult(result);
        setCompleted(true);
        await refreshAttempts(access_token ?? undefined);
      } catch (error) {
        showApiErrorToast(error, 'API Error', 'Failed to submit Master Assessment.');
      } finally {
        submittingRef.current = false;
        setSubmitting(false);
      }
    },
    [items, refreshAttempts],
  );

  const setOptionAnswer = (questionId: string, selectedOption: string) => {
    setDrafts((prev) => ({
      ...prev,
      [questionId]: { questionId, selectedOption },
    }));
  };

  const setFillAnswer = (questionId: string, fillAnswer: string) => {
    setDrafts((prev) => ({
      ...prev,
      [questionId]: { questionId, fillAnswer },
    }));
  };

  const clearFillAnswer = (questionId: string) => {
    setDrafts((prev) => {
      const next = { ...prev };
      delete next[questionId];
      return next;
    });
  };

  const usedFillAnswers = useMemo(() => {
    if (!current || !isMasterFillBlankQuestion(current.question, current.collection)) {
      return new Set<string>();
    }
    const used = new Set<string>();
    for (const item of items) {
      if (item.question.id === current.question.id) continue;
      if (!isMasterFillBlankQuestion(item.question, item.collection)) continue;
      const fill = drafts[item.question.id]?.fillAnswer?.trim();
      if (fill) used.add(fill);
    }
    return used;
  }, [current, drafts, items]);

  const handleNext = () => {
    if (!current || submitting) return;
    if (!isMasterAnswerComplete(current.question, current.collection, currentDraft)) return;

    if (currentIndex < items.length - 1) {
      setCurrentIndex(currentIndex + 1);
      return;
    }

    void finishAssessment(drafts);
  };

  const handleStartRetake = () => {
    setCompleted(false);
    setSubmitResult(null);
    setDrafts({});
    setCurrentIndex(0);
    setQuizStarted(true);
  };

  const canRetake =
    submitResult?.canRetake ?? attempts?.canRetake ?? paper?.canRetake ?? true;

  const progressPct =
    items.length === 0
      ? 0
      : ((currentIndex + (current && isMasterAnswerComplete(current.question, current.collection, currentDraft) ? 1 : 0)) /
          items.length) *
        100;

  const crumbs = buildLmsCrumbs(lmsHomeCrumb(), {
    label: 'Master Assessment',
    href: lmsRoutes.masterAssessment(),
  });

  if (loading) {
    return <FullScreenLoader open message="Edibot is getting things ready..." />;
  }

  if (loadError || !paper || items.length === 0) {
    return (
      <DomainThemedShell sceneVariant="detail" compactFooter>
        <LmsAppHeader breadcrumbs={crumbs} />
        <main className="mx-auto flex max-w-xl flex-col items-center gap-4 px-4 py-16 text-center">
          <p className={`text-lg font-semibold ${domainTheme.headerText}`}>
            {loadError ?? 'Master Assessment is not available yet.'}
          </p>
          <Button onClick={onBack} variant="primary">
            Back to Dashboard
          </Button>
        </main>
      </DomainThemedShell>
    );
  }

  if (!completed && !quizStarted) {
    return (
      <DomainThemedShell sceneVariant="detail" compactFooter>
        <LmsAppHeader breadcrumbs={crumbs} />
        <main className="mx-auto max-w-4xl px-4 py-5 sm:px-6 lg:px-8">
          <DomainPanel glow className="domain-panel-fg relative mb-5 overflow-hidden p-5 sm:p-6">
            <h1 className={`mb-1 text-2xl font-bold sm:text-3xl ${domainTheme.headerText}`}>
              {paper.title}
            </h1>
            <p className={`text-sm ${domainTheme.headerSubtext}`}>
              {paper.description ||
                paper.unlock?.message ||
                'Review your attempts, then retake when you are ready.'}
            </p>
            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
              <div className={`rounded-lg border px-3 py-2 ${domainTheme.accentBorder} ${domainTheme.accentSoft}`}>
                <p className={`text-[10px] font-semibold uppercase tracking-wide ${domainTheme.accentMuted}`}>Attempts</p>
                <p className={`mt-0.5 text-base font-bold ${domainTheme.headerText}`}>
                  {attempts?.attemptCount ?? paper.attemptCount}
                </p>
              </div>
              <div className={`rounded-lg border px-3 py-2 ${domainTheme.accentBorder} ${domainTheme.accentSoft}`}>
                <p className={`text-[10px] font-semibold uppercase tracking-wide ${domainTheme.accentMuted}`}>Latest</p>
                <p className={`mt-0.5 text-base font-bold ${domainTheme.headerText}`}>
                  {attempts?.latestScore ?? paper.latestScore ?? '—'}
                </p>
              </div>
              <div className={`rounded-lg border px-3 py-2 ${domainTheme.accentBorder} ${domainTheme.accentSoft}`}>
                <p className={`text-[10px] font-semibold uppercase tracking-wide ${domainTheme.accentMuted}`}>Best</p>
                <p className={`mt-0.5 text-base font-bold ${domainTheme.headerText}`}>
                  {attempts?.highestScore ?? paper.highestScore ?? '—'}
                </p>
              </div>
              <div className={`rounded-lg border px-3 py-2 ${domainTheme.accentBorder} ${domainTheme.accentSoft}`}>
                <p className={`text-[10px] font-semibold uppercase tracking-wide ${domainTheme.accentMuted}`}>Status</p>
                <p className={`mt-0.5 text-base font-bold ${domainTheme.headerText}`}>Completed</p>
              </div>
            </div>

            <MasterAssessmentAttemptsList history={attempts} loading={attemptsLoading} />

            <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:justify-end">
              <Button onClick={onBack} variant="outline" className="w-full sm:w-auto">
                Back to Dashboard
              </Button>
              {canRetake ? (
                <Button
                  onClick={handleStartRetake}
                  variant="primary"
                  className={`w-full bg-gradient-to-r text-white sm:w-auto ${domainTheme.buttonGradient}`}
                >
                  <RotateCcw className="mr-2 h-4 w-4" />
                  {paper.actionLabel || 'Retake Master Assessment'}
                </Button>
              ) : null}
            </div>
          </DomainPanel>
        </main>
      </DomainThemedShell>
    );
  }

  if (completed && submitResult) {
    const scoreLabel =
      submitResult.scoreSummary?.display ??
      (submitResult.latestScore != null && submitResult.totalMarks != null
        ? `${submitResult.latestScore}/${submitResult.totalMarks}`
        : '—');

    return (
      <DomainThemedShell sceneVariant="detail" compactFooter>
        <FullScreenLoader open={submitting} message="Submitting assessment…" />
        <LmsAppHeader breadcrumbs={crumbs} />

        <main className="mx-auto max-w-4xl px-4 py-5 sm:px-6 lg:px-8">
          <DomainPanel glow className="domain-panel-fg relative mb-5 overflow-hidden p-5 sm:p-6">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0 flex-1">
                <h1 className={`mb-1 text-2xl font-bold sm:text-3xl ${domainTheme.headerText}`}>
                  Master Assessment {submitResult.passed ? 'Passed!' : 'Completed'}
                </h1>
                <p className={`text-sm ${domainTheme.headerSubtext}`}>
                  {paper.title}
                  {submitResult.attemptNumber != null
                    ? ` · Attempt ${submitResult.attemptNumber}`
                    : ''}
                  {submitResult.percentage != null ? ` · ${submitResult.percentage}%` : ''}
                </p>
              </div>

              <div
                className={`flex shrink-0 flex-col items-center justify-center rounded-2xl border px-5 py-3 ${domainTheme.accentBorder} ${domainTheme.accentSoft}`}
              >
                <p
                  className={`m-0 text-[11px] font-semibold uppercase tracking-wide ${domainTheme.accentMuted}`}
                >
                  Your score
                </p>
                <p
                  className={`m-0 mt-1 bg-gradient-to-r bg-clip-text text-3xl font-bold tabular-nums text-transparent ${domainTheme.buttonGradient}`}
                >
                  {scoreLabel}
                </p>
              </div>
            </div>

            {submitResult.sectionScores.length > 0 ? (
              <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {submitResult.sectionScores.map((section) => (
                  <div
                    key={section.code}
                    className={`rounded-lg border px-3 py-2 ${domainTheme.accentBorder} ${domainTheme.accentSoft}`}
                  >
                    <p className={`text-sm font-semibold ${domainTheme.headerText}`}>{section.title}</p>
                    <p className={`mt-0.5 text-xs ${domainTheme.headerSubtext}`}>
                      {section.display} · {section.percentage}%
                    </p>
                  </div>
                ))}
              </div>
            ) : null}

            <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:justify-end">
              {canRetake ? (
                <Button onClick={handleStartRetake} variant="outline" className="w-full sm:w-auto">
                  <RotateCcw className="mr-2 h-4 w-4" />
                  {submitResult.actionLabel || 'Retake Master Assessment'}
                </Button>
              ) : null}
              <Button
                onClick={onComplete}
                variant="primary"
                className={`w-full bg-gradient-to-r text-white sm:w-auto ${domainTheme.buttonGradient}`}
              >
                Back to Dashboard
              </Button>
            </div>
          </DomainPanel>

          <MasterAssessmentAttemptsList history={attempts} loading={attemptsLoading} className="mb-6" />

          <div className="mb-4">
            <h2 className={`m-0 text-lg font-bold ${domainTheme.headerText}`}>Your answers</h2>
            <p className={`m-0 mt-1 text-sm ${domainTheme.headerSubtext}`}>
              {items.length} questions · review your selections below
            </p>
          </div>

          <div className="space-y-3 pb-8">
            {items.map((item) => {
              const review = submitResult.answers.find((row) => row.questionId === item.question.id);
              const draft = drafts[item.question.id];
              const yourAnswer = isMasterFillBlankQuestion(item.question, item.collection)
                ? review?.fillAnswer || draft?.fillAnswer || 'Not answered'
                : review?.selectedOption || draft?.selectedOption
                  ? (() => {
                      const letter = (review?.selectedOption || draft?.selectedOption || '').trim();
                      const opt = getMasterQuestionOptions(item.question).find(
                        (o) =>
                          o.letter === letter.toUpperCase() ||
                          o.text.toLowerCase() === letter.toLowerCase(),
                      );
                      return opt ? `${opt.letter}. ${opt.text}` : letter;
                    })()
                  : 'Not answered';

              const isCorrect = review?.correct === true;
              const isIncorrect = review?.correct === false;
              const borderAccent = isCorrect
                ? 'border-l-emerald-500'
                : isIncorrect
                  ? 'border-l-rose-500'
                  : 'border-l-[var(--color-accent)]';
              const flag = isCorrect
                ? {
                    label: 'Correct',
                    className: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400',
                    Icon: CheckCircle,
                  }
                : isIncorrect
                  ? {
                      label: 'Incorrect',
                      className: 'bg-rose-500/15 text-rose-700 dark:text-rose-400',
                      Icon: XCircle,
                    }
                  : null;

              return (
                <div
                  key={item.question.id}
                  className={`rounded-2xl border border-l-4 ${borderAccent} ${domainTheme.panelBorder} ${domainTheme.panelBg} px-4 py-4 sm:px-5`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className={`mb-1 text-[11px] font-semibold uppercase tracking-wide ${domainTheme.accentMuted}`}>
                        {item.collection.title}
                      </p>
                      <div className="mb-2 flex items-start gap-2.5">
                        <span
                          className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold text-white bg-gradient-to-r ${domainTheme.buttonGradient}`}
                        >
                          {item.index + 1}
                        </span>
                        <p className={`m-0 text-sm font-bold leading-snug sm:text-[15px] ${domainTheme.headerText}`}>
                          {item.question.questionText}
                        </p>
                      </div>
                      <p className={`m-0 pl-9 text-sm ${domainTheme.headerSubtext}`}>
                        Your answer:{' '}
                        <span className={`font-semibold ${domainTheme.headerText}`}>{yourAnswer}</span>
                      </p>
                    </div>
                    {flag ? (
                      <span
                        className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide ${flag.className}`}
                      >
                        <flag.Icon className="h-3.5 w-3.5" />
                        {flag.label}
                      </span>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        </main>
      </DomainThemedShell>
    );
  }

  if (!current) {
    return (
      <DomainThemedShell sceneVariant="detail" compactFooter>
        <LmsAppHeader breadcrumbs={crumbs} />
        <main className="mx-auto flex max-w-xl flex-col items-center gap-4 px-4 py-16 text-center">
          <p className={`text-lg font-semibold ${domainTheme.headerText}`}>
            Master Assessment is not available yet.
          </p>
          <Button onClick={onBack} variant="primary">
            Back to Dashboard
          </Button>
        </main>
      </DomainThemedShell>
    );
  }

  const isFill = isMasterFillBlankQuestion(current.question, current.collection);
  const options = getMasterQuestionOptions(current.question);
  const answerBank = current.collection.answerBank ?? [];
  const canAdvance = isMasterAnswerComplete(current.question, current.collection, currentDraft);

  return (
    <DomainThemedShell sceneVariant="detail" compactFooter>
      <FullScreenLoader open={submitting} message="Submitting assessment…" />
      <LmsAppHeader breadcrumbs={crumbs} />

      <main className="mx-auto max-w-4xl px-4 py-3 sm:px-6 lg:px-8">
        <div
          className={`mb-3 transform transition-all duration-500 ${animateQuestion ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'}`}
        >
          <DomainPanel glow className="domain-panel-fg relative overflow-hidden p-4 sm:p-5">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h1 className={`mb-0.5 flex items-center text-lg font-bold sm:text-xl ${domainTheme.headerText}`}>
                  <Brain className="mr-2 h-5 w-5 shrink-0 sm:h-6 sm:w-6" />
                  <span className="truncate">{paper.title}</span>
                </h1>
                <p className={`text-xs sm:text-sm ${domainTheme.headerSubtext}`}>
                  {current.collection.title}
                </p>
              </div>
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${domainTheme.accentBorder} ${domainTheme.accentSoft}`}
              >
                <Target className={`h-5 w-5 ${domainTheme.accent}`} />
              </div>
            </div>
            <div className="mt-3 space-y-1.5">
              <div className="flex justify-between text-xs sm:text-sm">
                <span className={domainTheme.headerSubtext}>Progress</span>
                <span className={`font-bold ${domainTheme.headerText}`}>
                  Question {currentIndex + 1} of {items.length}
                </span>
              </div>
              <div className="domain-progress-track h-2 w-full overflow-hidden rounded-full">
                <div
                  className={`h-full rounded-full bg-gradient-to-r transition-all duration-500 ${domainTheme.buttonGradient}`}
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>
          </DomainPanel>
        </div>

        <div
          className={`transform transition-all duration-500 ${animateQuestion ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'}`}
        >
          <Card className={`border-2 shadow-2xl ${domainTheme.panelBorder} ${domainTheme.panelBg}`}>
            <CardContent className="p-4 sm:p-5">
              <div className="mb-3 flex items-center gap-2.5">
                <div
                  className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold text-white shadow-lg bg-gradient-to-r ${domainTheme.buttonGradient}`}
                >
                  {currentIndex + 1}
                </div>
                <span className={`text-sm font-medium ${domainTheme.headerSubtext}`}>
                  {current.question.marks} mark{current.question.marks === 1 ? '' : 's'}
                </span>
              </div>

              <h2 className={`mb-3 text-lg font-bold leading-snug sm:text-xl ${domainTheme.headerText}`}>
                {current.question.questionText}
              </h2>

              {current.question.imageUrl || current.question.imageS3Key ? (
                <QuestionDiagram
                  imageUrl={current.question.imageUrl}
                  imageS3Key={current.question.imageS3Key}
                />
              ) : null}

              {isFill ? (
                <div className="space-y-3">
                  <div
                    className={`rounded-xl border-2 border-dashed px-4 py-3 ${domainTheme.accentBorder} ${domainTheme.accentSoft}`}
                  >
                    <p className={`text-[11px] font-semibold uppercase tracking-wide ${domainTheme.accentMuted}`}>
                      Your answer
                    </p>
                    <p className={`mt-1 text-base font-semibold ${domainTheme.headerText}`}>
                      {currentDraft?.fillAnswer?.trim() || 'Tap a word below'}
                    </p>
                    {currentDraft?.fillAnswer ? (
                      <button
                        type="button"
                        className={`mt-2 text-xs font-semibold underline ${domainTheme.accent}`}
                        onClick={() => clearFillAnswer(current.question.id)}
                      >
                        Clear
                      </button>
                    ) : null}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {answerBank.map((chip) => {
                      const selected = currentDraft?.fillAnswer === chip;
                      const takenElsewhere = usedFillAnswers.has(chip) && !selected;
                      return (
                        <button
                          key={chip}
                          type="button"
                          disabled={submitting || takenElsewhere}
                          onClick={() => setFillAnswer(current.question.id, chip)}
                          className={`rounded-full border px-3 py-1.5 text-sm font-semibold transition-all disabled:cursor-not-allowed disabled:opacity-40 ${
                            selected
                              ? `border-[var(--color-accent)] bg-[var(--color-accent)] text-white`
                              : `${domainTheme.accentBorder} ${domainTheme.accentSoft} ${domainTheme.headerText}`
                          }`}
                        >
                          {chip}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  {options.map((option) => {
                    const isSelected = currentDraft?.selectedOption === option.letter;
                    return (
                      <button
                        key={`${current.question.id}-${option.letter}`}
                        type="button"
                        onClick={() => setOptionAnswer(current.question.id, option.letter)}
                        disabled={submitting}
                        className={`group relative w-full rounded-xl border-2 p-3 text-left transition-all cursor-pointer disabled:opacity-60 ${
                          isSelected
                            ? `border-[var(--color-accent)] ${domainTheme.accentSoft}`
                            : `${domainTheme.accentBorder} ${domainTheme.accentSoft} hover:border-[var(--color-accent)]`
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <div
                            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                              isSelected ? 'bg-[var(--color-accent)] text-white' : domainTheme.accentSoft
                            }`}
                          >
                            {option.letter}
                          </div>
                          <span className={`text-sm font-medium sm:text-base ${domainTheme.headerText}`}>
                            {option.text}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="mt-4 flex items-center justify-between gap-3">
                <Button
                  type="button"
                  variant="outline"
                  disabled={currentIndex === 0 || submitting}
                  onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
                  className="px-4 py-2 text-sm"
                >
                  Back
                </Button>
                <Button
                  onClick={handleNext}
                  disabled={!canAdvance || submitting}
                  variant="primary"
                  className={`bg-gradient-to-r ${domainTheme.buttonGradient} px-5 py-2 text-sm text-white`}
                >
                  {currentIndex < items.length - 1 ? 'Next' : 'Submit Assessment'}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </DomainThemedShell>
  );
}
