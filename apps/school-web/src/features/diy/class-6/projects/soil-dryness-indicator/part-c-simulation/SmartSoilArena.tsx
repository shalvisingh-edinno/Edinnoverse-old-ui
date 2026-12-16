'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  SimulationCameraHint,
  SimulationViewportActions,
  useSimulationFullscreen,
} from '@/features/diy/shared/simulation/SimulationFullscreenControls';
import { executeSoilProgram, resolveSoilProgram, type SoilProgramVariant } from './soilProgramExecution';
import SoilBedSimulation3D from './SoilBedSimulation3D';
import { SoilCircuitViewer3D } from './SoilCircuitViewer3D';

type ViewTab = 'circuit' | 'soil';

const MOISTURE_DECAY = 0.018;
const DECAY_INTERVAL_MS = 1800;

interface SmartSoilArenaProps {
  onComplete?: () => void;
  preferredVariant?: SoilProgramVariant;
}

export function SmartSoilArena({ onComplete, preferredVariant = 'class6' }: SmartSoilArenaProps) {
  const [program, setProgram] = useState(() => resolveSoilProgram(preferredVariant));

  const [simulating, setSimulating] = useState(false);
  const [moisture, setMoisture] = useState(0.85);
  const [watering, setWatering] = useState(false);
  const [sunning, setSunning] = useState(false);
  const [activeTab, setActiveTab] = useState<ViewTab>('circuit');
  const [canComplete, setCanComplete] = useState(false);
  const [dryAlerts, setDryAlerts] = useState(0);
  const [serialLog, setSerialLog] = useState<string[]>(['> Soil Dryness System ready.']);
  /** Hide Complete until student runs sim, uses a tool, or adjusts moisture. */
  const [hasInteracted, setHasInteracted] = useState(false);
  const ledTriggeredRef = useRef(false);
  const lastTraceRef = useRef('');
  const { containerRef, isFullscreen, toggleFullscreen } = useSimulationFullscreen();

  useEffect(() => {
    const refresh = () => setProgram(resolveSoilProgram(preferredVariant));
    refresh();
    window.addEventListener('focus', refresh);
    window.addEventListener('storage', refresh);
    const timer = window.setInterval(refresh, 2000);
    return () => {
      window.removeEventListener('focus', refresh);
      window.removeEventListener('storage', refresh);
      window.clearInterval(timer);
    };
  }, [preferredVariant]);

  const moisturePct = Math.round(moisture * 100);
  const execution = useMemo(
    () => executeSoilProgram(program, moisturePct),
    [program, moisturePct],
  );
  const programReady = execution.programReady;
  // Class 6: dry when inverted analogRead > threshold. Class 7: dry when moisture % < threshold.
  const sensorValue = Math.round((1 - moisturePct / 100) * 1023);
  const isDry = programReady && (
    program.variant === 'class7'
      ? moisturePct < program.threshold
      : sensorValue > program.threshold
  );
  const ledOn = programReady && execution.outputs.ledOn;
  const oledText = execution.oledText;
  const dryThresholdFraction = program.variant === 'class7'
    ? program.threshold / 100
    : 1 - program.threshold / 1023;
  const meterColor = moisture > 0.6 ? '#4caf50' : moisture > dryThresholdFraction ? '#ff9800' : '#f44336';

  const appendLog = useCallback((line: string) => {
    setSerialLog((prev) => [...prev.slice(-8), line]);
  }, []);

  useEffect(() => {
    if (!simulating) return;

    const interval = setInterval(() => {
      setMoisture((prev) => Math.max(0.05, prev - MOISTURE_DECAY));
    }, DECAY_INTERVAL_MS);

    return () => clearInterval(interval);
  }, [simulating]);

  useEffect(() => {
    if (!programReady || !hasInteracted) return;

    const traceKey = execution.trace.join('|');
    if (traceKey !== lastTraceRef.current) {
      lastTraceRef.current = traceKey;
      execution.trace.forEach((line) => appendLog(`> ${line}`));
    }

    if (ledOn && !ledTriggeredRef.current) {
      ledTriggeredRef.current = true;
      setDryAlerts(1);
      setCanComplete(true);
    }
    if (!ledOn && ledTriggeredRef.current && !isDry) {
      ledTriggeredRef.current = false;
    }
  }, [execution, programReady, ledOn, isDry, appendLog, hasInteracted]);

  const waterPlant = () => {
    if (!simulating || watering || sunning) return;
    setHasInteracted(true);
    setWatering(true);
    setMoisture((prev) => Math.min(1, prev + 0.35));
    appendLog('> Watering… moisture restored.');
    setTimeout(() => setWatering(false), 1200);
  };

  const bringSunshine = () => {
    if (!simulating || sunning || watering) return;
    setHasInteracted(true);
    setSunning(true);
    setMoisture((prev) => Math.max(0.05, prev - 0.35));
    appendLog('> Sunshine on — soil drying… check dry alert!');
    setTimeout(() => setSunning(false), 1200);
  };

  const startSimulation = () => {
    setHasInteracted(true);
    setSimulating(true);
    setMoisture(0.85);
    setCanComplete(false);
    setDryAlerts(0);
    ledTriggeredRef.current = false;
    lastTraceRef.current = '';
    setSerialLog(['> Monitoring started — A0 soil sensor active.']);
    appendLog(
      program.variant === 'class7'
        ? `> Threshold: ${program.threshold}% · Program ${programReady ? 'loaded' : 'incomplete'}`
        : `> Threshold: sensorValue > ${program.threshold} · Program ${programReady ? 'loaded' : 'incomplete'}`,
    );
    if (program.showOled) appendLog('> OLED display ready on A4/A5.');
  };

  const stopSimulation = () => {
    setSimulating(false);
    setWatering(false);
    setSunning(false);
    appendLog('> Simulation stopped.');
  };

  const simulationToolButtons = (size: 'compact' | 'fullscreen') => {
    const py = size === 'fullscreen' ? 'py-3' : 'py-2.5 sm:py-3';
    const text = size === 'fullscreen' ? 'text-sm' : 'text-xs sm:text-sm';
    return (
      <>
        <button
          type="button"
          onClick={waterPlant}
          disabled={watering || sunning}
          className={`flex flex-1 items-center justify-center gap-2 rounded-xl ${py} ${text} font-bold transition-all ${
            watering || sunning
              ? 'cursor-not-allowed bg-gray-700 text-gray-400'
              : 'bg-sky-500 text-white shadow-lg hover:bg-sky-600 hover:shadow-xl active:scale-95'
          }`}
        >
          {watering ? '💧 Watering…' : '💧 Water the Plant'}
        </button>
        <button
          type="button"
          onClick={bringSunshine}
          disabled={sunning || watering}
          className={`flex flex-1 items-center justify-center gap-2 rounded-xl ${py} ${text} font-bold transition-all ${
            sunning || watering
              ? 'cursor-not-allowed bg-gray-700 text-gray-400'
              : 'bg-amber-500 text-white shadow-lg hover:bg-amber-600 hover:shadow-xl active:scale-95'
          }`}
        >
          {sunning ? '☀️ Sunshine…' : '☀️ Bring Sunshine'}
        </button>
        <button
          type="button"
          onClick={stopSimulation}
          className={`flex items-center justify-center gap-2 rounded-xl bg-[#1A2B8C] px-4 ${py} ${text} font-bold text-white transition-all hover:bg-[#14237a] sm:px-5`}
        >
          ⏹ Stop
        </button>
      </>
    );
  };

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden bg-[#06080f]">
      <div
        ref={containerRef}
        className={`relative min-h-0 flex-1 overflow-hidden transition-colors duration-300 ${
          ledOn ? 'bg-[#1a1200]' : activeTab === 'soil' ? 'bg-[#e3f2fd]' : 'bg-[#0f1117]'
        }`}
        style={isFullscreen ? { width: '100vw', height: '100vh' } : undefined}
      >
        <div className="absolute top-3 left-3 z-20 flex flex-wrap items-center gap-2 pointer-events-auto">
          {dryAlerts > 0 && (
            <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-2 py-1 text-[10px] font-bold text-amber-200 sm:text-xs">
              💡 Dry alert — LED on
            </div>
          )}
          <div
            className="flex gap-0.5 rounded-lg p-0.5"
            style={{ background: 'rgba(15,23,42,0.75)', border: '1px solid rgba(76,175,80,0.25)', backdropFilter: 'blur(8px)' }}
          >
            <button
              type="button"
              onClick={() => setActiveTab('circuit')}
              className={`rounded-md px-2.5 py-1 text-[10px] font-semibold transition-all sm:text-xs ${
                activeTab === 'circuit' ? 'bg-[#1A2B8C] text-white shadow' : 'text-slate-400 hover:text-white'
              }`}
            >
              🔌 Circuit
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('soil')}
              className={`rounded-md px-2.5 py-1 text-[10px] font-semibold transition-all sm:text-xs ${
                activeTab === 'soil' ? 'bg-[#1A2B8C] text-white shadow' : 'text-slate-400 hover:text-white'
              }`}
            >
              🪴 Village
            </button>
          </div>
        </div>

        <SimulationCameraHint />
        <div className="absolute inset-0" style={{ display: activeTab === 'circuit' ? 'block' : 'none' }}>
          <SoilCircuitViewer3D
            simulating={simulating}
            ledOn={ledOn}
            showOled={program.showOled}
            oledText={oledText}
            isDry={isDry}
            programReady={programReady}
          />
          <div className="pointer-events-none absolute left-3 top-14 flex flex-col gap-1.5">
            {programReady && (
              <div className="flex items-center gap-1 rounded-full bg-green-700 px-3 py-1 text-xs font-bold text-white">
                <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-green-300" />
                PROGRAM ACTIVE
              </div>
            )}
            {ledOn && (
              <div className="animate-pulse rounded-full bg-amber-500 px-3 py-1 text-xs font-bold text-white">
                💡 DRY SOIL — LED ON
              </div>
            )}
            {!ledOn && programReady && (
              <div className="rounded-full bg-emerald-700/90 px-3 py-1 text-xs font-bold text-white">
                🌿 MOIST — LED OFF
              </div>
            )}
            {sunning && simulating && (
              <div className="rounded-full bg-orange-500 px-3 py-1 text-xs font-bold text-white">
                ☀️ SUNSHINE — DRYING
              </div>
            )}
          </div>
        </div>

        <div
          className="absolute inset-0"
          style={{ display: activeTab === 'soil' ? 'block' : 'none', background: '#e3f2fd' }}
        >
          <SoilBedSimulation3D
            moisture={moisture}
            ledOn={ledOn}
            simulating={simulating}
            watering={watering}
            sunning={sunning}
            showOled={program.showOled}
            oledText={oledText}
            isDry={isDry}
            programReady={programReady}
          />
        </div>

        {!programReady && (
          <div className="pointer-events-none absolute left-1/2 top-14 z-10 -translate-x-1/2 rounded-xl bg-black/75 px-4 py-2 text-center text-[10px] font-semibold text-amber-200 backdrop-blur-sm sm:text-xs">
            {preferredVariant === 'class7'
              ? 'Complete Part B: READ_SENSOR → IF_DRY → LED_ON → ELSE → LED_OFF → END_IF'
              : 'Complete Part B: READ_ANALOG → SERIAL_PRINT → IF_DRY → LED_ON → ELSE_WET → LED_OFF → END_IF → DELAY_500'}
          </div>
        )}

        {simulating && (
          <>
            <div className={`pointer-events-none absolute left-3 z-10 w-[min(100%,220px)] rounded-xl border border-[#1e293b]/80 bg-black/70 p-2 backdrop-blur-sm ${isFullscreen ? 'bottom-24' : 'bottom-3'}`}>
              <p className="mb-1 text-[9px] font-bold uppercase tracking-wide text-slate-400">Serial Monitor</p>
              <div className="max-h-20 overflow-y-auto font-mono text-[9px] leading-relaxed text-green-400 sm:text-[10px]">
                {serialLog.map((line, i) => (
                  <div key={`${line}-${i}`}>{line}</div>
                ))}
              </div>
            </div>
            <div className={`pointer-events-none absolute right-3 z-10 w-[min(100%,180px)] rounded-xl border border-[#1e293b]/80 bg-black/70 p-2 backdrop-blur-sm ${isFullscreen ? 'bottom-24' : 'bottom-3'}`}>
              <p className="mb-1 text-[9px] font-bold uppercase tracking-wide text-slate-400">Moisture</p>
              <div className="flex items-center gap-2">
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${moisturePct}%`, background: meterColor }}
                  />
                </div>
                <span className="text-xs font-bold text-white">{moisturePct}%</span>
              </div>
              <p className="mt-1 text-[9px] text-slate-400">
                {program.variant === 'class7'
                  ? `Threshold: ${program.threshold}% — LED ${ledOn ? 'ON' : 'OFF'}`
                  : `sensorValue > ${program.threshold} — LED ${ledOn ? 'ON' : 'OFF'}`}
                {program.showOled ? ` · OLED: ${programReady ? oledText : '---'}` : ''}
              </p>
            </div>
          </>
        )}

        <SimulationViewportActions isFullscreen={isFullscreen} onToggleFullscreen={toggleFullscreen} />

        {isFullscreen && (
          <div
            className="absolute bottom-0 left-0 right-0 z-20 flex flex-wrap items-center gap-2 px-4 py-4"
            style={{
              background: 'linear-gradient(to top, rgba(5,6,13,0.97), rgba(5,6,13,0.0))',
              backdropFilter: 'blur(4px)',
            }}
          >
            {!simulating ? (
              <button
                type="button"
                onClick={startSimulation}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#F5A623] py-3 text-sm font-bold text-white shadow-lg"
              >
                ▶ Start Soil Monitoring Simulation
              </button>
            ) : (
              simulationToolButtons('fullscreen')
            )}
            {canComplete && onComplete && (
              <button
                type="button"
                onClick={onComplete}
                className="rounded-xl border border-green-400/40 bg-green-600/20 px-5 py-3 text-sm font-bold text-green-200"
              >
                ✅ Complete
              </button>
            )}
            <button
              type="button"
              onClick={toggleFullscreen}
              className="rounded-xl px-5 py-3 text-sm font-semibold text-white"
              style={{ background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.15)' }}
            >
              ✕ Exit
            </button>
          </div>
        )}
      </div>

      {!isFullscreen && (
      <div
        className="flex shrink-0 flex-col gap-2 border-t border-[#1e293b] px-3 py-2"
        style={{ background: 'rgba(15,23,42,0.9)' }}
      >
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Moisture (A0)</span>
          <input
            type="range"
            min={0}
            max={100}
            value={moisturePct}
            disabled={!programReady}
            onChange={(e) => {
              setHasInteracted(true);
              setMoisture(Number(e.target.value) / 100);
            }}
            className="min-w-[120px] flex-1 accent-emerald-500 disabled:opacity-40"
          />
          <span className="text-xs font-bold tabular-nums text-white">{moisturePct}%</span>
          <span
            className="rounded-full px-2 py-0.5 text-[10px] font-bold"
            style={{
              background: ledOn ? 'rgba(239,68,68,0.2)' : 'rgba(255,255,255,0.06)',
              color: ledOn ? '#f87171' : '#94a3b8',
            }}
          >
            LED {ledOn ? 'ON' : 'OFF'}
          </span>
          <span className="text-[10px] text-slate-500">
            {program.variant === 'class7'
              ? `Threshold < ${program.threshold}%`
              : `sensorValue > ${program.threshold}`}
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
        {!simulating ? (
          <button
            type="button"
            onClick={startSimulation}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#F5A623] py-2.5 text-xs font-bold text-white shadow-lg transition-all hover:bg-[#e09620] sm:py-3 sm:text-sm"
          >
            ▶ Start Soil Monitoring Simulation
          </button>
        ) : (
          simulationToolButtons('compact')
        )}
        {canComplete && onComplete && (
          <button
            type="button"
            onClick={onComplete}
            className="flex items-center justify-center gap-2 rounded-xl border border-green-400/40 bg-green-600/20 px-4 py-2.5 text-xs font-bold text-green-200 transition-all hover:bg-green-600/30 sm:py-3 sm:text-sm"
          >
            ✅ Complete Simulation
          </button>
        )}
        </div>
      </div>
      )}
    </div>
  );
}
