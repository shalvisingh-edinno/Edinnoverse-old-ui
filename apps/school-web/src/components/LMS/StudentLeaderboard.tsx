'use client';

import React, { useEffect, useRef, useState, type CSSProperties } from 'react';
import {
  fetchProfileLeaderboard,
  type ProfileLeaderboard,
} from '@/lib/lms-profile-analytics-api';

const PAGE_SIZE = 5;

type LeaderboardTab = 'mine' | 'students';

const accentText: CSSProperties = { color: 'var(--color-accent)' };
const rowBorder = 'border-[color-mix(in_srgb,var(--color-border)_45%,transparent)]';
const insetBox: CSSProperties = { borderColor: 'var(--color-border)', background: 'var(--input-bg)' };

function formatPct(value: number | null | undefined): string {
  return value == null ? '—' : `${value}%`;
}

/** Keep score display as the API returns it (e.g. 27.5), without FE re-rounding rules. */
function formatScore(value: number | null | undefined): string {
  if (value == null || Number.isNaN(value)) return '—';
  return String(value);
}

/** Bolds the percentages inside the API formula line without altering its text. */
function highlightPercents(line: string): React.ReactNode {
  return line.split(/(\d+(?:\.\d+)?%)/).map((part, index) =>
    index % 2 === 1 ? (
      <b key={index} style={accentText}>
        {part}
      </b>
    ) : (
      part
    ),
  );
}

function MyProfileCard({
  me,
  footer,
}: {
  me: NonNullable<ProfileLeaderboard['myProfile']>;
  footer?: string | null;
}) {
  return (
    <div
      className="rounded-xl border p-3 text-xs"
      style={{ borderColor: 'var(--color-accent)', background: 'color-mix(in srgb, var(--color-accent) 12%, transparent)' }}
      aria-live="polite"
    >
      <div className="domain-panel-fg flex items-center justify-between gap-2">
        <span>Your position</span>
        <strong>{me.rankLabel}</strong>
      </div>
      <div className="domain-heading mt-1.5 flex items-center justify-between gap-2 font-bold">
        <span className="truncate">{me.nameYou}</span>
        <span className="shrink-0">{me.scoreDisplay}</span>
      </div>
      <div className="mt-2.5 grid grid-cols-3 gap-2 text-[10px]">
        {[
          ['Progress', formatPct(me.courseCompletionPct)],
          ['Assessment', formatPct(me.averageAssessmentPct)],
          ['XP progress', formatPct(me.xpProgressPct)],
        ].map(([label, value]) => (
          <div key={label}>
            <span className="domain-text-muted block">{label}</span>
            <b className="domain-heading block text-sm">{value}</b>
          </div>
        ))}
      </div>
      {me.scoreBreakdown?.formula ? (
        <p className="domain-text-muted mt-2 text-[10px]">{me.scoreBreakdown.formula}</p>
      ) : null}
      {!me.ranked && me.notRankedReason ? (
        <p className="domain-text-muted mt-1 text-[10px]">{me.notRankedReason}</p>
      ) : null}
      {me.footer || footer ? (
        <p className="domain-text-muted mt-1 text-[10px]">{me.footer || footer}</p>
      ) : null}
    </div>
  );
}

