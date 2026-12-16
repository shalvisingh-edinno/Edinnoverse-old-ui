'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { DomainThemedShell } from '@/components/domain/DomainThemedShell';
import { DomainThemedButton } from '@/components/domain/DomainThemedButton';
import { LmsAppHeader } from '@/components/LMS/LmsAppHeader';
import { buildLmsCrumbs, lmsHomeCrumb } from '@/components/LMS/LmsBreadcrumbs';
import { ProfileEditPanel } from '@/components/LMS/ProfileEditPanel';
import { CertificateViewerModal } from '@/components/LMS/CertificateViewerModal';
import { CertificateInfoModal } from '@/components/LMS/CertificateInfoModal';
import { ThemedDialog } from '@/components/LMS/ThemedDialog';
import { XpAnalyticsDialog } from '@/components/LMS/XpAnalyticsDialog';
import { StudentLeaderboard } from '@/components/LMS/StudentLeaderboard';
import { lmsRoutes } from '@/lib/lms-routes';
import { isIndependentLearnerProfile, type UserProfile } from '@/lib/user-profile';
import { tokenManager } from '@/lib/auth';
import {
  downloadGradeCertificatePdf,
  fetchUserGradeCertificate,
  isCertificateEarned,
  isCertificateLocked,
  isCertificateUnlocked,
  type UserCertificateStatus,
  type UserGradeCertificate,
} from '@/lib/lms-certificates-api';
import {
  fetchProfileAnalyticsPage,
  fetchProfileAssessments,
  fetchProfileCalendar,
  type InfoContext,
  type ProfileAnalyticsPage,
  type ProfileAssessments,
  type ProfileCalendar,
} from '@/lib/lms-profile-analytics-api';
import { mapResumePathToLmsHref } from '@/lib/map-resume-path';
import { toast } from '@edinnoverse/ui';
import { ChevronLeft, ChevronRight, Info } from '../icons';

interface MySpaceScreenProps {
  onBack: () => void;
  userProfile?: UserProfile | null;
}

const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
/** Colours named by the API's calendar legend text ("Green days…", "Orange days…"). */
const LOGIN_DAY_COLOR = '#16A34A';
const STREAK_DAY_COLOR = '#F97316';
const LOADING_VALUE = '…';

/** Black or white, whichever reads better on a `#rrggbb` background. */
function readableTextOn(hex: string): string {
  const match = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!match) return '#FFFFFF';
  const value = parseInt(match[1], 16);
  const channel = (shift: number) => {
    const c = ((value >> shift) & 255) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  const luminance = 0.2126 * channel(16) + 0.7152 * channel(8) + 0.0722 * channel(0);
  return (luminance + 0.05) / 0.05 > 1.05 / (luminance + 0.05) ? '#111827' : '#FFFFFF';
}

const STREAK_TEXT_COLOR = readableTextOn(STREAK_DAY_COLOR);

type CalendarCell = { day: number; date: string; isLoginDay: boolean; inCurrentStreak: boolean; future: boolean };

function buildCalendarCells(calendar: ProfileCalendar): Array<CalendarCell | null> {
  const pad = (value: number) => String(value).padStart(2, '0');
  const daysInMonth = new Date(calendar.year, calendar.month, 0).getDate();
  const byDate = new Map(calendar.days.map((day) => [day.date, day]));
  const byDay = new Map(calendar.days.map((day) => [day.day, day]));
  return [
    ...Array.from({ length: Math.max(0, calendar.startWeekday) }, () => null),
    ...Array.from({ length: daysInMonth }, (_, index) => {
      const day = index + 1;
      const date = `${calendar.year}-${pad(calendar.month)}-${pad(day)}`;
      const info = byDate.get(date) ?? byDay.get(day);
      const future = Boolean(calendar.asOf) && date > calendar.asOf;
      // API rule: days after asOf are never login / streak.
      const inCurrentStreak = !future && Boolean(info?.inCurrentStreak);
      const isLoginDay = !future && (Boolean(info?.isLoginDay) || inCurrentStreak);
      return { day, date, isLoginDay, inCurrentStreak, future };
    }),
  ];
}

function shiftMonth(year: number, month: number, delta: number): { year: number; month: number } {
  const date = new Date(year, month - 1 + delta, 1);
  return { year: date.getFullYear(), month: date.getMonth() + 1 };
}

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback;
}

interface InfoTopic {
  title: string;
  text: string;
}

