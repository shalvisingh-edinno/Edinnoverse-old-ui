import { useEffect, useState, cloneElement, isValidElement } from 'react';
import {
  COSTUME_NAMES,
  IMAGE_COSTUMES,
  IMAGE_BACKDROPS,
  getSpriteOrder, getActiveSpriteId, getSpriteById,
  switchToSpriteUI, deleteSpriteUI, switchCostumeUI, addSpriteFromLibrary,
  getBackdrops, getActiveBackdropId, getActiveBackdropLabel,
  switchToBackdropUI, deleteBackdropUI, addBackdropFromLibrary,
  isKeyHeld, on,
} from '../engine/runtime.js';
import { findLibraryBackdrop } from '../sprites/backdropLibrary.js';
import SpriteLibrary from './SpriteLibrary.jsx';
import BackdropLibrary from './BackdropLibrary.jsx';

const COSTUME_EMOJI = {
  arrow: '⬆️', cat: '🐱', ball: '⚪', star: '⭐', robot: '🤖',
  spaceship: '🚀', bat: '🦇', coin: '🪙', heart: '❤️', explosion: '💥',
};

const KEY_LABELS = [
  ['ArrowUp', '↑'], ['ArrowDown', '↓'], ['ArrowLeft', '←'], ['ArrowRight', '→'],
  ['space', '␣'], ['w', 'W'], ['a', 'A'], ['s', 'S'], ['d', 'D'],
];

function CostumePanel({ version }){
  const active = getActiveSpriteId();
  const sprite = active ? getSpriteById(active) : null;
  const current = sprite ? sprite.costumes[sprite.costumeIndex] : null;
  const imageCostumes = Object.keys(IMAGE_COSTUMES);
  const showBuiltins = !current || !IMAGE_COSTUMES[current];

  return (
    <div className="panel-box" id="costume-panel">
      <h3>🎭 Costume</h3>
      <div id="costume-thumbs">
        {showBuiltins && COSTUME_NAMES.map((name) => (
          <div
            key={name}
            className={'costume-thumb' + (current === name ? ' active' : '')}
            title={name}
            onClick={() => switchCostumeUI(name)}
          >
            {COSTUME_EMOJI[name] || '❓'}
          </div>
        ))}
        {imageCostumes.map((name) => (
          <div
            key={name}
            className={'costume-thumb costume-thumb-img' + (current === name ? ' active' : '')}
            title={name}
            onClick={() => switchCostumeUI(name)}
          >
            <img src={IMAGE_COSTUMES[name]} alt={name} />
          </div>
        ))}
      </div>
      <small className="hint">Click to change the selected sprite&apos;s look.</small>
    </div>
  );
}

function SpritePanel({ version, onOpenLibrary }){
  const order = getSpriteOrder();
  const active = getActiveSpriteId();
  return (
    <div className="stage-asset-col" id="sprite-panel">
      <h3>Sprites</h3>
      <div className="stage-asset-selected">
        Selected: <strong>{active || '—'}</strong>
      </div>
      <div id="sprite-list" className="stage-asset-list">
        {order.map((id) => {
          const sp = getSpriteById(id);
          const costume = sp ? sp.costumes[sp.costumeIndex] : null;
          const img = costume && IMAGE_COSTUMES[costume];
          return (
            <div key={id} className={'sprite-chip' + (id === active ? ' active' : '')}>
              <span className="sprite-chip-main" onClick={() => switchToSpriteUI(id)}>
                {img
                  ? <img className="sprite-chip-img" src={img} alt="" />
                  : <span>🧩</span>}
                {id}
              </span>
              {order.length > 1 && (
                <button type="button" onClick={(e) => { e.stopPropagation(); deleteSpriteUI(id); }}>✕</button>
              )}
            </div>
          );
        })}
      </div>
      <button
        className="hdr-btn accent stage-asset-add"
        type="button"
        onClick={onOpenLibrary}
      >
        ➕ Add Sprite
      </button>
    </div>
  );
}

