'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { showApiErrorToast } from '@edinnoverse/ui';
import type { DiyPreAssemblyQuizConfig } from '@/features/diy/shared/pre-assembly-quiz/types';
import {
  fetchLmsQuizByProjectId,
  isLmsProjectUuid,
  type DiyQuizIntroShell,
} from '@/lib/lms-quiz-api';
import { tokenManager } from '@/lib/auth';

function localQuizConfig(
  fallback?: DiyPreAssemblyQuizConfig | DiyQuizIntroShell | null,
): DiyPreAssemblyQuizConfig | null {
  if (!fallback || !('questions' in fallback) || !fallback.questions?.length) return null;
  return fallback;
}

function toIntroShell(
  fallback?: DiyPreAssemblyQuizConfig | DiyQuizIntroShell | null,
): DiyQuizIntroShell | undefined {
  if (!fallback) return undefined;
  return {
    title: fallback.title,
    greetingLine: fallback.greetingLine,
    greetingSubline: fallback.greetingSubline,
    missionLine: fallback.missionLine,
    introLine: fallback.introLine,
    startCta: fallback.startCta,
    completeCta: fallback.completeCta,
    completeMessage: fallback.completeMessage,
    readyMessage: fallback.readyMessage,
  };
}

/**
 * Loads project quiz questions from GET /lms/quizzes/by-lms-project?lms_project_id=…
 * Static quiz.ts files supply intro/CTA copy only — never questions.
 */
export function useLmsProjectQuiz(
  lmsProjectId: string | null | undefined,
  introFallback?: DiyPreAssemblyQuizConfig | DiyQuizIntroShell | null,
) {
  const [apiConfig, setApiConfig] = useState<DiyPreAssemblyQuizConfig | null>(() =>
    isLmsProjectUuid(lmsProjectId) ? null : localQuizConfig(introFallback),
  );
  const [chapterId, setChapterId] = useState<string | null>(null);
  const [loading, setLoading] = useState(() => isLmsProjectUuid(lmsProjectId));
  const [error, setError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  const introKey = introFallback
    ? [
        introFallback.title,
        introFallback.missionLine,
        introFallback.introLine,
        introFallback.startCta,
        introFallback.completeCta,
        introFallback.completeMessage ?? '',
      ].join('|')
    : '';

  const localQuestionKey =
    introFallback && 'questions' in introFallback
      ? (introFallback.questions?.map((question) => question.id).join(',') ?? '')
      : '';

  const localQuiz = useMemo(
    () => localQuizConfig(introFallback),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- keyed by intro and question ids
    [introKey, localQuestionKey],
  );

  const intro = useMemo(
    () => toIntroShell(introFallback),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- keyed by intro content
    [introKey],
  );

  const refetch = useCallback(() => {
    setReloadToken((value) => value + 1);
  }, []);

  useEffect(() => {
    if (!isLmsProjectUuid(lmsProjectId)) {
      setApiConfig(localQuiz);
      setChapterId(null);
      setLoading(false);
      setError(null);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);
    // Keep previous questions visible while retrying; clear only on first load.
    if (reloadToken === 0) {
      setApiConfig(null);
      setChapterId(null);
    }

    void (async () => {
      try {
        const quiz = await fetchLmsQuizByProjectId(lmsProjectId, {
          accessToken: tokenManager.getTokens().access_token ?? undefined,
          intro,
        });
        if (!cancelled) {
          setApiConfig(quiz.config);
          setChapterId(quiz.chapterId);
        }
      } catch (err) {
        if (cancelled) return;
        if (localQuiz) {
          setApiConfig(localQuiz);
          setChapterId(null);
          setError(null);
        } else {
          setApiConfig(null);
          setChapterId(null);
          setError(err instanceof Error ? err.message : 'Failed to load project quiz.');
          showApiErrorToast(err, 'API Error', 'Failed to load project quiz.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [lmsProjectId, intro, localQuiz, reloadToken]);

  const introConfig = useMemo((): DiyPreAssemblyQuizConfig | null => {
    if (apiConfig) return apiConfig;
    if (!intro) return null;
    return { ...intro, questions: [] };
  }, [apiConfig, intro]);

  return {
    config: apiConfig,
    introConfig,
    chapterId,
    loading,
    error,
    fromApi: Boolean(apiConfig),
    refetch,
  };
}
