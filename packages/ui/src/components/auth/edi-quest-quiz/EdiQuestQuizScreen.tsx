'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Clock, Globe, Heart, Leaf, Settings, Star } from 'lucide-react';
import cloudsIcon from '../../../assets/login/Clouds.png';
import cloud2Icon from '../../../assets/login/Cloud2.png';
import { useToast } from '../../ui/toast';
import { getApiErrorMessage } from '../../../lib/api-error';

const STAGES = [
  { title: 'Your Mind', subtitle: 'How You Think', Icon: Globe },
  { title: 'Your Spark', subtitle: 'What You Enjoy', Icon: Heart },
  { title: 'Your Way', subtitle: 'How You Create', Icon: Settings },
  { title: 'Your Impact', subtitle: 'What You Care About', Icon: Leaf },
  { title: 'Your Future', subtitle: 'Where You Belong', Icon: Star },
] as const;

export interface EdiQuestOption {
  question_id: string;
  side: 'left' | 'right';
  emoji: string;
  text: string;
  category: string;
}

export interface EdiQuestQuestion {
  id: string;
  text: string;
  context?: string;
  category: string;
  icon_key: string;
  image_url?: string | null;
  session_index: number;
  options?: EdiQuestOption[];
}

export interface EdiQuestSavedAnswer {
  question_id: string;
  liked: boolean;
}

export interface EdiQuestQuizScreenProps {
  attemptId: string;
  questions: EdiQuestQuestion[];
  totalQuestions: number;
  answeredCount: number;
  savedAnswers?: Record<string, EdiQuestSavedAnswer>;
  onSaveProgress: (
    responses: { question_id: string; liked: boolean; scenario_id: string }[],
  ) => Promise<{ answered_count: number }>;
  onComplete: () => void;
  onExit: () => void;
  isSubmitting?: boolean;
}

function stageFor(sessionIndex: number, totalQuestions: number) {
  const perStage = Math.max(1, Math.ceil(totalQuestions / STAGES.length));
  const stage = Math.min(STAGES.length - 1, Math.floor(Math.max(sessionIndex - 1, 0) / perStage));
  const indexInStage = Math.max(sessionIndex - 1, 0) % perStage;
  return { stage, perStage, indexInStage };
}