function BackdropPanel({ version, onOpenLibrary }){
  const list = getBackdrops();
  const active = getActiveBackdropId();
  const label = getActiveBackdropLabel();
  return (
    <div className="stage-asset-col" id="backdrop-panel">
      <h3>Backdrops</h3>
      <div className="stage-asset-selected">
        Selected: <strong>{label || active || '—'}</strong>
      </div>
      <div id="backdrop-list" className="stage-asset-list">
        {list.map((id) => {
          const hit = findLibraryBackdrop(id);
          const img = IMAGE_BACKDROPS[id] || (hit && hit.image);
          const name = hit ? hit.name : id;
          return (
            <div key={id} className={'sprite-chip backdrop-chip' + (id === active ? ' active' : '')}>
              <span className="sprite-chip-main" onClick={() => switchToBackdropUI(id)}>
                {img
                  ? <img className="sprite-chip-img backdrop-chip-img" src={img} alt="" />
                  : <span>🖼️</span>}
                {name}
              </span>
              {list.length > 1 && (
                <button type="button" onClick={(e) => { e.stopPropagation(); deleteBackdropUI(id); }}>✕</button>
              )}
            </div>
          );
        })}
      </div>
      <button
        className="hdr-btn accent stage-asset-add"
        type="button"
        onClick={onOpenLibrary}
      >
        ➕ Add Backdrop
      </button>
    </div>
  );
}

function KeyPanel(){
  const [, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 120);
    return () => clearInterval(id);
  }, []);
  return (
    <div className="panel-box" id="key-panel">
      <h3>⌨️ Keys Held</h3>
      <div id="key-indicator">
        {KEY_LABELS.map(([key, label]) => (
          <span key={key} className={'key-pill' + (isKeyHeld(key) ? ' held' : '')}>{label}</span>
        ))}
      </div>
    </div>
  );
}

function Tabs({ consoleLines, codeText }){
  const [tab, setTab] = useState('console');
  return (
    <div>
      <div id="output-tabs">
        <button className={'tab-btn' + (tab === 'console' ? ' active' : '')} onClick={() => setTab('console')}>📟 Console</button>
        <button className={'tab-btn' + (tab === 'code' ? ' active' : '')} onClick={() => setTab('code')}>📄 Code</button>
      </div>
      <pre id="console-output" style={{ display: tab === 'console' ? 'block' : 'none' }}>
        {consoleLines.map((l) => <div key={l.id} className={l.cls}>{l.msg}</div>)}
      </pre>
      <pre id="code-output" style={{ display: tab === 'code' ? 'block' : 'none' }}>{codeText}</pre>
    </div>
  );
}

