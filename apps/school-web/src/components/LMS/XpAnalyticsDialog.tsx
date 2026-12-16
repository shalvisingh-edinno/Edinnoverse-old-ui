'use client';

import React, { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { DomainThemedButton } from '@/components/domain/DomainThemedButton';
import { ThemedDialog } from '@/components/LMS/ThemedDialog';
import {
  fetchProfileXpAnalytics,
  fetchProfileXpRules,
  type ProfileXpAnalytics,
  type ProfileXpRules,
  type XpArduinoStage,
  type XpBonusRule,
  type XpCategory,
} from '@/lib/lms-profile-analytics-api';

const cardStyle: CSSProperties = {
  borderColor: 'var(--color-border)',
  background: 'color-mix(in srgb, var(--color-accent) 5%, transparent)',
};
const insetStyle: CSSProperties = {
  borderColor: 'color-mix(in srgb, var(--color-border) 70%, transparent)',
  background: 'color-mix(in srgb, var(--color-accent) 9%, transparent)',
};
const highlightStyle: CSSProperties = {
  borderColor: 'var(--color-accent)',
  background: 'color-mix(in srgb, var(--color-accent) 14%, transparent)',
};
const accentText: CSSProperties = { color: 'var(--color-accent)' };

const ELIGIBLE_COUNT_LABELS: Record<string, string> = {
  videos: 'Videos',
  ebooks: 'E-books',
  assessments: 'Assessments',
  blockly: 'Blockly Activities',
};

type Loadable<T> = { status: 'idle' | 'loading' } | { status: 'error'; message: string } | { status: 'ready'; data: T };

function Label({ children }: { children: ReactNode }) {
  return (
    <p className="text-[10px] font-extrabold uppercase tracking-[0.1em]" style={accentText}>
      {children}
    </p>
  );
}

function ProgressBar({ pct, className = 'h-2' }: { pct: number; className?: string }) {
  return (
    <div className={`domain-progress-track w-full ${className}`}>
      <div className="domain-progress-fill h-full" style={{ width: `${Math.min(100, Math.max(0, pct))}%` }} />
    </div>
  );
}

function formatXp(value: number | null | undefined): string {
  return value == null ? '—' : value.toLocaleString('en-IN', { maximumFractionDigits: 1 });
}

function StatusMessage({ state, retry }: { state: Loadable<unknown>; retry: () => void }) {
  if (state.status === 'error') {
    return (
      <div className="flex flex-col items-center gap-3 py-10 text-center">
        <p className="domain-panel-fg text-sm">{state.message}</p>
        <DomainThemedButton size="sm" variant="light" showArrow={false} trailingIcon="" onClick={retry}>
          Try again
        </DomainThemedButton>
      </div>
    );
  }
  return <p className="domain-text-muted py-10 text-center text-sm">Loading…</p>;
}

function StageChips({ stages }: { stages: XpArduinoStage[] }) {
  return (
    <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-6">
      {stages.map((stage) => {
        const filled = stage.awarded ?? stage.xp > 0;
        return (
          <div key={stage.id} className="domain-text-muted text-center text-[10px]">
            <b
              className="mx-auto mb-1 flex h-7 w-7 items-center justify-center rounded-full border text-xs"
              style={
                filled
                  ? { background: 'var(--btn-bg)', color: 'var(--btn-text-color)', borderColor: 'transparent' }
                  : { borderColor: 'var(--color-border)' }
              }
            >
              {stage.xp}
            </b>
            {stage.label}
          </div>
        );
      })}
    </div>
  );
}

function CategoryRow({ category }: { category: XpCategory }) {
  const pct = category.pool ? (category.earned / category.pool) * 100 : category.awarded ? 100 : 0;
  return (
    <div>
      <div className="flex justify-between gap-3 text-sm">
        <strong className="domain-panel-fg">{category.label}</strong>
        <span className="domain-text-muted shrink-0">
          {formatXp(category.earnedDisplay)}
          {category.pool != null ? ` / ${formatXp(category.pool)}` : ''} XP
        </span>
      </div>
      {category.pool != null ? <ProgressBar pct={pct} className="mt-1.5 h-2" /> : null}
    </div>
  );
}

function AnalyticsView({ data, onShowRules }: { data: ProfileXpAnalytics; onShowRules: () => void }) {
  const coreCategories = data.categories.filter((category) => category.kind === 'core');
  const bonusCategories = data.categories.filter((category) => category.kind === 'bonus');
  const awardedStages = data.arduinoStages.filter((stage) => stage.awarded).length;

  return (
    <>
      <div className="grid gap-3 md:grid-cols-[0.8fr_1fr_1.45fr]">
        <article className="rounded-xl border p-4" style={cardStyle}>
          <Label>Total XP earned</Label>
          <p className="domain-heading mt-1.5 text-3xl font-extrabold">{formatXp(data.totalXp)} XP</p>
          <p className="domain-text-muted mt-1 text-xs">
            Core XP {formatXp(data.coreXp)} · Bonus XP {formatXp(data.bonusXp)}
          </p>
        </article>
        <article className="rounded-xl border p-4" style={cardStyle}>
          <Label>Guided curriculum</Label>
          <h3 className="domain-heading mt-1.5 text-lg font-bold">
            {formatXp(data.coreXp)} / {formatXp(data.coreTarget)} Core XP
          </h3>
          <ProgressBar pct={data.coreProgressPct} className="mt-3 h-2.5" />
          <div className="domain-text-muted mt-1.5 flex justify-between gap-3 text-xs">
            <span>{data.coreProgressPct}% complete</span>
            <span>{formatXp(data.coreRemaining)} XP remaining</span>
          </div>
        </article>
        <article className="rounded-xl border p-4" style={cardStyle}>
          <Label>Curriculum and project maximum</Label>
          <h3 className="domain-heading mt-1.5 text-lg font-bold">{formatXp(data.curriculumProjectMax)} XP</h3>
          <div className="mt-1 flex flex-wrap justify-between gap-x-3 gap-y-1 text-xs">
            <span className="domain-text-muted">{formatXp(data.coreTarget)} Core XP + project Bonus XP</span>
            <strong style={accentText}>Streak bonus earned: {formatXp(data.streakBonusXp)} XP</strong>
          </div>
        </article>
      </div>

      <div className="mt-3 grid gap-3 lg:grid-cols-[1.3fr_1fr]">
        <section className="rounded-xl border p-4 sm:p-5" style={cardStyle}>
          <h3 className="domain-heading text-lg font-bold">Where your XP came from</h3>
          <p className="domain-text-muted text-xs">
            Category progress within the {formatXp(data.coreTarget)} XP guided curriculum
          </p>
          <div className="mt-3 space-y-3.5">
            {coreCategories.length === 0 ? (
              <p className="domain-text-muted text-sm">No XP categories yet.</p>
            ) : (
              coreCategories.map((category) => <CategoryRow key={category.id} category={category} />)
            )}
          </div>
          {data.arduinoStages.length ? (
            <div className="mt-4">
              <div className="flex justify-between gap-3 text-xs">
                <strong className="domain-panel-fg">Assigned Arduino project stages</strong>
                <span className="domain-text-muted">
                  {awardedStages} / {data.arduinoStages.length} awarded
                </span>
              </div>
              <div className="mt-2">
                <StageChips stages={data.arduinoStages} />
              </div>
            </div>
          ) : null}
        </section>

        <section className="flex flex-col rounded-xl border p-4 sm:p-5" style={cardStyle}>
          <h3 className="domain-heading text-lg font-bold">What to do next</h3>
          <p className="domain-text-muted text-xs">Prioritised from your remaining Core and Bonus opportunities</p>
          <div className="mt-3 space-y-2">
            {data.nextActions.length === 0 ? (
              <p className="domain-text-muted text-sm">You have earned every available XP award.</p>
            ) : (
              data.nextActions.map((action) => (
                <div key={action.id} className="flex items-center justify-between gap-4 rounded-xl border p-3" style={insetStyle}>
                  <div className="min-w-0">
                    <strong className="domain-panel-fg text-sm">{action.label}</strong>
                    <p className="domain-text-muted text-xs">{action.kind === 'bonus' ? 'Bonus XP' : 'Core XP'}</p>
                  </div>
                  <b className="shrink-0 text-base" style={accentText}>
                    +{formatXp(action.remainingXp)}
                  </b>
                </div>
              ))
            )}
          </div>

          {bonusCategories.length ? (
            <>
              <p className="mt-4 text-[11px] font-extrabold tracking-[0.06em]" style={accentText}>
                BONUS XP
              </p>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                {bonusCategories.map((category) => (
                  <div key={category.id} className="rounded-xl border p-3" style={insetStyle}>
                    <strong className="domain-panel-fg block text-sm">{category.label}</strong>
                    <small className="domain-text-muted block text-xs">
                      {formatXp(category.earnedDisplay)}
                      {category.pool != null ? ` of ${formatXp(category.pool)}` : ''} XP earned
                    </small>
                    {category.remainingXp ? (
                      <b className="mt-2 block text-lg" style={accentText}>
                        Up to +{formatXp(category.remainingXp)}
                      </b>
                    ) : null}
                  </div>
                ))}
              </div>
            </>
          ) : null}

          <div className="mt-auto flex justify-end pt-4">
            <DomainThemedButton size="sm" showArrow={false} trailingIcon="" onClick={onShowRules}>
              View XP rules
            </DomainThemedButton>
          </div>
        </section>
      </div>
    </>
  );
}

function RuleCard({
  title,
  subtitle,
  equation,
  result,
  children,
  className = '',
}: {
  title: string;
  subtitle?: string;
  equation?: string;
  result?: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <article className={`rounded-xl border p-4 ${className}`} style={cardStyle}>
      <h3 className="domain-heading text-base font-bold">{title}</h3>
      {subtitle ? <p className="domain-text-muted text-[11px]">{subtitle}</p> : null}
      {equation ? (
        <div className="mt-3 flex items-end justify-between gap-3">
          <span className="domain-panel-fg text-sm">{equation}</span>
          <b className="text-right text-lg leading-tight" style={accentText}>
            {result}
          </b>
        </div>
      ) : null}
      {children ? <div className="mt-2.5">{children}</div> : null}
    </article>
  );
}

function bonusRuleText(rule: XpBonusRule): { title?: string; text?: string } {
  if (typeof rule === 'string') return { text: rule };
  return {
    title: rule.title || rule.label,
    text: rule.description || rule.detail || rule.text || (rule.xp != null ? `${rule.xp} XP` : undefined),
  };
}

function RulesView({ rules, categories }: { rules: ProfileXpRules; categories: XpCategory[] }) {
  const hasStageCard = rules.arduinoStages.length > 0;
  const pooledCategories = categories.filter(
    (category) =>
      category.kind === 'core' &&
      category.pool != null &&
      (category.eligibleCount ?? 0) > 1 &&
      !(hasStageCard && /arduino/i.test(`${category.id} ${category.label}`)),
  );

  return (
    <>
      <div className="flex flex-col gap-1 rounded-xl border px-4 py-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4" style={cardStyle}>
        <Label>Eligible items in your grade</Label>
        {Object.entries(rules.eligibleCounts).map(([key, count]) => (
          <span key={key} className="domain-panel-fg text-sm font-bold">
            {count} {ELIGIBLE_COUNT_LABELS[key] ?? key}
          </span>
        ))}
      </div>
      <div className="mt-3 rounded-xl border px-4 py-3" style={highlightStyle}>
        <Label>Standard calculation</Label>
        <strong className="domain-heading mt-1 block text-base sm:text-lg">{rules.formula}</strong>
      </div>

      <div className="mt-3 grid gap-3 md:grid-cols-2">
        {pooledCategories.map((category) => (
          <RuleCard
            key={category.id}
            title={category.label}
            subtitle={`${formatXp(category.pool)} XP pool · ${category.eligibleCount} eligible`}
            equation={`${formatXp(category.pool)} ÷ ${category.eligibleCount}`}
            result={category.perItem != null ? <>≈ {formatXp(category.perItem)} XP<br />per item</> : undefined}
          />
        ))}

        {rules.assessmentBands.length ? (
          <RuleCard title="Chapter assessment bands" subtitle="Share of assessment XP by highest score">
            <div className="grid grid-cols-2 gap-1.5">
              {rules.assessmentBands.map((band, index) => {
                const best = index === rules.assessmentBands.length - 1;
                return (
                  <div
                    key={band.range}
                    className="domain-text-muted rounded-lg border px-2 py-1.5 text-center text-[11px]"
                    style={best ? highlightStyle : { ...insetStyle, borderColor: 'transparent' }}
                  >
                    {band.range}
                    <b className={`block text-xs ${best ? '' : 'domain-panel-fg'}`} style={best ? accentText : undefined}>
                      {band.label}
                    </b>
                  </div>
                );
              })}
            </div>
          </RuleCard>
        ) : null}

        {hasStageCard ? (
          <RuleCard title="Assigned-domain Arduino project" subtitle="XP per rewarded stage">
            <StageChips stages={rules.arduinoStages} />
          </RuleCard>
        ) : null}

        {rules.bonusRules.length ? (
          <RuleCard title="Bonus XP">
            <div className="grid gap-2 sm:grid-cols-2">
              {rules.bonusRules.map((rule, index) => {
                const { title, text } = bonusRuleText(rule);
                return (
                  <div key={index} className="rounded-xl border p-3" style={insetStyle}>
                    {title ? <strong className="domain-panel-fg block text-sm">{title}</strong> : null}
                    {text ? <small className="domain-text-muted block text-xs">{text}</small> : null}
                  </div>
                );
              })}
            </div>
          </RuleCard>
        ) : null}

        <RuleCard title="How the calculation stays fair" className="md:col-span-2">
          <div className="grid gap-2 sm:grid-cols-2">
            {[
              ['Rounding rule', rules.rounding],
              ['Duplicate protection', rules.duplicateProtection],
            ]
              .filter(([, text]) => Boolean(text))
              .map(([title, text]) => (
                <div key={title} className="rounded-lg p-3" style={insetStyle}>
                  <strong className="domain-panel-fg block text-sm">{title}</strong>
                  <small className="domain-text-muted mt-1 block text-xs">{text}</small>
                </div>
              ))}
          </div>
        </RuleCard>
      </div>
    </>
  );
}

function useLoadable<T>(fetcher: () => Promise<T>) {
  const [state, setState] = useState<Loadable<T>>({ status: 'idle' });
  const load = () => {
    setState({ status: 'loading' });
    fetcher()
      .then((data) => setState({ status: 'ready', data }))
      .catch((error: unknown) =>
        setState({ status: 'error', message: error instanceof Error ? error.message : 'Something went wrong.' }),
      );
  };
  return [state, load] as const;
}

export function XpAnalyticsDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [view, setView] = useState<'analytics' | 'rules'>('analytics');
  const [analytics, loadAnalytics] = useLoadable(fetchProfileXpAnalytics);
  const [rules, loadRules] = useLoadable(fetchProfileXpRules);

  useEffect(() => {
    if (!open) return;
    setView('analytics');
    loadAnalytics();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const showRules = () => {
    setView('rules');
    if (rules.status !== 'ready') loadRules();
  };

  const analyticsData = analytics.status === 'ready' ? analytics.data : null;
  const rulesData = rules.status === 'ready' ? rules.data : null;
  const context = view === 'analytics' ? analyticsData?.context : rulesData?.context;

  return (
    <ThemedDialog
      open={open}
      onClose={onClose}
      size="xl"
      contentKey={view}
      title={context?.title || (view === 'analytics' ? 'XP Analytics' : 'XP Rules')}
      description={context?.subtitle}
      footer={
        view === 'rules' ? (
          <>
            <DomainThemedButton size="sm" variant="light" showArrow={false} trailingIcon="" onClick={() => setView('analytics')}>
              ← Back to XP Analytics
            </DomainThemedButton>
            <DomainThemedButton size="sm" showArrow={false} trailingIcon="" onClick={onClose}>
              Done
            </DomainThemedButton>
          </>
        ) : null
      }
    >
      {view === 'analytics' ? (
        analyticsData ? (
          <AnalyticsView data={analyticsData} onShowRules={showRules} />
        ) : (
          <StatusMessage state={analytics} retry={loadAnalytics} />
        )
      ) : rulesData ? (
        <RulesView rules={rulesData} categories={analyticsData?.categories ?? []} />
      ) : (
        <StatusMessage state={rules} retry={loadRules} />
      )}
    </ThemedDialog>
  );
}
