/* Public / same-device preview for a shared Edinno AI model. */
import { useEffect, useRef, useState } from 'react';
import { loadShareBundle, clearShareQuery } from '../../ai/modelShare.js';
import {
  loadVisionBundle, startCamera, stopCamera, startPredictLoop, stopPredictLoop,
  onAi, getAiState, setConfidenceThreshold,
} from '../../ai/teachableEngine.js';
import {
  loadAudioBundle, startMic, stopMic, startAudioPredictLoop, stopAudioPredictLoop,
  onAudioAi, getAudioAiState, setAudioConfidenceThreshold,
} from '../../ai/audioEngine.js';
import {
  loadPoseBundle, startPoseCamera, stopPoseCamera, startPosePredictLoop, stopPosePredictLoop,
  onPoseAi, getPoseAiState, setPoseConfidenceThreshold,
} from '../../ai/poseEngine.js';
import {
  loadHandBundle, startHandCamera, stopHandCamera, startHandPredictLoop, stopHandPredictLoop,
  onHandAi, getHandAiState, setHandConfidenceThreshold,
} from '../../ai/handPoseEngine.js';

export default function AiSharePreview({ shareId, onClose }) {
  const [bundle, setBundle] = useState(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState('Loading model…');
  const [state, setState] = useState(null);
  const videoRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = loadShareBundle(shareId);
        if (!data) throw new Error('Share link not found on this device.');
        if (cancelled) return;
        setBundle(data);
        setBusy('Preparing sensors…');
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        if (data.modality === 'vision') {
          await loadVisionBundle(data);
          await startCamera(videoRef.current);
          startPredictLoop();
          setState(getAiState());
        } else if (data.modality === 'audio') {
          await loadAudioBundle(data);
          await startMic();
          startAudioPredictLoop();
          setState(getAudioAiState());
        } else if (data.modality === 'pose') {
          await loadPoseBundle(data);
          await startPoseCamera(videoRef.current);
          startPosePredictLoop();
          setState(getPoseAiState());
        } else if (data.modality === 'hand') {
          await loadHandBundle(data);
          await startHandCamera(videoRef.current);
          startHandPredictLoop();
          setState(getHandAiState());
        } else {
          throw new Error('Unknown model type');
        }
        if (!cancelled) setBusy('');
      } catch (e) {
        if (!cancelled) {
          setErr(e.message || String(e));
          setBusy('');
        }
      }
    })();

    const offV = onAi('state', (s) => { if (!cancelled) setState(s); });
    const offA = onAudioAi('state', (s) => { if (!cancelled) setState(s); });
    const offP = onPoseAi('state', (s) => { if (!cancelled) setState(s); });
    const offH = onHandAi('state', (s) => { if (!cancelled) setState(s); });

    return () => {
      cancelled = true;
      offV(); offA(); offP(); offH();
      stopPredictLoop();
      stopAudioPredictLoop();
      stopPosePredictLoop();
      stopHandPredictLoop();
      stopCamera();
      stopMic();
      stopPoseCamera();
      stopHandCamera();
    };
  }, [shareId]);

  const pred = state?.lastPrediction || { label: '', confidence: 0, scores: {} };
  const modality = bundle?.modality || 'vision';

  const setThreshold = (v) => {
    if (modality === 'vision') setConfidenceThreshold(v);
    else if (modality === 'audio') setAudioConfidenceThreshold(v);
    else if (modality === 'pose') setPoseConfidenceThreshold(v);
    else setHandConfidenceThreshold(v);
  };

  const handleClose = () => {
    clearShareQuery();
    onClose?.();
  };

  return (
    <div className="ailab ailab-share">
      <header className="ailab-chrome">
        <div className="ailab-chrome-left">
          <button type="button" className="hdr-btn grey" onClick={handleClose}>⌂ Home</button>
          <div className="hdr-brand-text" style={{ color: 'var(--header-text)' }}>
            <strong>Edinno Studio</strong>
            <em style={{ display: 'block', fontStyle: 'normal', opacity: 0.75, fontSize: 12 }}>Shared AI model</em>
          </div>
        </div>
      </header>

      <div className="ailab-share-body">
        <main className="ailab-stage">
          {(modality === 'vision' || modality === 'pose' || modality === 'hand') && (
            <div className="ailab-media">
              <video ref={videoRef} className="ailab-video" playsInline muted autoPlay />
            </div>
          )}
          {modality === 'audio' && (
            <div className="ailab-media ailab-audio-stage">
              <div className="ailab-mic-orb is-live" aria-hidden="true" />
              <h2>Listening to shared model…</h2>
            </div>
          )}
        </main>
        <aside className="ailab-side">
          <h2>Try this model</h2>
          <p className="ailab-muted">
            Classes: {(bundle?.classNames || []).join(', ') || '—'}
          </p>
          {busy && <div className="ailab-busy">{busy}</div>}
          {err && <div className="ailab-err">{err}</div>}
          {state && (
            <>
              <label className="ailab-threshold">
                Confidence
                <input
                  type="range"
                  min="0.3"
                  max="0.95"
                  step="0.05"
                  value={state.confidenceThreshold}
                  onChange={(e) => setThreshold(e.target.value)}
                />
                <span>{Math.round(state.confidenceThreshold * 100)}%</span>
              </label>
              <div className="ailab-pred">
                <div className="ailab-pred-label">{pred.label || '—'}</div>
                <div className="ailab-pred-conf">
                  {pred.label ? `${Math.round(pred.confidence * 100)}% confident` : 'Waiting…'}
                </div>
                <div className="ailab-score-bars">
                  {Object.entries(pred.scores || {}).map(([k, v]) => (
                    <div key={k} className="ailab-score-row">
                      <span>{k}</span>
                      <div className="ailab-bar"><i style={{ width: `${Math.round(v * 100)}%` }} /></div>
                      <em>{Math.round(v * 100)}%</em>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </aside>
      </div>
    </div>
  );
}