function InfoButton({ label, onClick, className = '' }: { label: string; onClick: () => void; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`domain-text-muted inline-flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border border-current font-serif text-xs italic leading-none opacity-80 transition-colors hover:text-[var(--color-accent)] hover:opacity-100 ${className}`}
      aria-label={label}
      title={label}
    >
      i
    </button>
  );
}

function MetricTile({
  label,
  value,
  primary,
  onInfo,
  onValueClick,
  valueLabel,
}: {
  label: string;
  value: string;
  primary: boolean;
  onInfo?: () => void;
  onValueClick?: () => void;
  valueLabel?: string;
}) {
  return (
    <div
      className="relative flex min-h-[4.5rem] min-w-0 flex-col justify-between rounded-lg border px-3 py-2"
      style={{
        borderColor: 'color-mix(in srgb, var(--color-border) 60%, transparent)',
        borderTop: primary ? '2px solid var(--color-accent)' : undefined,
        background: primary
          ? 'color-mix(in srgb, var(--color-accent) 7%, transparent)'
          : 'color-mix(in srgb, var(--color-accent) 3%, transparent)',
      }}
    >
      {onInfo ? (
        <InfoButton label={`How ${label.toLowerCase()} is calculated`} onClick={onInfo} className="absolute right-2 top-2" />
      ) : null}
      <p className="domain-text-muted pr-6 text-[11px] font-medium leading-4">{label}</p>
      {onValueClick ? (
        <button
          type="button"
          onClick={onValueClick}
          aria-label={valueLabel}
          title={valueLabel}
          className="domain-heading mt-1 self-start whitespace-nowrap text-left text-xl font-bold leading-tight underline decoration-[var(--color-border)] underline-offset-[5px] transition-colors hover:decoration-[var(--color-accent)]"
        >
          {value}
        </button>
      ) : (
        <p className="domain-heading mt-1 whitespace-nowrap text-xl font-bold leading-tight">{value}</p>
      )}
    </div>
  );
}

type AssessmentsState =
  | { status: 'idle' | 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; data: ProfileAssessments };

