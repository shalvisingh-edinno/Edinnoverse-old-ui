/** Deterministic preview trend series for School Admin charts. */

export type TrendPoint = {
  label: string;
  active: number;
  inactive: number;
  videos: number;
  diy: number;
  watchMins: number;
  assessments: number;
};

export type TrendInsight = {
  id: string;
  tone: 'up' | 'down' | 'flat';
  title: string;
  detail: string;
};

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function seriesNoise(seed: number, i: number): number {
  const x = Math.sin(seed * 0.001 + i * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

function labelsForRange(rangeDays: string, customFrom: string, customTo: string): string[] {
  if (rangeDays === '7') {
    return ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  }
  if (rangeDays === 'custom') {
    const from = new Date(customFrom);
    const to = new Date(customTo);
    const days = Math.max(
      5,
      Math.min(12, Math.round((to.getTime() - from.getTime()) / (1000 * 60 * 60 * 24)) || 8),
    );
    return Array.from({ length: days }, (_, i) => `D${i + 1}`);
  }
  return ['W1', 'W2', 'W3', 'W4', 'W5'];
}

export function buildTrendSeries(input: {
  year: string;
  rangeDays: string;
  customFrom?: string;
  customTo?: string;
  activeStudents: number;
  inactiveStudents: number;
  videos: number;
  diy: number;
  watchMins: number;
  assessments: number;
}): { points: TrendPoint[]; insights: TrendInsight[] } {
  const labels = labelsForRange(
    input.rangeDays,
    input.customFrom ?? '2026-07-01',
    input.customTo ?? '2026-08-01',
  );
  const seed = hashSeed(`${input.year}|${input.rangeDays}|${labels.length}`);
  const n = labels.length;

  const points: TrendPoint[] = labels.map((label, i) => {
    const t = i / Math.max(1, n - 1);
    const wave = 0.82 + 0.28 * Math.sin(t * Math.PI * 1.4 + seed * 0.0001);
    const bump = 0.9 + 0.25 * seriesNoise(seed, i);
    const weekendDip = label === 'Sat' || label === 'Sun' ? 0.72 : 1;
    const factor = wave * bump * weekendDip;

    return {
      label,
      active: Math.max(8, Math.round((input.activeStudents / n) * factor * 1.15)),
      inactive: Math.max(4, Math.round((input.inactiveStudents / n) * (1.35 - factor * 0.55))),
      videos: Math.max(2, Math.round((input.videos / n) * factor)),
      diy: Math.max(1, Math.round((input.diy / n) * factor * 1.05)),
      watchMins: Math.max(20, Math.round((input.watchMins / n) * factor)),
      assessments: Math.max(3, Math.round((input.assessments / n) * (0.85 + factor * 0.3))),
    };
  });

  const firstHalf = points.slice(0, Math.ceil(n / 2));
  const secondHalf = points.slice(Math.floor(n / 2));
  const avg = (arr: TrendPoint[], key: keyof TrendPoint) =>
    arr.reduce((sum, p) => sum + (typeof p[key] === 'number' ? (p[key] as number) : 0), 0) /
    Math.max(1, arr.length);

  const activeDelta = Math.round(
    ((avg(secondHalf, 'active') - avg(firstHalf, 'active')) / Math.max(1, avg(firstHalf, 'active'))) *
      100,
  );
  const videoDelta = Math.round(
    ((avg(secondHalf, 'videos') - avg(firstHalf, 'videos')) / Math.max(1, avg(firstHalf, 'videos'))) *
      100,
  );
  const diyDelta = Math.round(
    ((avg(secondHalf, 'diy') - avg(firstHalf, 'diy')) / Math.max(1, avg(firstHalf, 'diy'))) * 100,
  );

  const peakActive = points.reduce((best, p) => (p.active > best.active ? p : best), points[0]);
  const softDay = points.reduce((best, p) => (p.active < best.active ? p : best), points[0]);

  const insights: TrendInsight[] = [
    {
      id: 'active',
      tone: activeDelta > 2 ? 'up' : activeDelta < -2 ? 'down' : 'flat',
      title: `Active learners ${activeDelta > 0 ? '+' : ''}${activeDelta}%`,
      detail: `Comparing first vs second half of the selected window (${input.year}).`,
    },
    {
      id: 'video',
      tone: videoDelta > 2 ? 'up' : videoDelta < -2 ? 'down' : 'flat',
      title: `Video watches ${videoDelta > 0 ? '+' : ''}${videoDelta}%`,
      detail: `Peak activity on ${peakActive.label}; softest day ${softDay.label}.`,
    },
    {
      id: 'diy',
      tone: diyDelta > 2 ? 'up' : diyDelta < -2 ? 'down' : 'flat',
      title: `DIY submissions ${diyDelta > 0 ? '+' : ''}${diyDelta}%`,
      detail: 'Hands-on completion trend across the filtered period.',
    },
  ];

  return { points, insights };
}

export function pctChange(current: number, previous: number): number {
  if (previous <= 0) return current > 0 ? 100 : 0;
  return Math.round(((current - previous) / previous) * 100);
}
