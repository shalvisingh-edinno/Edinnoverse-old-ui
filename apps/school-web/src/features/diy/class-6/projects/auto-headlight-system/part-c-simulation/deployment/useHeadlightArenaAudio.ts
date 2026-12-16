'use client';

import { useEffect, useRef } from 'react';

export const CAR_RUN_SOUND = '/sounds/car-run.mp3';

export function useHeadlightArenaAudio({
  isDark,
  playing,
  headlightsOn,
  prevHeadlightsOn,
}: {
  isDark: boolean;
  playing: boolean;
  headlightsOn: boolean;
  prevHeadlightsOn: boolean;
}) {
  const ctxRef = useRef<AudioContext | null>(null);
  const masterRef = useRef<GainNode | null>(null);
  const nodesRef = useRef<{ wind?: GainNode; crickets?: GainNode; birds?: GainNode }>({});
  const carAudioRef = useRef<HTMLAudioElement | null>(null);
  const playingRef = useRef(playing);
  playingRef.current = playing;

  // One looping Audio element for the whole arena lifetime
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const audio = new Audio(CAR_RUN_SOUND);
    audio.loop = true;
    audio.preload = 'auto';
    audio.volume = 0.9;
    carAudioRef.current = audio;

    return () => {
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
      carAudioRef.current = null;
    };
  }, []);

  // Play continuously while car runs; stop only when car stops
  useEffect(() => {
    const audio = carAudioRef.current;
    if (!audio) return;

    if (playing) {
      if (audio.paused) {
        void audio.play().catch(() => undefined);
      }
    } else {
      audio.pause();
      audio.currentTime = 0;
    }
  }, [playing]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    ctxRef.current = ctx;

    const master = ctx.createGain();
    master.gain.value = 0.1;
    master.connect(ctx.destination);
    masterRef.current = master;

    const makeNoise = (filterType: BiquadFilterType, freq: number) => {
      const gain = ctx.createGain();
      gain.gain.value = 0;
      gain.connect(master);
      const bufferSize = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = filterType;
      filter.frequency.value = freq;
      src.connect(filter);
      filter.connect(gain);
      src.start();
      return gain;
    };

    nodesRef.current = {
      wind: makeNoise('lowpass', 380),
      crickets: makeNoise('bandpass', 2800),
      birds: makeNoise('highpass', 1200),
    };

    const unlock = () => {
      if (ctx.state === 'suspended') void ctx.resume();
      const car = carAudioRef.current;
      if (car && playingRef.current && car.paused) {
        void car.play().catch(() => undefined);
      }
    };
    window.addEventListener('pointerdown', unlock, { passive: true });

    return () => {
      window.removeEventListener('pointerdown', unlock);
      void ctx.close();
      ctxRef.current = null;
      masterRef.current = null;
    };
  }, []);

  useEffect(() => {
    const ctx = ctxRef.current;
    if (!ctx) return;
    if (ctx.state === 'suspended') void ctx.resume();
    const { wind, crickets, birds } = nodesRef.current;

    if (!playing) {
      if (wind) wind.gain.setTargetAtTime(0, ctx.currentTime, 0.35);
      if (crickets) crickets.gain.setTargetAtTime(0, ctx.currentTime, 0.35);
      if (birds) birds.gain.setTargetAtTime(0, ctx.currentTime, 0.35);
      return;
    }

    if (wind) wind.gain.setTargetAtTime(0.22, ctx.currentTime, 0.4);
    if (isDark) {
      if (crickets) crickets.gain.setTargetAtTime(0.3, ctx.currentTime, 0.6);
      if (birds) birds.gain.setTargetAtTime(0, ctx.currentTime, 0.4);
    } else {
      if (crickets) crickets.gain.setTargetAtTime(0, ctx.currentTime, 0.4);
      if (birds) birds.gain.setTargetAtTime(0.18, ctx.currentTime, 0.6);
    }
  }, [isDark, playing]);

  useEffect(() => {
    if (!headlightsOn || prevHeadlightsOn) return;
    const ctx = ctxRef.current;
    const master = masterRef.current;
    if (!ctx || !master) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.value = 880;
    gain.gain.value = 0.04;
    osc.connect(gain);
    gain.connect(master);
    osc.start();
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08);
    osc.stop(ctx.currentTime + 0.09);
  }, [headlightsOn, prevHeadlightsOn]);
}