export default function EdiQuestQuizScreen({
  questions,
  totalQuestions,
  answeredCount: initialAnsweredCount,
  savedAnswers,
  onSaveProgress,
  onComplete,
  onExit,
  isSubmitting = false,
}: EdiQuestQuizScreenProps) {
  const { showToast } = useToast();
  const [currentIndex, setCurrentIndex] = useState(() => {
    const next = questions.findIndex((question) => !savedAnswers?.[question.id]);
    if (next >= 0) return next;
    return Math.max(0, Math.min(initialAnsweredCount, questions.length - 1));
  });
  const [answers, setAnswers] = useState<Record<string, EdiQuestSavedAnswer>>(savedAnswers ?? {});
  const [isAnimating, setIsAnimating] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);

  const currentQuestion = questions[currentIndex];
  const prompt = currentQuestion?.context?.trim() || currentQuestion?.text || '';
  const choiceOptions = [...(currentQuestion?.options ?? [])].sort((a, b) =>
    a.side === b.side ? 0 : a.side === 'left' ? -1 : 1,
  );
  const isChoice = choiceOptions.length > 0;
  const selected = answers[currentQuestion?.id ?? ''];
  const { stage, perStage, indexInStage } = stageFor(
    currentQuestion?.session_index ?? currentIndex + 1,
    totalQuestions || questions.length,
  );
  const stageMeta = STAGES[stage];
  const heroImageUrl = currentQuestion?.image_url?.trim() || '';

  useEffect(() => {
    setImageFailed(false);
  }, [heroImageUrl, currentIndex]);

  const handleAnswer = useCallback(async (liked: boolean, questionId?: string) => {
    if (!currentQuestion || isSubmitting || isAnimating) return;
    const responseQuestionId = questionId || currentQuestion.id;
    setAnswers((prev) => ({
      ...prev,
      [currentQuestion.id]: { question_id: responseQuestionId, liked },
    }));
    setIsAnimating(true);

    try {
      await onSaveProgress([
        { question_id: responseQuestionId, liked, scenario_id: currentQuestion.id },
      ]);

      if (currentIndex >= questions.length - 1) {
        setTimeout(() => onComplete(), 480);
        return;
      }

      setTimeout(() => {
        setCurrentIndex((prev) => prev + 1);
        setIsAnimating(false);
      }, 280);
    } catch (error) {
      const message = getApiErrorMessage(error, 'Failed to save your answer. Please try again.');
      showToast({ type: 'error', title: 'API Error', message });
      setIsAnimating(false);
    }
  }, [currentIndex, currentQuestion, isAnimating, isSubmitting, onComplete, onSaveProgress, questions.length, showToast]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === '1' || event.key === 'ArrowLeft') {
        if (isChoice) {
          const left = choiceOptions.find((option) => option.side === 'left') ?? choiceOptions[0];
          if (left) void handleAnswer(true, left.question_id);
        } else {
          void handleAnswer(true);
        }
      }
      if (event.key === '2' || event.key === 'ArrowRight') {
        if (isChoice) {
          const right = choiceOptions.find((option) => option.side === 'right') ?? choiceOptions[1];
          if (right) void handleAnswer(true, right.question_id);
        } else {
          void handleAnswer(false);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [choiceOptions, handleAnswer, isChoice]);

  if (!currentQuestion) return null;

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-[#eef6ff] text-[#1d2433]">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -left-24 top-10 h-72 w-72 rounded-full bg-[#d7ebff] blur-2xl" />
        <div className="absolute -right-16 top-0 h-80 w-80 rounded-full bg-[#d9e8ff] blur-2xl" />
        <div className="absolute -bottom-24 left-1/4 h-64 w-[36rem] rounded-full bg-[#e7f3ff]" />
        <img src={cloudsIcon.src} alt="" className="absolute left-[8%] top-16 w-28 opacity-80 sm:w-36" />
        <img src={cloud2Icon.src} alt="" className="absolute right-[12%] top-24 w-24 opacity-70 sm:w-32" />
        <img src={cloudsIcon.src} alt="" className="absolute bottom-16 right-[6%] w-32 opacity-60" />
      </div>

      <header className="relative z-10 flex items-center justify-end px-6 py-4 sm:px-8">
        <button
          type="button"
          onClick={onExit}
          aria-label="Leave Edi-Quest"
          className="rounded-full p-2 text-[#8aa0b8] transition hover:bg-white/70 hover:text-[#5b46e5]"
        >
          <Clock className="h-5 w-5" />
        </button>
      </header>

      <main className="relative z-10 flex flex-1 flex-col px-4 pb-8 sm:px-8">
        <div className="text-center">
          <h1 className="bg-gradient-to-r from-[#6d5efc] to-[#8b7cff] bg-clip-text text-4xl font-extrabold tracking-wide text-transparent sm:text-5xl">
            EDI-QUEST
          </h1>
          <p className="mt-1 text-lg font-medium text-[#3c4a5e] sm:text-xl">Discover Yourself!</p>
        </div>

        <div className="relative mx-auto mt-6 w-full max-w-3xl">
          <div className="absolute left-[8%] right-[8%] top-5 h-px bg-[#d5e2f2]" />
          <div className="relative grid grid-cols-5">
            {STAGES.map((item, index) => {
              const active = index === stage;
              const Icon = item.Icon;
              return (
                <div key={item.title} className="flex flex-col items-center text-center">
                  <span
                    className={`flex h-10 w-10 items-center justify-center rounded-full border ${
                      active
                        ? 'border-[#6d5efc] bg-[#6d5efc] text-white shadow-[0_8px_18px_rgba(109,94,252,0.28)]'
                        : 'border-[#e4ecf5] bg-white text-[#b7c3d4]'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <p className={`mt-2 text-[12px] font-bold leading-tight sm:text-[13px] ${active ? 'text-[#5b46e5]' : 'text-[#8b97a8]'}`}>
                    {item.title}
                  </p>
                  <p className="text-[10px] leading-tight text-[#a0aec0] sm:text-[11px]">{item.subtitle}</p>
                  <div className="mt-1.5 flex h-2 gap-1">
                    {active
                      ? Array.from({ length: perStage }, (_, dot) => (
                          <span
                            key={dot}
                            className={`h-1.5 w-1.5 rounded-full ${dot <= indexInStage ? 'bg-[#6d5efc]' : 'bg-[#d5dce8]'}`}
                          />
                        ))
                      : null}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div
          key={currentQuestion.id}
          className="mx-auto mt-6 grid w-full max-w-6xl flex-1 items-center gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-10"
        >
          <div className="flex items-end justify-center">
            {heroImageUrl && !imageFailed ? (
              <img
                src={heroImageUrl}
                alt=""
                onError={() => setImageFailed(true)}
                className="max-h-[280px] w-full object-contain sm:max-h-[380px] lg:max-h-[460px]"
              />
            ) : (
              <div className="flex h-64 w-full max-w-md items-center justify-center rounded-[32px] bg-white/50 text-sm font-semibold text-[#8aa0b8]">
                Question {currentIndex + 1}
              </div>
            )}
          </div>

          <div className={`max-w-xl ${isAnimating ? 'opacity-70' : ''}`}>
            <h2 className="text-[22px] font-extrabold text-[#4c3fd4]">{stageMeta.title}</h2>
            <span className="mt-1 block h-1 w-14 rounded-full bg-gradient-to-r from-[#7c5cff] via-[#f5a524] to-[#fb7185]" />
            <p className="mt-6 text-[28px] font-extrabold leading-tight text-[#1b2433] sm:text-[34px]">
              {prompt}
            </p>
            <p className="mt-3 text-lg text-[#66758a]">
              {isChoice ? 'Which one feels like you?' : 'Does this feel like you?'}
            </p>

            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              {isChoice ? (
                choiceOptions.map((option) => {
                  const chosen = selected?.question_id === option.question_id;
                  const pink = option.side === 'right';
                  return (
                    <button
                      key={option.question_id}
                      type="button"
                      disabled={isSubmitting || isAnimating}
                      onClick={() => handleAnswer(true, option.question_id)}
                      className={`inline-flex min-h-[52px] items-center justify-center gap-2 rounded-full border border-[#bfdbfe] bg-[#eff6ff] px-5 py-2.5 text-left text-[15px] font-bold text-[#1d4ed8] shadow-sm transition hover:bg-[#dbeafe] disabled:opacity-60 ${
                        chosen ? 'ring-2 ring-offset-2 ring-[#2563eb]' : ''
                      }`}
                    >
                      <span className="text-lg leading-none">{option.emoji || (pink ? '🙁' : '😊')}</span>
                      <span>{option.text}</span>
                    </button>
                  );
                })
              ) : (
                <>
                  <button
                    type="button"
                    disabled={isSubmitting || isAnimating}
                    onClick={() => handleAnswer(true)}
                    className={`inline-flex min-h-[52px] items-center justify-center gap-2 rounded-full border border-[#b7ebc9] bg-[#eefbf3] px-6 text-[15px] font-bold text-[#159947] shadow-sm transition hover:bg-[#e3f8ea] disabled:opacity-60 ${
                      selected?.liked === true ? 'ring-2 ring-offset-2 ring-[#159947]' : ''
                    }`}
                  >
                    <span className="text-lg leading-none">😊</span>
                    Loved it
                  </button>
                  <button
                    type="button"
                    disabled={isSubmitting || isAnimating}
                    onClick={() => handleAnswer(false)}
                    className={`inline-flex min-h-[52px] items-center justify-center gap-2 rounded-full border border-[#f6c2cb] bg-[#fff1f3] px-6 text-[15px] font-bold text-[#e11d48] shadow-sm transition hover:bg-[#ffe4e8] disabled:opacity-60 ${
                      selected?.liked === false ? 'ring-2 ring-offset-2 ring-[#e11d48]' : ''
                    }`}
                  >
                    <span className="text-lg leading-none">🙁</span>
                    Not so much
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
