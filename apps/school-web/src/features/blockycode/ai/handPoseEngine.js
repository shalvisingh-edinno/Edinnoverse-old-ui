/* Hand / gesture classifier — MediaPipe Hands landmarks + TF.js head. */
import * as tf from '@tensorflow/tfjs';
import * as handPoseDetection from '@tensorflow-models/hand-pose-detection';

const listeners = {};
export function onHandAi(event, cb) {
  (listeners[event] = listeners[event] || []).push(cb);
  return () => { listeners[event] = (listeners[event] || []).filter((f) => f !== cb); };
}
function emit(event, payload) {
  (listeners[event] || []).forEach((cb) => cb(payload));
}

const FEATURE_SIZE = 63; // 21 landmarks * (x, y, score)
let detector = null;
let classNames = [];
/** @type {Record<string, Float32Array[]>} */
let samplesByClass = {};
/** @type {Record<string, string[]>} */
let thumbsByClass = {};
let classifier = null;
let status = 'idle';
let stream = null;
let videoEl = null;
let predictLoopOn = false;
let predictRaf = 0;
let lastPrediction = { label: '', confidence: 0, scores: {} };
let confidenceThreshold = 0.55;
let lastHand = null;

export function getHandAiState() {
  return {
    modality: 'hand',
    status,
    classNames: classNames.slice(),
    sampleCounts: Object.fromEntries(classNames.map((c) => [c, (samplesByClass[c] || []).length])),
    thumbsByClass: { ...thumbsByClass },
    trained: !!classifier,
    predicting: predictLoopOn,
    lastPrediction: { ...lastPrediction, scores: { ...lastPrediction.scores } },
    confidenceThreshold,
    hasCamera: !!stream,
    lastHand,
  };
}

function setStatus(next) {
  status = next;
  emit('state', getHandAiState());
}

export function setHandConfidenceThreshold(v) {
  confidenceThreshold = Math.max(0.05, Math.min(0.99, Number(v) || 0.55));
  emit('state', getHandAiState());
}

async function ensureDetector() {
  if (detector) return detector;
  setStatus('loading');
  await tf.ready();
  detector = await handPoseDetection.createDetector(
    handPoseDetection.SupportedModels.MediaPipeHands,
    { runtime: 'tfjs', modelType: 'lite', maxHands: 1 },
  );
  setStatus(classNames.length ? 'ready' : 'idle');
  return detector;
}

export async function startHandCamera(video) {
  videoEl = video;
  await ensureDetector();
  if (stream) {
    if (videoEl) {
      videoEl.srcObject = stream;
      await videoEl.play().catch(() => {});
    }
    return stream;
  }
  stream = await navigator.mediaDevices.getUserMedia({
    video: { facingMode: 'user', width: { ideal: 480 }, height: { ideal: 360 } },
    audio: false,
  });
  if (videoEl) {
    videoEl.srcObject = stream;
    await videoEl.play().catch(() => {});
  }
  emit('state', getHandAiState());
  return stream;
}

export function stopHandCamera() {
  stopHandPredictLoop();
  if (stream) {
    stream.getTracks().forEach((t) => t.stop());
    stream = null;
  }
  if (videoEl) videoEl.srcObject = null;
  emit('state', getHandAiState());
}

function handToFeatures(hand) {
  const out = new Float32Array(FEATURE_SIZE);
  const kps = hand?.keypoints || [];
  for (let i = 0; i < 21; i++) {
    const kp = kps[i];
    const o = i * 3;
    if (!kp || !videoEl) {
      out[o] = 0; out[o + 1] = 0; out[o + 2] = 0;
      continue;
    }
    out[o] = (kp.x || 0) / (videoEl.videoWidth || 1);
    out[o + 1] = (kp.y || 0) / (videoEl.videoHeight || 1);
    out[o + 2] = kp.score != null ? kp.score : 1;
  }
  return out;
}

async function estimateHand() {
  if (!videoEl || videoEl.readyState < 2) throw new Error('Camera not ready');
  const det = await ensureDetector();
  const hands = await det.estimateHands(videoEl, { flipHorizontal: true });
  lastHand = hands[0] || null;
  return lastHand;
}

export function addHandClass(name) {
  const label = String(name || '').trim() || `Gesture ${classNames.length + 1}`;
  if (classNames.includes(label)) return label;
  classNames.push(label);
  samplesByClass[label] = [];
  thumbsByClass[label] = [];
  classifier = null;
  setStatus('ready');
  return label;
}

export function renameHandClass(oldName, newName) {
  const next = String(newName || '').trim();
  if (!next || !classNames.includes(oldName) || classNames.includes(next)) return false;
  classNames = classNames.map((c) => (c === oldName ? next : c));
  samplesByClass[next] = samplesByClass[oldName] || [];
  thumbsByClass[next] = thumbsByClass[oldName] || [];
  delete samplesByClass[oldName];
  delete thumbsByClass[oldName];
  classifier = null;
  emit('state', getHandAiState());
  return true;
}

export function removeHandClass(name) {
  classNames = classNames.filter((c) => c !== name);
  delete samplesByClass[name];
  delete thumbsByClass[name];
  classifier = null;
  setStatus(classNames.length ? 'ready' : 'idle');
}

