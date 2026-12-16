/**
 * Student Home Dashboard — Web (FE1/FE2 W3)
 * Source: specs/uiux.md §4 Student Screens — Home
 * Sections: XP bar + streak · Edibot recommendation card · Recent projects · Leaderboard snippet
 * TODO W3: Replace stub data with React Query hooks → /api/student/me, /api/projects, /api/leaderboard
 */
import { Card, CardHeader, CardTitle, CardContent } from '@edinnoverse/ui';
import { Button } from '@edinnoverse/ui';

const STUB_USER = { name: 'Anand', level: 4, xp: 340, xpNext: 500, streak: 7, domain: 'Aeronautics' };
const STUB_PROJECTS = [
  { id: 1, title: 'Obstacle Avoiding Robot', domain: 'Robotics', difficulty: 'Beginner', status: 'In Progress', progress: 60 },
  { id: 2, title: 'Smart Irrigation System', domain: 'Agriculture', difficulty: 'Intermediate', status: 'Completed', progress: 100 },
  { id: 3, title: 'Line Follower Bot', domain: 'Robotics', difficulty: 'Beginner', status: 'Not Started', progress: 0 },
];
const STUB_LEADERS = [
  { rank: 1, name: 'Priya S.', xp: 820, badge: '🥇' },
  { rank: 2, name: 'Rahul M.', xp: 750, badge: '🥈' },
  { rank: 3, name: 'Anand P.', xp: 340, badge: '🥉', isMe: true },
  { rank: 4, name: 'Sneha K.', xp: 290, badge: '' },
  { rank: 5, name: 'Dev T.', xp: 210, badge: '' },
];

const statusColor: Record<string, string> = {
  'In Progress': 'bg-blue-100 text-blue-700',
  'Completed':   'bg-green-100 text-green-700',
  'Not Started': 'bg-gray-100 text-gray-500',
};

export default function DashboardPage() {
  const xpPct = Math.round((STUB_USER.xp / STUB_USER.xpNext) * 100);

  return (
    <div className="p-6 max-w-7xl mx-auto flex flex-col gap-6">

      {/* Greeting + XP row */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-[length:var(--font-size-h2)] font-bold text-[var(--color-text-heading)]">
            Hey {STUB_USER.name} 👋
          </h1>
          <p className="text-[length:var(--font-size-body)] text-[var(--color-text-body)] mt-0.5">
            Keep building — your next level is close!
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-2xl" title="Active streak">🔥</span>
          <span className="font-bold text-[var(--color-cta-orange)]">{STUB_USER.streak} day streak</span>
        </div>
      </div>

      {/* XP Progress Card */}
      <Card variant="stat" className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <span className="text-[length:var(--font-size-caption)] font-semibold text-[var(--color-text-body)] uppercase tracking-wide">
            Level {STUB_USER.level}
          </span>
          <span className="text-[length:var(--font-size-caption)] text-[var(--color-text-body)]">
            {STUB_USER.xp} / {STUB_USER.xpNext} XP
          </span>
        </div>
        <div className="h-3 rounded-full bg-[var(--color-border)] overflow-hidden">
          <div
            className="h-full rounded-full bg-[var(--color-xp-gold)] transition-all duration-500"
            style={{ width: `${xpPct}%` }}
          />
        </div>
        <p className="text-[length:var(--font-size-caption)] text-[var(--color-text-body)]">
          {STUB_USER.xpNext - STUB_USER.xp} XP to Level {STUB_USER.level + 1}
        </p>
      </Card>

      {/* Main grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Left — 2/3 width */}
        <div className="lg:col-span-2 flex flex-col gap-6">

          {/* Edibot Recommendation */}
          <Card variant="glass" className="flex gap-4 items-start border border-[var(--color-brand-blue)]/20">
            <span className="text-5xl flex-shrink-0">🤖</span>
            <div className="flex flex-col gap-1">
              <p className="text-[length:var(--font-size-caption)] font-bold text-[var(--color-brand-blue)] uppercase tracking-wide">
                Edibot recommends
              </p>
              <p className="text-[length:var(--font-size-body)] font-semibold text-[var(--color-text-heading)]">
                Based on your {STUB_USER.domain} interest
              </p>
              <p className="text-[length:var(--font-size-body)] text-[var(--color-text-body)]">
                Try the <strong>Drone Navigation Challenge</strong> — it matches your skill level and domain perfectly.
              </p>
              <Button variant="primary" size="sm" className="mt-2 w-fit">
                View Project
              </Button>
            </div>
          </Card>

          {/* Recent Projects */}
          <Card variant="content">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>My Projects</CardTitle>
              <Button variant="ghost" size="sm">View All →</Button>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col divide-y divide-[var(--color-border)]">
                {STUB_PROJECTS.map((p) => (
                  <div key={p.id} className="py-3 flex items-center gap-4">
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-[var(--color-text-heading)] truncate">{p.title}</p>
                      <p className="text-[length:var(--font-size-caption)] text-[var(--color-text-body)]">
                        {p.domain} · {p.difficulty}
                      </p>
                    </div>
                    <span className={`text-xs font-medium px-2 py-1 rounded-full whitespace-nowrap ${statusColor[p.status]}`}>
                      {p.status}
                    </span>
                    {p.progress > 0 && (
                      <div className="w-20 h-1.5 rounded-full bg-[var(--color-border)] overflow-hidden flex-shrink-0">
                        <div
                          className="h-full rounded-full bg-[var(--color-cta-orange)]"
                          style={{ width: `${p.progress}%` }}
                        />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right — 1/3 width */}
        <div className="flex flex-col gap-6">

          {/* Leaderboard snippet */}
          <Card variant="content">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Leaderboard</CardTitle>
              <Button variant="ghost" size="sm">Full →</Button>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col gap-2">
                {STUB_LEADERS.map((l) => (
                  <div
                    key={l.rank}
                    className={`flex items-center gap-3 px-3 py-2 rounded-[var(--radius-md)] ${l.isMe ? 'bg-[var(--color-cta-orange)]/10 border border-[var(--color-cta-orange)]/30' : ''}`}
                  >
                    <span className="text-base w-6 text-center">{l.badge || `#${l.rank}`}</span>
                    <span className={`flex-1 text-[length:var(--font-size-body)] ${l.isMe ? 'font-bold text-[var(--color-text-heading)]' : 'text-[var(--color-text-body)]'}`}>
                      {l.name} {l.isMe && <span className="text-[var(--color-cta-orange)]">(You)</span>}
                    </span>
                    <span className="text-[length:var(--font-size-caption)] font-semibold text-[var(--color-xp-gold)]">
                      {l.xp} XP
                    </span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Quick stats */}
          <Card variant="stat" className="flex flex-col gap-3">
            <CardTitle>Quick Stats</CardTitle>
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: 'Projects', value: '3', icon: '🧪' },
                { label: 'Badges',   value: '5', icon: '🏅' },
                { label: 'Streak',   value: `${STUB_USER.streak}d`, icon: '🔥' },
                { label: 'Rank',     value: '#3',  icon: '📊' },
              ].map((s) => (
                <div key={s.label} className="flex flex-col items-center gap-1 bg-[var(--color-bg-primary)] rounded-[var(--radius-md)] p-3">
                  <span className="text-2xl">{s.icon}</span>
                  <span className="font-bold text-[var(--color-text-heading)]">{s.value}</span>
                  <span className="text-[length:var(--font-size-caption)] text-[var(--color-text-body)]">{s.label}</span>
                </div>
              ))}
            </div>
          </Card>

        </div>
      </div>
    </div>
  );
}
