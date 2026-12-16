'use client';

import type { DomainMission } from '@/lib/domain-missions';
import type { DomainTheme } from '@/lib/domain-themes';
import { DomainVisualDecor } from './DomainVisualDecor';
import { DomainSceneBackground } from './DomainSceneBackground';
import { DomainThemedButton } from './DomainThemedButton';

interface DomainMissionCardProps {
  mission: DomainMission;
  totalMissions: number;
  theme: DomainTheme;
  onLaunch?: () => void;
}

function WiringDiagram({ accent }: { accent: string }) {
  const nodes = [
    { x: 40, y: 50, r: 8 },
    { x: 120, y: 30, r: 6 },
    { x: 200, y: 60, r: 8 },
    { x: 280, y: 35, r: 6 },
    { x: 160, y: 100, r: 7 },
    { x: 80, y: 110, r: 6 },
    { x: 240, y: 105, r: 7 },
  ];

  return (
    <svg viewBox="0 0 320 140" className="h-full w-full" aria-hidden>
      <defs>
        <linearGradient id="wireGlow" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#67e8f9" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#f472b6" stopOpacity="0.8" />
        </linearGradient>
      </defs>
      {[
        'M40,50 L120,30 L200,60 L280,35',
        'M120,30 L160,100 L80,110',
        'M200,60 L240,105 L160,100',
        'M40,50 L80,110',
      ].map((path, index) => (
        <path
          key={path}
          d={path}
          fill="none"
          stroke="url(#wireGlow)"
          strokeWidth="2"
          strokeLinecap="round"
          className="domain-mission-wire"
          style={{ animationDelay: `${index * 0.4}s` }}
        />
      ))}
      {nodes.map((node, index) => (
        <circle
          key={index}
          cx={node.x}
          cy={node.y}
          r={node.r}
          fill="rgba(15,23,42,0.9)"
          stroke={accent}
          strokeWidth="2"
          className="domain-mission-node"
          style={{ animationDelay: `${index * 0.25}s` }}
        />
      ))}
    </svg>
  );
}

function BoardView({ components }: { components: DomainMission['componentKit'] }) {
  return (
    <div className="relative flex h-full min-h-[120px] items-center justify-center rounded-xl border border-white/15 bg-black/40 p-3">
      <div className="absolute inset-3 rounded-lg border border-dashed border-white/15" />
      <div className="relative grid grid-cols-3 gap-2">
        {components.slice(0, 3).map((component) => (
          <div
            key={component.name}
            className="flex flex-col items-center justify-center rounded-lg border border-white/15 bg-white/10 px-2 py-3 text-center"
          >
            <span className="text-lg">{component.emoji}</span>
            <span className="mt-1 text-[9px] font-semibold text-white/85">{component.name.split(' ')[0]}</span>
          </div>
        ))}
      </div>
      <span className="absolute bottom-2 right-2 rounded-full border border-white/20 bg-black/40 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white/70">
        Board View
      </span>
    </div>
  );
}

export function DomainMissionCard({ mission, totalMissions, theme, onLaunch }: DomainMissionCardProps) {
  const indexLabel = String(mission.index).padStart(2, '0');
  const totalLabel = String(totalMissions).padStart(2, '0');

  return (
    <article className="domain-mission-enter domain-mission-hover domain-border-animated overflow-hidden rounded-[1.75rem] p-[1px] transition-transform duration-500">
      <div className="domain-hero-panel relative h-full overflow-hidden rounded-[calc(1.75rem-1px)]">
        <DomainSceneBackground variant="mission" compact />
        <DomainVisualDecor variant="card" />
        <div className="domain-panel-overlay absolute inset-0" />

        <div className="relative z-10 grid grid-cols-1 gap-0 lg:grid-cols-[1fr_1.1fr]">
          <div className="flex flex-col justify-between gap-6 p-6 md:p-8 lg:p-10">
            <div>
              <div className="mb-6 flex items-start justify-between gap-4">
                <span className="domain-mission-index text-5xl font-bold md:text-6xl">
                  {indexLabel}
                  <span className="text-2xl opacity-60"> / {totalLabel}</span>
                </span>
                <span className="domain-badge rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-wider">
                  {mission.badge}
                </span>
              </div>

              <h3 className="domain-heading mb-3 text-3xl font-bold md:text-4xl">{mission.title}</h3>
              <p className="domain-text-muted mb-6 max-w-xl text-sm leading-relaxed md:text-base" style={{ color: 'var(--color-text-primary)', opacity: 0.9 }}>
                {mission.description}
              </p>

              <div className="mb-6 flex flex-wrap gap-2">
                <span className="domain-badge rounded-full px-3 py-1.5 text-xs font-bold">
                  {theme.icon} {theme.hubTitle.split(' ').slice(0, 2).join(' ')}
                </span>
                <span className="domain-badge rounded-full px-3 py-1.5 text-xs font-bold">
                  🎓 {mission.classLevel}
                </span>
                <span className="domain-badge rounded-full px-3 py-1.5 text-xs font-bold">
                  🔌 {mission.badge === 'PROGRAMMABLE' ? 'Coding' : 'No Coding'}
                </span>
              </div>

              <p className="text-sm domain-text-muted">
                Components: <span className="font-bold" style={{ color: 'var(--color-accent)' }}>{mission.componentsLabel}</span>
              </p>
            </div>

            <DomainThemedButton size="lg" onClick={onLaunch}>
              Launch Mission
            </DomainThemedButton>
          </div>

          <div className="domain-mission-side border-t p-4 backdrop-blur-sm md:p-6 lg:border-l lg:border-t-0" style={{ borderColor: 'var(--color-border)' }}>
            <div className="domain-mission-inset mb-4 rounded-2xl border p-4" style={{ borderColor: 'var(--color-border)' }}>
              <p className="domain-text-muted mb-1 text-[10px] font-bold uppercase tracking-[0.2em]">Wiring Diagram</p>
              <p className="mb-3 text-xs font-medium" style={{ color: 'var(--color-text-primary)' }}>{mission.wiringSubtitle}</p>
              <div className="domain-mission-diagram h-36 overflow-hidden rounded-xl border p-2" style={{ borderColor: 'var(--color-border)' }}>
                <WiringDiagram accent="var(--color-accent)" />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="domain-mission-inset rounded-2xl border p-4" style={{ borderColor: 'var(--color-border)' }}>
                <p className="domain-text-muted mb-3 text-[10px] font-bold uppercase tracking-[0.2em]">Component Kit</p>
                <div className="space-y-2">
                  {mission.componentKit.map((component) => (
                    <div
                      key={component.name}
                      className="flex items-center gap-3 rounded-xl border px-3 py-2"
                      style={{ borderColor: 'var(--color-border)', background: 'var(--icon-bg)' }}
                    >
                      <span className="domain-icon-wrap h-9 w-9 text-lg">
                        {component.emoji}
                      </span>
                      <span className="text-xs font-semibold" style={{ color: 'var(--color-text-primary)' }}>{component.name}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="domain-mission-inset rounded-2xl border p-4" style={{ borderColor: 'var(--color-border)' }}>
                <p className="domain-text-muted mb-3 text-[10px] font-bold uppercase tracking-[0.2em]">Final Assembled Board</p>
                <BoardView components={mission.componentKit} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
