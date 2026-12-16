import { useEffect, useMemo, useState } from 'react';
import {
  getSampleCategoriesForDomain,
  filterSampleProjectsForDomain,
  SAMPLE_PROJECTS,
} from '../projects/sampleProjects.js';

function brief(text, max = 72) {
  const t = String(text || '').trim();
  if (t.length <= max) return t;
  return t.slice(0, max).replace(/\s+\S*$/, '') + '…';
}

export default function SampleProjectsLibrary({ open, onClose, onPick, domain = 'games' }) {
  const [filterId, setFilterId] = useState('all');
  const [search, setSearch] = useState('');
  const [expandedId, setExpandedId] = useState(null);

  const categories = useMemo(() => getSampleCategoriesForDomain(domain), [domain]);
  const domainProjects = useMemo(
    () => filterSampleProjectsForDomain(domain, SAMPLE_PROJECTS),
    [domain],
  );

  useEffect(() => {
    if (!categories.some((c) => c.id === filterId)) setFilterId('all');
  }, [categories, filterId]);

  const projects = useMemo(() => {
    const q = search.trim().toLowerCase();
    return domainProjects.filter((p) => {
      if (filterId !== 'all') {
        const bucket = p.modality || p.category;
        if (bucket !== filterId && p.category !== filterId) return false;
      }
      if (!q) return true;
      const hay = [p.name, p.description, p.more, p.category, p.modality, ...(p.tags || [])].join(' ').toLowerCase();
      return hay.includes(q);
    });
  }, [domainProjects, filterId, search]);

  if (!open) return null;

  return (
    <div
      id="sample-projects-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Sample Projects"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div id="sample-projects">
        <div className="sample-proj-head">
          <h2>Sample Projects</h2>
          <div className="sample-proj-head-right">
            <div className="sample-proj-search">
              <span aria-hidden="true">🔎</span>
              <input
                type="search"
                placeholder="Search…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Search projects"
              />
            </div>
            <button type="button" className="sample-proj-close" onClick={onClose} aria-label="Close">×</button>
          </div>
        </div>

        <div className="sample-proj-filters" role="tablist" aria-label="Project filters">
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={cat.id === filterId}
              className={'sample-proj-filter' + (cat.id === filterId ? ' active' : '')}
              onClick={() => setFilterId(cat.id)}
            >
              {cat.name}
            </button>
          ))}
        </div>

        <div className="sample-proj-scroll" role="list">
          {projects.length === 0 && (
            <p className="sample-proj-empty">No projects match this filter.</p>
          )}
          <div className="sample-proj-grid">
            {projects.map((project) => {
              const isOpen = expandedId === project.id;
              return (
                <article
                  key={project.id}
                  className={'sample-proj-card' + (isOpen ? ' is-expanded' : '')}
                  role="listitem"
                >
                  <button
                    type="button"
                    className="sample-proj-thumb-btn"
                    onClick={() => onPick(project)}
                    aria-label={`Open ${project.name}`}
                  >
                    <img src={project.thumb} alt="" draggable={false} />
                  </button>
                  <div className="sample-proj-meta">
                    <h3>{project.name}</h3>
                    <p className="sample-proj-desc">
                      {isOpen ? (
                        <>
                          {project.description}{' '}
                          <span className="sample-proj-more-text">{project.more}</span>{' '}
                        </>
                      ) : (
                        <>{brief(project.description)} </>
                      )}
                      <button
                        type="button"
                        className="sample-proj-readmore"
                        onClick={() => setExpandedId(isOpen ? null : project.id)}
                      >
                        {isOpen ? 'Show less' : 'Read more'}
                      </button>
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
