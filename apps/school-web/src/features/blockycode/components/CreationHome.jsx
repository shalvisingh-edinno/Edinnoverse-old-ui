/* Edinno Studio creation home — custom 3D icons + theme toggle.
   Import the files so they bundle with whichever app hosts the studio
   (student portal or school admin). Root paths like /blockycode/... only
   exist on the student app's public folder. */
import { CREATION_TYPES } from '../creation/creationCatalog.js';
import iconGames from '../assets/creation/icon-games.png';
import iconHardware from '../assets/creation/icon-hardware.png';
import iconWebsites from '../assets/creation/icon-websites.png';
import iconApps from '../assets/creation/icon-apps.png';
import iconAi from '../assets/creation/icon-ai.png';
import iconDesign3d from '../assets/creation/icon-design3d.png';

const ICONS = {
  games: iconGames.src || iconGames,
  hardware: iconHardware.src || iconHardware,
  websites: iconWebsites.src || iconWebsites,
  apps: iconApps.src || iconApps,
  ai: iconAi.src || iconAi,
  design3d: iconDesign3d.src || iconDesign3d,
};

export default function CreationHome({ onPick, dark, onToggleDark, onLeave, highlightedId = null }) {
  return (
    <div id="creation-home" role="main" aria-label="Choose what to create">
      <div className="creation-home-bg" aria-hidden="true" />
      <div className="creation-home-glow" aria-hidden="true" />

      <header className="creation-home-top">
        <div className="creation-home-brand">
          <span className="creation-home-mark" aria-hidden="true">
            <svg viewBox="0 0 32 32">
              <defs>
                <linearGradient id="edinno-mark" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#4C97FF" />
                  <stop offset="100%" stopColor="#7C5CFF" />
                </linearGradient>
              </defs>
              <rect width="32" height="32" rx="10" fill="url(#edinno-mark)" />
              <path d="M9 16h14M16 9v14" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" />
              <circle cx="16" cy="16" r="4" fill="#B8F0FF" />
            </svg>
          </span>
          <div>
            <strong>Edinno Studio</strong>
            <span>Create · Build · Learn</span>
          </div>
        </div>

        <div className="creation-home-actions">
        {onLeave && (
          <button type="button" className="hdr-btn grey" onClick={onLeave} aria-label="Back to dashboard">
            ← Back
          </button>
        )}
        <button
          type="button"
          className={'creation-theme-toggle' + (dark ? ' is-dark' : '')}
          onClick={onToggleDark}
          aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
          title={dark ? 'Light mode' : 'Dark mode'}
        >
          <span className="creation-theme-icon" aria-hidden="true">
            {dark ? (
              <svg viewBox="0 0 24 24"><path fill="currentColor" d="M12 4.5a1 1 0 0 1 1 1V7a1 1 0 1 1-2 0V5.5a1 1 0 0 1 1-1Zm0 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm7.5-2.5a1 1 0 1 1 0-2H21a1 1 0 1 1 0 2h-1.5ZM3 12a1 1 0 0 1 1-1h1.5a1 1 0 1 1 0 2H4a1 1 0 0 1-1-1Zm14.95 5.364a1 1 0 0 1 0-1.414l1.06-1.06a1 1 0 1 1 1.415 1.414l-1.061 1.06a1 1 0 0 1-1.414 0ZM4.575 6.05a1 1 0 0 1 1.414 0l1.06 1.061A1 1 0 0 1 5.636 8.525L4.575 7.465a1 1 0 0 1 0-1.415Zm12.728-1.415a1 1 0 0 1 1.414 0l1.061 1.06a1 1 0 0 1-1.414 1.415l-1.061-1.06a1 1 0 0 1 0-1.415ZM5.636 15.475a1 1 0 0 1 1.414 1.414L5.99 17.95a1 1 0 1 1-1.415-1.414l1.061-1.061ZM12 17a1 1 0 0 1 1 1v1.5a1 1 0 1 1-2 0V18a1 1 0 0 1 1-1Z" /></svg>
            ) : (
              <svg viewBox="0 0 24 24"><path fill="currentColor" d="M15.5 3.5a1 1 0 0 1 1.2 1.35A7.5 7.5 0 1 0 19.15 14.3a1 1 0 0 1 1.35 1.2A9.5 9.5 0 1 1 15.5 3.5Z" /></svg>
            )}
          </span>
          <span className="creation-theme-label">{dark ? 'Light' : 'Dark'}</span>
        </button>
        </div>
      </header>

      <section className="creation-home-hero">
        <h1>What do you want to create today?</h1>
      </section>

      <div className="creation-home-grid">
        {CREATION_TYPES.map((item, index) => {
          const locked = !!item.comingSoon;
          const selected = !locked && highlightedId === item.id;
          return (
            <button
              key={item.id}
              type="button"
              className={
                `creation-card creation-card--${item.id}`
                + (locked ? ' is-coming-soon' : '')
                + (selected ? ' is-selected' : '')
              }
              style={{
                '--card-accent': item.accent,
                '--card-soft': item.accentSoft,
                '--card-deep': item.accentDeep,
                '--card-delay': `${index * 45}ms`,
              }}
              disabled={locked}
              aria-disabled={locked}
              aria-pressed={selected || undefined}
              title={locked ? `${item.title} — Coming soon` : undefined}
              onClick={() => { if (!locked) onPick(item.id); }}
            >
              <span className="creation-card-scene">
                <img
                  className="creation-card-icon-img"
                  src={ICONS[item.id]}
                  alt=""
                  draggable={false}
                />
                <span className="creation-card-shine" aria-hidden="true" />
                <span className="creation-card-badge">{item.hint}</span>
              </span>
              <span className="creation-card-body">
                <span className="creation-card-copy">
                  <span className="creation-card-title">{item.title}</span>
                  <span className="creation-card-desc">{item.description}</span>
                </span>
                <span className="creation-card-cta">
                  <span>{locked ? 'Coming soon' : 'Start creating'}</span>
                  {!locked && <span className="creation-card-arrow" aria-hidden="true">→</span>}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
