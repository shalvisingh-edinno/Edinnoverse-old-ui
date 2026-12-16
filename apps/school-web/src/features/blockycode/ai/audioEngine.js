/* Audio classifier — Web Audio FFT features + trainable TF.js head (TM-style). */
import * as tf from '@tensorflow/tfjs';

const listeners = {};
export function onAudioAi(event, cb) {
  (listeners[event] = listeners[event] || []).push(cb);
  return () => { listeners[event] = (listeners[event] || []).filter((f) => f !== cb); };
}
function emit(event, payload) {
  (listeners[event] || []).forEach((cb) => cb(payload));
}

const FEATURE_SIZE = 64;
let classNames = [];
/** @type {Record<string, Float32Array[]>} */
let samplesByClass = {};
let classifier = null;
let status = 'idle';
let lastError = '';
let audioCtx = null;
let mediaStream = null;
let analyser = null;
let sourceNode = null;
let predictLoopOn = false;
let predictTimer = 0;
let lastPrediction = { label: '', confidence: 0, scores: {} };
let confidenceThreshold = 0.55;
let listening = false;

export function getAudioAiState() {
  return {
    modality: 'audio',
    status,
    lastError,
    classNames: classNames.slice(),
    sampleCounts: Object.fromEntries(classNames.map((c) => [c, (samplesByClass[c] || []).length])),
    trained: !!classifier,
    predicting: predictLoopOn,
    lastPrediction: { ...lastPrediction, scores: { ...lastPrediction.scores } },
    confidenceThreshold,
    hasMic: !!mediaStream,
    listening,
  };
}

function setStatus(next) {
  status = next;
  emit('state', getAudioAiState());
}

export function setAudioConfidenceThreshold(v) {
  confidenceThreshold = Math.max(0.05, Math.min(0.99, Number(v) || 0.55));
  emit('state', getAudioAiState());
}

export async function startMic() {
  await tf.ready();
  if (mediaStream) return mediaStream;
  mediaStream = await navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: true, noiseSuppression: true },
    video: false,
  });
  audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  analyser = audioCtx.createAnalyser();
  analyser.fftSize = 256;
  analyser.smoothingTimeConstant = 0.7;
  sourceNode = audioCtx.createMediaStreamSource(mediaStream);
  sourceNode.connect(analyser);
  listening = true;
  setStatus(classNames.length ? 'ready' : 'idle');
  return mediaStream;
}

export function stopMic() {
  stopAudioPredictLoop();
  listening = false;
  if (sourceNode) { try { sourceNode.disconnect(); } catch { /* */ } sourceNode = null; }
  if (audioCtx) { try { audioCtx.close(); } catch { /* */ } audioCtx = null; }
  analyser = null;
  if (mediaStream) {
    mediaStream.getTracks().forEach((t) => t.stop());
    mediaStream = null;
  }
  emit('state', getAudioAiState());
}

function readFeatures() {
  if (!analyser) throw new Error('Microphone not ready');
  const bins = new Float32Array(analyser.frequencyBinCount);
  analyser.getFloatFrequencyData(bins);
  const out = new Float32Array(FEATURE_SIZE);
  const step = bins.length / FEATURE_SIZE;
  for (let i = 0; i < FEATURE_SIZE; i++) {
    const v = bins[Math.floor(i * step)];
    // dB roughly -100..0 → 0..1
    out[i] = Math.max(0, Math.min(1, (v + 100) / 100));
  }
  return out;
}

export function addAudioClass(name) {
  const label = String(name || '').trim() || `Sound ${classNames.length + 1}`;
  if (classNames.includes(label)) return label;
  classNames.push(label);
  samplesByClass[label] = [];
  classifier = null;
  setStatus('ready');
  return label;
}

export function renameAudioClass(oldName, newName) {
  const next = String(newName || '').trim();
  if (!next || !classNames.includes(oldName) || classNames.includes(next)) return false;
  classNames = classNames.map((c) => (c === oldName ? next : c));
  samplesByClass[next] = samplesByClass[oldName] || [];
  delete samplesByClass[oldName];
  classifier = null;
  emit('state', getAudioAiState());
  return true;
}

export function removeAudioClass(name) {
  classNames = classNames.filter((c) => c !== name);
  delete samplesByClass[name];
  classifier = null;
  setStatus(classNames.length ? 'ready' : 'idle');
}

export function clearAudioSamples(name) {
  if (name) samplesByClass[name] = [];
  else classNames.forEach((c) => { samplesByClass[c] = []; });
  classifier = null;
  emit('state', getAudioAiState());
}

export async function captureAudioSample(className) {
  if (!classNames.includes(className)) addAudioClass(className);
  if (!mediaStream) await startMic();
  if (audioCtx?.state === 'suspended') await audioCtx.resume();
  const feat = readFeatures();
  samplesByClass[className].push(feat);
  classifier = null;
  setStatus('ready');
  return samplesByClass[className].length;
}

