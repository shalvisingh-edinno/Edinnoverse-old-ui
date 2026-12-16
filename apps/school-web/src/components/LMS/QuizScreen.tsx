'use client';

import React, { useCallback, useMemo, useState } from 'react';
import { Button } from '../ui/Button';
import { Card, CardContent } from '../ui/Card';
import { useDomainTheme } from '@/context/DomainThemeContext';
import { DomainThemedShell } from '@/components/domain/DomainThemedShell';
import { LmsAppHeader } from '@/components/LMS/LmsAppHeader';
import { buildLmsCrumbs, lmsChapterCrumb, lmsHomeCrumb } from '@/components/LMS/LmsBreadcrumbs';
import { getChapterRouteId, lmsRoutes } from '@/lib/lms-routes';
import { DomainPanel } from '@/components/domain/DomainPanel';
import {
  buildAssessmentSubmitAnswers,
  fetchLmsChapterAssessment,
  fetchLmsChapterAssessmentAttempts,
  optionIndexToLetter,
  submitLmsChapterAssessment,
  type AssessmentSelectedOption,
  type ChapterAssessment,
  type ChapterAssessmentHistory,
  type ChapterAssessmentQuestion,
  type ChapterAssessmentSubmitResult,
} from '@/lib/lms-assessment-api';
import { AssessmentAttemptHistory } from '@/components/LMS/AssessmentAttemptHistory';
import { tokenManager } from '@/lib/auth';
import { FullScreenLoader, showApiErrorToast } from '@edinnoverse/ui';
import { Target, RotateCcw, Brain, CheckCircle, XCircle } from '../icons';
import { useTrackResumeActivity } from '@/hooks/useTrackResumeActivity';
import { useComponentProgressReporter } from '@/hooks/useComponentProgressReporter';
import { awardXpAssessmentInBackground, isXpUuid } from '@/lib/lms-xp-api';

interface Chapter {
  id: number;
  apiId?: string;
  title: string;
  icon: string;
  topics: number;
  quizzes: number;
  progress?: number;
}

interface QuizScreenProps {
  chapter: Chapter;
  onBack: () => void;
  onComplete: () => void;
}

function fillAnswers(
  source: Array<number | null>,
  total: number,
  currentIndex: number,
  selectedAnswer: number | null,
): Array<number | null> {
  const next = [...source];
  while (next.length < total) next.push(null);
  if (selectedAnswer != null) next[currentIndex] = selectedAnswer;
  return next;
}

/** Assessment section = 100%; each answered question contributes an equal share. */
function assessmentProgressFromAnswers(
  answeredCount: number,
  totalQuestions: number,
): number {
  if (totalQuestions <= 0) return 0;
  if (answeredCount >= totalQuestions) return 100;
  return Math.max(0, Math.min(100, Math.round((answeredCount / totalQuestions) * 100)));
}

function letterToIndex(letter: AssessmentSelectedOption | null | undefined): number | null {
  if (!letter) return null;
  const index = letter.charCodeAt(0) - 65;
  return index >= 0 && index <= 3 ? index : null;
}

function optionText(question: ChapterAssessmentQuestion, index: number | null): string {
  if (index == null) return 'Not answered';
  return question.options[index] ?? 'Not answered';
}

