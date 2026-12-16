import { useEffect, useRef, useState } from 'react';
import {
  onAi, getAiState, startCamera, stopCamera,
  addClass, renameClass, removeClass, clearSamples, captureSample,
  trainModel, startPredictLoop, stopPredictLoop, resetAiModel,
  setConfidenceThreshold,
} from '../ai/teachableEngine.js';

export default function AiTrainPanel({ open, onClose }) {
  const videoRef = useRef(null);
  const [state, setState] = useState(() => getAiState());
  const [newClassName, setNewClassName] = useState('');
  const [activeClass, setActiveClass] = useState('');
  const [busy, setBusy] = useState('');
  const [trainInfo, setTrainInfo] = useState('');
  const [err, setErr] = useState('');

  useEffect(() => {
    if (!open) return undefined;
    const offState = onAi('state', setState);
    const offProg = onAi('trainProgress', (p) => {
      setTrainInfo(`Epoch ${p.epoch}/${p.epochs} · loss ${Number(p.loss).toFixed(3)}`);
    });
    setState(getAiState());
    return () => { offState(); offProg(); };
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    let cancelled = false;
    (async () => {
      try {
        setErr('');
        setBusy('Starting camera…');
        await startCamera(videoRef.current);
        if (!cancelled) setBusy('');
      } catch (e) {
        if (!cancelled) {
          setErr(e.message || 'Could not open camera. Allow camera permission and use HTTPS/localhost.');
          setBusy('');
        }
      }
    })();
    return () => { cancelled = true; };
  }, [open]);

  useEffect(() => {
    if (!activeClass && state.classNames.length) setActiveClass(state.classNames[0]);
  }, [state.classNames, activeClass]);

  if (!open) return null;

  const onAddClass = () => {
    const label = addClass(newClassName || `Class ${state.classNames.length + 1}`);
    setNewClassName('');
    setActiveClass(label);
  };

  const onCapture = async () => {
    if (!activeClass) { setErr('Add / select a class first'); return; }
    try {
      setErr('');
      setBusy('Capturing…');
      await captureSample(activeClass);
      setBusy('');
    } catch (e) {
      setErr(e.message || String(e));
      setBusy('');
    }
  };

  const onTrain = async () => {
    try {
      setErr('');
      setBusy('Training model…');
      setTrainInfo('');
      await trainModel({ epochs: 25 });
      setBusy('');
      setTrainInfo('Training complete — you can test live below.');
      startPredictLoop();
    } catch (e) {
      setErr(e.message || String(e));
      setBusy('');
    }
  };

  const togglePredict = () => {
    try {
      setErr('');
      if (state.predicting) stopPredictLoop();
      else startPredictLoop();
    } catch (e) {
      setErr(e.message || String(e));
    }
  };

  const pred = state.lastPrediction || { label: '', confidence: 0, scores: {} };

  return (
    <div
      id="ai-train-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Train AI model"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div id="ai-train-panel">
        <div className="ai-train-head">
          <div>
            <h2>🤖 Train AI</h2>
            <p>Add classes → capture webcam samples → train → test. Then use <b>AI</b> blocks in your game.</p>
          </div>
          <button type="button" className="ai-train-close" onClick={onClose} aria-label="Close">×</button>
        </div>

        <div className="ai-train-body">
          <div className="ai-cam-col">
            <video ref={videoRef} className="ai-video" playsInline muted autoPlay />
            <div className="ai-cam-actions">
              <button type="button" className="hdr-btn accent" onClick={onCapture} disabled={!!busy || !activeClass}>
                📷 Capture sample{activeClass ? ` for “${activeClass}”` : ''}
              </button>
              <button type="button" className="hdr-btn grey" onClick={() => { stopCamera(); onClose(); }}>
                Stop camera & close
              </button>
            </div>
            {busy && <div className="ai-busy">{busy}</div>}
            {err && <div className="ai-err">{err}</div>}
            {trainInfo && <div className="ai-info">{trainInfo}</div>}
          </div>

          <div className="ai-side-col">
            <div className="ai-section">
              <h3>1. Classes</h3>
              <div className="ai-add-row">
                <input
                  value={newClassName}
                  onChange={(e) => setNewClassName(e.target.value)}
                  placeholder="e.g. Fist, Open hand, Peace"
                  onKeyDown={(e) => { if (e.key === 'Enter') onAddClass(); }}
                />
                <button type="button" className="hdr-btn accent" onClick={onAddClass}>Add</button>
              </div>
              <div className="ai-class-list">
                {state.classNames.length === 0 && (
                  <p className="ai-hint">Add at least two classes (example: “shoot” and “idle”).</p>
                )}
                {state.classNames.map((name) => (
                  <div
                    key={name}
                    className={'ai-class-row' + (activeClass === name ? ' active' : '')}
                    onClick={() => setActiveClass(name)}
                  >
                    <div className="ai-class-main">
                      <strong>{name}</strong>
                      <span>{state.sampleCounts[name] || 0} samples</span>
                    </div>
                    <div className="ai-class-actions">
                      <button
                        type="button"
                        title="Rename"
                        onClick={(e) => {
                          e.stopPropagation();
                          const next = prompt('Rename class', name);
                          if (next) renameClass(name, next);
                        }}
                      >✏</button>
                      <button
                        type="button"
                        title="Clear samples"
                        onClick={(e) => { e.stopPropagation(); clearSamples(name); }}
                      >↺</button>
                      <button
                        type="button"
                        title="Delete class"
                        onClick={(e) => { e.stopPropagation(); removeClass(name); }}
                      >✕</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="ai-section">
              <h3>2. Train</h3>
              <button type="button" className="hdr-btn run" onClick={onTrain} disabled={!!busy}>
                🧠 Train model
              </button>
              <p className="ai-hint">Needs ≥2 classes with ≥2 samples each. First train downloads MobileNet (~few seconds).</p>
            </div>

            <div className="ai-section">
              <h3>3. Live test</h3>
              <button
                type="button"
                className={'hdr-btn ' + (state.predicting ? 'stop' : 'accent')}
                onClick={togglePredict}
                disabled={!state.trained}
              >
                {state.predicting ? '■ Stop testing' : '▶ Start live test'}
              </button>
              <label className="ai-threshold">
                Confidence threshold
                <input
                  type="range"
                  min="0.3"
                  max="0.95"
                  step="0.05"
                  value={state.confidenceThreshold}
                  onChange={(e) => setConfidenceThreshold(e.target.value)}
                />
                <span>{Math.round(state.confidenceThreshold * 100)}%</span>
              </label>
              <div className="ai-pred-box">
                <div className="ai-pred-label">{pred.label || '—'}</div>
                <div className="ai-pred-conf">{pred.label ? `${Math.round(pred.confidence * 100)}% confident` : 'No prediction yet'}</div>
                <div className="ai-score-bars">
                  {Object.entries(pred.scores || {}).map(([k, v]) => (
                    <div key={k} className="ai-score-row">
                      <span>{k}</span>
                      <div className="ai-bar"><i style={{ width: `${Math.round(v * 100)}%` }} /></div>
                      <em>{Math.round(v * 100)}%</em>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <button type="button" className="hdr-btn grey ai-reset" onClick={() => {
              if (window.confirm('Reset all AI classes and the trained model?')) resetAiModel();
            }}>
              Reset AI model
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
