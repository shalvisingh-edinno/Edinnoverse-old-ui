'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { BookOpen, ChevronRight, Play, RotateCcw } from 'lucide-react';
import type { DiyPreAssemblyQuizConfig, DiyQuizQuestion } from './types';

const PASS_MESSAGE =
  "Great job! All your answers are correct. Project Assembly is now unlocked. Let's start building your project.";

const FAIL_MESSAGE =
  'Oops! A few answers are not correct yet. To enter Project Assembly, you need to answer all quiz questions correctly. Please reattempt the quiz, or revisit the video or e-book to understand the project better.';

interface DiyPreAssemblyQuizProps {
  config: DiyPreAssemblyQuizConfig;
  accent: string;
  mascotUrl: string;
  onComplete: () => void;
  /** Fired once when every answer is correct and the results screen is shown. */
  onPassed?: (answers: Record<string, string>) => void;
  /** Re-fetch quiz from API and restart. */
  onRetry?: () => void;
  onWatchVideo?: () => void;
  onReadEbook?: () => void;
  /** Temporary: leave the quiz and open the lab without a passing score. */
  onSkip?: () => void;
  initialAnswers?: Record<string, string>;
  initialShowSummary?: boolean;
}

function optionLabel(question: DiyQuizQuestion, optionId: string | undefined): string {
  if (!optionId) return '—';
  return question.options.find((option) => option.id === optionId)?.label ?? optionId.toUpperCase();
}

