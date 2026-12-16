'use client';

import { CloudRain, Droplets, RotateCcw, Sun } from 'lucide-react';

interface RainwaterStatusPillsProps {
  programReady: boolean;
  raining: boolean;
  gateOpen: boolean;
  sensorValue: number;
  threshold: number;
  tankFill: number;
  scenarioRunning: boolean;
  missionComplete: boolean;
}

/** Compact status pills for the left Simulation Tools column. */
export function RainwaterStatusPills({
  programReady,
  raining,
  gateOpen,
  sensorValue,
  threshold,
  tankFill,
  scenarioRunning,
  missionComplete,
}: RainwaterStatusPillsProps) {
  return (
    <div className="flex flex-col gap-1.5 px-0.5">
      <span className="rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-semibold text-white/90">
        Sensor {sensorValue} / thr {threshold}
      </span>
      <span
        className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${
          gateOpen ? 'bg-emerald-500/30 text-emerald-200' : 'bg-white/10 text-white/80'
        }`}
      >
        Cover {gateOpen ? 'OPEN' : 'CLOSED'}
      </span>
      <span className="rounded-full bg-sky-500/25 px-2.5 py-1 text-[10px] font-semibold text-sky-100">
        Tank {Math.round(tankFill * 100)}%
      </span>
      {raining ? (
        <span className="inline-flex items-center gap-1 rounded-full bg-sky-400/25 px-2.5 py-1 text-[10px] font-semibold text-sky-100">
          <CloudRain size={11} /> Raining
        </span>
      ) : (
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/20 px-2.5 py-1 text-[10px] font-semibold text-amber-100">
          <Sun size={11} /> Dry
        </span>
      )}
      {missionComplete ? (
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/25 px-2.5 py-1 text-[10px] font-semibold text-emerald-100">
          <Droplets size={11} /> Complete
        </span>
      ) : null}
      {scenarioRunning ? (
        <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-semibold text-white/80">
          <RotateCcw size={11} className="animate-spin" /> Running…
        </span>
      ) : null}
      {!programReady ? (
        <span className="rounded-full bg-amber-500/25 px-2.5 py-1 text-[10px] font-semibold text-amber-100">
          Finish blocks first
        </span>
      ) : null}
    </div>
  );
}