export default function OutputPanel({
  canvasRef, showWelcomeTip, fps, coord, consoleLines, codeText, onRun, onStop,
  showDevPanels = false, hardwareStage = null,
}){
  const [version, setVersion] = useState(0);
  const [showLibrary, setShowLibrary] = useState(false);
  const [showBackdropLibrary, setShowBackdropLibrary] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);

  useEffect(() => {
    const offSprites = on('sprites', () => setVersion((v) => v + 1));
    const offCostumes = on('costumes', () => setVersion((v) => v + 1));
    const offBackdrops = on('backdrops', () => setVersion((v) => v + 1));
    return () => { offSprites(); offCostumes(); offBackdrops(); };
  }, []);

  useEffect(() => {
    if (!fullscreen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setFullscreen(false);
    };
    document.addEventListener('keydown', onKey);
    document.getElementById('blockycode-root')?.classList.add('stage-fs-open');
    return () => {
      document.removeEventListener('keydown', onKey);
      document.getElementById('blockycode-root')?.classList.remove('stage-fs-open');
    };
  }, [fullscreen]);

  const handlePickSprite = (entry) => {
    addSpriteFromLibrary(entry);
    setShowLibrary(false);
  };

  const handlePickBackdrop = (entry) => {
    addBackdropFromLibrary(entry);
    setShowBackdropLibrary(false);
  };

  const hardwareFs = !!(hardwareStage && fullscreen);
  const stageNode = isValidElement(hardwareStage)
    ? cloneElement(hardwareStage, {
      fullscreen,
      onRun,
      onStop,
      onExitFullscreen: () => setFullscreen(false),
    })
    : hardwareStage;

  return (
    <div id="output-panel" className={hardwareStage ? 'is-hardware-stage' : undefined}>
      <div
        id="stage-wrap"
        className={
          'panel-box'
          + (fullscreen ? ' stage-fullscreen' : '')
          + (hardwareFs ? ' is-hardware-fs' : '')
        }
      >
        {!hardwareFs && (
          <div className="stage-toolbar">
            <div className="stage-toolbar-left">
              <button type="button" className="hdr-btn run stage-action-btn" data-tour="run" onClick={onRun} aria-label="Run program">▶ Run</button>
              <button type="button" className="hdr-btn stop stage-action-btn" data-tour="stop" onClick={onStop} aria-label="Stop program">■ Stop</button>
            </div>
            <div className="stage-toolbar-right">
              {!fullscreen && (
                <button
                  type="button"
                  className="stage-tool-btn"
                  onClick={() => setFullscreen(true)}
                  title="Fullscreen stage"
                  aria-label="Fullscreen stage"
                >
                  ⛶ Fullscreen
                </button>
              )}
              {fullscreen && !hardwareStage && (
                <div className="stage-fs-controls">
                  <button type="button" className="hdr-btn run" onClick={onRun} aria-label="Run program">▶ Run</button>
                  <button type="button" className="hdr-btn stop" onClick={onStop} aria-label="Stop program">■ Stop</button>
                  <button
                    type="button"
                    className="hdr-btn grey"
                    onClick={() => setFullscreen(false)}
                    aria-label="Exit fullscreen"
                  >
                    ✕ Exit
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* The canvas stays mounted even in hardware mode — the engine binds to
            it once on startup and never re-attaches. */}
        <div className={'stage-canvas-host' + (hardwareStage ? ' is-offstage' : '')}>
          <canvas ref={canvasRef} id="stage" width={400} height={400} aria-label="Animation stage" tabIndex={0} />
          <div id="coord-display">x: {coord.x}, y: {coord.y}</div>
          <div id="fps-display">{fps} fps</div>
          <div id="welcome-tip" className={showWelcomeTip ? 'show' : ''}>
            👋 Add a sprite — it starts in the centre. Move the mouse to place it, click to drop. Drag anytime after.
          </div>
        </div>

        {stageNode}

        {!fullscreen && !hardwareStage && (
          <small className="hint stage-drag-hint">New sprites start at centre and follow the mouse; click to place. Drag later to reposition.</small>
        )}
      </div>

      {!hardwareStage && <CostumePanel version={version} />}

      {!hardwareStage && (
        <div className="panel-box" id="stage-assets-panel">
          <div className="stage-assets-row">
            <SpritePanel version={version} onOpenLibrary={() => setShowLibrary(true)} />
            <div className="stage-assets-divider" aria-hidden="true" />
            <BackdropPanel version={version} onOpenLibrary={() => setShowBackdropLibrary(true)} />
          </div>
        </div>
      )}

      {showDevPanels && (
        <>
          <KeyPanel />
          <Tabs consoleLines={consoleLines} codeText={codeText} />
        </>
      )}

      <SpriteLibrary
        open={showLibrary}
        onClose={() => setShowLibrary(false)}
        onPick={handlePickSprite}
      />
      <BackdropLibrary
        open={showBackdropLibrary}
        onClose={() => setShowBackdropLibrary(false)}
        onPick={handlePickBackdrop}
      />
    </div>
  );
}
