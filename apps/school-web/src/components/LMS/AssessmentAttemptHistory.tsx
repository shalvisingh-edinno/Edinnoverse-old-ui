'use client';

import React from 'react';
import { useDomainTheme } from '@/context/DomainThemeContext';
import type { ChapterAssessmentHistory } from '@/lib/lms-assessment-api';
import { Clock, Trophy } from '../icons';

function formatAttemptDate(iso: string | null): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

interface AssessmentAttemptHistoryProps {
  history: ChapterAssessmentHistory | null;
  loading: boolean;
  error: string | null;
  className?: string;
}

export function AssessmentAttemptHistory({
  history,
  loading,
  error,
  className = '',
}: AssessmentAttemptHistoryProps) {
  const { theme: domainTheme } = useDomainTheme();
  const attempts = history ? [...history.attempts].reverse() : [];
  const bestNumber =
    history?.highestScore == null
      ? null
      : attempts.find((attempt) => attempt.score === history.highestScore)?.attemptNumber ?? null;
  const latestNumber = history?.attempts[history.attempts.length - 1]?.attemptNumber ?? null;

  return (
    <div className={className}>
      <div className="mb-2 flex items-center justify-between gap-2">
        <h3 className={`m-0 text-sm font-bold ${domainTheme.headerText}`}>Attempt history</h3>
        {history && history.attemptCount > 0 ? (
          <span className={`text-xs font-semibold ${domainTheme.accentMuted}`}>
            {history.attemptCount} {history.attemptCount === 1 ? 'attempt' : 'attempts'}
          </span>
        ) : null}
      </div>

      {loading ? (
        <p className={`m-0 text-sm ${domainTheme.headerSubtext}`}>Loading attempts…</p>
      ) : error ? (
        <p className={`m-0 text-sm ${domainTheme.headerSubtext}`}>{error}</p>
      ) : attempts.length === 0 ? (
        <p className={`m-0 text-sm ${domainTheme.headerSubtext}`}>
          No attempts yet. Your scores will appear here after you finish the assessment.
        </p>
      ) : (
        <ul className="m-0 max-h-60 list-none space-y-1.5 overflow-y-auto p-0 pr-1">
          {attempts.map((attempt) => {
            const date = formatAttemptDate(attempt.attemptedAt);
            return (
              <li
                key={attempt.attemptId ?? attempt.attemptNumber}
                className={`flex items-center justify-between gap-3 rounded-lg border px-3 py-2 ${domainTheme.accentBorder} ${domainTheme.accentSoft}`}
              >
                <div className="min-w-0">
                  <p className={`m-0 flex flex-wrap items-center gap-1.5 text-sm font-semibold ${domainTheme.headerText}`}>
                    Attempt {attempt.attemptNumber}
                    {attempt.attemptNumber === latestNumber ? (
                      <span className="rounded-full bg-sky-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-sky-600 dark:text-sky-300">
                        Latest
                      </span>
                    ) : null}
                    {attempt.attemptNumber === bestNumber ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-600 dark:text-amber-300">
                        <Trophy className="h-3 w-3" />
                        Best
                      </span>
                    ) : null}
                  </p>
                  {date ? (
                    <p className={`m-0 mt-0.5 flex items-center gap-1 text-xs ${domainTheme.headerSubtext}`}>
                      <Clock className="h-3 w-3" />
                      {date}
                    </p>
                  ) : null}
                </div>
                <div className="shrink-0 text-right">
                  <p className={`m-0 text-base font-bold tabular-nums ${domainTheme.headerText}`}>
                    {attempt.display}
                  </p>
                  {attempt.percentage != null ? (
                    <p className={`m-0 text-xs tabular-nums ${domainTheme.accentMuted}`}>
                      {attempt.percentage}%
                    </p>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
