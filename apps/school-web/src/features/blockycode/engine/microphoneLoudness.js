/* Scratch-style microphone loudness (0–100). The microphone is only requested the
   first time loudness is read; until permission and input are available it reads 0. */

let analyser = null;
let samples = null;
let starting = false;
let unavailable = false;
let lastRms = 0;
let lastLoudness = 0;
let lastReadAt = 0;

function startMicrophone() {
  if (starting || analyser || unavailable) return;
  if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
    unavailable = true;
    return;
  }
  starting = true;
  navigator.mediaDevices.getUserMedia({ audio: true, video: false })
    .then((stream) => {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const audioCtx = new AudioCtx();
      if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
      analyser = audioCtx.createAnalyser();
      analyser.fftSize = 1024;
      samples = new Float32Array(analyser.fftSize);
      audioCtx.createMediaStreamSource(stream).connect(analyser);
    })
    .catch(() => { unavailable = true; })
    .finally(() => { starting = false; });
}

/** Current microphone loudness, using Scratch's RMS scaling and decay. */
export function getMicrophoneLoudness() {
  if (!analyser) {
    startMicrophone();
    return 0;
  }
  const now = performance.now();
  if (now - lastReadAt < 16) return lastLoudness;
  lastReadAt = now;

  analyser.getFloatTimeDomainData(samples);
  let sum = 0;
  for (let i = 0; i < samples.length; i++) sum += samples[i] * samples[i];
  let rms = Math.sqrt(sum / samples.length);
  rms = Math.max(rms, lastRms * 0.6);
  lastRms = rms;
  lastLoudness = Math.min(100, Math.round(Math.sqrt(rms * 1.63) * 100));
  return lastLoudness;
}
