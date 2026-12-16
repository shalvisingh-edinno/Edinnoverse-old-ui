import { useMemo, useState } from 'react';
import { BACKDROP_LIBRARY } from '../sprites/backdropLibrary.js';

export default function BackdropLibrary({ open, onClose, onPick }) {
  const [categoryId, setCategoryId] = useState('all');
  const [search, setSearch] = useState('');

  const category = useMemo(
    () => BACKDROP_LIBRARY.find((c) => c.id === categoryId) || BACKDROP_LIBRARY[0],
    [categoryId],
  );

  const backdrops = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = category?.backdrops || [];
    if (!q) return list;
    return list.filter((b) => {
      const hay = [b.name, b.id, b.category, ...(b.tags || [])].join(' ').toLowerCase();
      return hay.includes(q);
    });
  }, [category, search]);

  if (!open) return null;

  return (
    <div
      id="sprite-library-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Choose a Backdrop"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div id="sprite-library">
        <div className="sprite-lib-head">
          <h2>Choose a Backdrop</h2>
          <button type="button" className="sprite-lib-close" onClick={onClose} aria-label="Close">×</button>
        </div>

        <div className="sprite-lib-search">
          <span>🔎</span>
          <input
            type="search"
            placeholder="Search backdrops…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search backdrops"
            autoFocus
          />
        </div>

        <div className="sprite-lib-body">
          <nav className="sprite-lib-cats" aria-label="Backdrop categories">
            {BACKDROP_LIBRARY.map((cat) => (
              <button
                key={cat.id}
                type="button"
                className={'sprite-lib-cat' + (cat.id === categoryId ? ' active' : '')}
                onClick={() => setCategoryId(cat.id)}
              >
                {cat.name}
              </button>
            ))}
          </nav>

          <div className="sprite-lib-grid" role="list">
            {backdrops.length === 0 && (
              <p className="sprite-lib-empty">No backdrops match your search.</p>
            )}
            {backdrops.map((bd) => (
              <button
                key={bd.id}
                type="button"
                className="sprite-lib-card"
                role="listitem"
                onClick={() => onPick(bd)}
                title={bd.name}
              >
                <div className="sprite-lib-thumb sprite-lib-thumb-wide">
                  {bd.image ? (
                    <img src={bd.image} alt="" />
                  ) : (
                    <span className="sprite-lib-emoji">🖼️</span>
                  )}
                </div>
                <span className="sprite-lib-name">{bd.name}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
