'use client';

import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import {
  Award,
  Camera,
  Download,
  FileText,
  FlaskConical,
  Heart,
  Leaf,
  Lightbulb,
  Monitor,
  Play,
  Rocket,
  Shield,
  Star,
  Users,
} from 'lucide-react';
import {
  SaBadge,
  SaButton,
  SaDrawer,
  SaPagination,
  SaPanel,
  SaSelect,
  SaTable,
} from '@/components/school-admin/SaUi';
import {
  SaBarChart,
  SaDonutChart,
  SaLineChart,
  SaStackedBarChart,
} from '@/components/school-admin/SaCharts';
import { downloadCsv, stampFilename } from '@/lib/school-admin-export';
import { SA_ACADEMIC_YEARS } from '@/lib/school-admin-mock';
import {
  loadAttentionStudents,
  loadPlatformUsage,
  loadSchoolDashboard,
  loadTopStudents,
  type AttentionListResult,
  type DashboardAttention,
  type PlatformUsageList,
  type SchoolDashboardSnapshot,
  type TopStudentsResult,
} from '@/lib/school-admin-dashboard-api';
import { tokenManager } from '@/lib/auth';
import {
  LEARNING_GRADES,
  LEARNING_SECTIONS,
  formatPctChange,
  getLearningDashboardView,
  type AttentionStudent,
  type RiskReason,
} from '@/lib/school-admin-learning';
import { useSchoolAdminStore } from '@/lib/school-admin-store';
import { cn } from '@/lib/utils';

type AttentionFilter = DashboardAttention;
type ProfileStudent = AttentionStudent | null;

function DeltaPill({ value, academicYearScoped }: { value: number | null; academicYearScoped?: boolean }) {
  if (value === null) {
    return (
      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-600">
        New
      </span>
    );
  }
  const up = value > 0;
  return (
    <span
      className={cn(
        'rounded-full px-2 py-0.5 text-[11px] font-bold',
        up ? 'bg-emerald-50 text-emerald-700' : value < 0 ? 'bg-rose-50 text-rose-700' : 'bg-slate-100 text-slate-600',
      )}
      title={academicYearScoped ? 'Academic-year comparison' : 'vs previous period'}
    >
      {formatPctChange(value)}
    </span>
  );
}