function QuizResultsSummary({
  config,
  accent,
  mascotUrl,
  answers,
  score,
  total,
  onComplete,
  onRetry,
  onWatchVideo,
  onReadEbook,
  onSkip,
}: {
  config: DiyPreAssemblyQuizConfig;
  accent: string;
  mascotUrl: string;
  answers: Record<string, string>;
  score: number;
  total: number;
  onComplete: () => void;
  onRetry?: () => void;
  onWatchVideo?: () => void;
  onReadEbook?: () => void;
  onSkip?: () => void;
}) {
  const questions = config.questions ?? [];
  const perfectScore = total > 0 && score === total;

  return (
    <div className="diy-quiz-shell diy-quiz-surface relative flex h-full min-h-0 flex-1 flex-col overflow-auto p-4 sm:p-6">
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-5">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="diy-quiz-complete-card relative overflow-hidden rounded-3xl px-5 py-6 text-center sm:px-8 sm:py-8"
        >
          <div className="relative mx-auto mb-3 flex h-28 w-28 items-end justify-center sm:h-32 sm:w-32">
            <img
              src={mascotUrl}
              alt=""
              className="relative z-10 h-24 w-24 object-contain sm:h-28 sm:w-28"
            />
          </div>

          <p
            className="m-0 text-base font-semibold leading-relaxed sm:text-lg"
            style={{ color: 'var(--color-text-primary)' }}
          >
            {perfectScore ? PASS_MESSAGE : FAIL_MESSAGE}
          </p>
          <p className="m-0 mt-3 text-sm" style={{ color: 'var(--color-text-secondary)' }}>
            You scored{' '}
            <strong style={{ color: 'var(--color-text-primary)' }}>
              {score}/{total}
            </strong>
          </p>

          <div className="diy-quiz-progress-track mx-auto mt-4 h-2 max-w-xs overflow-hidden rounded-full">
            <div
              className="diy-quiz-progress-fill h-full rounded-full transition-all duration-500"
              style={{ width: `${total > 0 ? (score / total) * 100 : 0}%` }}
            />
          </div>
        </motion.div>

        <div className="space-y-3">
          <p
            className="m-0 px-1 text-xs font-bold uppercase tracking-[0.16em]"
            style={{ color: 'var(--color-text-secondary)' }}
          >
            Your answers
          </p>

          {questions.map((question, index) => {
            const selectedId = answers[question.id];
            const selectedLabel = optionLabel(question, selectedId);

            return (
              <motion.div
                key={question.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                className="diy-quiz-question-card rounded-2xl px-4 py-4 sm:px-5"
              >
                <p className="m-0 text-sm font-bold sm:text-[15px]" style={{ color: 'var(--color-text-primary)' }}>
                  {index + 1}. {question.question}
                </p>
                <p className="m-0 mt-2 text-sm" style={{ color: 'var(--color-text-secondary)' }}>
                  Your answer:{' '}
                  <strong style={{ color: 'var(--color-text-primary)' }}>
                    {selectedId ? `${selectedId.toUpperCase()}. ${selectedLabel}` : 'Not answered'}
                  </strong>
                </p>
              </motion.div>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pb-4 pt-2">
          {perfectScore ? (
            <button
              type="button"
              onClick={onComplete}
              className="diy-domain-btn-primary inline-flex items-center gap-2 px-8 py-3.5 text-sm font-bold sm:text-base"
            >
              {config.completeCta || 'Start Building!'}
              <ChevronRight className="h-4 w-4" />
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={onRetry}
                className="diy-domain-btn-primary inline-flex items-center gap-2 px-5 py-3 text-sm font-bold sm:text-base"
                style={{
                  background: `linear-gradient(135deg, ${accent}, color-mix(in srgb, ${accent} 70%, #000))`,
                }}
              >
                <RotateCcw className="h-4 w-4" />
                Reattempt Quiz
              </button>
              {onWatchVideo ? (
                <button
                  type="button"
                  onClick={onWatchVideo}
                  className="diy-domain-btn-secondary inline-flex items-center gap-2 px-5 py-3 text-sm font-bold sm:text-base"
                >
                  <Play className="h-4 w-4" />
                  Watch Video
                </button>
              ) : null}
              {onReadEbook ? (
                <button
                  type="button"
                  onClick={onReadEbook}
                  className="diy-domain-btn-secondary inline-flex items-center gap-2 px-5 py-3 text-sm font-bold sm:text-base"
                >
                  <BookOpen className="h-4 w-4" />
                  Read E-book
                </button>
              ) : null}
            </>
          )}
          {onSkip ? (
            <button
              type="button"
              onClick={onSkip}
              className="diy-domain-btn-secondary inline-flex items-center gap-2 px-5 py-3 text-sm font-bold sm:text-base"
            >
              Skip quiz
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export function DiyPreAssemblyQuiz({
  config,
  accent,
  mascotUrl,
  onComplete,
  onPassed,
  onRetry,
  onWatchVideo,
  onReadEbook,
  onSkip,
  initialAnswers,
  initialShowSummary = false,
}: DiyPreAssemblyQuizProps) {
  const questions = config.questions ?? [];
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>(initialAnswers ?? {});
  const [showSummary, setShowSummary] = useState(initialShowSummary);
  const passedNotifiedRef = useRef(false);
  const restoreFallbackRef = useRef(false);

  const currentQuestion = questions[currentIndex];
  const total = questions.length;
  const answeredCount = Object.keys(answers).length;

  const score = useMemo(() => {
    return questions.reduce((count, question) => {
      return answers[question.id] === question.correctOptionId ? count + 1 : count;
    }, 0);
  }, [answers, questions]);

  useEffect(() => {
    if (!showSummary || passedNotifiedRef.current) return;
    if (total > 0 && score === total) {
      passedNotifiedRef.current = true;
      onPassed?.(answers);
    }
  }, [answers, onPassed, score, showSummary, total]);

  // Restored answers that no longer match the quiz should open Circuit Assembly.
  useEffect(() => {
    if (!initialShowSummary || restoreFallbackRef.current) return;
    if (total === 0 || score === total) return;
    restoreFallbackRef.current = true;
    onComplete();
  }, [initialShowSummary, onComplete, score, total]);

  if (!currentQuestion || total === 0) {
    return (
      <div className="diy-quiz-shell diy-quiz-surface flex h-full min-h-0 flex-1 flex-col items-center justify-center p-6 text-center">
        <p className="m-0 text-sm font-semibold" style={{ color: 'var(--color-text-primary)' }}>
          Quiz questions are not available yet.
        </p>
      </div>
    );
  }

  const currentSelection = answers[currentQuestion.id];
  const hasAnsweredCurrent = Boolean(currentSelection);

  function selectOption(optionId: string) {
    // Allow changing the selection before moving on — no correct/wrong reveal yet.
    setAnswers((prev) => ({ ...prev, [currentQuestion.id]: optionId }));
  }

  function goNext() {
    if (!hasAnsweredCurrent) return;
    if (currentIndex < total - 1) {
      setCurrentIndex((index) => index + 1);
      return;
    }
    setShowSummary(true);
  }

  function handleRetry() {
    setCurrentIndex(0);
    setAnswers({});
    setShowSummary(false);
    onRetry?.();
  }

  if (showSummary) {
    return (
      <QuizResultsSummary
        config={config}
        accent={accent}
        mascotUrl={mascotUrl}
        answers={answers}
        score={score}
        total={total}
        onComplete={onComplete}
        onRetry={handleRetry}
        onWatchVideo={onWatchVideo}
        onReadEbook={onReadEbook}
        onSkip={onSkip}
      />
    );
  }

  return (
    <div className="diy-quiz-shell diy-quiz-surface flex h-full min-h-0 flex-1 flex-col overflow-hidden">
      <div className="diy-quiz-header shrink-0 px-4 py-2.5 sm:px-5">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-2">
          <div>
            <p
              className="m-0 text-[11px] font-bold uppercase tracking-[0.18em]"
              style={{ color: 'var(--color-primary)' }}
            >
              {config.title}
            </p>
            <p className="m-0 mt-0.5 text-xs" style={{ color: 'var(--color-text-secondary)' }}>
              Question {currentIndex + 1} of {total}
            </p>
          </div>
          <span className="diy-quiz-badge rounded-full px-2.5 py-0.5 text-[11px] font-bold">
            {answeredCount}/{total} answered
          </span>
        </div>
        <div className="diy-quiz-progress-track mx-auto mt-2 h-1.5 max-w-2xl overflow-hidden rounded-full">
          <div
            className="diy-quiz-progress-fill h-full rounded-full transition-all duration-500"
            style={{
              width: `${((currentIndex + (hasAnsweredCurrent ? 1 : 0)) / total) * 100}%`,
            }}
          />
        </div>
      </div>

      <div className="flex min-h-0 w-full flex-1 flex-col overflow-hidden p-3 sm:p-4">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentQuestion.id}
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -24 }}
            transition={{ duration: 0.3 }}
            className="mx-auto flex h-full min-h-0 w-full max-w-3xl flex-1 flex-col"
          >
            <div className="diy-quiz-question-card flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl p-4 sm:p-5">
              <h2
                className="m-0 shrink-0 text-sm font-bold leading-snug sm:text-base"
                style={{ color: 'var(--color-text-primary)' }}
              >
                {currentIndex + 1}. {currentQuestion.question}
              </h2>

              <div className="mt-3 flex min-h-0 flex-1 flex-col justify-evenly gap-2">
                {currentQuestion.options.map((option) => {
                  const selected = currentSelection === option.id;

                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => selectOption(option.id)}
                      className={`diy-quiz-option flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left transition-all ${
                        selected ? 'ring-2 ring-[var(--color-primary)]' : ''
                      }`}
                    >
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[11px] font-bold uppercase ${
                          selected ? 'text-white' : 'diy-quiz-option-key'
                        }`}
                        style={
                          selected
                            ? {
                                background: `linear-gradient(135deg, ${accent}, color-mix(in srgb, ${accent} 65%, #14532d))`,
                              }
                            : undefined
                        }
                      >
                        {option.id}
                      </span>
                      <span
                        className="flex-1 text-xs font-medium sm:text-sm"
                        style={{ color: 'var(--color-text-primary)' }}
                      >
                        {option.label}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-3 flex shrink-0 flex-wrap items-center justify-end gap-2">
                {onSkip ? (
                  <button type="button" onClick={onSkip} className="diy-domain-btn-secondary px-4 py-2 text-xs font-bold">
                    Skip quiz
                  </button>
                ) : null}
                <button
                  type="button"
                  disabled={!hasAnsweredCurrent}
                  onClick={goNext}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold shadow-md transition disabled:cursor-not-allowed disabled:opacity-40 ${
                    hasAnsweredCurrent ? 'diy-domain-btn-primary' : 'diy-domain-btn-secondary'
                  }`}
                >
                  {currentIndex < total - 1 ? 'Next' : 'See Results'}
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
