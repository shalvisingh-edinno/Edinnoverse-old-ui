import { useMemo, useState } from 'react';
import { SPRITE_LIBRARY } from '../sprites/spriteLibrary.js';

export default function SpriteLibrary({ open, onClose, onPick }) {
  const [categoryId, setCategoryId] = useState(SPRITE_LIBRARY[0]?.id || 'all');
  const [search, setSearch] = useState('');

  const category = useMemo(
    () => SPRITE_LIBRARY.find((c) => c.id === categoryId) || SPRITE_LIBRARY[0],
    [categoryId],
  );

  const sprites = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = category?.sprites || [];
    if (!q) return list;
    return list.filter((s) => {
      const hay = [s.name, s.id, ...(s.tags || [])].join(' ').toLowerCase();
      return hay.includes(q);
    });
  }, [category, search]);

  if (!open) return null;

  return (
    <div
      id="sprite-library-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Choose a Sprite"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div id="sprite-library">
        <div className="sprite-lib-head">
          <h2>Choose a Sprite</h2>
          <button type="button" className="sprite-lib-close" onClick={onClose} aria-label="Close">×</button>
        </div>

        <div className="sprite-lib-search">
          <span>🔎</span>
          <input
            type="search"
            placeholder="Search sprites…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search sprites"
            autoFocus
          />
        </div>

        <div className="sprite-lib-body">
          <nav className="sprite-lib-cats" aria-label="Sprite categories">
            {SPRITE_LIBRARY.map((cat) => (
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
            {sprites.length === 0 && (
              <p className="sprite-lib-empty">No sprites match your search.</p>
            )}
            {sprites.map((sprite) => (
              <button
                key={sprite.id}
                type="button"
                className="sprite-lib-card"
                role="listitem"
                onClick={() => onPick(sprite)}
                title={sprite.name}
              >
                <div className="sprite-lib-thumb">
                  {sprite.image ? (
                    <img src={sprite.image} alt="" />
                  ) : (
                    <span className="sprite-lib-emoji">{sprite.emoji || '🧩'}</span>
                  )}
                </div>
                <span className="sprite-lib-name">{sprite.name}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