function FilterChip({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex h-[34px] shrink-0 items-center whitespace-nowrap rounded-[12px] border border-[#D7E6F0] bg-[#F8FBFE] px-4 text-[13px] font-medium text-[#3D5A73]">
      {children}
    </span>
  );
}

const INSIGHT_STYLES = {
  warn: { Icon: Users, tile: 'bg-[#FFE4E6] text-[#E11D48]' },
  risk: { Icon: Monitor, tile: 'bg-[#CCFBF1] text-[#0D9488]' },
  up: { Icon: Play, tile: 'bg-[#DBEAFE] text-[#2563EB]' },
  info: { Icon: Award, tile: 'bg-[#FFEDD5] text-[#EA580C]' },
} as const;

type InsightTone = keyof typeof INSIGHT_STYLES;

function renderInsightText(text: string): ReactNode[] {
  return text
    .split(/(\*\*[^*]+\*\*)/g)
    .filter(Boolean)
    .map((part, i) =>
      part.startsWith('**') && part.endsWith('**') ? (
        <strong key={i} className="font-bold text-[#1A4B7C]">
          {part.slice(2, -2)}
        </strong>
      ) : (
        <span key={i}>{part}</span>
      ),
    );
}

function InsightRow({
  tone,
  text,
  facts,
}: {
  tone: InsightTone;
  text: string;
  facts: Array<{ label: string; value: string }>;
}) {
  const { Icon, tile } = INSIGHT_STYLES[tone];
  return (
    <li className="flex items-start gap-3">
      <span className={cn('flex h-7 w-7 shrink-0 items-center justify-center rounded-lg', tile)}>
        <Icon className="h-3.5 w-3.5" />
      </span>
      <div className="min-w-0">
        <p className="text-[12.5px] font-medium leading-relaxed text-[#3D5A73]">
          {renderInsightText(text)}
        </p>
        {facts.length > 0 ? (
          <dl className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1">
            {facts.map((fact) => (
              <div key={`${fact.label}-${fact.value}`} className="text-[11px] leading-snug">
                <dt className="inline font-medium text-[#8AA4B8]">{fact.label}</dt>
                <dd className="inline font-bold text-[#1A4B7C]"> {fact.value}</dd>
              </div>
            ))}
          </dl>
        ) : null}
      </div>
    </li>
  );
}

const TABLE_PAGE_SIZE = 5;
const TOP_PAGE_SIZE = 8;
const USAGE_PAGE_SIZE = 5;

function paginate<T>(rows: T[], page: number, pageSize: number): T[] {
  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
  const current = Math.min(Math.max(1, page), pageCount);
  return rows.slice((current - 1) * pageSize, current * pageSize);
}

function formatReasons(reasons: RiskReason[]): string {
  if (reasons.length === 0) return '—';
  const [first, ...rest] = reasons;
  return [first, ...rest.map((r) => r.replace(/^Low\s+/, ''))].join(' + ');
}

function InfoDot() {
  return (
    <span className="inline-flex h-[15px] w-[15px] items-center justify-center rounded-full border border-[#C5D5E2] text-[9px] font-bold leading-none text-[#9BB0C2]">
      i
    </span>
  );
}

const KPI_TONES = {
  blue: { bg: '#EAF4FE', border: '#C9E2F6', trend: '#16A34A' },
  green: { bg: '#E6F8EE', border: '#C5EBD6', trend: '#16A34A' },
  amber: { bg: '#FFF6DC', border: '#F0E0A8', trend: '#D97706' },
  rose: { bg: '#FDECEC', border: '#F3C8C8', trend: '#E11D48' },
  violet: { bg: '#F4EBFF', border: '#E0CCF5', trend: '#16A34A' },
} as const;

function IconEnrolled() {
  return (
    <svg width="44" height="44" viewBox="0 0 44 44" fill="none" aria-hidden>
      <circle cx="16" cy="13.5" r="6" fill="#4B9AE8" />
      <path d="M4 33.5c0-6.4 5.4-10.4 12-10.4s12 4 12 10.4" fill="#4B9AE8" />
      <circle cx="29.5" cy="13.2" r="5.2" fill="#7BB6F2" />
      <path d="M21.2 33.5c.5-5.2 4.6-8.6 10-8.6 5.6 0 9.8 3.6 9.8 8.6" fill="#7BB6F2" />
    </svg>
  );
}

function IconActive() {
  return (
    <svg width="44" height="44" viewBox="0 0 44 44" fill="none" aria-hidden>
      <circle cx="22" cy="13.5" r="7" fill="#3DCC7A" />
      <path d="M7 34.5c0-7.4 6.7-12 15-12s15 4.6 15 12" fill="#3DCC7A" />
    </svg>
  );
}

function IconAttention() {
  return (
    <svg width="44" height="44" viewBox="0 0 44 44" fill="none" aria-hidden>
      <path d="M22 5.5L40.5 37.5H3.5L22 5.5Z" fill="#F5B942" />
      <rect x="20.2" y="17" width="3.6" height="11" rx="1.6" fill="white" />
      <circle cx="22" cy="32.2" r="1.9" fill="white" />
    </svg>
  );
}

function IconRisk() {
  return (
    <svg width="44" height="44" viewBox="0 0 44 44" fill="none" aria-hidden>
      <path
        d="M22 7c-6.1 0-11 4.2-11 10.8v4.8c0 .8-.4 2-1.2 3.1-.8 1.1-.7 2.1.9 2.1h22.6c1.6 0 1.7-1 .9-2.1-.8-1.1-1.2-2.3-1.2-3.1v-4.8C33 11.2 28.1 7 22 7Z"
        fill="#EF5B5B"
      />
      <path d="M17.8 36.2c1.1 2.6 2.5 3.9 4.2 3.9s3.1-1.3 4.2-3.9" fill="#EF5B5B" />
    </svg>
  );
}

function IconCertificate() {
  return (
    <svg width="44" height="44" viewBox="0 0 44 44" fill="none" aria-hidden>
      <path d="M22 4l3.4 7.4 8.1.9-6 5.7 1.6 8-7.1-4-7.1 4 1.6-8-6-5.7 8.1-.9L22 4Z" fill="#B57BFF" />
      <path d="M16.5 28.5l-2 12 7.5-4.2 7.5 4.2-2-12" fill="#C084FC" />
    </svg>
  );
}

function KpiCard({
  label,
  value,
  suffix,
  extra,
  delta,
  academicYearScoped,
  comparisonText = 'vs previous 30 days',
  periodLabel,
  icon,
  onClick,
  tone = 'blue',
  info = false,
}: {
  label: string;
  value: string | number;
  suffix?: string;
  extra?: ReactNode;
  delta: number | null;
  academicYearScoped?: boolean;
  comparisonText?: string;
  periodLabel?: string;
  icon: ReactNode;
  onClick?: () => void;
  tone?: keyof typeof KPI_TONES;
  info?: boolean;
}) {
  const Comp = onClick ? 'button' : 'div';
  const palette = KPI_TONES[tone];
  const trendText =
    delta == null ? '—' : `${delta > 0 ? '↑' : delta < 0 ? '↓' : '→'} ${Math.abs(Math.round(delta))}%`;

  return (
    <Comp
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={cn(
        'flex flex-col rounded-lg p-3.5 text-left shadow-none',
        onClick && 'cursor-pointer transition hover:-translate-y-0.5',
      )}
      style={{ background: palette.bg, border: `1px solid ${palette.border}` }}
    >
      <div className="flex items-start gap-2.5">
        <div className="shrink-0 pt-0.5">{icon}</div>
        <div>
          <p className="inline-flex items-center gap-1 text-[13px] font-semibold whitespace-nowrap text-[#1A4B7C]">
            {label}
            {info ? <InfoDot /> : null}
          </p>
          <p className="mt-1 text-[30px] font-extrabold leading-none tracking-tight text-[#123B6D]">
            {value}
            {suffix ? (
              <span className="ml-1 text-[20px] font-bold text-[#123B6D]">{suffix}</span>
            ) : null}
          </p>
          <p className="mt-2 text-[11px] leading-snug">
            <span className="font-bold" style={{ color: palette.trend }}>
              {trendText}
            </span>{' '}
            <span className="text-[#8BA0B3]">
              {academicYearScoped ? 'for Academic Year' : comparisonText}
            </span>
          </p>
          {periodLabel ? (
            <p className="mt-0.5 text-[11px] leading-snug whitespace-nowrap text-[#8BA0B3]">
              {periodLabel}
            </p>
          ) : null}
        </div>
      </div>
      {extra}
    </Comp>
  );
}

function domainIconKey(name: string): string {
  const value = name.toLowerCase();
  if (value.includes('agri')) return 'agri';
  if (value.includes('health')) return 'health';
  if (value.includes('aero')) return 'aero';
  if (value.includes('defen') || value.includes('secur')) return 'def';
  if (value.includes('mobil') || value.includes('auto')) return 'mob';
  if (value.includes('infra')) return 'infra';
  return 'ai';
}

const DOMAIN_ICONS: Record<string, { Icon: typeof Star; bg: string; color: string }> = {
  ai: { Icon: Star, bg: '#E8F1FF', color: '#3B82F6' },
  agri: { Icon: Leaf, bg: '#E8F8EE', color: '#22C55E' },
  health: { Icon: Heart, bg: '#E7F7EF', color: '#22C55E' },
  aero: { Icon: Rocket, bg: '#E6F7F4', color: '#14B8A6' },
  def: { Icon: Shield, bg: '#FEECEC', color: '#EF4444' },
  mob: { Icon: Camera, bg: '#FEECEC', color: '#EF4444' },
  infra: { Icon: Lightbulb, bg: '#FFF7E6', color: '#F59E0B' },
};

export default function SchoolAdminDashboardPage() {
  const storeYear = useSchoolAdminStore((s) => s.academicYear);
  const setAcademicYear = useSchoolAdminStore((s) => s.setAcademicYear);
  const notify = useSchoolAdminStore((s) => s.notify);

  const [year, setYear] = useState(storeYear);
  const [grade, setGrade] = useState('all');
  const [section, setSection] = useState('all');
  const [range, setRange] = useState('30');
  const [attentionFilter, setAttentionFilter] = useState<AttentionFilter>('all');
  const [profile, setProfile] = useState<ProfileStudent>(null);
  const [insightsOpen, setInsightsOpen] = useState(false);
  const [gradePage, setGradePage] = useState(1);
  const [domainPage, setDomainPage] = useState(1);
  const [attentionPage, setAttentionPage] = useState(1);
  const [topPage, setTopPage] = useState(1);
  const [usagePage, setUsagePage] = useState(1);
  const [data, setData] = useState<SchoolDashboardSnapshot | null>(null);
  const [attention, setAttention] = useState<AttentionListResult | null>(null);
  const [topStudents, setTopStudents] = useState<TopStudentsResult | null>(null);
  const [platformUsage, setPlatformUsage] = useState<PlatformUsageList | null>(null);
  const [platformUsageFailed, setPlatformUsageFailed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const notifyRef = useRef(notify);
  notifyRef.current = notify;

  useEffect(() => {
    if (!tokenManager.isAuthenticated()) {
      const view = getLearningDashboardView({
        academicYear: year,
        grade,
        section,
        rangeDays: range,
      });
      setData({ ...view, attentionTotal: view.attentionCounts.all, sectionOverview: [] });
      setLoadError(null);
      setLoading(false);
      return;
    }
    let ignore = false;
    setLoading(true);
    setLoadError(null);
    void loadSchoolDashboard({ academicYear: year, grade, section, range })
      .then((snapshot) => {
        if (!ignore) setData(snapshot);
      })
      .catch((error: unknown) => {
        if (ignore) return;
        const message = error instanceof Error ? error.message : 'Could not load the school dashboard.';
        setLoadError(message);
        notifyRef.current(message, 'warn');
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, [year, grade, section, range]);

  useEffect(() => {
    if (!tokenManager.isAuthenticated()) {
      const view = getLearningDashboardView({
        academicYear: year,
        grade,
        section,
        rangeDays: range,
      });
      setAttention({
        attentionStudents: view.attentionStudents,
        attentionCounts: view.attentionCounts,
        attentionTotal: view.attentionStudents.length,
      });
      return;
    }
    let ignore = false;
    setAttention(null);
    void loadAttentionStudents({
      academicYear: year,
      grade,
      section,
      range,
      attention: attentionFilter,
      attentionPage,
      attentionLimit: TABLE_PAGE_SIZE,
    })
      .then((list) => {
        if (!ignore) setAttention(list);
      })
      .catch((error: unknown) => {
        if (ignore) return;
        const message = error instanceof Error ? error.message : 'Could not load students requiring attention.';
        notifyRef.current(message, 'warn');
      });
    return () => {
      ignore = true;
    };
  }, [year, grade, section, range, attentionFilter, attentionPage]);

  useEffect(() => {
    if (!tokenManager.isAuthenticated()) {
      const view = getLearningDashboardView({
        academicYear: year,
        grade,
        section,
        rangeDays: range,
      });
      const start = (topPage - 1) * TOP_PAGE_SIZE;
      setTopStudents({
        students: view.topStudents.slice(start, start + TOP_PAGE_SIZE),
        total: view.topStudents.length,
      });
      return;
    }
    let ignore = false;
    void loadTopStudents({
      academicYear: year,
      grade,
      section,
      range,
      topPage,
      topLimit: TOP_PAGE_SIZE,
    })
      .then((list) => {
        if (!ignore) setTopStudents(list);
      })
      .catch((error: unknown) => {
        if (ignore) return;
        const message = error instanceof Error ? error.message : 'Could not load top performing students.';
        notifyRef.current(message, 'warn');
      });
    return () => {
      ignore = true;
    };
  }, [year, grade, section, range, topPage]);

  useEffect(() => {
    if (!tokenManager.isAuthenticated()) {
      setPlatformUsage(null);
      setPlatformUsageFailed(true);
      return;
    }
    let ignore = false;
    setPlatformUsage(null);
    setPlatformUsageFailed(false);
    void loadPlatformUsage({ academicYear: year, grade, section, range }, usagePage, USAGE_PAGE_SIZE)
      .then((list) => {
        if (!ignore) setPlatformUsage(list);
      })
      .catch((error: unknown) => {
        if (ignore) return;
        setPlatformUsageFailed(true);
        const message = error instanceof Error ? error.message : 'Could not load platform usage.';
        notifyRef.current(message, 'warn');
      });
    return () => {
      ignore = true;
    };
  }, [year, grade, section, range, usagePage]);

  const gradeRows = paginate(data?.gradeOverview ?? [], gradePage, TABLE_PAGE_SIZE);
  const domainRows = paginate(data?.domainOverview ?? [], domainPage, TABLE_PAGE_SIZE);
  const attentionRows = attention?.attentionStudents ?? [];

  const attentionTabs: Array<{ value: AttentionFilter; label: string; count: number }> = [
    { value: 'all', label: 'All', count: attention?.attentionCounts.all ?? 0 },
    { value: 'low_progress', label: 'Low Progress', count: attention?.attentionCounts.lowProgress ?? 0 },
    { value: 'low_assessment', label: 'Low Assessment', count: attention?.attentionCounts.lowAssessment ?? 0 },
    { value: 'low_activity', label: 'Low Activity', count: attention?.attentionCounts.lowActivity ?? 0 },
  ];

  const resetTablePages = () => {
    setGradePage(1);
    setDomainPage(1);
    setAttentionPage(1);
    setTopPage(1);
    setUsagePage(1);
  };

  const onYearChange = (value: string) => {
    setYear(value);
    setAcademicYear(value);
    resetTablePages();
  };

  const onGradeChange = (value: string) => {
    setGrade(value);
    resetTablePages();
  };

  const onSectionChange = (value: string) => {
    setSection(value);
    resetTablePages();
  };

  const exportSnapshot = () => {
    if (!data) return;
    downloadCsv(
      stampFilename('school-learning-dashboard'),
      ['Metric', 'Value', 'Academic Year', 'Grade', 'Section', 'Date Range', 'Comparison'],
      [
        ['Enrolled Students', data.enrolled, year, grade, section, data.currentPeriodLabel, 'AY scoped'],
        ['Via Class Codes', data.viaClassCodes, year, grade, section, data.currentPeriodLabel, 'AY scoped'],
        ['Via School Invite', data.viaSchoolInvite, year, grade, section, data.currentPeriodLabel, 'AY scoped'],
        ['Active Students', data.active, year, grade, section, data.currentPeriodLabel, data.comparisonPeriodLabel],
        ['Needs Attention', data.needsAttention, year, grade, section, data.currentPeriodLabel, data.comparisonPeriodLabel],
        ['At Risk', data.atRisk, year, grade, section, data.currentPeriodLabel, data.comparisonPeriodLabel],
        ['Certificates Earned', data.certificates, year, grade, section, data.currentPeriodLabel, 'AY scoped'],
        ['Videos Watched', data.content.videos, year, grade, section, data.currentPeriodLabel, data.comparisonPeriodLabel],
        ['E-book Opens', data.content.ebooks, year, grade, section, data.currentPeriodLabel, data.comparisonPeriodLabel],
        ['DIY Submissions', data.content.diy, year, grade, section, data.currentPeriodLabel, data.comparisonPeriodLabel],
      ],
    );
    notify('Dashboard exported with active filter context (CSV).');
  };

  const rangeLabel =
    range === '7' ? 'Last 7 days' : range === 'custom' ? 'Custom (preview)' : 'Last 30 days';
  const gradeLabel = LEARNING_GRADES.find((g) => g.value === grade)?.label ?? 'All Grades';
  const vsPreviousLabel = data ? `vs ${data.comparisonPeriodLabel}` : 'vs previous period';

  if (!data) {
    return (
      <div className="py-16 text-center">
        <p className="text-sm font-semibold text-[#1A4B7C]">
          {loadError ?? 'Loading school dashboard…'}
        </p>
      </div>
    );
  }

  const classCodePct =
    data.enrolled > 0 ? Math.round((data.viaClassCodes / data.enrolled) * 100) : 0;
  const invitePct =
    data.enrolled > 0 ? Math.round((data.viaSchoolInvite / data.enrolled) * 100) : 0;

  return (
    <div>
      <div className="mb-4 flex flex-col gap-3 xl:flex-row xl:items-start xl:justify-between">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="text-[28px] font-extrabold leading-tight tracking-tight text-[#1A4B7C]">
              School Learning Dashboard
            </h1>
            <span
              className="inline-flex"
              title="School-level enrolment, engagement, progress, performance and intervention insights"
            >
              <InfoDot />
            </span>
          </div>
          <p className="mt-1 text-[13px] text-[#8AA4B8]">
            Students • Engagement • Progress • Performance • Insights
            {loading ? ' · Updating…' : ''}
          </p>
        </div>

        <div className="flex flex-col items-stretch gap-1.5 sm:items-end">
          <div className="flex flex-wrap items-center gap-2">
            <SaSelect
              hideLabel
              label="Academic year"
              value={year}
              onChange={onYearChange}
              options={SA_ACADEMIC_YEARS.map((y) => ({ value: y, label: y }))}
            />
            <SaSelect hideLabel label="Grade" value={grade} onChange={onGradeChange} options={LEARNING_GRADES} />
            <SaSelect
              hideLabel
              label="Section"
              value={section}
              onChange={onSectionChange}
              options={LEARNING_SECTIONS}
            />
            <SaSelect
              hideLabel
              label="Date range"
              value={range}
              onChange={setRange}
              options={[
                { value: '30', label: 'Last 30 days' },
                { value: '7', label: 'Last 7 days' },
                { value: 'custom', label: 'Custom (preview)' },
              ]}
            />
            <SaButton onClick={exportSnapshot} className="!h-9 !rounded-lg !bg-[#12B5A7] hover:!bg-[#0F9E92]">
              <Download className="h-4 w-4" />
              Export
            </SaButton>
          </div>
          <p className="text-[11px] text-[#8AA4B8] sm:text-right">
            Comparing with:{' '}
            <strong className="font-semibold text-[#5E7A90]">{data.comparisonPeriodLabel}</strong>
          </p>
        </div>
      </div>

      {/* KPI row */}
      <div className="mb-4 grid items-start gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <KpiCard
          info
          tone="blue"
          label="Enrolled Students"
          value={data.enrolled.toLocaleString()}
          delta={data.enrolledDeltaPct}
          comparisonText="in this session"
          periodLabel={`(${year})`}
          icon={<IconEnrolled />}
          extra={
            <div className="mt-3 border-t border-[#C9E2F6] pt-3">
              <p className="text-[12px] font-bold text-[#123B6D]">Enrolment Breakdown ({year})</p>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <div>
                  <p className="text-[11px] text-[#8BA0B3]">Via Class Codes</p>
                  <p className="text-[14px] font-extrabold text-[#123B6D]">
                    {data.viaClassCodes.toLocaleString()} ({classCodePct}%)
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-[#8BA0B3]">Via School Invite</p>
                  <p className="text-[14px] font-extrabold text-[#123B6D]">
                    {data.viaSchoolInvite.toLocaleString()} ({invitePct}%)
                  </p>
                </div>
              </div>
            </div>
          }
        />
        <KpiCard
          tone="green"
          label="Active Students"
          value={data.active.toLocaleString()}
          suffix={`(${data.activePct}%)`}
          delta={data.activeDeltaPct}
          comparisonText={vsPreviousLabel}
          periodLabel={`(${data.comparisonPeriodLabel})`}
          icon={<IconActive />}
        />
        <KpiCard
          tone="amber"
          label="Needs Attention"
          value={data.needsAttention.toLocaleString()}
          suffix={`(${data.needsAttentionPct}%)`}
          delta={data.needsAttentionDeltaPct}
          comparisonText={vsPreviousLabel}
          periodLabel={`(${data.comparisonPeriodLabel})`}
          icon={<IconAttention />}
          onClick={() => setAttentionFilter('all')}
        />
        <KpiCard
          tone="rose"
          label="At Risk"
          value={data.atRisk.toLocaleString()}
          suffix={`(${data.atRiskPct}%)`}
          delta={data.atRiskDeltaPct}
          comparisonText={vsPreviousLabel}
          periodLabel={`(${data.comparisonPeriodLabel})`}
          icon={<IconRisk />}
          onClick={() => setAttentionFilter('all')}
        />
        <KpiCard
          tone="violet"
          label="Certificates Earned"
          value={data.certificates.toLocaleString()}
          delta={data.certificatesDeltaPct}
          comparisonText={
            data.certificatesComparisonLabel
              ? `vs ${data.certificatesComparisonLabel}`
              : 'vs previous period'
          }
          periodLabel={
            data.certificatesPrevious == null
              ? undefined
              : `(${data.certificatesPrevious.toLocaleString()} previously)`
          }
          icon={<IconCertificate />}
        />
      </div>

      {/* Trends */}
      <div className="mb-4 grid gap-4 xl:grid-cols-2">
        <SaPanel>
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 text-[15px] font-bold text-[#1A4B7C]">
              Student Engagement Trend <InfoDot />
            </h2>
            <FilterChip>{rangeLabel}</FilterChip>
          </div>
          <SaLineChart
            yAxisLabel="Number of Students"
            legendCentered
            labels={data.engagementTrend.labels}
            series={[
              {
                key: 'active',
                label: 'Active Students',
                color: '#12B5A7',
                values: data.engagementTrend.active,
              },
              {
                key: 'inactive',
                label: 'Inactive Students',
                color: '#F78A3A',
                values: data.engagementTrend.inactive,
              },
            ]}
          />
        </SaPanel>

        <SaPanel>
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 text-[15px] font-bold text-[#1A4B7C]">
              Average Learning Progress <InfoDot />
            </h2>
            <FilterChip>{rangeLabel}</FilterChip>
          </div>
          <SaLineChart
            yMax={100}
            yAxisLabel="Progress Percentage"
            yTickFormat={(v) => `${Math.round(v)}%`}
            pointLabels
            legendCentered
            labels={data.progressTrend.labels}
            series={[
              {
                key: 'progress',
                label: 'School Average Progress',
                color: '#3DCC7A',
                values: data.progressTrend.values,
              },
            ]}
          />
        </SaPanel>
      </div>

      {/* Grade + Domain tables */}
      <div className="mb-6 grid gap-4 xl:grid-cols-2">
        <SaPanel>
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-[15px] font-bold text-[#1A4B7C]">
              Grade-wise Overview <InfoDot />
            </h2>
            <FilterChip>{rangeLabel}</FilterChip>
          </div>
          <SaTable
            variant="flush"
            compact
            headerClassName="bg-transparent text-[11px] font-semibold normal-case tracking-normal text-[#8AA4B8]"
            headers={[
              'Grade',
              'Enrolled Students',
              <span key="ga" className="text-[#22C55E]">Active (%)</span>,
              'Avg Progress',
              'Avg Assessment',
              <span key="gn" className="text-[#F78A3A]">Needs Attention</span>,
              <span key="gr" className="text-[#EF4444]">At Risk</span>,
            ]}
            rows={gradeRows.map((r) => {
              const activeCount = r.activeCount ?? Math.round((r.enrolled * r.activePct) / 100);
              const attentionPct = r.needsAttentionPct ?? (r.enrolled ? Math.round((r.needsAttention / r.enrolled) * 100) : 0);
              const riskPct = r.atRiskPct ?? (r.enrolled ? Math.round((r.atRisk / r.enrolled) * 100) : 0);
              return [
                <span key={`${r.key}-g`} className="font-semibold text-[#1A4B7C]">{r.label}</span>,
                r.enrolled,
                <span key={`${r.key}-a`} className="font-semibold text-[#22C55E]">
                  {activeCount} ({r.activePct}%)
                </span>,
                `${r.avgProgress}%`,
                r.avgAssessment == null ? '—' : `${r.avgAssessment}%`,
                <span key={`${r.key}-na`} className="font-semibold text-[#F78A3A]">
                  {r.needsAttention} ({attentionPct}%)
                </span>,
                <span key={`${r.key}-ar`} className="font-semibold text-[#EF4444]">
                  {r.atRisk} ({riskPct}%)
                </span>,
              ];
            })}
          />
          <SaPagination
            page={gradePage}
            pageSize={TABLE_PAGE_SIZE}
            total={data.gradeOverview.length}
            onPageChange={setGradePage}
            label="grades"
          />
        </SaPanel>

        <SaPanel>
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-[15px] font-bold text-[#1A4B7C]">
              Domain-wise Performance <InfoDot />
            </h2>
            <FilterChip>{rangeLabel}</FilterChip>
          </div>
          <SaTable
            variant="flush"
            compact
            headerClassName="bg-transparent text-[11px] font-semibold normal-case tracking-normal text-[#8AA4B8]"
            headers={[
              'Domain',
              'Enrolled Students',
              <span key="da" className="text-[#22C55E]">Active (%)</span>,
              'Avg Progress',
              'Avg Assessment',
              <span key="dn" className="text-[#F78A3A]">Needs Attention</span>,
              <span key="dr" className="text-[#EF4444]">At Risk</span>,
            ]}
            rows={domainRows.map((r) => {
              const meta = DOMAIN_ICONS[domainIconKey(r.label)] ?? DOMAIN_ICONS.ai;
              const Icon = meta.Icon;
              return [
                <span key={`${r.key}-d`} className="inline-flex items-center gap-2 font-medium text-[#1A4B7C]">
                  <span
                    className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full"
                    style={{ background: meta.bg, color: meta.color }}
                  >
                    <Icon className="h-3.5 w-3.5" fill="currentColor" />
                  </span>
                  {r.label}
                </span>,
                r.enrolled,
                <span key={`${r.key}-a`} className="font-semibold text-[#22C55E]">
                  {r.activePct}%
                </span>,
                `${r.avgProgress}%`,
                r.avgAssessment == null ? '—' : `${r.avgAssessment}%`,
                <span key={`${r.key}-na`} className="font-semibold text-[#F78A3A]">
                  {r.needsAttention}
                </span>,
                <span key={`${r.key}-ar`} className="font-semibold text-[#EF4444]">
                  {r.atRisk}
                </span>,
              ];
            })}
          />
          <SaPagination
            page={domainPage}
            pageSize={TABLE_PAGE_SIZE}
            total={data.domainOverview.length}
            onPageChange={setDomainPage}
            label="domains"
          />
        </SaPanel>
      </div>

      {grade !== 'all' ? (
        <SaPanel className="mb-6">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-[15px] font-bold text-[#1A4B7C]">
              Section-wise Overview <InfoDot />
            </h2>
            <FilterChip>{gradeLabel}</FilterChip>
          </div>
          {data.sectionOverview.length === 0 ? (
            <p className="text-sm text-[#5E7A90]">No sections for this grade.</p>
          ) : (
            <SaTable
              variant="flush"
              compact
              headerClassName="bg-transparent text-[11px] font-semibold normal-case tracking-normal text-[#8AA4B8]"
              headers={[
                'Section',
                'Enrolled Students',
                'Active (%)',
                'Avg Progress',
                'Avg Assessment',
                'Needs Attention',
                'At Risk',
              ]}
              rows={data.sectionOverview.map((r) => {
                const activeCount = r.activeCount ?? 0;
                const attentionPct = r.needsAttentionPct ?? 0;
                const riskPct = r.atRiskPct ?? 0;
                return [
                  <span key={`${r.key}-s`} className="font-semibold text-[#1A4B7C]">{r.label}</span>,
                  r.enrolled,
                  <span key={`${r.key}-a`} className="font-semibold text-[#22C55E]">
                    {activeCount} ({r.activePct}%)
                  </span>,
                  `${r.avgProgress}%`,
                  r.avgAssessment == null ? '—' : `${r.avgAssessment}%`,
                  <span key={`${r.key}-na`} className="font-semibold text-[#F78A3A]">
                    {r.needsAttention} ({attentionPct}%)
                  </span>,
                  <span key={`${r.key}-ar`} className="font-semibold text-[#EF4444]">
                    {r.atRisk} ({riskPct}%)
                  </span>,
                ];
              })}
            />
          )}
        </SaPanel>
      ) : null}

      {/* Content + Chapter + Assessment */}
      <div className="mb-6 grid gap-4 xl:grid-cols-3">
        <SaPanel>
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 className="text-[15px] font-bold text-[#1A4B7C]">Content Engagement</h2>
            <FilterChip>{rangeLabel}</FilterChip>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: 'Videos Watched', value: data.content.videos, delta: data.content.videosDeltaPct, Icon: Play },
              { label: 'E-book Opens', value: data.content.ebooks, delta: data.content.ebooksDeltaPct, Icon: FileText },
              { label: 'DIY Submissions', value: data.content.diy, delta: data.content.diyDeltaPct, Icon: FlaskConical },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-lg bg-[#EAF6FD] px-3.5 py-3"
              >
                <div className="mb-2 flex items-center gap-2">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#3B9AE0] shadow-sm">
                    <item.Icon className="h-4 w-4" fill="currentColor" />
                  </span>
                  <p className="text-[12px] font-semibold leading-tight text-[#5E7A90]">{item.label}</p>
                </div>
                <p className="text-[26px] font-extrabold leading-none tracking-tight text-[#123B6D]">
                  {item.value.toLocaleString()}
                </p>
                <p className="mt-1.5 text-[11px] leading-snug">
                  <span className={item.delta < 0 ? 'font-bold text-[#E11D48]' : 'font-bold text-[#16A34A]'}>
                    {item.delta > 0 ? '↑' : item.delta < 0 ? '↓' : '→'} {Math.abs(item.delta)}%
                  </span>{' '}
                  <span className="text-[#8AA4B8]">{vsPreviousLabel}</span>
                </p>
              </div>
            ))}
          </div>
        </SaPanel>

        <SaPanel>
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-[15px] font-bold text-[#1A4B7C]">
              Chapter Status <InfoDot />
            </h2>
            <FilterChip>{gradeLabel}</FilterChip>
          </div>
          <SaDonutChart
            centerValue={`${data.chapterStatus.completedPct}%`}
            centerLabel="Chapters Completed"
            segments={[
              { label: 'Completed', value: data.chapterStatus.completedPct, color: '#3DCC7A' },
              { label: 'In Progress', value: data.chapterStatus.inProgressPct, color: '#12B5A7' },
              { label: 'Not Started', value: data.chapterStatus.notStartedPct, color: '#B5D8F5' },
            ]}
          />
        </SaPanel>

        <SaPanel>
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-[15px] font-bold text-[#1A4B7C]">
              Assessment Performance <InfoDot />
            </h2>
            <FilterChip>{gradeLabel}</FilterChip>
          </div>
          <div className="mb-3 flex items-end justify-between gap-3">
            <div>
              <p className="text-[32px] font-extrabold leading-none tracking-tight text-[#123B6D]">
                {data.assessmentByGrade.schoolAvg}%
              </p>
              <p className="mt-1 text-[12px] font-medium text-[#8AA4B8]">Average of Highest Scores</p>
            </div>
            <p className="pb-1 text-right text-[12px] leading-snug">
              {data.assessmentByGrade.deltaPp == null ? (
                <span className="text-[#8AA4B8]">Average by grade</span>
              ) : (
                <>
                  <span
                    className={cn(
                      'font-bold',
                      data.assessmentByGrade.deltaPp < 0 ? 'text-[#E11D48]' : 'text-[#16A34A]',
                    )}
                  >
                    {data.assessmentByGrade.deltaPp > 0 ? '↑' : data.assessmentByGrade.deltaPp < 0 ? '↓' : '→'}{' '}
                    {Math.abs(data.assessmentByGrade.deltaPp)} pp
                  </span>
                  <span className="block text-[#8AA4B8]">
                    {data.assessmentByGrade.comparisonLabel
                      ? `vs ${data.assessmentByGrade.comparisonLabel}`
                      : vsPreviousLabel}
                  </span>
                </>
              )}
            </p>
          </div>
          <SaBarChart
            labels={data.assessmentByGrade.labels}
            values={data.assessmentByGrade.values}
            color="#12B5A7"
            height={188}
            yMax={100}
            yTickFormat={(v) => `${Math.round(v)}%`}
            valueFormat={(v) => `${Math.round(v)}%`}
            seriesLabel="Average"
          />
        </SaPanel>
      </div>

      {/* Attention + Top performers */}
      <div className="mb-6 grid gap-4 xl:grid-cols-5">
        <SaPanel className="xl:col-span-3">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-[15px] font-bold text-[#1A4B7C]">
              Students Requiring Attention <InfoDot />
            </h2>
            <FilterChip>{rangeLabel}</FilterChip>
          </div>
          <div className="mb-3 flex flex-wrap gap-2">
            {attentionTabs.map(({ value, label, count }) => (
              <button
                key={value}
                type="button"
                onClick={() => {
                  setAttentionFilter(value);
                  setAttentionPage(1);
                }}
                className={cn(
                  'rounded-full px-3 py-1 text-[11.5px] font-semibold transition',
                  attentionFilter === value
                    ? 'bg-[#0E9F6E] text-white'
                    : 'border border-[#E2EBF2] bg-white text-[#64748B] hover:border-[#CBD9E4] hover:text-[#3D5A73]',
                )}
              >
                {label} ({count})
              </button>
            ))}
          </div>
          <SaTable
            compact
            stickyLastColumn
            headerClassName="bg-[#EAF4FB] text-[11.5px] font-semibold normal-case tracking-normal text-[#1A4B7C]"
            headerCellClassName="whitespace-nowrap px-3 py-2.5 align-middle"
            cellClassName="whitespace-nowrap px-3 py-2.5 text-[12px]"
            headers={['Name', 'Grade', 'Section', 'Status', 'Reason', 'Last Active', 'Actions']}
            rows={attentionRows.map((s) => [
              <span key={`${s.id}-n`} className="font-medium text-[#1A4B7C]">
                {s.name}
              </span>,
              s.grade,
              s.section,
              <SaBadge key={`${s.id}-st`} tone={s.status === 'At Risk' ? 'danger' : 'warn'}>
                {s.status}
              </SaBadge>,
              <span key={`${s.id}-r`} className="font-medium text-[#EF4444]">
                {formatReasons(s.reasons)}
              </span>,
              <span key={`${s.id}-la`} className="text-[#6B8299]">
                {s.lastActive}
              </span>,
              <button
                key={`${s.id}-view`}
                type="button"
                className="font-semibold text-[#3B9AE0] hover:text-[#1A7CC4] hover:underline"
                onClick={() => setProfile(s)}
              >
                View
              </button>,
            ])}
          />
          {attention && attention.attentionTotal === 0 ? (
            <p className="mt-3 text-sm font-medium text-emerald-700">
              No students match this attention filter — great signal.
            </p>
          ) : null}
          <SaPagination
            page={attentionPage}
            pageSize={TABLE_PAGE_SIZE}
            total={attention?.attentionTotal ?? 0}
            onPageChange={setAttentionPage}
            label="students"
          />
        </SaPanel>

        <SaPanel className="xl:col-span-2">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-[15px] font-bold text-[#1A4B7C]">
              Top Performing Students <InfoDot />
            </h2>
          </div>
          <SaTable
            compact
            headerClassName="bg-[#EAF4FB] text-[11.5px] font-semibold normal-case tracking-normal text-[#1A4B7C]"
            headerCellClassName="whitespace-nowrap px-3 py-2.5 align-middle"
            cellClassName="whitespace-nowrap px-3 py-2.5 text-[12px]"
            headers={['Name', 'Grade', 'Section', 'Progress', 'Assessment']}
            rows={(topStudents?.students ?? []).map((s) => [
              <span key={`${s.id}-n`} className="font-medium text-[#1A4B7C]">
                {s.name}
              </span>,
              s.grade,
              s.section,
              <span key={`${s.id}-p`} className="font-bold text-[#16A34A]">
                {s.progress}%
              </span>,
              s.assessment == null ? (
                '—'
              ) : (
                <span key={`${s.id}-a`} className="font-bold text-[#16A34A]">
                  {s.assessment}%
                </span>
              ),
            ])}
          />
          <SaPagination
            page={topPage}
            pageSize={TOP_PAGE_SIZE}
            total={topStudents?.total ?? 0}
            onPageChange={setTopPage}
            label="students"
          />
        </SaPanel>
      </div>

      {/* Bottom row */}
      <div className="mb-6 grid gap-4 xl:grid-cols-3">
        <SaPanel>
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 text-[15px] font-bold text-[#1A4B7C]">
              Student Engagement Status <InfoDot />
            </h2>
            <FilterChip>{rangeLabel}</FilterChip>
          </div>
          <SaStackedBarChart
            normalize
            showSegmentLabels
            legendPosition="top"
            height={230}
            labels={data.engagementStatus.labels}
            series={[
              {
                key: 'returning',
                label: 'Returning',
                color: '#0E7490',
                labelColor: '#FFFFFF',
                values: data.engagementStatus.returning,
              },
              {
                key: 'new',
                label: 'Newly Active',
                color: '#A7E8C5',
                labelColor: '#166534',
                values: data.engagementStatus.newlyActive,
              },
              {
                key: 'gone',
                label: 'No Longer Active',
                color: '#FDBA74',
                labelColor: '#9A3412',
                values: data.engagementStatus.noLongerActive,
              },
            ]}
          />
        </SaPanel>

        <SaPanel>
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-[15px] font-bold text-[#1A4B7C]">
              Platform Usage <InfoDot />
            </h2>
            <FilterChip>{rangeLabel}</FilterChip>
          </div>
          <div className="space-y-3">
            {platformUsage ? (
              <>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { label: 'Active now', value: String(platformUsage.activeNowCount) },
                    { label: 'Today', value: `${platformUsage.todayMinutes} min` },
                    { label: 'Period avg', value: `${platformUsage.averageMinutes} min` },
                  ].map((item) => (
                    <div key={item.label} className="rounded-lg bg-[#EAF6FD] px-2.5 py-2.5">
                      <p className="text-[11px] font-semibold text-[#5E7A90]">{item.label}</p>
                      <p className="mt-1 text-[16px] font-extrabold leading-none text-[#123B6D]">{item.value}</p>
                    </div>
                  ))}
                </div>
                {platformUsage.students.length === 0 ? (
                  <p className="text-sm text-[#5E7A90]">No students in this filter.</p>
                ) : (
                  <ul className="divide-y divide-[#E3EEF5]">
                    {platformUsage.students.map((student) => (
                      <li key={student.id} className="flex items-center justify-between gap-2 py-2">
                        <span className="min-w-0">
                          <span className="block truncate text-[12px] font-semibold text-[#1A4B7C]">
                            {student.name}
                          </span>
                          <span className="text-[11px] text-[#8AA4B8]">
                            Grade {student.grade} · {student.section}
                          </span>
                        </span>
                        <span className="shrink-0 text-right text-[11px] text-[#5E7A90]">
                          {student.activeNow ? <span className="font-bold text-[#16A34A]">On now · </span> : null}
                          {student.todayMinutes} min today
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
                <SaPagination
                  page={usagePage}
                  pageSize={USAGE_PAGE_SIZE}
                  total={platformUsage.total}
                  onPageChange={setUsagePage}
                  label="students"
                />
              </>
            ) : (
              <p className="text-sm text-[#5E7A90]">
                {platformUsageFailed ? 'Platform usage is unavailable.' : 'Loading platform usage…'}
              </p>
            )}
          </div>
        </SaPanel>

        <SaPanel>
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-[15px] font-bold text-[#1A4B7C]">
              <Lightbulb className="h-4 w-4 text-[#F5A623]" />
              Key Insights <InfoDot />
            </h2>
            <button
              type="button"
              className="text-[12px] font-semibold text-[#3B9AE0] hover:text-[#1A7CC4]"
              onClick={() => setInsightsOpen(true)}
            >
              View all
            </button>
          </div>
          {data.insights.length === 0 ? (
            <p className="text-sm text-[#5E7A90]">No insights for these filters.</p>
          ) : (
            <ul className="space-y-3.5">
              {data.insights.map((insight) => (
                <InsightRow key={insight.id} tone={insight.tone} text={insight.text} facts={insight.facts} />
              ))}
            </ul>
          )}
        </SaPanel>
      </div>

      <footer className="mb-2 flex flex-col gap-1 border-t border-[var(--sa-line)] pt-4 text-xs text-[var(--sa-muted)] sm:flex-row sm:items-center sm:justify-between">
        <p>
          Last updated: <strong className="text-[var(--sa-ink)]">{data.lastUpdated}</strong>
          {' · '}
          Data shown: {data.currentPeriodLabel}
          {' · '}
          Compared with: {data.comparisonPeriodLabel}
        </p>
        <p className="inline-flex items-center gap-2 font-semibold text-[var(--sa-ink)]">
          <span>Learn • Create • Transform</span>
        </p>
      </footer>

      <SaDrawer
        open={Boolean(profile)}
        onClose={() => setProfile(null)}
        title={profile ? profile.name : 'Student profile'}
        subtitle="Student Analytics Profile — progress, assessment, activity"
      >
        {profile ? (
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-lg border border-[var(--sa-line)] p-3">
                <p className="sa-label">Overall status</p>
                <p className="mt-1 font-display text-xl">{profile.status}</p>
              </div>
              <div className="rounded-lg border border-[var(--sa-line)] p-3">
                <p className="sa-label">Domain</p>
                <p className="mt-1 font-semibold">{profile.domain}</p>
              </div>
            </div>
            <div className="rounded-lg border border-[var(--sa-line)] p-3">
              <p className="sa-label">Risk reasons</p>
              <p className="mt-1 font-semibold">{profile.reasons.join(' · ')}</p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-lg border border-[var(--sa-line)] p-3">
                <p className="sa-label">Progress</p>
                <p className="mt-1 font-display text-2xl">{profile.progress}%</p>
                <p className="mt-1 text-xs text-[var(--sa-muted)]">
                  Grade avg {profile.gradeAvgProgress}% · behind{' '}
                  {profile.gradeAvgProgress > 0
                    ? Math.round(
                        ((profile.gradeAvgProgress - profile.progress) /
                          profile.gradeAvgProgress) *
                          100,
                      )
                    : '—'}
                  %
                </p>
              </div>
              <div className="rounded-lg border border-[var(--sa-line)] p-3">
                <p className="sa-label">Assessment (avg highest)</p>
                <p className="mt-1 font-display text-2xl">
                  {profile.assessment === null ? '—' : `${profile.assessment}%`}
                </p>
              </div>
            </div>
            <div className="rounded-lg border border-[var(--sa-line)] p-3">
              <p className="sa-label">Last qualifying activity</p>
              <p className="mt-1 font-semibold">{profile.lastActive}</p>
              <p className="mt-1 text-xs text-[var(--sa-muted)]">
                Grade {profile.grade}
                {profile.section} · {year}
              </p>
            </div>
          </div>
        ) : null}
      </SaDrawer>

      <SaDrawer
        open={insightsOpen}
        onClose={() => setInsightsOpen(false)}
        title="Key Insights"
        subtitle="Filtered by active Academic Year, Grade, Section, and Date Range"
      >
        <ul className="space-y-3.5">
          {data.insights.map((insight) => (
            <InsightRow key={insight.id} tone={insight.tone} text={insight.text} facts={insight.facts} />
          ))}
        </ul>
      </SaDrawer>

    </div>
  );
}
