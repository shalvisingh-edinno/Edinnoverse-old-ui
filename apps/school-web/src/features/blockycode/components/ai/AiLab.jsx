/* Edinno AI Lab — Collect → Train → Test → Use */
import { useEffect, useRef, useState } from 'react';
import {
  onAi, getAiState, startCamera, stopCamera,
  addClass, renameClass, removeClass, clearSamples, captureSample, captureSampleFromImage,
  trainModel, startPredictLoop, stopPredictLoop, resetAiModel,
  setConfidenceThreshold, exportVisionBundle, loadVisionBundle,
} from '../../ai/teachableEngine.js';
import {
  onAudioAi, getAudioAiState, startMic, stopMic,
  addAudioClass, renameAudioClass, removeAudioClass, clearAudioSamples, captureAudioSample,
  trainAudioModel, startAudioPredictLoop, stopAudioPredictLoop, resetAudioModel,
  setAudioConfidenceThreshold, exportAudioBundle, loadAudioBundle,
} from '../../ai/audioEngine.js';
import {
  onPoseAi, getPoseAiState, startPoseCamera, stopPoseCamera,
  addPoseClass, renamePoseClass, removePoseClass, clearPoseSamples,
  capturePoseSample, capturePoseSampleFromImage,
  trainPoseModel, startPosePredictLoop, stopPosePredictLoop, resetPoseModel,
  setPoseConfidenceThreshold, exportPoseBundle, loadPoseBundle,
} from '../../ai/poseEngine.js';
import {
  onHandAi, getHandAiState, startHandCamera, stopHandCamera,
  addHandClass, renameHandClass, removeHandClass, clearHandSamples,
  captureHandSample, captureHandSampleFromImage,
  trainHandModel, startHandPredictLoop, stopHandPredictLoop, resetHandModel,
  setHandConfidenceThreshold, exportHandBundle, loadHandBundle,
} from '../../ai/handPoseEngine.js';
import {
  saveShareBundle, buildShareUrl, downloadJson,
} from '../../ai/modelShare.js';

const STEPS = [
  { id: 'collect', label: 'Collect', hint: 'Gather examples' },
  { id: 'train', label: 'Train', hint: 'Teach the computer' },
  { id: 'test', label: 'Test', hint: 'Try it live' },
  { id: 'use', label: 'Use', hint: 'Share or download' },
];

const MODALITIES = [
  {
    id: 'vision',
    title: 'Vision',
    subtitle: 'Images',
    blurb: 'Teach the computer to recognise what it sees — objects, faces, or cards.',
  },
  {
    id: 'audio',
    title: 'Speech',
    subtitle: 'Sounds',
    blurb: 'Teach the computer to recognise sounds or short voice cues.',
  },
  {
    id: 'pose',
    title: 'Body Pose',
    subtitle: 'Full body',
    blurb: 'Recognise whole-body poses — arms up, sitting, dancing, and more.',
  },
  {
    id: 'hand',
    title: 'Hand Gestures',
    subtitle: 'Hands',
    blurb: 'Gesture recognition — peace, fist, open palm, and other hand poses.',
  },
];

function ScoreBars({ scores }) {
  const entries = Object.entries(scores || {});
  if (!entries.length) return <p className="ailab-muted">No scores yet.</p>;
  return (
    <div className="ailab-score-bars">
      {entries.map(([k, v]) => (
        <div key={k} className="ailab-score-row">
          <span>{k}</span>
          <div className="ailab-bar"><i style={{ width: `${Math.round(v * 100)}%` }} /></div>
          <em>{Math.round(v * 100)}%</em>
        </div>
      ))}
    </div>
  );
}