export function clearHandSamples(name) {
  if (name) {
    samplesByClass[name] = [];
    thumbsByClass[name] = [];
  } else {
    classNames.forEach((c) => { samplesByClass[c] = []; thumbsByClass[c] = []; });
  }
  classifier = null;
  emit('state', getHandAiState());
}

function grabThumb() {
  if (!videoEl) return '';
  const c = document.createElement('canvas');
  c.width = 96;
  c.height = 72;
  c.getContext('2d').drawImage(videoEl, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.7);
}

export async function captureHandSample(className) {
  if (!classNames.includes(className)) addHandClass(className);
  if (!stream) throw new Error('Start the camera first');
  const hand = await estimateHand();
  if (!hand) throw new Error('No hand detected — show your hand clearly');
  const feat = handToFeatures(hand);
  samplesByClass[className].push(feat);
  const thumbs = thumbsByClass[className] || (thumbsByClass[className] = []);
  thumbs.push(grabThumb());
  if (thumbs.length > 12) thumbs.shift();
  classifier = null;
  setStatus('ready');
  return samplesByClass[className].length;
}

export async function captureHandSampleFromImage(className, imageEl) {
  if (!classNames.includes(className)) addHandClass(className);
  if (!imageEl) throw new Error('No image provided');
  const det = await ensureDetector();
  const hands = await det.estimateHands(imageEl, { flipHorizontal: false });
  const hand = hands[0];
  if (!hand) throw new Error('No hand found in that image');
  const w = imageEl.naturalWidth || imageEl.width || 1;
  const h = imageEl.naturalHeight || imageEl.height || 1;
  const out = new Float32Array(FEATURE_SIZE);
  const kps = hand.keypoints || [];
  for (let i = 0; i < 21; i++) {
    const kp = kps[i];
    const o = i * 3;
    if (!kp) { out[o] = 0; out[o + 1] = 0; out[o + 2] = 0; continue; }
    out[o] = (kp.x || 0) / w;
    out[o + 1] = (kp.y || 0) / h;
    out[o + 2] = kp.score != null ? kp.score : 1;
  }
  samplesByClass[className].push(out);
  const thumbs = thumbsByClass[className] || (thumbsByClass[className] = []);
  try {
    const c = document.createElement('canvas');
    c.width = 96; c.height = 72;
    c.getContext('2d').drawImage(imageEl, 0, 0, 96, 72);
    thumbs.push(c.toDataURL('image/jpeg', 0.7));
    if (thumbs.length > 12) thumbs.shift();
  } catch { /* */ }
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

export async function trainHandModel({ epochs = 25 } = {}) {
  await ensureDetector();
  const usable = classNames.filter((c) => (samplesByClass[c] || []).length >= 2);
  if (usable.length < 2) throw new Error('Add at least 2 gesture classes with 2+ samples each');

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
      tf.layers.dropout({ rate: 0.2 }),
      tf.layers.dense({ units: usable.length, activation: 'softmax' }),
    ],
  });
  classifier.compile({
    optimizer: tf.train.adam(0.001),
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
  return getHandAiState();
}

export async function predictHandOnce() {
  if (!classifier) throw new Error('Train a model first');
  const hand = await estimateHand();
  if (!hand) {
    lastPrediction = { label: '', confidence: 0, scores: Object.fromEntries(classNames.map((c) => [c, 0])) };
    emit('prediction', lastPrediction);
    emit('state', getHandAiState());
    return lastPrediction;
  }
  const feat = handToFeatures(hand);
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
  emit('state', getHandAiState());
  return lastPrediction;
}

export function startHandPredictLoop() {
  if (predictLoopOn) return;
  if (!classifier) throw new Error('Train a model first');
  predictLoopOn = true;
  setStatus('predicting');
  let busy = false;
  const tick = async () => {
    if (!predictLoopOn) return;
    if (!busy) {
      busy = true;
      try { await predictHandOnce(); } catch { /* */ }
      busy = false;
    }
    predictRaf = requestAnimationFrame(tick);
  };
  predictRaf = requestAnimationFrame(tick);
}

export function stopHandPredictLoop() {
  predictLoopOn = false;
  if (predictRaf) cancelAnimationFrame(predictRaf);
  predictRaf = 0;
  if (classifier) setStatus('trained');
  else emit('state', getHandAiState());
}

export function resetHandModel() {
  stopHandPredictLoop();
  disposeClassifier();
  classNames = [];
  samplesByClass = {};
  thumbsByClass = {};
  lastPrediction = { label: '', confidence: 0, scores: {} };
  lastHand = null;
  setStatus(stream ? 'ready' : 'idle');
}

export async function exportHandBundle() {
  if (!classifier) throw new Error('Train a model first');
  let artifacts = null;
  await classifier.save(tf.io.withSaveHandler(async (a) => {
    artifacts = a;
    return { modelArtifactsInfo: { dateSaved: new Date(), modelTopologyType: 'JSON' } };
  }));
  return {
    modality: 'hand',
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

export async function loadHandBundle(bundle) {
  if (!bundle || bundle.modality !== 'hand') throw new Error('Not a hand-gesture model');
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
  thumbsByClass = Object.fromEntries(classNames.map((c) => [c, []]));
  setStatus('trained');
  return getHandAiState();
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
