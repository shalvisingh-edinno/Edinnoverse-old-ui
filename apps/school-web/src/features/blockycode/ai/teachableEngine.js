/* In-browser Teachable Machine–style image classifier.
   Uses MobileNet embeddings + a small trainable head (TensorFlow.js). */
import * as tf from '@tensorflow/tfjs';
import * as mobilenet from '@tensorflow-models/mobilenet';

const listeners = {};
export function onAi(event, cb) {
  (listeners[event] = listeners[event] || []).push(cb);
  return () => { listeners[event] = (listeners[event] || []).filter((f) => f !== cb); };
}
function emitAi(event, payload) {
  (listeners[event] || []).forEach((cb) => cb(payload));
}

let mobilenetModel = null;
let classifier = null;
let classNames = [];
/** @type {Record<string, Float32Array[]>} */
let samplesByClass = {};
let status = 'idle'; // idle | loading | ready | training | trained | predicting | error
let lastError = '';
let stream = null;
let videoEl = null;
let predictLoopOn = false;
let predictRaf = 0;
let lastPrediction = { label: '', confidence: 0, scores: {} };
let confidenceThreshold = 0.55;
let lastFiredLabel = '';
let lastFiredAt = 0;
/** @type {Record<string, string[]>} */
let thumbsByClass = {};

export function getAiState() {
  return {
    modality: 'vision',
    status,
    lastError,
    classNames: classNames.slice(),
    sampleCounts: Object.fromEntries(classNames.map((c) => [c, (samplesByClass[c] || []).length])),
    thumbsByClass: { ...thumbsByClass },
    trained: !!classifier,
    predicting: predictLoopOn,
    lastPrediction: { ...lastPrediction, scores: { ...lastPrediction.scores } },
    confidenceThreshold,
    hasCamera: !!stream,
  };
}

export function setConfidenceThreshold(v) {
  confidenceThreshold = Math.max(0.05, Math.min(0.99, Number(v) || 0.55));
  emitAi('state', getAiState());
}

async function ensureMobilenet() {
  if (mobilenetModel) return mobilenetModel;
  status = 'loading';
  emitAi('state', getAiState());
  await tf.ready();
  mobilenetModel = await mobilenet.load({ version: 2, alpha: 0.5 });
  status = 'ready';
  emitAi('state', getAiState());
  return mobilenetModel;
}

export async function startCamera(video) {
  videoEl = video;
  await ensureMobilenet();
  if (stream) return stream;
  stream = await navigator.mediaDevices.getUserMedia({
    video: { facingMode: 'user', width: { ideal: 320 }, height: { ideal: 240 } },
    audio: false,
  });
  if (videoEl) {
    videoEl.srcObject = stream;
    await videoEl.play().catch(() => {});
  }
  emitAi('state', getAiState());
  return stream;
}

export function stopCamera() {
  stopPredictLoop();
  if (stream) {
    stream.getTracks().forEach((t) => t.stop());
    stream = null;
  }
  if (videoEl) videoEl.srcObject = null;
  emitAi('state', getAiState());
}

export function addClass(name) {
  const label = String(name || '').trim() || `Class ${classNames.length + 1}`;
  if (classNames.includes(label)) return label;
  classNames.push(label);
  samplesByClass[label] = [];
  thumbsByClass[label] = [];
  classifier = null;
  status = classNames.length ? 'ready' : 'idle';
  emitAi('state', getAiState());
  return label;
}

export function renameClass(oldName, newName) {
  const next = String(newName || '').trim();
  if (!next || !classNames.includes(oldName) || classNames.includes(next)) return false;
  classNames = classNames.map((c) => (c === oldName ? next : c));
  samplesByClass[next] = samplesByClass[oldName] || [];
  thumbsByClass[next] = thumbsByClass[oldName] || [];
  delete samplesByClass[oldName];
  delete thumbsByClass[oldName];
  classifier = null;
  emitAi('state', getAiState());
  return true;
}

export function removeClass(name) {
  classNames = classNames.filter((c) => c !== name);
  delete samplesByClass[name];
  delete thumbsByClass[name];
  classifier = null;
  status = classNames.length ? 'ready' : 'idle';
  emitAi('state', getAiState());
}

export function clearSamples(name) {
  if (name) {
    samplesByClass[name] = [];
    thumbsByClass[name] = [];
  } else {
    classNames.forEach((c) => { samplesByClass[c] = []; thumbsByClass[c] = []; });
  }
  classifier = null;
  emitAi('state', getAiState());
}

async function embedFromVideo() {
  if (!videoEl || videoEl.readyState < 2) throw new Error('Camera not ready');
  const model = await ensureMobilenet();
  return tf.tidy(() => {
    const activation = model.infer(videoEl, true);
    return activation.dataSync();
  });
}

export async function captureSample(className) {
  if (!classNames.includes(className)) addClass(className);
  await ensureMobilenet();
  if (!stream) throw new Error('Start the camera first');
  const embedding = await embedFromVideo();
  samplesByClass[className].push(Float32Array.from(embedding));
  const thumbs = thumbsByClass[className] || (thumbsByClass[className] = []);
  if (videoEl) {
    const c = document.createElement('canvas');
    c.width = 96;
    c.height = 72;
    c.getContext('2d').drawImage(videoEl, 0, 0, c.width, c.height);
    thumbs.push(c.toDataURL('image/jpeg', 0.7));
    if (thumbs.length > 12) thumbs.shift();
  }
  classifier = null;
  status = 'ready';
  emitAi('state', getAiState());
  return samplesByClass[className].length;
}