export const QuizScreen = ({ chapter, onBack, onComplete }: QuizScreenProps) => {
  const { theme: domainTheme } = useDomainTheme();
  const [assessment, setAssessment] = useState<ChapterAssessment | null>(null);
  const [loading, setLoading] = useState(Boolean(chapter.apiId));
  const [submitting, setSubmitting] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const [submitResult, setSubmitResult] = useState<ChapterAssessmentSubmitResult | null>(null);
  const [history, setHistory] = useState<ChapterAssessmentHistory | null>(null);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);
  useTrackResumeActivity(
    chapter.apiId
      ? {
          activityType: 'assessment',
          chapterId: chapter.apiId,
          assessmentId: assessment?.id,
        }
      : null,
  );

  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [answers, setAnswers] = useState<Array<number | null>>([]);
  const [quizCompleted, setQuizCompleted] = useState(false);
  const [animateQuestion, setAnimateQuestion] = useState(false);
  const submittingRef = React.useRef(false);

  const quizQuestions: ChapterAssessmentQuestion[] = assessment?.questions ?? [];
  const currentQuestionData = quizQuestions[currentQuestion];
  const { reportProgress } = useComponentProgressReporter({
    chapterId: chapter.apiId,
    entityId: assessment?.id,
    sectionCode: 'ASSESSMENT',
    componentCode: 'ASSESSMENT',
  });

  const finishAssessment = useCallback(
    async (finalAnswers: Array<number | null>) => {
      if (!chapter.apiId || submittingRef.current) return;
      submittingRef.current = true;
      setSubmitting(true);
      setAnswers(finalAnswers);

      try {
        const payload = buildAssessmentSubmitAnswers(quizQuestions, finalAnswers);
        const { access_token } = tokenManager.getTokens();
        const result = await submitLmsChapterAssessment(
          chapter.apiId,
          payload,
          access_token ?? undefined,
        );
        setSubmitResult(result);
        setQuizCompleted(true);

        const assessmentId = assessment?.id;
        const percentage = result.percentage;
        if (isXpUuid(assessmentId) && percentage != null && Number.isFinite(percentage)) {
          awardXpAssessmentInBackground({
            assessment_id: assessmentId,
            percentage,
          });
        }

        setHistoryLoading(true);
        setHistoryError(null);
        void fetchLmsChapterAssessmentAttempts(chapter.apiId, access_token ?? undefined)
          .then(setHistory)
          .catch((error: unknown) => {
            setHistoryError(
              error instanceof Error ? error.message : 'Failed to load assessment history.',
            );
          })
          .finally(() => setHistoryLoading(false));

        // Full section complete → always 100 (not quiz score).
        await reportProgress(100);
      } catch (error) {
        showApiErrorToast(error, 'API Error', 'Failed to submit assessment.');
      } finally {
        submittingRef.current = false;
        setSubmitting(false);
      }
    },
    [assessment?.id, chapter.apiId, quizQuestions, reportProgress],
  );

  React.useEffect(() => {
    if (!chapter.apiId) {
      setLoading(false);
      setLoadError('Chapter assessment requires a valid chapter id.');
      return;
    }

    let cancelled = false;
    setLoading(true);
    setLoadError(null);
    setSubmitResult(null);

    void (async () => {
      try {
        const { access_token } = tokenManager.getTokens();
        const result = await fetchLmsChapterAssessment(
          chapter.apiId!,
          access_token ?? undefined,
        );
        if (cancelled) return;
        setAssessment(result);
        setCurrentQuestion(0);
        setSelectedAnswer(null);
        setAnswers([]);
        setQuizCompleted(false);
        submittingRef.current = false;
      } catch (error) {
        if (cancelled) return;
        setAssessment(null);
        setLoadError(error instanceof Error ? error.message : 'Failed to load assessment.');
        showApiErrorToast(error, 'API Error', 'Failed to load assessment.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [chapter.apiId, reloadToken]);

  React.useEffect(() => {
    setAnimateQuestion(true);
  }, [currentQuestion]);

  const handleNextQuestion = () => {
    if (selectedAnswer === null || submitting) return;

    const nextAnswers = fillAnswers(answers, quizQuestions.length, currentQuestion, selectedAnswer);
    setAnswers(nextAnswers);

    const answeredCount = nextAnswers.filter((answer) => answer != null).length;
    const pct = assessmentProgressFromAnswers(answeredCount, quizQuestions.length);
    void reportProgress(pct);

    if (currentQuestion < quizQuestions.length - 1) {
      setCurrentQuestion(currentQuestion + 1);
      setSelectedAnswer(nextAnswers[currentQuestion + 1] ?? null);
      return;
    }

    void finishAssessment(nextAnswers);
  };

  const handleRestartQuiz = () => {
    setReloadToken((value) => value + 1);
  };

  const calculateProgress = () => {
    if (quizQuestions.length === 0) return 0;
    return ((currentQuestion + (selectedAnswer !== null ? 1 : 0)) / quizQuestions.length) * 100;
  };

  const answeredCount = answers.filter((answer) => answer != null).length;
  const displayScore = submitResult?.score;
  const displayTotal =
    submitResult?.totalMarks ?? assessment?.totalMarks ?? quizQuestions.length;

  const answerReviews = useMemo(() => {
    const byId = new Map(
      (submitResult?.answers ?? []).map((row) => [row.questionId, row] as const),
    );

    return quizQuestions.map((question, index) => {
      const review = byId.get(question.id);
      const selectedIndex =
        letterToIndex(review?.selectedOption) ?? answers[index] ?? null;
      const correctIndex =
        letterToIndex(review?.correctOption) ?? question.correctAnswer;
      const isCorrect =
        review?.isCorrect ??
        (selectedIndex != null && correctIndex != null ? selectedIndex === correctIndex : null);

      return {
        question,
        index,
        selectedIndex,
        isCorrect,
        selectedLetter: optionIndexToLetter(selectedIndex ?? -1),
      };
    });
  }, [answers, quizQuestions, submitResult?.answers]);

  if (loading) {
    return <FullScreenLoader open message="Edibot is getting things ready..." />;
  }

  if (loadError || !assessment || quizQuestions.length === 0) {
    return (
      <DomainThemedShell sceneVariant="detail" compactFooter>
        <LmsAppHeader
          breadcrumbs={buildLmsCrumbs(
            lmsHomeCrumb(),
            lmsChapterCrumb(getChapterRouteId(chapter), chapter.title),
            { label: 'Quiz', href: lmsRoutes.quiz(getChapterRouteId(chapter)) },
          )}
        />
        <main className="mx-auto flex max-w-xl flex-col items-center gap-4 px-4 py-16 text-center">
          <p className={`text-lg font-semibold ${domainTheme.headerText}`}>
            {loadError ?? 'Assessment is not available yet.'}
          </p>
          <Button onClick={onBack} variant="primary">
            Back to Chapter
          </Button>
        </main>
      </DomainThemedShell>
    );
  }

  if (quizCompleted) {
    const scoreLabel =
      displayScore != null
        ? `${displayScore}/${displayTotal}`
        : `${answeredCount}/${quizQuestions.length}`;

    return (
      <DomainThemedShell sceneVariant="detail" compactFooter>
        <FullScreenLoader open={submitting} message="Submitting assessment…" />
        <LmsAppHeader
          breadcrumbs={buildLmsCrumbs(
            lmsHomeCrumb(),
            lmsChapterCrumb(getChapterRouteId(chapter), chapter.title),
            { label: 'Quiz', href: lmsRoutes.quiz(getChapterRouteId(chapter)) },
          )}
        />

        <main className="mx-auto max-w-4xl px-4 py-5 sm:px-6 lg:px-8">
          <DomainPanel glow className="domain-panel-fg relative mb-5 overflow-hidden p-5 sm:p-6">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0 flex-1">
              
                <h1 className={`mb-1 text-2xl font-bold sm:text-3xl ${domainTheme.headerText}`}>
                  Assessment Completed!
                </h1>
                <p className={`text-sm ${domainTheme.headerSubtext}`}>
                  Chapter {chapter.id} · {chapter.title}
                </p>
              </div>

              <div
                className={`flex shrink-0 flex-col items-center justify-center rounded-2xl border px-5 py-3 ${domainTheme.accentBorder} ${domainTheme.accentSoft}`}
              >
                <p className={`m-0 text-[11px] font-semibold uppercase tracking-wide ${domainTheme.accentMuted}`}>
                  Your score
                </p>
                <p
                  className={`m-0 mt-1 bg-gradient-to-r bg-clip-text text-3xl font-bold tabular-nums text-transparent ${domainTheme.buttonGradient}`}
                >
                  {scoreLabel}
                </p>
                {history && history.attemptCount > 0 ? (
                  <p className={`m-0 mt-1 text-[11px] font-semibold ${domainTheme.accentMuted}`}>
                    Attempt {history.attemptCount}
                    {history.highestScoreDisplay ? ` · Best ${history.highestScoreDisplay}` : ''}
                  </p>
                ) : null}
              </div>
            </div>

            <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:justify-end">
              {history?.canRetake === false ? null : (
                <Button onClick={handleRestartQuiz} variant="outline" className="w-full sm:w-auto">
                  <RotateCcw className="mr-2 h-4 w-4" />
                  Retake Assessment
                </Button>
              )}
              <Button
                onClick={onComplete}
                variant="primary"
                className={`w-full bg-gradient-to-r text-white sm:w-auto ${domainTheme.buttonGradient}`}
              >
                Continue Learning
              </Button>
            </div>
          </DomainPanel>

          <DomainPanel className="domain-panel-fg mb-5 p-4 sm:p-5">
            <AssessmentAttemptHistory
              history={history}
              loading={historyLoading}
              error={historyError}
            />
          </DomainPanel>

          <div className="mb-4">
            <h2 className={`m-0 text-lg font-bold ${domainTheme.headerText}`}>Your answers</h2>
            <p className={`m-0 mt-1 text-sm ${domainTheme.headerSubtext}`}>
              {quizQuestions.length} questions · review your selections below
            </p>
          </div>

          <div className="space-y-3 pb-8">
            {answerReviews.map((row) => {
              const selectedLabel = optionText(row.question, row.selectedIndex);
              const isCorrect = row.isCorrect === true;
              const isIncorrect = row.isCorrect === false;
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
                  key={row.question.id}
                  className={`rounded-2xl border border-l-4 ${borderAccent} ${domainTheme.panelBorder} ${domainTheme.panelBg} px-4 py-4 sm:px-5`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="mb-2 flex items-start gap-2.5">
                        <span
                          className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold text-white bg-gradient-to-r ${domainTheme.buttonGradient}`}
                        >
                          {row.index + 1}
                        </span>
                        <p className={`m-0 text-sm font-bold leading-snug sm:text-[15px] ${domainTheme.headerText}`}>
                          {row.question.question}
                        </p>
                      </div>
                      <p className={`m-0 pl-9 text-sm ${domainTheme.headerSubtext}`}>
                        Your answer:{' '}
                        <span className={`font-semibold ${domainTheme.headerText}`}>
                          {row.selectedLetter
                            ? `${row.selectedLetter}. ${selectedLabel}`
                            : selectedLabel}
                        </span>
                      </p>
                    </div>
                    {flag && (
                      <span
                        className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide ${flag.className}`}
                      >
                        <flag.Icon className="h-3.5 w-3.5" />
                        {flag.label}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </main>
      </DomainThemedShell>
    );
  }

  return (
    <DomainThemedShell sceneVariant="detail" compactFooter>
      <FullScreenLoader open={submitting} message="Submitting assessment…" />
      <LmsAppHeader
        breadcrumbs={buildLmsCrumbs(
          lmsHomeCrumb(),
          lmsChapterCrumb(getChapterRouteId(chapter), chapter.title),
          { label: 'Quiz', href: lmsRoutes.quiz(getChapterRouteId(chapter)) },
        )}
      />

      <main className="mx-auto max-w-4xl px-4 py-3 sm:px-6 lg:px-8">
        <div
          className={`mb-3 transform transition-all duration-500 ${animateQuestion ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'}`}
        >
          <DomainPanel glow className="domain-panel-fg relative overflow-hidden p-4 sm:p-5">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h1 className={`mb-0.5 flex items-center text-lg font-bold sm:text-xl ${domainTheme.headerText}`}>
                  <Brain className="mr-2 h-5 w-5 shrink-0 sm:h-6 sm:w-6" />
                  <span className="truncate">{assessment.title || 'Assessment Challenge'}</span>
                </h1>
                <p className={`text-xs sm:text-sm ${domainTheme.headerSubtext}`}>
                  Chapter {chapter.id} · {chapter.title}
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
                  Question {currentQuestion + 1} of {quizQuestions.length}
                </span>
              </div>
              <div className="domain-progress-track h-2 w-full overflow-hidden rounded-full">
                <div
                  className={`h-full rounded-full bg-gradient-to-r transition-all duration-500 ${domainTheme.buttonGradient}`}
                  style={{ width: `${calculateProgress()}%` }}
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
                  {currentQuestion + 1}
                </div>
                <span className={`text-sm font-medium ${domainTheme.headerSubtext}`}>
                  Question {currentQuestion + 1} of {quizQuestions.length}
                </span>
              </div>

              <h2 className={`mb-3 text-lg font-bold leading-snug sm:text-xl ${domainTheme.headerText}`}>
                {currentQuestionData.question}
              </h2>

              <div className="space-y-2">
                {currentQuestionData.options.map((option, index) => {
                  const isSelected = selectedAnswer === index;
                  const optionKey = String.fromCharCode(65 + index);

                  return (
                    <button
                      key={`${currentQuestionData.id}-${index}`}
                      type="button"
                      onClick={() => setSelectedAnswer(index)}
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
                          {optionKey}
                        </div>
                        <span className={`text-sm font-medium sm:text-base ${domainTheme.headerText}`}>{option}</span>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="mt-4 flex items-center justify-end">
                <Button
                  onClick={handleNextQuestion}
                  disabled={selectedAnswer === null || submitting}
                  variant="primary"
                  className={`bg-gradient-to-r ${domainTheme.buttonGradient} px-5 py-2 text-sm text-white`}
                >
                  {currentQuestion < quizQuestions.length - 1 ? 'Next' : 'Finish Assessment'}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </DomainThemedShell>
  );
};