export function StudentLeaderboard({
  initial,
  loading,
  independentLearner,
  streakLabel,
  loginDaysLabel,
  onInfo,
}: {
  initial: ProfileLeaderboard | null;
  loading: boolean;
  independentLearner: boolean;
  /** Current login streak label from calendar API (e.g. "4-day streak"). */
  streakLabel?: string | null;
  /** Login-days summary from calendar API (e.g. "12 login days / last 30"). */
  loginDaysLabel?: string | null;
  onInfo: (title: string, text: string) => void;
}) {
  const defaultTab: LeaderboardTab = independentLearner ? 'students' : 'mine';
  const [tab, setTab] = useState<LeaderboardTab>(defaultTab);
  /** Optimistic paint from page payload until /leaderboard returns. */
  const [sectionData, setSectionData] = useState<ProfileLeaderboard | null>(
    initial?.scope?.mode === 'global' ? null : initial,
  );
  const [globalData, setGlobalData] = useState<ProfileLeaderboard | null>(null);
  const [page, setPage] = useState(1);
  const [fetching, setFetching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const requestRef = useRef(0);
  const loadedMineRef = useRef(false);
  const loadedGlobalRef = useRef(false);

  useEffect(() => {
    if (independentLearner) setTab('students');
  }, [independentLearner]);

  const data = tab === 'mine' ? sectionData : globalData;

  const load = (nextTab: LeaderboardTab, nextPage: number) => {
    const requestId = ++requestRef.current;
    setTab(nextTab);
    setPage(nextPage);
    setFetching(true);
    setError(null);
    // My Section: /leaderboard?page=&limit= (no scope). Students: scope=global.
    const query =
      nextTab === 'students'
        ? { scope: 'global' as const, page: nextPage, limit: PAGE_SIZE }
        : { page: nextPage, limit: PAGE_SIZE };
    void fetchProfileLeaderboard(query)
      .then((next) => {
        if (requestId !== requestRef.current) return;
        if (nextTab === 'mine') {
          setSectionData(next);
          loadedMineRef.current = true;
        } else {
          setGlobalData(next);
          loadedGlobalRef.current = true;
        }
      })
      .catch((err: unknown) => {
        if (requestId !== requestRef.current) return;
        setError(err instanceof Error ? err.message : 'Could not load the leaderboard.');
      })
      .finally(() => {
        if (requestId === requestRef.current) setFetching(false);
      });
  };

  const selectTab = (nextTab: LeaderboardTab) => {
    if (nextTab === tab) return;
    if (nextTab === 'mine' && loadedMineRef.current && sectionData) {
      setTab('mine');
      setError(null);
      return;
    }
    if (nextTab === 'students' && loadedGlobalRef.current && globalData) {
      setTab('students');
      setPage(globalData.pagination.page ?? 1);
      setError(null);
      return;
    }
    load(nextTab, 1);
  };

  // Always hit /leaderboard for the active tab (My Section has no scope; Students uses scope=global).
  useEffect(() => {
    if (loading) return;
    if (tab === 'mine' && !independentLearner && !loadedMineRef.current && !fetching) {
      load('mine', 1);
      return;
    }
    if (tab === 'students' && !loadedGlobalRef.current && !fetching) {
      load('students', 1);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, loading, independentLearner]);

  const info = data?.scope;
  const me = data?.myProfile ?? sectionData?.myProfile ?? globalData?.myProfile ?? null;
  const pagination = data?.pagination;
  const totalPages = pagination?.totalPages ?? 1;
  const busy = loading || fetching;
  const showMineTab = !independentLearner;

  return (
    <section className="domain-panel-tokens p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          {info?.label ? (
            <p className="truncate text-[10px] font-extrabold uppercase tracking-[0.14em]" style={accentText} title={info.label}>
              {info.label}
            </p>
          ) : null}
          <h2 className="domain-heading mt-1 flex items-center gap-2 text-base font-bold">
            {info?.title || 'Student Leaderboard'}
            {info?.definition ? (
              <button
                type="button"
                onClick={() =>
                  onInfo(info.formula?.heading || 'Ranking calculation', [info.definition, info.formula?.detail].filter(Boolean).join(' '))
                }
                className="domain-text-muted inline-flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border border-current font-serif text-xs italic leading-none transition-colors hover:text-[var(--color-accent)]"
                aria-label="How leaderboard rank is calculated"
              >
                i
              </button>
            ) : null}
          </h2>
        </div>
        {info?.gradeLabel ? (
          <span className="domain-badge shrink-0 rounded-full px-3 py-1 text-xs font-semibold">{info.gradeLabel}</span>
        ) : null}
      </div>

      <div
        className={`mt-3 grid gap-1 rounded-xl border p-1 ${showMineTab ? 'grid-cols-2' : 'grid-cols-1'}`}
        style={insetBox}
        role="group"
        aria-label="Leaderboard comparison scope"
      >
        {showMineTab ? (
          <button
            type="button"
            aria-pressed={tab === 'mine'}
            disabled={busy}
            onClick={() => selectTab('mine')}
            className={`rounded-lg px-2 py-1.5 text-xs font-bold transition-colors disabled:cursor-wait ${tab === 'mine' ? '' : 'domain-text-muted hover:text-[var(--color-text-primary)]'}`}
            style={tab === 'mine' ? { background: 'var(--btn-bg)', color: 'var(--btn-text-color)' } : undefined}
          >
            My Section
          </button>
        ) : null}
        <button
          type="button"
          aria-pressed={tab === 'students'}
          disabled={busy}
          onClick={() => selectTab('students')}
          className={`rounded-lg px-2 py-1.5 text-xs font-bold transition-colors disabled:cursor-wait ${tab === 'students' ? '' : 'domain-text-muted hover:text-[var(--color-text-primary)]'}`}
          style={tab === 'students' ? { background: 'var(--btn-bg)', color: 'var(--btn-text-color)' } : undefined}
        >
          Students
        </button>
      </div>

      {loading && !data ? <p className="domain-text-muted mt-3 text-xs">Loading leaderboard…</p> : null}
      {error ? <p className="mt-3 text-xs text-red-500">{error}</p> : null}

      {info?.subtitle ? <p className="domain-text-muted mt-2 text-xs">{info.subtitle}</p> : null}

      {info?.formula ? (
        <div className="mt-2.5 rounded-lg border px-3 py-2.5" style={insetBox}>
          <p className="text-[10px] font-extrabold uppercase tracking-[0.1em]" style={accentText}>
            {info.formula.heading}
          </p>
          <p className="domain-panel-fg mt-1 text-xs font-bold leading-snug">{highlightPercents(info.formula.line)}</p>
          <p className="domain-text-muted mt-1 text-[10px] leading-snug">{info.formula.detail}</p>
        </div>
      ) : null}

      {(streakLabel || loginDaysLabel) && (
        <div className="domain-text-muted mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
          {streakLabel ? (
            <strong style={{ color: 'var(--color-accent)' }}>{streakLabel}</strong>
          ) : (
            <span />
          )}
          {loginDaysLabel ? <span>{loginDaysLabel}</span> : null}
        </div>
      )}

      {/* My Section: signed-in student's own leaderboard card */}
      {tab === 'mine' ? (
        <div className={`mt-3 transition-opacity ${fetching ? 'opacity-60' : ''}`}>
          {data && !data.available && data.reason ? (
            <p className="domain-text-muted text-xs">{data.reason}</p>
          ) : null}
          {me ? (
            <MyProfileCard me={me} footer={info?.footer} />
          ) : !loading && !fetching ? (
            <p className="domain-text-muted text-xs">Your leaderboard data is not available yet.</p>
          ) : null}
        </div>
      ) : null}

      {/* Students: global leaderboard table with pagination (scope=global) */}
      {tab === 'students' ? (
        data && !data.available ? (
          data.reason ? <p className="domain-text-muted mt-3 text-xs">{data.reason}</p> : null
        ) : data ? (
          <>
            {data.schools && data.schools.length > 0 ? (
              <div className="mt-2 space-y-1">
                {data.schools.map((school) => (
                  <p key={school.schoolId} className="domain-text-muted text-[11px] leading-snug">
                    <span className="domain-panel-fg font-semibold">{school.schoolName}</span>
                    {school.sections?.length ? ` · Sections ${school.sections.join(', ')}` : ''}
                    {` · ${school.studentCount} students`}
                  </p>
                ))}
              </div>
            ) : null}

            <div className={`mt-2 overflow-x-auto transition-opacity ${fetching ? 'opacity-60' : ''}`}>
              <table className="w-full text-left text-xs">
                <thead className="domain-text-muted">
                  <tr>
                    <th className="px-1.5 py-2 font-medium">Rank</th>
                    <th className="px-1.5 py-2 font-medium">Student</th>
                    <th className="px-1.5 py-2 font-medium">School</th>
                    <th className="px-1.5 py-2 text-right font-medium">Score</th>
                  </tr>
                </thead>
                <tbody className="domain-panel-fg">
                  {data.students.length === 0 ? (
                    <tr className={`border-t ${rowBorder}`}>
                      <td colSpan={4} className="domain-text-muted px-1.5 py-3 text-center">
                        No ranked students yet.
                      </td>
                    </tr>
                  ) : (
                    data.students.map((row) => (
                      <tr
                        key={row.studentId}
                        className={`border-t ${rowBorder} ${row.isCurrentUser ? 'font-bold' : ''}`}
                        style={
                          row.isCurrentUser
                            ? { background: 'color-mix(in srgb, var(--color-accent) 10%, transparent)' }
                            : undefined
                        }
                      >
                        <td className="px-1.5 py-2">
                          <span
                            className="flex h-6 w-6 items-center justify-center rounded-full border text-[11px] font-bold"
                            style={{ borderColor: 'var(--color-border)', color: 'var(--color-accent)' }}
                          >
                            {row.rank}
                          </span>
                        </td>
                        <td className="px-1.5 py-2">
                          <span className="block whitespace-nowrap">{row.name}</span>
                          {row.section ? (
                            <span className="domain-text-muted block text-[10px]">Section {row.section}</span>
                          ) : null}
                        </td>
                        <td className="break-words px-1.5 py-2 leading-snug">{row.schoolName ?? '—'}</td>
                        <td className="px-1.5 py-2 text-right font-bold">{formatScore(row.score)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {totalPages > 1 ? (
              <div className="domain-text-muted mt-2 flex items-center justify-between gap-2 text-[11px]">
                <button
                  type="button"
                  disabled={busy || page <= 1}
                  onClick={() => load('students', page - 1)}
                  className="rounded-md border px-2 py-1 font-semibold transition-colors hover:text-[var(--color-accent)] disabled:cursor-not-allowed disabled:opacity-40"
                  style={{ borderColor: 'var(--color-border)' }}
                >
                  ‹ Prev
                </button>
                <span>
                  Page {page} of {totalPages} · {pagination?.total} students
                </span>
                <button
                  type="button"
                  disabled={busy || page >= totalPages}
                  onClick={() => load('students', page + 1)}
                  className="rounded-md border px-2 py-1 font-semibold transition-colors hover:text-[var(--color-accent)] disabled:cursor-not-allowed disabled:opacity-40"
                  style={{ borderColor: 'var(--color-border)' }}
                >
                  Next ›
                </button>
              </div>
            ) : null}

            {data.myProfile ? (
              <div className="mt-3">
                <MyProfileCard me={data.myProfile} footer={data.myProfile.footer || info?.footer} />
              </div>
            ) : null}
          </>
        ) : null
      ) : null}
    </section>
  );
}
