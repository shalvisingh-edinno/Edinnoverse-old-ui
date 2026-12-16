'use client';

import { useEffect, useRef } from 'react';

export interface ArenaAudioProps {
  rainIntensity: number;
  sunIntensity: number;
  wateringActive: boolean;
  ledOn: boolean;
  groundUnsafe: boolean;
  playing: boolean;
}

/**
 * Procedural ambient audio layers using Web Audio API oscillators + noise.
 * No external audio files required — works offline in the classroom.
 */
export function ArenaAudio({
  rainIntensity,
  sunIntensity,
  wateringActive,
  ledOn,
  groundUnsafe,
  playing,
}: ArenaAudioProps) {
  const ctxRef = useRef<AudioContext | null>(null);
  const nodesRef = useRef<{
    wind?: GainNode;
    rain?: GainNode;
    water?: GainNode;
    alert?: OscillatorNode;
    alertGain?: GainNode;
  }>({});

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const ctx = new AudioContext();
    ctxRef.current = ctx;

    const master = ctx.createGain();
    master.gain.value = 0.12;
    master.connect(ctx.destination);

    const windGain = ctx.createGain();
    windGain.gain.value = 0;
    windGain.connect(master);

    const bufferSize = ctx.sampleRate * 2;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;

    const windSrc = ctx.createBufferSource();
    windSrc.buffer = noiseBuffer;
    windSrc.loop = true;
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'lowpass';
    windFilter.frequency.value = 400;
    windSrc.connect(windFilter);
    windFilter.connect(windGain);
    windSrc.start();

    const rainGain = ctx.createGain();
    rainGain.gain.value = 0;
    rainGain.connect(master);
    const rainSrc = ctx.createBufferSource();
    rainSrc.buffer = noiseBuffer;
    rainSrc.loop = true;
    const rainFilter = ctx.createBiquadFilter();
    rainFilter.type = 'bandpass';
    rainFilter.frequency.value = 1200;
    rainSrc.connect(rainFilter);
    rainFilter.connect(rainGain);
    rainSrc.start();

    const waterGain = ctx.createGain();
    waterGain.gain.value = 0;
    waterGain.connect(master);

    nodesRef.current = { wind: windGain, rain: rainGain, water: waterGain };

    return () => {
      windSrc.stop();
      rainSrc.stop();
      ctx.close();
    };
  }, []);

  useEffect(() => {
    const ctx = ctxRef.current;
    const nodes = nodesRef.current;
    if (!ctx || !nodes.wind) return;
    if (playing && ctx.state === 'suspended') void ctx.resume();

    const t = ctx.currentTime;
    const windLevel = playing ? 0.04 + sunIntensity * 0.06 : 0;
    nodes.wind.gain.setTargetAtTime(windLevel, t, 0.4);
    nodes.rain?.gain.setTargetAtTime(playing ? rainIntensity * 0.35 : 0, t, 0.3);
    nodes.water?.gain.setTargetAtTime(wateringActive ? 0.25 : 0, t, 0.15);
  }, [rainIntensity, sunIntensity, wateringActive, playing]);

  useEffect(() => {
    const ctx = ctxRef.current;
    if (!ctx || !ledOn) return;
    if (ctx.state === 'suspended') void ctx.resume();

    let cancelled = false;
    let timeoutId = 0;
    const beep = () => {
      if (cancelled || !ctxRef.current) return;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.value = 920;
      gain.gain.value = 0.07;
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.14);
      osc.stop(ctx.currentTime + 0.16);
      timeoutId = window.setTimeout(beep, 380);
    };
    beep();
    return () => {
      cancelled = true;
      window.clearTimeout(timeoutId);
    };
  }, [ledOn]);

  useEffect(() => {
    if (!groundUnsafe) return;
    const ctx = ctxRef.current;
    if (!ctx || !playing) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.value = 220;
    gain.gain.value = 0.03;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.08);
  }, [groundUnsafe, playing]);

  return null;
}
