'use client';

import { useDomainTheme } from '@/context/DomainThemeContext';
import {
  formatMasterAttemptWhen,
  type MasterAssessmentAttemptsHistory,
} from '@/lib/lms-master-assessment-api';
import { CheckCircle, XCircle } from '../icons';

interface MasterAssessmentAttemptsListProps {
  history: MasterAssessmentAttemptsHistory | null;
  loading?: boolean;
  compact?: boolean;
  className?: string;
}

export function MasterAssessmentAttemptsList({
  history,
  loading = false,
  compact = false,
  className = '',
}: MasterAssessmentAttemptsListProps) {
  const { theme: domainTheme } = useDomainTheme();

  if (loading) {
    return (
      <p className={`mt-3 text-xs ${domainTheme.headerSubtext} ${className}`}>Loading attempts…</p>
    );
  }

  if (!history || history.attempts.length === 0) {
    return (
      <p className={`mt-3 text-xs ${domainTheme.headerSubtext} ${className}`}>
        No attempts yet.
      </p>
    );
  }

  return (
    <div className={`mt-4 ${className}`}>
      <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
        <h3 className={`m-0 text-sm font-bold ${domainTheme.headerText}`}>Attempt history</h3>
        <p className={`m-0 text-xs ${domainTheme.headerSubtext}`}>
          {history.attemptCount} attempt{history.attemptCount === 1 ? '' : 's'}
          {history.highestScore != null ? ` · Best ${history.highestScore}` : ''}
          {history.latestScore != null ? ` · Latest ${history.latestScore}` : ''}
        </p>
      </div>

      <ul className={`m-0 list-none space-y-2 p-0 ${compact ? '' : ''}`}>
        {history.attempts.map((attempt) => {
          const when = formatMasterAttemptWhen(attempt.completedAt || attempt.attemptedAt);
          return (
            <li
              key={attempt.attemptId}
              className={`flex items-center justify-between gap-3 rounded-lg border px-3 py-2 ${domainTheme.accentBorder} ${domainTheme.accentSoft}`}
            >
              <div className="min-w-0">
                <p className={`m-0 text-sm font-semibold ${domainTheme.headerText}`}>
                  Attempt {attempt.attemptNumber}
                  {attempt.display ? (
                    <span className={`ml-2 font-bold tabular-nums ${domainTheme.accent}`}>
                      {attempt.display}
                    </span>
                  ) : null}
                </p>
                <p className={`m-0 mt-0.5 truncate text-[11px] ${domainTheme.headerSubtext}`}>
                  {attempt.percentage != null ? `${attempt.percentage}%` : ''}
                  {attempt.percentage != null && when ? ' · ' : ''}
                  {when}
                </p>
              </div>
              <span
                className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                  attempt.passed
                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                    : 'bg-rose-500/15 text-rose-700 dark:text-rose-400'
                }`}
              >
                {attempt.passed ? (
                  <CheckCircle className="h-3 w-3" />
                ) : (
                  <XCircle className="h-3 w-3" />
                )}
                {attempt.passed ? 'Passed' : 'Not passed'}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
