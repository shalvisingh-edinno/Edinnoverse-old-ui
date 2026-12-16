import { useRef } from 'react';

export default function Header({
  creationTitle, onHome, onBack,
  projectName, onProjectNameChange,
  onSave, onLoadFile,
  onOpenArduinoUpload, showHardwareTools,
  dark, onToggleDark,
}){
  const fileInputRef = useRef(null);

  return (
    <header id="app-header">
      <div className="hdr-cluster hdr-left">
        {onBack && (
          <button type="button" className="hdr-btn grey" onClick={onBack} aria-label="Back to dashboard">
            ← Back
          </button>
        )}
        <button type="button" className="hdr-brand" onClick={onHome} title="Back to creation home">
          <span className="hdr-brand-mark" aria-hidden="true">
            <svg viewBox="0 0 28 28">
              <defs>
                <linearGradient id="hdr-edinno" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#4C97FF" />
                  <stop offset="100%" stopColor="#7C5CFF" />
                </linearGradient>
              </defs>
              <rect width="28" height="28" rx="8" fill="url(#hdr-edinno)" />
              <path d="M8 14h12M14 8v12" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
            </svg>
          </span>
          <span className="hdr-brand-text">
            <strong>Edinno Studio</strong>
            {creationTitle ? <em>{creationTitle}</em> : null}
          </span>
        </button>

        <label className="hdr-project-name">
          <span className="hdr-project-name-label">Project</span>
          <input
            type="text"
            value={projectName}
            onChange={(e) => onProjectNameChange(e.target.value)}
            placeholder="Untitled project"
            aria-label="Project name"
            maxLength={80}
          />
        </label>

        <button className="hdr-btn grey" data-tour="save" onClick={onSave} aria-label="Save project">💾 Save</button>
        <button
          className="hdr-btn grey"
          data-tour="load"
          onClick={() => fileInputRef.current?.click()}
          aria-label="Load project"
        >
          📂 Load
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".xml"
          style={{ display: 'none' }}
          onChange={(e) => {
            const f = e.target.files[0];
            if (f) onLoadFile(f);
            e.target.value = '';
          }}
        />

        {showHardwareTools && (
          <button
            className="hdr-btn accent"
            data-tour="upload-uno"
            onClick={onOpenArduinoUpload}
            aria-label="Upload to Arduino Uno over USB"
            title="Compile and flash the generated sketch to a physical Arduino Uno"
          >
            ⬆ Upload Uno
          </button>
        )}
      </div>

      <div className="hdr-cluster hdr-right">
        <button
          type="button"
          className={'hdr-theme-toggle' + (dark ? ' is-dark' : '')}
          onClick={onToggleDark}
          aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
          title={dark ? 'Light mode' : 'Dark mode'}
        >
          <span aria-hidden="true">{dark ? '☀️' : '🌙'}</span>
          <span>{dark ? 'Light' : 'Dark'}</span>
        </button>
      </div>
    </header>
  );
}