function ClassList({
  classNames, sampleCounts, thumbsByClass, activeClass, setActiveClass,
  onAdd, onRename, onClear, onRemove, newName, setNewName, placeholder,
}) {
  return (
    <div className="ailab-class-panel">
      <div className="ailab-add-row">
        <input
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder={placeholder}
          onKeyDown={(e) => { if (e.key === 'Enter') onAdd(); }}
        />
        <button type="button" className="hdr-btn accent" onClick={onAdd}>Add class</button>
      </div>
      {!classNames.length && (
        <p className="ailab-muted">Add at least two classes, then capture examples for each.</p>
      )}
      <div className="ailab-class-list">
        {classNames.map((name) => (
          <div
            key={name}
            className={'ailab-class-card' + (activeClass === name ? ' is-active' : '')}
            onClick={() => setActiveClass(name)}
          >
            <div className="ailab-class-top">
              <strong>{name}</strong>
              <span>{sampleCounts[name] || 0} examples</span>
            </div>
            {thumbsByClass?.[name]?.length > 0 && (
              <div className="ailab-thumbs">
                {thumbsByClass[name].slice(-6).map((src, i) => (
                  <img key={i} src={src} alt="" />
                ))}
              </div>
            )}
            <div className="ailab-class-actions">
              <button type="button" onClick={(e) => { e.stopPropagation(); onRename(name); }}>Rename</button>
              <button type="button" onClick={(e) => { e.stopPropagation(); onClear(name); }}>Clear</button>
              <button type="button" onClick={(e) => { e.stopPropagation(); onRemove(name); }}>Delete</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function AiLab({
  onBackHome, onLeave,
  onOpenTutorial,
  onOpenSamples,
  pendingSample = null,
  onPendingSampleHandled,
  projectName = 'Untitled project',
  onProjectNameChange,
}) {
  const [modality, setModality] = useState(null);
  const [step, setStep] = useState('collect');
  const [newClassName, setNewClassName] = useState('');
  const [activeClass, setActiveClass] = useState('');
  const [busy, setBusy] = useState('');
  const [trainInfo, setTrainInfo] = useState('');
  const [err, setErr] = useState('');
  const [shareUrl, setShareUrl] = useState('');
  const [copied, setCopied] = useState(false);
  const [holding, setHolding] = useState(false);
  const [holdCount, setHoldCount] = useState(0);

  const [vision, setVision] = useState(() => getAiState());
  const [audio, setAudio] = useState(() => getAudioAiState());
  const [pose, setPose] = useState(() => getPoseAiState());
  const [hand, setHand] = useState(() => getHandAiState());

  const videoRef = useRef(null);
  const poseVideoRef = useRef(null);
  const handVideoRef = useRef(null);
  const fileRef = useRef(null);
  const projectFileRef = useRef(null);
  const holdTimerRef = useRef(null);
  const holdBusyRef = useRef(false);
  const activeClassRef = useRef('');

  const state = modality === 'audio' ? audio
    : modality === 'pose' ? pose
      : modality === 'hand' ? hand
        : vision;

  useEffect(() => { activeClassRef.current = activeClass; }, [activeClass]);

  useEffect(() => {
    const offs = [
      onAi('state', setVision),
      onAudioAi('state', setAudio),
      onPoseAi('state', setPose),
      onHandAi('state', setHand),
      onAi('trainProgress', (p) => setTrainInfo(`Learning… step ${p.epoch}/${p.epochs}`)),
      onAudioAi('trainProgress', (p) => setTrainInfo(`Learning… step ${p.epoch}/${p.epochs}`)),
      onPoseAi('trainProgress', (p) => setTrainInfo(`Learning… step ${p.epoch}/${p.epochs}`)),
      onHandAi('trainProgress', (p) => setTrainInfo(`Learning… step ${p.epoch}/${p.epochs}`)),
    ];
    return () => offs.forEach((off) => off());
  }, []);

  useEffect(() => {
    if (!modality) return undefined;
    let cancelled = false;
    (async () => {
      try {
        setErr('');
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        if (cancelled) return;
        if (modality === 'vision') {
          setBusy('Starting camera…');
          await startCamera(videoRef.current);
        } else if (modality === 'audio') {
          setBusy('Starting microphone…');
          await startMic();
        } else if (modality === 'pose') {
          setBusy('Starting camera…');
          await startPoseCamera(poseVideoRef.current);
        } else if (modality === 'hand') {
          setBusy('Starting camera…');
          await startHandCamera(handVideoRef.current);
        }
        if (!cancelled) setBusy('');
      } catch (e) {
        if (!cancelled) {
          setErr(e.message || 'Could not open camera/microphone. Allow permission and use HTTPS/localhost.');
          setBusy('');
        }
      }
    })();
    return () => { cancelled = true; };
  }, [modality]);

  useEffect(() => {
    if (!activeClass && state.classNames?.length) setActiveClass(state.classNames[0]);
  }, [state.classNames, activeClass]);

  useEffect(() => () => {
    stopHold();
    stopCamera();
    stopMic();
    stopPoseCamera();
    stopHandCamera();
  }, []);

  useEffect(() => {
    if (!pendingSample?.modality) return;
    pickModality(pendingSample.modality);
    onPendingSampleHandled?.();
  }, [pendingSample]);

  const stopAllSensors = () => {
    stopHold();
    stopCamera();
    stopMic();
    stopPoseCamera();
    stopHandCamera();
  };

  const pickModality = (id) => {
    stopAllSensors();
    setModality(id);
    setStep('collect');
    setErr('');
    setBusy('');
    setTrainInfo('');
    setShareUrl('');
    setActiveClass('');
    setNewClassName('');
    setHoldCount(0);
  };

  const onAddClass = () => {
    const raw = newClassName;
    let label = '';
    if (modality === 'vision') label = addClass(raw);
    else if (modality === 'audio') label = addAudioClass(raw);
    else if (modality === 'pose') label = addPoseClass(raw);
    else label = addHandClass(raw);
    setNewClassName('');
    setActiveClass(label);
  };

  const onRename = (name) => {
    const next = prompt('Rename class', name);
    if (!next) return;
    if (modality === 'vision') renameClass(name, next);
    else if (modality === 'audio') renameAudioClass(name, next);
    else if (modality === 'pose') renamePoseClass(name, next);
    else renameHandClass(name, next);
    if (activeClass === name) setActiveClass(next.trim());
  };

  const onClear = (name) => {
    if (modality === 'vision') clearSamples(name);
    else if (modality === 'audio') clearAudioSamples(name);
    else if (modality === 'pose') clearPoseSamples(name);
    else clearHandSamples(name);
  };

  const onRemove = (name) => {
    if (modality === 'vision') removeClass(name);
    else if (modality === 'audio') removeAudioClass(name);
    else if (modality === 'pose') removePoseClass(name);
    else removeHandClass(name);
    if (activeClass === name) setActiveClass('');
  };

  const captureOnce = async () => {
    const cls = activeClassRef.current;
    if (!cls) return;
    if (modality === 'vision') await captureSample(cls);
    else if (modality === 'audio') await captureAudioSample(cls);
    else if (modality === 'pose') await capturePoseSample(cls);
    else await captureHandSample(cls);
  };

  const stopHold = () => {
    if (holdTimerRef.current) {
      clearInterval(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    holdBusyRef.current = false;
    setHolding(false);
  };

  const startHold = (e) => {
    e.preventDefault();
    if (!activeClassRef.current) {
      setErr('Add or select a class first');
      return;
    }
    setErr('');
    setHolding(true);
    setHoldCount(0);
    const tick = async () => {
      if (holdBusyRef.current) return;
      holdBusyRef.current = true;
      try {
        await captureOnce();
        setHoldCount((n) => n + 1);
      } catch (err) {
        setErr(err.message || String(err));
      }
      holdBusyRef.current = false;
    };
    tick();
    holdTimerRef.current = setInterval(tick, modality === 'audio' ? 120 : 220);
  };

  const onUploadFiles = async (fileList) => {
    const files = Array.from(fileList || []).filter((f) => f.type.startsWith('image/'));
    if (!files.length) {
      setErr('Choose image files (JPG, PNG, etc.)');
      return;
    }
    if (!activeClassRef.current) {
      setErr('Add or select a class first');
      return;
    }
    try {
      setErr('');
      setBusy(`Uploading ${files.length} image${files.length > 1 ? 's' : ''}…`);
      for (const file of files) {
        const url = URL.createObjectURL(file);
        const img = await new Promise((resolve, reject) => {
          const el = new Image();
          el.onload = () => resolve(el);
          el.onerror = () => reject(new Error('Could not read image'));
          el.src = url;
        });
        if (modality === 'vision') await captureSampleFromImage(activeClassRef.current, img);
        else if (modality === 'pose') await capturePoseSampleFromImage(activeClassRef.current, img);
        else if (modality === 'hand') await captureHandSampleFromImage(activeClassRef.current, img);
        URL.revokeObjectURL(url);
      }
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
      setTrainInfo('Getting ready…');
      if (modality === 'vision') await trainModel({ epochs: 25 });
      else if (modality === 'audio') await trainAudioModel({ epochs: 30 });
      else if (modality === 'pose') await trainPoseModel({ epochs: 25 });
      else await trainHandModel({ epochs: 25 });
      setBusy('');
      setTrainInfo('Training complete — go to Test and try it!');
      setStep('test');
      if (modality === 'vision') startPredictLoop();
      else if (modality === 'audio') startAudioPredictLoop();
      else if (modality === 'pose') startPosePredictLoop();
      else startHandPredictLoop();
    } catch (e) {
      setErr(e.message || String(e));
      setBusy('');
    }
  };

  const togglePredict = () => {
    try {
      setErr('');
      if (state.predicting) {
        if (modality === 'vision') stopPredictLoop();
        else if (modality === 'audio') stopAudioPredictLoop();
        else if (modality === 'pose') stopPosePredictLoop();
        else stopHandPredictLoop();
      } else if (modality === 'vision') startPredictLoop();
      else if (modality === 'audio') startAudioPredictLoop();
      else if (modality === 'pose') startPosePredictLoop();
      else startHandPredictLoop();
    } catch (e) {
      setErr(e.message || String(e));
    }
  };

  const setThreshold = (v) => {
    if (modality === 'vision') setConfidenceThreshold(v);
    else if (modality === 'audio') setAudioConfidenceThreshold(v);
    else if (modality === 'pose') setPoseConfidenceThreshold(v);
    else setHandConfidenceThreshold(v);
  };

  const exportBundle = async () => {
    if (modality === 'vision') return exportVisionBundle();
    if (modality === 'audio') return exportAudioBundle();
    if (modality === 'pose') return exportPoseBundle();
    return exportHandBundle();
  };

  const onDownload = async () => {
    try {
      setErr('');
      setBusy('Preparing download…');
      const bundle = await exportBundle();
      const safe = String(projectName || 'Untitled project').replace(/[^\w\-]+/g, '_').slice(0, 60);
      downloadJson(`${safe || 'edinno-ai-model'}.json`, bundle);
      setBusy('');
    } catch (e) {
      setErr(e.message || String(e));
      setBusy('');
    }
  };

  const onSaveProject = async () => {
    if (!modality) {
      setErr('Pick a training type before saving.');
      return;
    }
    await onDownload();
  };

  const onLoadProjectFile = async (file) => {
    if (!file) return;
    try {
      setErr('');
      setBusy('Loading project…');
      const text = await file.text();
      const bundle = JSON.parse(text);
      const mod = bundle?.modality;
      if (!['vision', 'audio', 'pose', 'hand'].includes(mod)) {
        throw new Error('Not a valid Edinno AI model file');
      }
      stopAllSensors();
      if (mod === 'vision') await loadVisionBundle(bundle);
      else if (mod === 'audio') await loadAudioBundle(bundle);
      else if (mod === 'pose') await loadPoseBundle(bundle);
      else await loadHandBundle(bundle);
      setModality(mod);
      setStep('test');
      setActiveClass('');
      setTrainInfo('Loaded saved model.');
      setShareUrl('');
      setBusy('');
      if (file.name && onProjectNameChange) {
        const base = file.name.replace(/\.json$/i, '');
        if (base) onProjectNameChange(base.replace(/_/g, ' '));
      }
    } catch (e) {
      setErr(e.message || String(e));
      setBusy('');
    }
  };

  const onShare = async () => {
    try {
      setErr('');
      setBusy('Creating share link…');
      const bundle = await exportBundle();
      const id = saveShareBundle(bundle);
      const url = buildShareUrl(id);
      setShareUrl(url);
      setBusy('');
      try {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } catch { /* */ }
    } catch (e) {
      setErr(e.message || String(e));
      setBusy('');
    }
  };

  const onReset = () => {
    if (!window.confirm('Reset all classes and the trained model for this project?')) return;
    if (modality === 'vision') resetAiModel();
    else if (modality === 'audio') resetAudioModel();
    else if (modality === 'pose') resetPoseModel();
    else resetHandModel();
    setActiveClass('');
    setTrainInfo('');
    setShareUrl('');
    setStep('collect');
  };

  const pred = state.lastPrediction || { label: '', confidence: 0, scores: {} };
  const modMeta = MODALITIES.find((m) => m.id === modality);
  const supportsUpload = modality === 'vision' || modality === 'pose' || modality === 'hand';
  const holdLabel = modality === 'audio'
    ? (holding ? `Recording… ${holdCount}` : 'Hold to record sound')
    : (holding ? `Capturing… ${holdCount}` : 'Hold to capture');

  return (
    <div className="ailab">
      <header className="ailab-chrome" role="banner">
        <div className="ailab-chrome-left">
          {onLeave && (
            <button type="button" className="hdr-btn grey" onClick={onLeave} aria-label="Back to dashboard">← Back</button>
          )}
          <button type="button" className="hdr-btn grey" onClick={onBackHome} aria-label="Home">⌂ Home</button>
          <button type="button" className="hdr-brand ailab-brand-btn" onClick={onBackHome} title="Edinno Studio home">
            <span className="hdr-brand-mark" aria-hidden="true">
              <svg viewBox="0 0 28 28">
                <defs>
                  <linearGradient id="ailab-edinno" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#4C97FF" />
                    <stop offset="100%" stopColor="#7C5CFF" />
                  </linearGradient>
                </defs>
                <rect width="28" height="28" rx="8" fill="url(#ailab-edinno)" />
                <path d="M8 14h12M14 8v12" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
              </svg>
            </span>
            <span className="hdr-brand-text">
              <strong>Edinno Studio</strong>
              <em>AI Model Training</em>
            </span>
          </button>
          <label className="hdr-project-name">
            <span className="hdr-project-name-label">Project</span>
            <input
              type="text"
              value={projectName}
              onChange={(e) => onProjectNameChange?.(e.target.value)}
              placeholder="Untitled project"
              aria-label="Project name"
              maxLength={80}
            />
          </label>
          <button
            className="hdr-btn grey"
            type="button"
            data-tour="save"
            onClick={onSaveProject}
            aria-label="Save project"
          >
            💾 Save
          </button>
          <button
            className="hdr-btn grey"
            type="button"
            data-tour="load"
            onClick={() => projectFileRef.current?.click()}
            aria-label="Load project"
          >
            📂 Load
          </button>
          <input
            ref={projectFileRef}
            type="file"
            accept=".json,application/json"
            style={{ display: 'none' }}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) onLoadProjectFile(f);
              e.target.value = '';
            }}
          />
        </div>
        <div className="ailab-chrome-right">
          <button type="button" className="hdr-btn accent" data-tour="tutorial" onClick={onOpenTutorial}>📚 Tutorial</button>
          <button type="button" className="hdr-btn accent" data-tour="samples" onClick={onOpenSamples}>📦 Sample Projects</button>
          {modality && (
            <button
              type="button"
              className="hdr-btn grey"
              onClick={() => { stopAllSensors(); setModality(null); }}
            >
              Change type
            </button>
          )}
        </div>
      </header>

      {!modality && (
        <section className="ailab-pick">
          <div className="ailab-pick-intro">
            <h1>What do you want to teach?</h1>
            <p>Collect examples → Train a model → Test it → Share it.</p>
          </div>
          <div className="ailab-pick-grid ailab-pick-grid-4">
            {MODALITIES.map((m) => (
              <button
                key={m.id}
                type="button"
                className="ailab-pick-card"
                onClick={() => pickModality(m.id)}
              >
                <span className="ailab-pick-kicker">{m.subtitle}</span>
                <strong>{m.title}</strong>
                <p>{m.blurb}</p>
              </button>
            ))}
          </div>
        </section>
      )}

      {modality && (
        <>
          <nav className="ailab-steps" aria-label="Training steps">
            {STEPS.map((s, i) => (
              <button
                key={s.id}
                type="button"
                className={'ailab-step' + (step === s.id ? ' is-active' : '')}
                onClick={() => setStep(s.id)}
              >
                <em>{i + 1}</em>
                <span>
                  <strong>{s.label}</strong>
                  <small>{s.hint}</small>
                </span>
              </button>
            ))}
          </nav>

          <div className="ailab-body">
            <aside className="ailab-side">
              <div className="ailab-mod-badge">{modMeta?.title}</div>
              <p className="ailab-muted">{modMeta?.blurb}</p>

              {(step === 'collect' || step === 'train') && (
                <ClassList
                  classNames={state.classNames || []}
                  sampleCounts={state.sampleCounts || {}}
                  thumbsByClass={state.thumbsByClass}
                  activeClass={activeClass}
                  setActiveClass={setActiveClass}
                  onAdd={onAddClass}
                  onRename={onRename}
                  onClear={onClear}
                  onRemove={onRemove}
                  newName={newClassName}
                  setNewName={setNewClassName}
                  placeholder={
                    modality === 'audio' ? 'e.g. Clap, Snap, Quiet'
                      : modality === 'pose' ? 'e.g. Arms up, Sit, Wave'
                        : modality === 'hand' ? 'e.g. Peace, Fist, Open'
                          : 'e.g. Rock, Paper, Scissors'
                  }
                />
              )}

              {step === 'train' && (
                <div className="ailab-panel">
                  <h3>Train model</h3>
                  <p className="ailab-muted">Needs ≥2 classes with ≥2 examples each.</p>
                  <button type="button" className="hdr-btn run" onClick={onTrain} disabled={!!busy}>
                    Train model
                  </button>
                  {trainInfo && <div className="ailab-info">{trainInfo}</div>}
                </div>
              )}

              {step === 'test' && (
                <div className="ailab-panel">
                  <h3>Live test</h3>
                  <button
                    type="button"
                    className={'hdr-btn ' + (state.predicting ? 'stop' : 'accent')}
                    onClick={togglePredict}
                    disabled={!state.trained}
                  >
                    {state.predicting ? 'Stop testing' : 'Start live test'}
                  </button>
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
                      {pred.label ? `${Math.round(pred.confidence * 100)}% confident` : 'No prediction yet'}
                    </div>
                    <ScoreBars scores={pred.scores} />
                  </div>
                </div>
              )}

              {step === 'use' && (
                <div className="ailab-panel">
                  <h3>Use your model</h3>
                  <p className="ailab-muted">
                    Download the model file, or create a preview link on this device.
                  </p>
                  <div className="ailab-use-actions">
                    <button type="button" className="hdr-btn accent" onClick={onDownload} disabled={!state.trained || !!busy}>
                      Download model
                    </button>
                    <button type="button" className="hdr-btn run" onClick={onShare} disabled={!state.trained || !!busy}>
                      Create share link
                    </button>
                  </div>
                  {shareUrl && (
                    <div className="ailab-share-box">
                      <label>Share / preview link</label>
                      <input readOnly value={shareUrl} onFocus={(e) => e.target.select()} />
                      <small>{copied ? 'Copied!' : 'Works on this device/browser for now.'}</small>
                    </div>
                  )}
                  <div className="ailab-soon">
                    <strong>Coming next</strong>
                    <p>Use this model inside Games & Animations and Hardware & Robotics.</p>
                  </div>
                </div>
              )}

              <button type="button" className="hdr-btn grey ailab-reset" onClick={onReset}>
                Reset project
              </button>
              {busy && <div className="ailab-busy">{busy}</div>}
              {err && <div className="ailab-err">{err}</div>}
            </aside>

            <main className="ailab-stage">
              {modality === 'vision' && (
                <div className="ailab-media">
                  <video ref={videoRef} className="ailab-video" playsInline muted autoPlay />
                  {step === 'collect' && (
                    <div className="ailab-collect-actions">
                      <button
                        type="button"
                        className={'hdr-btn accent ailab-hold-btn' + (holding ? ' is-holding' : '')}
                        onPointerDown={startHold}
                        onPointerUp={stopHold}
                        onPointerLeave={stopHold}
                        onPointerCancel={stopHold}
                        disabled={!!busy || !activeClass}
                      >
                        {holdLabel}{activeClass ? ` · ${activeClass}` : ''}
                      </button>
                      <button
                        type="button"
                        className="hdr-btn grey"
                        onClick={() => fileRef.current?.click()}
                        disabled={!!busy || !activeClass}
                      >
                        Upload images
                      </button>
                    </div>
                  )}
                </div>
              )}

              {modality === 'audio' && (
                <div className="ailab-media ailab-audio-stage">
                  <div className={'ailab-mic-orb' + (holding || state.hasMic ? ' is-live' : '')} aria-hidden="true" />
                  <h2>{holding ? 'Recording…' : (state.hasMic ? 'Microphone ready' : 'Microphone off')}</h2>
                  <p className="ailab-muted">Press and hold to record samples for the selected class.</p>
                  {step === 'collect' && (
                    <button
                      type="button"
                      className={'hdr-btn accent ailab-hold-btn' + (holding ? ' is-holding' : '')}
                      onPointerDown={startHold}
                      onPointerUp={stopHold}
                      onPointerLeave={stopHold}
                      onPointerCancel={stopHold}
                      disabled={!!busy || !activeClass}
                    >
                      {holdLabel}{activeClass ? ` · ${activeClass}` : ''}
                    </button>
                  )}
                </div>
              )}

              {(modality === 'pose' || modality === 'hand') && (
                <div className="ailab-media">
                  <video
                    ref={modality === 'pose' ? poseVideoRef : handVideoRef}
                    className="ailab-video"
                    playsInline
                    muted
                    autoPlay
                  />
                  {step === 'collect' && (
                    <div className="ailab-collect-actions">
                      <button
                        type="button"
                        className={'hdr-btn accent ailab-hold-btn' + (holding ? ' is-holding' : '')}
                        onPointerDown={startHold}
                        onPointerUp={stopHold}
                        onPointerLeave={stopHold}
                        onPointerCancel={stopHold}
                        disabled={!!busy || !activeClass}
                      >
                        {holdLabel}{activeClass ? ` · ${activeClass}` : ''}
                      </button>
                      {supportsUpload && (
                        <button
                          type="button"
                          className="hdr-btn grey"
                          onClick={() => fileRef.current?.click()}
                          disabled={!!busy || !activeClass}
                        >
                          Upload images
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}

              {step === 'test' && (
                <div className="ailab-live-chip">
                  Guess: <strong>{pred.label || '—'}</strong>
                  {pred.label ? ` (${Math.round(pred.confidence * 100)}%)` : ''}
                </div>
              )}
            </main>
          </div>
        </>
      )}

      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(e) => {
          onUploadFiles(e.target.files);
          e.target.value = '';
        }}
      />
    </div>
  );
}
