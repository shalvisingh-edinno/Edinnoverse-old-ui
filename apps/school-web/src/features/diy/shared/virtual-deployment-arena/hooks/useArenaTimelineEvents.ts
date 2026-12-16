'use client';

import { useEffect, useRef, useState } from 'react';

export interface ArenaTimelineEvent {
  id: string;
  time: string;
  label: string;
  icon: string;
  tone: 'neutral' | 'warn' | 'danger' | 'success';
}

function formatClockFromElapsed(elapsed: number): string {
  const startMinutes = 9 * 60 + 30;
  const total = startMinutes + Math.floor(elapsed / 6);
  const h24 = Math.floor(total / 60) % 24;
  const m = total % 60;
  const ampm = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 || 12;
  return `${h12.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')} ${ampm}`;
}

function formatDuration(elapsed: number): string {
  const s = Math.floor(elapsed);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}`;
}

export function useArenaTimelineEvents(options: {
  elapsed: number;
  activeTool: string | null;
  moisture: number;
  ledOn: boolean;
  isDry: boolean;
  wateringActive: boolean;
  programReady: boolean;
}) {
  const { elapsed, activeTool, moisture, ledOn, isDry, wateringActive, programReady } = options;
  const [events, setEvents] = useState<ArenaTimelineEvent[]>([]);
  const prevMoisture = useRef(moisture);
  const prevLed = useRef(ledOn);
  const prevDry = useRef(isDry);
  const deployedRef = useRef(false);

  const simClock = formatClockFromElapsed(elapsed);
  const simDuration = formatDuration(elapsed);

  function pushEvent(label: string, icon: string, tone: ArenaTimelineEvent['tone'] = 'neutral') {
    setEvents((prev) => {
      const id = `${label}-${elapsed.toFixed(0)}`;
      if (prev.some((e) => e.label === label && Math.abs(parseFloat(e.id.split('-').pop() ?? '0') - elapsed) < 3)) {
        return prev;
      }
      const next = [...prev, { id, time: formatClockFromElapsed(elapsed), label, icon, tone }];
      return next.slice(-8);
    });
  }

  useEffect(() => {
    if (programReady && !deployedRef.current) {
      deployedRef.current = true;
      pushEvent('System Deployed', '📡', 'success');
    }
  }, [programReady]);

  useEffect(() => {
    if (activeTool === 'sun') pushEvent('Sunlight Increased', '☀️', 'warn');
    if (activeTool === 'rain') pushEvent('Rain Started', '🌧️', 'success');
    if (activeTool === 'water') pushEvent('Water Tool Selected', '💧', 'success');
    if (activeTool === 'heat') pushEvent('Heat Applied', '🔥', 'warn');
    if (activeTool === 'cold') pushEvent('Cold Applied', '❄️', 'neutral');
  }, [activeTool]);

  useEffect(() => {
    if (wateringActive) pushEvent('Water Applied', '💧', 'success');
  }, [wateringActive]);

  useEffect(() => {
    if (moisture < prevMoisture.current - 0.4) pushEvent('Moisture Dropping', '📉', 'warn');
    prevMoisture.current = moisture;
  }, [moisture]);

  useEffect(() => {
    if (ledOn && !prevLed.current) pushEvent('LED Alerted', '🔴', 'danger');
    prevLed.current = ledOn;
  }, [ledOn]);

  useEffect(() => {
    if (!isDry && prevDry.current) pushEvent('Ground Restored', '✅', 'success');
    prevDry.current = isDry;
  }, [isDry]);

  return { events, simClock, simDuration };
}