export const MySpaceScreen = ({ onBack, userProfile }: MySpaceScreenProps) => {
  const router = useRouter();
  const [page, setPage] = useState<ProfileAnalyticsPage | null>(null);
  const [pageLoading, setPageLoading] = useState(true);
  const [pageError, setPageError] = useState<string | null>(null);
  const [calendar, setCalendar] = useState<ProfileCalendar | null>(null);
  const [calendarLoading, setCalendarLoading] = useState(false);
  const calendarRequestRef = useRef(0);
  const [assessments, setAssessments] = useState<AssessmentsState>({ status: 'idle' });  const [showCertificate, setShowCertificate] = useState(false);
  const [showCertificateInfo, setShowCertificateInfo] = useState(false);
  const [gradeCertificate, setGradeCertificate] = useState<UserGradeCertificate | null>(null);
  const [certificateLoading, setCertificateLoading] = useState(false);
  const [certificatePdfUrl, setCertificatePdfUrl] = useState<string | null>(null);
  const [infoTopic, setInfoTopic] = useState<InfoTopic | null>(null);
  const [showXpAnalytics, setShowXpAnalytics] = useState(false);
  const [showAssessmentScores, setShowAssessmentScores] = useState(false);
  const closeInfo = useCallback(() => setInfoTopic(null), []);
  const openInfo = useCallback((title: string, text: string) => setInfoTopic({ title, text }), []);
  const openContext = useCallback((context?: InfoContext) => {
    if (context) setInfoTopic({ title: context.title, text: context.info });
  }, []);

  const userId = userProfile?.id?.trim() || tokenManager.getUser()?.sub?.trim() || '';

  const loadPage = useCallback(() => {
    let cancelled = false;
    setPageLoading(true);
    setPageError(null);
    void fetchProfileAnalyticsPage()
      .then((data) => {
        if (cancelled) return;
        setPage(data);
        setCalendar(data.calendar);
      })
      .catch((error) => {
        console.warn('[school-web] failed to load profile analytics:', error);
        if (!cancelled) setPageError(errorMessage(error, 'Could not load your analytics.'));
      })
      .finally(() => {
        if (!cancelled) setPageLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => loadPage(), [loadPage]);

  const changeCalendarMonth = (delta: number) => {
    if (!calendar) return;
    const target = shiftMonth(calendar.year, calendar.month, delta);
    const requestId = ++calendarRequestRef.current;
    setCalendarLoading(true);
    void fetchProfileCalendar(target)
      .then((next) => {
        if (requestId === calendarRequestRef.current) setCalendar(next);
      })
      .catch((error) => {
        if (requestId === calendarRequestRef.current) toast.error(errorMessage(error, 'Could not load that month.'));
      })
      .finally(() => {
        if (requestId === calendarRequestRef.current) setCalendarLoading(false);
      });
  };

  const openAssessmentScores = () => {
    setShowAssessmentScores(true);
    setAssessments({ status: 'loading' });
    void fetchProfileAssessments()
      .then((data) => setAssessments({ status: 'ready', data }))
      .catch((error) =>
        setAssessments({ status: 'error', message: errorMessage(error, 'Could not load your assessment scores.') }),
      );
  };

  useEffect(() => {
    return () => {
      if (certificatePdfUrl?.startsWith('blob:')) URL.revokeObjectURL(certificatePdfUrl);
    };
  }, [certificatePdfUrl]);

  const revokeCertificatePdfUrl = () => {
    setCertificatePdfUrl((prev) => {
      if (prev?.startsWith('blob:')) URL.revokeObjectURL(prev);
      return null;
    });
  };

  const handleMyCertificateClick = () => {
    if (!userId) {
      toast.error('Please sign in again to view your certificate.');
      return;
    }
    if (certificateLoading) {
      toast.info('Edibot is getting things ready...');
      return;
    }
    setCertificateLoading(true);
    void (async () => {
      try {
        const cert = await fetchUserGradeCertificate(userId);
        setGradeCertificate(cert);
        if (!cert || isCertificateLocked(cert.status)) {
          setShowCertificateInfo(true);
          toast.info('Certificate is locked. Complete all grade chapters to unlock it.');
          return;
        }
        if (isCertificateUnlocked(cert.status)) {
          setShowCertificateInfo(true);
          toast.info('Certificate unlocked. Complete the Master Assessment to earn it.');
          return;
        }
        if (!isCertificateEarned(cert.status)) {
          setShowCertificateInfo(true);
          return;
        }
        const pdfObjectUrl = await downloadGradeCertificatePdf(userId);
        revokeCertificatePdfUrl();
        setCertificatePdfUrl(pdfObjectUrl);
        setShowCertificate(true);
      } catch (error) {
        console.warn('[school-web] failed to open certificate:', error);
        toast.error(error instanceof Error ? error.message : 'Could not load certificate. Please try again.');
        setShowCertificateInfo(true);
      } finally {
        setCertificateLoading(false);
      }
    })();
  };

  const openCertificateInfo = () => {
    setShowCertificateInfo(true);
    if (gradeCertificate || !userId || certificateLoading) return;
    setCertificateLoading(true);
    void fetchUserGradeCertificate(userId)
      .then(setGradeCertificate)
      .catch((error) => console.warn('[school-web] failed to load grade certificate:', error))
      .finally(() => setCertificateLoading(false));
  };

  const openResumePath = (resumePath?: string | null) => {
    if (!resumePath) return;
    void mapResumePathToLmsHref(resumePath).then((href) => router.push(href));
  };

  const glance = page?.glance;
  const chapters = page?.chapters;
  const continueLearn = chapters?.continueLearn;
  const isIndependentLearner = page?.course.independentLearner ?? isIndependentLearnerProfile(userProfile);
  const calendarCells = useMemo(() => (calendar ? buildCalendarCells(calendar) : []), [calendar]);
  const canGoToNextMonth = Boolean(
    calendar?.asOf && `${calendar.year}-${String(calendar.month).padStart(2, '0')}` < calendar.asOf.slice(0, 7),
  );

  const certificateStatus = gradeCertificate?.status ?? (page?.certificate?.status as UserCertificateStatus | null | undefined);
  const certLocked = !certificateStatus || isCertificateLocked(certificateStatus);
  const certButtonLabel = certificateLoading
    ? 'My Certificate…'
    : certLocked
      ? 'My Certificate (Locked)'
      : isCertificateUnlocked(certificateStatus)
        ? 'My Certificate (Unlocked)'
        : 'My Certificate';

  const metricValue = (value: string) => (glance ? value : pageLoading ? LOADING_VALUE : '—');
  const metrics: Array<{
    label: string;
    value: string;
    context?: InfoContext;
    onValueClick?: () => void;
    valueLabel?: string;
  }> = [
    {
      label: glance?.context.courseCompletion.title || 'Course completion',
      value: metricValue(`${glance?.courseCompletionPct}%`),
      context: glance?.context.courseCompletion,
    },
    {
      label: glance?.context.totalXp.title || 'Total XP earned',
      value: metricValue(`${glance?.totalXp} XP`),
      context: glance?.context.totalXp,
      onValueClick: glance ? () => setShowXpAnalytics(true) : undefined,
      valueLabel: 'View XP analytics',
    },
    {
      label: glance?.context.averageAssessment.title || 'Average assessment score',
      value: metricValue(glance?.averageAssessmentPct == null ? '—' : `${glance.averageAssessmentPct}%`),
      context: glance?.context.averageAssessment,
      onValueClick: glance ? openAssessmentScores : undefined,
      valueLabel: 'View chapter assessment scores',
    },
    {
      label: glance?.context.learningTime.title || 'Total learning time',
      value: metricValue(glance?.learningTime.display ?? ''),
      context: glance?.context.learningTime,
    },
    {
      label: glance?.context.videosCompleted.title || 'Videos completed',
      value: metricValue(`${glance?.videosCompleted.completed} / ${glance?.videosCompleted.total}`),
      context: glance?.context.videosCompleted,
    },
    {
      label: glance?.context.ebooksOpened.title || 'E-books opened',
      value: metricValue(`${glance?.ebooksOpened.opened} / ${glance?.ebooksOpened.total}`),
      context: glance?.context.ebooksOpened,
    },
  ];

  const assessmentsData = assessments.status === 'ready' ? assessments.data : null;

  return (
    <DomainThemedShell sceneVariant="detail">
      <LmsAppHeader
        breadcrumbs={buildLmsCrumbs(lmsHomeCrumb(), { label: 'Profile & Analytics', href: lmsRoutes.mySpace() })}
      />

      <main className="relative z-10 mx-auto w-full max-w-[1440px] px-4 py-4 pb-12 sm:px-6 lg:px-8">
        {pageError ? (
          <div
            className="domain-panel-tokens mb-4 flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm"
            role="alert"
          >
            <span className="domain-panel-fg">{pageError}</span>
            <DomainThemedButton size="sm" variant="light" showArrow={false} trailingIcon="" onClick={() => loadPage()}>
              Try again
            </DomainThemedButton>
          </div>
        ) : null}

        <div className="grid gap-4 min-[1100px]:grid-cols-[220px_minmax(0,1fr)]">
          <ProfileEditPanel />

          <div className="grid min-w-0 gap-3 md:grid-cols-[minmax(0,1fr)_300px] min-[1100px]:grid-cols-[minmax(0,1fr)_330px]">
            <div className="flex min-w-0 flex-col gap-3">
              <div>
                <h2 className="domain-heading text-lg font-bold">Your learning at a glance</h2>
                {glance?.subtitle ? <p className="domain-text-muted text-xs">{glance.subtitle}</p> : null}
              </div>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-2 lg:grid-cols-3">
                {metrics.map((metric, index) => (
                  <MetricTile
                    key={index}
                    label={metric.label}
                    value={metric.value}
                    primary={index < 3}
                    onInfo={metric.context ? () => openContext(metric.context) : undefined}
                    onValueClick={metric.onValueClick}
                    valueLabel={metric.valueLabel}
                  />
                ))}
              </div>

              <section className="domain-panel-tokens px-4 py-3">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="domain-heading flex items-center gap-2 text-base font-bold">
                    {calendar?.context.title || 'Learning calendar'}
                    {calendar?.context ? (
                      <InfoButton
                        label="How learning streak is calculated"
                        onClick={() => openInfo(calendar.context.title, calendar.context.info)}
                      />
                    ) : null}
                  </h2>
                  {calendar ? (
                    <strong className="text-sm" style={{ color: STREAK_DAY_COLOR }}>
                      {calendar.streak.label}
                    </strong>
                  ) : null}
                </div>
                {calendar ? (
                  <>
                    <div className="domain-text-muted mt-0.5 flex items-center justify-between gap-3 text-[11px]">
                      <span className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => changeCalendarMonth(-1)}
                          disabled={calendarLoading}
                          className="rounded p-0.5 transition-colors hover:text-[var(--color-accent)] disabled:opacity-40"
                          aria-label="Previous month"
                        >
                          <ChevronLeft className="h-3.5 w-3.5" />
                        </button>
                        <span className="min-w-[6.5rem] text-center">{calendar.label}</span>
                        <button
                          type="button"
                          onClick={() => changeCalendarMonth(1)}
                          disabled={calendarLoading || !canGoToNextMonth}
                          className="rounded p-0.5 transition-colors hover:text-[var(--color-accent)] disabled:cursor-not-allowed disabled:opacity-40"
                          aria-label="Next month"
                        >
                          <ChevronRight className="h-3.5 w-3.5" />
                        </button>
                      </span>
                      <span>{calendar.streak.loginDaysLabel}</span>
                    </div>
                    <div
                      className={`mx-auto mt-2 grid max-w-[18rem] grid-cols-7 gap-1 text-center text-[11px] transition-opacity ${
                        calendarLoading ? 'opacity-50' : ''
                      }`}
                      aria-label={`${calendar.label} login streak calendar`}
                    >
                      {WEEKDAYS.map((day, index) => (
                        <span key={`${day}-${index}`} className="domain-text-muted font-semibold">
                          {day}
                        </span>
                      ))}
                      {calendarCells.map((cell, index) => {
                        if (!cell) return <span key={`blank-${index}`} />;
                        return (
                          <span
                            key={cell.date}
                            className={`flex h-5 items-center justify-center rounded font-semibold ${
                              cell.future ? 'opacity-35' : ''
                            } ${cell.inCurrentStreak ? 'font-extrabold' : cell.isLoginDay ? '' : 'domain-panel-fg'}`}
                            style={
                              cell.inCurrentStreak
                                ? { background: STREAK_DAY_COLOR, color: STREAK_TEXT_COLOR }
                                : cell.isLoginDay
                                  ? { background: LOGIN_DAY_COLOR, color: '#FFFFFF' }
                                  : undefined
                            }
                          >
                            {cell.day}
                          </span>
                        );
                      })}
                    </div>
                    <div className="domain-text-muted mt-2 flex justify-center gap-4 text-[10px]">
                      <span className="flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-sm" style={{ background: LOGIN_DAY_COLOR }} />
                        Login day
                      </span>
                      <span className="flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-sm" style={{ background: STREAK_DAY_COLOR }} />
                        Current login streak
                      </span>
                    </div>
                  </>
                ) : (
                  <p className="domain-text-muted mt-2 text-sm">
                    {pageLoading ? 'Loading your calendar…' : 'Calendar is unavailable right now.'}
                  </p>
                )}
              </section>

              <section className="domain-panel-tokens flex flex-1 flex-col px-4 py-3">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="domain-heading text-base font-bold">Chapter progress</h2>
                  {chapters ? (
                    <span className="domain-text-muted text-[11px]">
                      {chapters.completedCount} / {chapters.totalCount} complete
                    </span>
                  ) : null}
                </div>
                <div className="mt-2 flex flex-1 flex-col justify-around gap-2">
                  {!chapters || chapters.chapters.length === 0 ? (
                    <p className="domain-text-muted text-sm">
                      {pageLoading ? 'Loading chapters…' : 'Chapters will appear here once your course loads.'}
                    </p>
                  ) : (
                    chapters.chapters.map((chapter) => (
                      <div key={chapter.chapterId}>
                        <div className="flex items-center justify-between gap-3 text-xs">
                          <span className="domain-panel-fg truncate">
                            {chapter.chapterNumber}. {chapter.title}
                          </span>
                          <span className="domain-heading shrink-0 font-bold">{chapter.progressPct}%</span>
                        </div>
                        <div className="domain-progress-track mt-1 h-1.5 w-full">
                          <div
                            className="domain-progress-fill h-full"
                            style={{ width: `${Math.min(100, Math.max(0, chapter.progressPct))}%` }}
                          />
                        </div>
                      </div>
                    ))
                  )}
                </div>
                <div className="mt-3">
                  <DomainThemedButton
                    size="sm"
                    variant="light"
                    trailingIcon=""
                    onClick={() => (continueLearn?.resumePath ? openResumePath(continueLearn.resumePath) : onBack())}
                  >
                    Continue learning
                  </DomainThemedButton>
                </div>
              </section>
            </div>

            {/* Phones: only the leaderboard moves above the metrics; achievements stay below. */}
            <div className="contents md:flex md:min-w-0 md:flex-col md:gap-3">
              <div className="order-first min-w-0 md:order-none">
                <StudentLeaderboard
                  initial={page?.leaderboard ?? null}
                  loading={pageLoading}
                  independentLearner={isIndependentLearner}
                  streakLabel={calendar?.streak.label}
                  loginDaysLabel={calendar?.streak.loginDaysLabel}
                  onInfo={openInfo}
                />
              </div>

              <section className="domain-panel-tokens p-4 md:flex-1">
                <h2 className="domain-heading text-base font-bold">Achievements</h2>
                <div className="relative mt-3">
                  <DomainThemedButton
                    fullWidth
                    size="sm"
                    icon={certLocked ? '🔒' : '🏅'}
                    trailingIcon=""
                    showArrow={false}
                    className="!pr-12"
                    onClick={handleMyCertificateClick}
                  >
                    {certButtonLabel}
                  </DomainThemedButton>
                  <button
                    type="button"
                    onClick={openCertificateInfo}
                    className="absolute right-3 top-1/2 z-10 -translate-y-1/2 rounded-full border border-white/30 bg-black/25 p-1.5 text-white transition-colors hover:bg-black/40"
                    title="Certificate info"
                    aria-label="Certificate info"
                  >
                    <Info className="h-3.5 w-3.5" />
                  </button>
                </div>
              </section>
            </div>
          </div>
        </div>
      </main>

      <CertificateViewerModal
        open={showCertificate}
        onClose={() => {
          setShowCertificate(false);
          revokeCertificatePdfUrl();
        }}
        pdfUrl={certificatePdfUrl || gradeCertificate?.certificate.pdfUrl || null}
        title={gradeCertificate?.certificate.certificateTitle || 'Certificate of Completion'}
      />
      <CertificateInfoModal
        open={showCertificateInfo}
        onClose={() => setShowCertificateInfo(false)}
        certificate={gradeCertificate}
        loading={certificateLoading}
      />
      <ThemedDialog
        open={Boolean(infoTopic)}
        onClose={closeInfo}
        title={infoTopic?.title ?? ''}
        footer={
          <DomainThemedButton size="sm" showArrow={false} trailingIcon="" onClick={closeInfo}>
            Got it
          </DomainThemedButton>
        }
      >
        <p className="domain-panel-fg text-sm leading-relaxed">{infoTopic?.text}</p>
      </ThemedDialog>
      <ThemedDialog
        open={showAssessmentScores}
        onClose={() => setShowAssessmentScores(false)}
        title={assessmentsData?.context.title || 'Chapter assessment scores'}
        description={
          assessmentsData ? (
            <>
              Average best assessment score{' '}
              <strong style={{ color: 'var(--color-accent)' }}>
                {assessmentsData.averagePct == null ? '—' : `${assessmentsData.averagePct}%`}
              </strong>{' '}
              · {assessmentsData.attemptedCount} of {assessmentsData.totalCount} attempted
            </>
          ) : assessments.status === 'error' ? (
            assessments.message
          ) : (
            'Loading your assessment scores…'
          )
        }
        footer={
          assessments.status === 'error' ? (
            <DomainThemedButton size="sm" showArrow={false} trailingIcon="" onClick={openAssessmentScores}>
              Try again
            </DomainThemedButton>
          ) : (
            <DomainThemedButton
              size="sm"
              showArrow={false}
              trailingIcon=""
              onClick={() => setShowAssessmentScores(false)}
            >
              Got it
            </DomainThemedButton>
          )
        }
      >
        {assessmentsData ? (
          <>
            <div className="divide-y divide-[color-mix(in_srgb,var(--color-border)_45%,transparent)]">
              {assessmentsData.chapters.length === 0 ? (
                <p className="domain-text-muted py-2 text-sm">No chapter assessments yet.</p>
              ) : (
                assessmentsData.chapters.map((row) => (
                  <div key={row.chapterId} className="flex items-center justify-between gap-3 py-2 text-sm">
                    <span className="domain-panel-fg min-w-0 truncate" title={row.title}>
                      Chapter {row.chapterNumber}
                      <span className="domain-text-muted"> · {row.title}</span>
                    </span>
                    <strong
                      className={
                        row.assessmentStatus === 'scored' ? 'domain-heading shrink-0' : 'domain-text-muted shrink-0'
                      }
                    >
                      {row.assessmentLabel}
                    </strong>
                  </div>
                ))
              )}
            </div>
            {assessmentsData.context.info ? (
              <p className="domain-text-muted mt-3 text-xs">{assessmentsData.context.info}</p>
            ) : null}
          </>
        ) : null}
      </ThemedDialog>
      <XpAnalyticsDialog open={showXpAnalytics} onClose={() => setShowXpAnalytics(false)} />
    </DomainThemedShell>
  );
};