function disposeClassifier() {
  if (classifier) {
    classifier.dispose();
    classifier = null;
  }
}

export async function trainAudioModel({ epochs = 30 } = {}) {
  await tf.ready();
  const usable = classNames.filter((c) => (samplesByClass[c] || []).length >= 2);
  if (usable.length < 2) throw new Error('Add at least 2 sound classes with 2+ samples each');

  setStatus('training');
  disposeClassifier();

  const xs = [];
  const ys = [];
  usable.forEach((label, classIndex) => {
    (samplesByClass[label] || []).forEach((emb) => {
      xs.push(Array.from(emb));
      ys.push(classIndex);
    });
  });

  const xTensor = tf.tensor2d(xs);
  const yTensor = tf.oneHot(tf.tensor1d(ys, 'int32'), usable.length);
  classifier = tf.sequential({
    layers: [
      tf.layers.dense({ inputShape: [FEATURE_SIZE], units: 64, activation: 'relu' }),
      tf.layers.dropout({ rate: 0.25 }),
      tf.layers.dense({ units: usable.length, activation: 'softmax' }),
    ],
  });
  classifier.compile({
    optimizer: tf.train.adam(0.002),
    loss: 'categoricalCrossentropy',
    metrics: ['accuracy'],
  });
  classNames = usable.slice();
  await classifier.fit(xTensor, yTensor, {
    epochs,
    batchSize: Math.min(16, xs.length),
    shuffle: true,
    callbacks: {
      onEpochEnd: (epoch, logs) => {
        emit('trainProgress', { epoch: epoch + 1, epochs, loss: logs.loss, acc: logs.acc });
      },
    },
  });
  xTensor.dispose();
  yTensor.dispose();
  setStatus('trained');
  emit('trained', { classNames: classNames.slice() });
  return getAudioAiState();
}

export async function predictAudioOnce() {
  if (!classifier) throw new Error('Train a model first');
  if (!analyser) throw new Error('Start the microphone first');
  const feat = readFeatures();
  const result = tf.tidy(() => {
    const input = tf.tensor2d([Array.from(feat)]);
    return Array.from(classifier.predict(input).dataSync());
  });
  let best = 0;
  for (let i = 1; i < result.length; i++) if (result[i] > result[best]) best = i;
  const scores = {};
  classNames.forEach((name, i) => { scores[name] = result[i] || 0; });
  lastPrediction = { label: classNames[best] || '', confidence: result[best] || 0, scores };
  emit('prediction', lastPrediction);
  emit('state', getAudioAiState());
  return lastPrediction;
}

export function startAudioPredictLoop() {
  if (predictLoopOn) return;
  if (!classifier) throw new Error('Train a model first');
  predictLoopOn = true;
  setStatus('predicting');
  const tick = async () => {
    if (!predictLoopOn) return;
    try { await predictAudioOnce(); } catch { /* */ }
    predictTimer = window.setTimeout(tick, 180);
  };
  tick();
}

export function stopAudioPredictLoop() {
  predictLoopOn = false;
  if (predictTimer) clearTimeout(predictTimer);
  predictTimer = 0;
  if (classifier) setStatus('trained');
  else emit('state', getAudioAiState());
}

export function resetAudioModel() {
  stopAudioPredictLoop();
  disposeClassifier();
  classNames = [];
  samplesByClass = {};
  lastPrediction = { label: '', confidence: 0, scores: {} };
  setStatus(mediaStream ? 'ready' : 'idle');
}

export async function exportAudioBundle() {
  if (!classifier) throw new Error('Train a model first');
  let artifacts = null;
  await classifier.save(tf.io.withSaveHandler(async (a) => {
    artifacts = a;
    return { modelArtifactsInfo: { dateSaved: new Date(), modelTopologyType: 'JSON' } };
  }));
  return {
    modality: 'audio',
    version: 1,
    classNames: classNames.slice(),
    featureSize: FEATURE_SIZE,
    modelTopology: artifacts.modelTopology,
    weightSpecs: artifacts.weightSpecs,
    weightDataBase64: arrayBufferToBase64(artifacts.weightData),
    metadata: {
      tfjsVersion: tf.version_core,
      createdAt: new Date().toISOString(),
      labels: classNames.slice(),
    },
  };
}

export async function loadAudioBundle(bundle) {
  if (!bundle || bundle.modality !== 'audio') throw new Error('Not an audio model');
  await tf.ready();
  disposeClassifier();
  const weightData = base64ToArrayBuffer(bundle.weightDataBase64);
  classifier = await tf.loadLayersModel(tf.io.fromMemory(
    bundle.modelTopology,
    bundle.weightSpecs,
    weightData,
  ));
  classNames = (bundle.classNames || bundle.metadata?.labels || []).slice();
  samplesByClass = Object.fromEntries(classNames.map((c) => [c, []]));
  setStatus('trained');
  return getAudioAiState();
}

function arrayBufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
}

function base64ToArrayBuffer(b64) {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes.buffer;
}