/** Add a training sample from an uploaded / file image element or ImageBitmap. */
export async function captureSampleFromImage(className, imageEl) {
  if (!classNames.includes(className)) addClass(className);
  if (!imageEl) throw new Error('No image provided');
  const model = await ensureMobilenet();
  const embedding = tf.tidy(() => {
    const activation = model.infer(imageEl, true);
    return activation.dataSync();
  });
  samplesByClass[className].push(Float32Array.from(embedding));
  const thumbs = thumbsByClass[className] || (thumbsByClass[className] = []);
  try {
    const c = document.createElement('canvas');
    c.width = 96;
    c.height = 72;
    const ctx = c.getContext('2d');
    const w = imageEl.naturalWidth || imageEl.width || 96;
    const h = imageEl.naturalHeight || imageEl.height || 72;
    ctx.drawImage(imageEl, 0, 0, w, h, 0, 0, 96, 72);
    thumbs.push(c.toDataURL('image/jpeg', 0.7));
    if (thumbs.length > 12) thumbs.shift();
  } catch { /* ignore thumb errors */ }
  classifier = null;
  status = 'ready';
  emitAi('state', getAiState());
  return samplesByClass[className].length;
}

function disposeClassifier() {
  if (classifier) {
    classifier.dispose();
    classifier = null;
  }
}

export async function trainModel({ epochs = 20, onProgress } = {}) {
  await ensureMobilenet();
  const usable = classNames.filter((c) => (samplesByClass[c] || []).length >= 2);
  if (usable.length < 2) {
    throw new Error('Add at least 2 classes with 2+ samples each');
  }

  status = 'training';
  emitAi('state', getAiState());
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

  const inputDim = xs[0].length;
  classifier = tf.sequential({
    layers: [
      tf.layers.dense({ inputShape: [inputDim], units: 128, activation: 'relu' }),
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
        if (onProgress) onProgress({ epoch: epoch + 1, epochs, loss: logs.loss, acc: logs.acc });
        emitAi('trainProgress', { epoch: epoch + 1, epochs, loss: logs.loss, acc: logs.acc });
      },
    },
  });

  xTensor.dispose();
  yTensor.dispose();
  status = 'trained';
  emitAi('state', getAiState());
  emitAi('trained', { classNames: classNames.slice() });
  return getAiState();
}

export async function predictOnce() {
  if (!classifier) throw new Error('Train a model first');
  if (!stream) throw new Error('Start the camera first');
  const embedding = await embedFromVideo();
  const result = tf.tidy(() => {
    const input = tf.tensor2d([Array.from(embedding)]);
    const out = classifier.predict(input);
    const data = out.dataSync();
    return Array.from(data);
  });

  let best = 0;
  for (let i = 1; i < result.length; i++) if (result[i] > result[best]) best = i;
  const scores = {};
  classNames.forEach((name, i) => { scores[name] = result[i] || 0; });
  lastPrediction = {
    label: classNames[best] || '',
    confidence: result[best] || 0,
    scores,
  };
  emitAi('prediction', lastPrediction);
  emitAi('state', getAiState());
  maybeFireClassEvent(lastPrediction);
  return lastPrediction;
}

function maybeFireClassEvent(pred) {
  if (!pred.label || pred.confidence < confidenceThreshold) return;
  const now = performance.now();
  // Debounce repeated fires of the same label
  if (pred.label === lastFiredLabel && now - lastFiredAt < 600) return;
  lastFiredLabel = pred.label;
  lastFiredAt = now;
  emitAi('classDetected', pred);
}

export function startPredictLoop() {
  if (predictLoopOn) return;
  if (!classifier) throw new Error('Train a model first');
  predictLoopOn = true;
  status = 'predicting';
  emitAi('state', getAiState());

  let busy = false;
  const tick = async () => {
    if (!predictLoopOn) return;
    if (!busy) {
      busy = true;
      try { await predictOnce(); }
      catch (e) { /* camera may briefly stall */ }
      busy = false;
    }
    predictRaf = requestAnimationFrame(tick);
  };
  predictRaf = requestAnimationFrame(tick);
}

export function stopPredictLoop() {
  predictLoopOn = false;
  if (predictRaf) cancelAnimationFrame(predictRaf);
  predictRaf = 0;
  if (classifier) status = 'trained';
  emitAi('state', getAiState());
}

export function getLastPrediction() {
  return { ...lastPrediction, scores: { ...lastPrediction.scores } };
}

export function getClassNames() {
  return classNames.slice();
}

export function resetAiModel() {
  stopPredictLoop();
  disposeClassifier();
  classNames = [];
  samplesByClass = {};
  thumbsByClass = {};
  lastPrediction = { label: '', confidence: 0, scores: {} };
  lastFiredLabel = '';
  status = stream ? 'ready' : 'idle';
  emitAi('state', getAiState());
}

export async function exportVisionBundle() {
  if (!classifier) throw new Error('Train a model first');
  let artifacts = null;
  await classifier.save(tf.io.withSaveHandler(async (a) => {
    artifacts = a;
    return { modelArtifactsInfo: { dateSaved: new Date(), modelTopologyType: 'JSON' } };
  }));
  return {
    modality: 'vision',
    version: 1,
    classNames: classNames.slice(),
    backbone: 'mobilenet-v2-0.5',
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

export async function loadVisionBundle(bundle) {
  if (!bundle || bundle.modality !== 'vision') throw new Error('Not a vision model');
  await ensureMobilenet();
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
  status = 'trained';
  emitAi('state', getAiState());
  return getAiState();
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
