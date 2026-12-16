/* Focused studio shell for creation types that are not the Games / Hardware Blockly IDE yet
   (Websites, Apps, 3D Design). Keeps Edinno look & feel; ready to plug real tools later. */
import { getCreationById } from '../creation/creationCatalog.js';

const STUDIO_COPY = {
  websites: {
    eyebrow: 'Website Studio',
    lead: 'Design pages, buttons and interactive web experiences.',
    panels: ['Pages', 'Layout', 'Style', 'Preview'],
    tip: 'Coming next: drag-and-drop website building — like a student web studio.',
  },
  apps: {
    eyebrow: 'App Studio',
    lead: 'Create your own apps and digital tools.',
    panels: ['Screens', 'Components', 'Logic', 'Preview'],
    tip: 'Coming next: build apps with screens, buttons, and simple logic.',
  },
  design3d: {
    eyebrow: '3D Design Studio',
    lead: 'Design objects, products and 3D worlds.',
    panels: ['Shapes', 'Materials', 'Camera', 'Export'],
    tip: 'Coming next: shape and export 3D models in your browser.',
  },
};

export default function CreationStudioShell({ creationId, onBackHome, onLeave }) {
  const creation = getCreationById(creationId);
  const copy = STUDIO_COPY[creationId] || {
    eyebrow: creation?.title || 'Studio',
    lead: creation?.description || '',
    panels: ['Tools', 'Canvas', 'Preview'],
    tip: 'This studio is ready for its own tools.',
  };

  return (
    <div className="studio-shell" style={{ '--studio-accent': creation?.accent || '#4C97FF' }}>
      <header className="studio-shell-bar">
        {onLeave && (
          <button type="button" className="hdr-btn grey" onClick={onLeave} aria-label="Back to dashboard">
            ← Back
          </button>
        )}
        <button type="button" className="hdr-btn grey" onClick={onBackHome}>
          ← Home
        </button>
        <div className="studio-shell-brand">
          <strong>Edinno Studio</strong>
          <span>{copy.eyebrow}</span>
        </div>
        <div className="studio-shell-actions">
          <button type="button" className="hdr-btn grey" disabled>Save</button>
          <button type="button" className="hdr-btn run" disabled>Preview</button>
        </div>
      </header>

      <div className="studio-shell-body">
        <aside className="studio-shell-rail" aria-label="Studio tools">
          {copy.panels.map((name) => (
            <button key={name} type="button" className="studio-shell-tool">
              <span className="studio-shell-tool-dot" />
              {name}
            </button>
          ))}
        </aside>

        <section className="studio-shell-canvas" aria-label="Studio workspace">
          <div className="studio-shell-stage">
            <div className="studio-shell-orb" aria-hidden="true" />
            <h2>{creation?.title}</h2>
            <p>{copy.lead}</p>
            <p className="studio-shell-tip">{copy.tip}</p>
            <button type="button" className="hdr-btn accent" onClick={onBackHome}>
              Choose something else
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
