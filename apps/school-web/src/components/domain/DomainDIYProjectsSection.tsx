'use client';

import { useEffect, useState } from 'react';
import { useDomainTheme } from '@/context/DomainThemeContext';
import { getDomainSceneConfig } from '@/lib/domain-scene-config';

export interface DIYProjectCard {
  emoji: string;
  title: string;
  desc: string;
  domainLabel?: string;
  onClick?: () => void;
}

interface DomainDIYProjectsSectionProps {
  class6Projects: DIYProjectCard[];
  class7Projects: DIYProjectCard[];
  animateIn?: boolean;
  defaultDiyTab?: 'class6' | 'class7';
}

export function DomainDIYProjectsSection({
  class6Projects,
  class7Projects,
  animateIn = true,
  defaultDiyTab = 'class6',
}: DomainDIYProjectsSectionProps) {
  const [tab, setTab] = useState<'class6' | 'class7'>(defaultDiyTab);
  const { theme } = useDomainTheme();
  const scene = getDomainSceneConfig(theme.id);

  useEffect(() => {
    setTab(defaultDiyTab);
  }, [defaultDiyTab]);

  const projects = tab === 'class6' ? class6Projects : class7Projects;

  return (
    <section
      className={`domain-diy-section mb-8 transform transition-all duration-500 ${
        animateIn ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'
      }`}
    >
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="domain-icon-wrap h-16 w-16 text-3xl shadow-xl">{scene.labIcon}</div>
          <div>
            <p className="domain-text-muted text-xs font-bold uppercase tracking-[0.2em]">Hands-on Lab</p>
            <h2 className="domain-heading text-2xl font-bold md:text-3xl">DIY Projects</h2>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {(['class6', 'class7'] as const).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`domain-diy-tab rounded-xl px-6 py-3 text-sm font-bold transition-all duration-200 ${
                tab === key ? 'domain-diy-tab--active' : 'domain-diy-tab--inactive'
              }`}
            >
              {key === 'class6' ? 'Class 6' : 'Class 7'}
            </button>
          ))}
        </div>
      </div>

      <div className="relative grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        <div className="pointer-events-none absolute inset-0 overflow-hidden opacity-[0.05]" aria-hidden>
          {scene.equipmentIcons.slice(0, 3).map((icon, i) => (
            <span
              key={icon}
              className="domain-decor-float absolute text-6xl"
              style={{ top: `${15 + i * 28}%`, right: `${8 + i * 10}%`, animationDelay: `${i * 0.6}s` }}
            >
              {icon}
            </span>
          ))}
        </div>

        {projects.map((project, idx) => (
          <button
            key={`${tab}-${project.title}`}
            type="button"
            onClick={project.onClick}
            className="domain-diy-project-card group relative z-10 text-left transition-all duration-300"
            style={{ animationDelay: `${idx * 40}ms` }}
          >
            <div className="domain-icon-wrap mb-3 h-12 w-12 text-2xl shadow-md transition-transform group-hover:scale-110">
              {project.emoji}
            </div>
            <h4 className="domain-heading mb-1 text-sm font-bold leading-snug">{project.title}</h4>
            {project.domainLabel && (
              <span className="domain-diy-domain-badge mb-2 inline-flex max-w-full">
                {project.domainLabel}
              </span>
            )}
            <p className="domain-text-muted text-xs leading-relaxed">{project.desc}</p>
            <span className="domain-diy-start-badge mt-3 inline-flex opacity-0 transition-opacity group-hover:opacity-100">
              Start →
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}
