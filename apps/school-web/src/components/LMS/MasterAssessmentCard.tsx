'use client';

import { Target, Lock } from '../icons';
import { Button } from '../ui/Button';
import { useDomainTheme } from '@/context/DomainThemeContext';
import {
  formatMasterAssessmentScore,
  type MasterAssessmentAttemptsHistory,
  type MasterAssessmentPaper,
} from '@/lib/lms-master-assessment-api';
import { MasterAssessmentAttemptsList } from '@/components/LMS/MasterAssessmentAttemptsList';

interface MasterAssessmentCardProps {
  loading: boolean;
  locked: boolean;
  lockedMessage?: string | null;
  paper: MasterAssessmentPaper | null;
  attempts: MasterAssessmentAttemptsHistory | null;
  attemptsLoading?: boolean;
  animateIn: boolean;
  onStart?: () => void;
  onPrefetch?: () => void;
}

export function MasterAssessmentCard({
  loading,
  locked,
  lockedMessage,
  paper,
  attempts,
  attemptsLoading = false,
  animateIn,
  onStart,
  onPrefetch,
}: MasterAssessmentCardProps) {
  const { theme: domainTheme } = useDomainTheme();

  const title = paper?.title || 'Master Assessment';
  const description =
    locked
      ? lockedMessage || 'Complete all chapters to unlock the Master Assessment.'
      : paper?.description ||
        paper?.unlock?.message ||
        'Final assessment across all sections of your grade.';

  const canRetake = attempts?.canRetake ?? paper?.canRetake ?? true;
  const status = paper?.status || '';
  const completed = status.toLowerCase() === 'completed';

  const actionLabel = locked
    ? 'Locked'
    : paper?.actionLabel ||
      (completed
        ? canRetake
          ? 'Retake Master Assessment'
          : 'View Master Assessment'
        : 'Start Master Assessment');

  const canStart = !loading && !locked && Boolean(paper);

  const latestScore = attempts?.latestScore ?? paper?.latestScore ?? null;
  const highestScore = attempts?.highestScore ?? paper?.highestScore ?? null;

  return (
    <section
      className={`mb-8 transform transition-all duration-700 ${
        animateIn ? 'translate-y-0 opacity-100' : 'translate-y-8 opacity-0'
      }`}
    >
      <div
        className={`domain-panel-tokens domain-panel-fg relative z-10 overflow-hidden rounded-2xl border-2 ${domainTheme.panelBorder}`}
        style={{ background: 'var(--navbar-bg, #0d0518)' }}
      >
        <div className="p-4 sm:p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-3">
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${domainTheme.accentBorder} ${domainTheme.accentSoft}`}
              >
                {locked ? (
                  <Lock className={`h-5 w-5 ${domainTheme.accent}`} />
                ) : (
                  <Target className={`h-5 w-5 ${domainTheme.accent}`} />
                )}
              </div>
              <div className="min-w-0">
                <p className="domain-text-muted text-[10px] font-bold uppercase tracking-[0.18em]">
                  Grade milestone
                </p>
                <h2 className="domain-heading text-lg font-bold sm:text-xl">{title}</h2>
                <p className={`mt-0.5 text-sm ${domainTheme.headerSubtext}`}>{description}</p>
              </div>
            </div>

            <Button
              type="button"
              onClick={onStart}
              onMouseEnter={onPrefetch}
              onFocus={onPrefetch}
              disabled={!canStart}
              className={`w-full shrink-0 rounded-xl px-6 py-2.5 text-sm font-bold text-white shadow-lg transition-all duration-200 hover:scale-[1.02] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto ${domainTheme.buttonGradient} bg-gradient-to-r`}
            >
              {locked ? <Lock className="mr-2 h-4 w-4" /> : <Target className="mr-2 h-4 w-4" />}
              {loading ? 'Loading…' : actionLabel}
            </Button>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <StatCell
              label="Questions"
              value={loading ? '…' : locked ? '—' : String(paper?.questionCount ?? '—')}
            />
            <StatCell
              label="Attempts"
              value={
                loading || attemptsLoading
                  ? '…'
                  : locked
                    ? '—'
                    : String(attempts?.attemptCount ?? paper?.attemptCount ?? 0)
              }
            />
            <StatCell
              label="Latest score"
              value={
                loading
                  ? '…'
                  : locked
                    ? '—'
                    : formatMasterAssessmentScore(
                        latestScore,
                        paper?.totalMarks,
                        paper?.latestScoreDisplay,
                      )
              }
            />
            <StatCell
              label="Best score"
              value={
                loading
                  ? '…'
                  : locked
                    ? '—'
                    : formatMasterAssessmentScore(
                        highestScore,
                        paper?.totalMarks,
                        paper?.highestScoreDisplay,
                      )
              }
            />
          </div>

          {!loading && !locked && paper && paper.collections.length > 0 ? (
            <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {paper.collections.map((section) => (
                <div
                  key={section.code || section.sectionNumber}
                  className={`rounded-lg border px-3 py-2 ${domainTheme.accentBorder} ${domainTheme.accentSoft}`}
                >
                  <p className={`text-sm font-semibold ${domainTheme.headerText}`}>
                    {section.title}
                  </p>
                  <p className={`mt-0.5 text-xs ${domainTheme.headerSubtext}`}>
                    {section.questionCount} questions · {section.totalMarks} marks
                  </p>
                </div>
              ))}
            </div>
          ) : null}

          {!loading && !locked ? (
            <MasterAssessmentAttemptsList
              history={attempts}
              loading={attemptsLoading}
              compact
            />
          ) : null}

          {!loading && locked && paper?.unlock?.pendingChapterNumbers?.length ? (
            <p className={`mt-3 text-xs ${domainTheme.headerSubtext}`}>
              Pending chapters:{' '}
              {paper.unlock.pendingChapterNumbers.map((n) => `Ch ${n}`).join(', ')}
            </p>
          ) : null}
        </div>
      </div>
    </section>
  );
}

function StatCell({ label, value }: { label: string; value: string }) {
  const { theme: domainTheme } = useDomainTheme();
  return (
    <div className={`rounded-lg border px-3 py-2 ${domainTheme.accentBorder} ${domainTheme.accentSoft}`}>
      <p
        className={`text-[10px] font-semibold uppercase tracking-wide ${domainTheme.accentMuted}`}
      >
        {label}
      </p>
      <p className={`mt-0.5 truncate text-base font-bold ${domainTheme.headerText}`}>{value}</p>
    </div>
  );
}
