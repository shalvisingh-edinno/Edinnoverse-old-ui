'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { EdiQuestQuizScreen, ThemeProvider, showApiErrorToast } from '@edinnoverse/ui';
import { useAuth } from '@/hooks/useAuth';
import { 
  fetchEdiQuestQuestions, 
  retakeEdiQuest,
  saveEdiQuestProgress,
  fetchEdiQuestResult,
  normalizeEdiQuestAnswers,
  type EdiQuestAnswer,
  type EdiQuestQuestion 
} from '@/lib/edi-quest-api';

export default function EdiQuestQuizPage() {
  const router = useRouter();
  const { isAuthenticated, isLoading: isAuthLoading } = useAuth(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [session, setSession] = useState<{
    attemptId: string;
    questions: EdiQuestQuestion[];
    totalQuestions: number;
    answeredCount: number;
  } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [answers, setAnswers] = useState<Record<string, EdiQuestAnswer>>({});
  const answersRef = useRef(answers);
  answersRef.current = answers;
  const [isRetake, setIsRetake] = useState(false);

  // Fetch questions on mount. The retake flag is stored but NOT hit here —
  // the retake API is called at completion, right before save-progress.
  useEffect(() => {
    setIsRetake(new URLSearchParams(window.location.search).get('retake') === '1');

    const loadQuestions = async () => {
      try {
        setLoading(true);
        const data = await fetchEdiQuestQuestions();

        // Seed previously answered responses so resumed sessions save correctly.
        setAnswers(normalizeEdiQuestAnswers(data.answered_responses, data.questions));
        setSession({
          attemptId: data.attempt_id,
          questions: data.questions,
          totalQuestions: data.total_questions,
          answeredCount: data.answered_count,
        });
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to load questions. Please try again.';
        setError(message);
        showApiErrorToast(err, 'API Error', 'Failed to load questions. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    loadQuestions();
  }, []);

  // Handle saving progress when clicking Next - only save locally, no API call
  const handleSaveProgress = useCallback(async (
    responses: { question_id: string; liked: boolean; scenario_id: string }[]
  ): Promise<{ answered_count: number }> => {
    if (!session) throw new Error('No session');

    const next = { ...answersRef.current };
    responses.forEach((response) => {
      next[response.scenario_id] = {
        question_id: response.question_id,
        liked: response.liked,
      };
    });
    answersRef.current = next;
    setAnswers(next);

    const newAnsweredCount = Object.keys(next).length;
    setSession(prev => prev ? {
      ...prev,
      answeredCount: newAnsweredCount,
    } : null);

    return { answered_count: newAnsweredCount };
  }, [session]);

  // Handle quiz completion - for a retake, start a fresh attempt first, then
  // save final progress, fetch result, and navigate to the results page.
  const handleComplete = useCallback(async () => {
    if (!session) return;

    setIsSubmitting(true);
    try {
      // Step 1 (retake only): start a new attempt AFTER all questions are answered.
      let attemptId = session.attemptId;
      let questions = session.questions;
      if (isRetake) {
        const retakeData = await retakeEdiQuest();
        attemptId = retakeData.attempt_id;
        questions = retakeData.questions;
      }

      // Step 2: Build responses keyed by question id for the target attempt.
      const latest = answersRef.current;
      const responses = questions.map((question) => (
        latest[question.id] ?? { question_id: question.id, liked: false }
      ));

      // Step 3: Save final progress (marks the attempt complete).
      await saveEdiQuestProgress({ attempt_id: attemptId, responses });

      // Step 4: Fetch result and cache it for the results page.
      const resultData = await fetchEdiQuestResult();
      localStorage.setItem('edi_quest_result', JSON.stringify(resultData));

      // Step 5: Navigate to results page.
      router.push('/edi-quest/results');
    } catch (err) {
      showApiErrorToast(err, 'API Error', 'Failed to complete Edi-Quest. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  }, [session, router, isRetake]);

  // Handle exit
  const handleExit = useCallback(() => {
    // Save progress and go back
    router.push('/lms');
  }, [router]);

  // Auth loading or quiz loading state
  if (isAuthLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-sky-50 via-cyan-50 to-orange-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-blue-500 mx-auto mb-6"></div>
          <p className="text-xl font-semibold text-gray-700">
            {isAuthLoading ? 'Checking authentication...' : 'Loading your Edi-Quest...'}
          </p>
          {!isAuthLoading && <p className="text-gray-500 mt-2">Preparing your personalized assessment</p>}
        </div>
      </div>
    );
  }

  // Don't render if not authenticated (will redirect)
  if (!isAuthenticated) {
    return null;
  }

  // Error state
  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-sky-50 via-cyan-50 to-orange-50 p-4">
        <div className="bg-white rounded-2xl shadow-xl p-8 max-w-md w-full text-center">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </div>
          <h2 className="text-xl font-bold text-gray-800 mb-2">Oops!</h2>
          <p className="text-gray-600 mb-6">{error}</p>
          <div className="flex gap-3">
            <button
              onClick={() => window.location.reload()}
              className="flex-1 py-3 bg-blue-500 text-white rounded-xl font-semibold hover:bg-blue-600 transition-colors"
            >
              Try Again
            </button>
            <button
              onClick={() => router.push('/lms')}
              className="flex-1 py-3 bg-gray-100 text-gray-700 rounded-xl font-semibold hover:bg-gray-200 transition-colors"
            >
              Go to LMS
            </button>
          </div>
        </div>
      </div>
    );
  }

  // No session state
  if (!session) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-sky-50 via-cyan-50 to-orange-50">
        <div className="text-center">
          <p className="text-xl text-gray-700">No quiz session found.</p>
          <button
            onClick={() => router.push('/lms')}
            className="mt-4 px-6 py-3 bg-blue-500 text-white rounded-xl font-semibold hover:bg-blue-600 transition-colors"
          >
            Go to LMS
          </button>
        </div>
      </div>
    );
  }

  return (
    <ThemeProvider>
      <EdiQuestQuizScreen
        attemptId={session.attemptId}
        questions={session.questions}
        totalQuestions={session.totalQuestions}
        answeredCount={session.answeredCount}
        savedAnswers={answers}
        onSaveProgress={handleSaveProgress}
        onComplete={handleComplete}
        onExit={handleExit}
        isSubmitting={isSubmitting}
      />
    </ThemeProvider>
  );
}
