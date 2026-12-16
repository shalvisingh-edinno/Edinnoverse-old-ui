/** Toolbar spanning the Blockly workspace left→right edge. */
export default function WorkspaceChrome({
  onHome, onUndo, onRedo,
  onZoom, onScreenshot,
  onOpenTutorial, onOpenSamples,
}) {
  return (
    <div className="workspace-chrome" role="toolbar" aria-label="Workspace tools">
      <div className="workspace-chrome-cluster workspace-chrome-left">
        <button type="button" className="hdr-btn grey" onClick={onHome} aria-label="Home">⌂ Home</button>
        <button type="button" className="hdr-btn grey" data-tour="undo" onClick={onUndo} aria-label="Undo">↩ Undo</button>
        <button type="button" className="hdr-btn grey" data-tour="redo" onClick={onRedo} aria-label="Redo">↪ Redo</button>
      </div>

      <div className="workspace-chrome-cluster workspace-chrome-right">
        <div className="workspace-chrome-stack">
          <div className="workspace-chrome-row">
            <button type="button" className="hdr-btn grey" data-tour="fit" onClick={onZoom} aria-label="Zoom to fit">🔍 Fit</button>
            <button type="button" className="hdr-btn grey" onClick={onScreenshot} aria-label="Screenshot">📸 Shot</button>
          </div>
          <div className="workspace-chrome-row">
            <button
              type="button"
              className="hdr-btn accent"
              data-tour="tutorial"
              onClick={onOpenTutorial}
              aria-label="Open platform tutorial"
            >
              📚 Tutorial
            </button>
            <button
              type="button"
              className="hdr-btn accent"
              data-tour="samples"
              onClick={onOpenSamples}
              aria-label="Open sample projects"
            >
              📦 Sample Projects
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
