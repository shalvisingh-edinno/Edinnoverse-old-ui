'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { CloudOff, CloudRain, Droplets, Moon, RotateCcw, Sun, Trees } from 'lucide-react';
import { useDiyLabNav } from '@/context/DiyLabNavContext';
import {
  SimulationViewportActions,
  useSimulationFullscreen,
} from '@/features/diy/shared/simulation/SimulationFullscreenControls';
import { playSimulationToolClick } from '@/features/diy/shared/simulation/playSimulationToolClick';
import { FarmCanvas, type FarmCameraView, type FarmTimeOfDay } from './FarmEnvironment';
import { RainwaterStatusPills } from './RainwaterHud';
import { SimulationFinale } from './SimulationFinale';
import { evaluateRain, getActiveThreshold, isProgramReady } from './rainwaterFlow';
import { DRY_READING, WET_READING, type RainwaterPhase } from './rainwaterTypes';
import { warmupRainwaterSimulationAssets } from './preloadRainwaterSimulationAssets';

interface RainwaterArenaProps {
  onComplete?: () => void;
}

function delay(ms: number) {
  return new Promise<void>((resolve) => window.setTimeout(resolve, ms));
}

export function RainwaterArena({ onComplete }: RainwaterArenaProps) {
  const { onBack } = useDiyLabNav();
  const flowGen = useRef(0);
  const { containerRef, isFullscreen, toggleFullscreen } = useSimulationFullscreen();

  const [phase, setPhase] = useState<RainwaterPhase>('idle');
  const [sensorValue, setSensorValue] = useState(DRY_READING);
  const [threshold, setThreshold] = useState(700);
  const [gateOpen, setGateOpen] = useState(false);
  const [tankFill, setTankFill] = useState(0.08);
  const [raining, setRaining] = useState(false);
  const [timeOfDay, setTimeOfDay] = useState<FarmTimeOfDay>('day');
  const [cameraView, setCameraView] = useState<FarmCameraView>('farm');
  const [scenarioRunning, setScenarioRunning] = useState(false);
  const [testedRain, setTestedRain] = useState(false);
  const [testedStop, setTestedStop] = useState(false);
  const [statusLine, setStatusLine] = useState('Start a shower to open the smart harvesting gate');
  const [statusSub, setStatusSub] = useState('');
  const [showFinale, setShowFinale] = useState(false);

  const programReady = isProgramReady();
  const canComplete = testedRain && testedStop;

  useEffect(() => {
    warmupRainwaterSimulationAssets();
    setThreshold(getActiveThreshold(700));
  }, []);

  const applyReading = useCallback(
    (value: number) => {
      setSensorValue(value);
      const result = evaluateRain(value, threshold);
      setGateOpen(result.gateOpen);
      setStatusLine(result.status);
      return result;
    },
    [threshold],
  );

  const onStartRain = useCallback(async () => {
    if (!programReady || scenarioRunning) return;
    playSimulationToolClick();
    const gen = ++flowGen.current;
    setScenarioRunning(true);
    setPhase('raining');
    setRaining(true);
    setGateOpen(false);
    setStatusLine('Rain started — drops are hitting the cover sensor');
    setStatusSub('First drops fall on the rain sensor mounted on the tank cover…');
    await delay(1100);
    if (gen !== flowGen.current) return;

    const result = applyReading(WET_READING);
    if (result.gateOpen) {
      setStatusLine(result.status);
      setStatusSub('Rain sensed — servo opens the tank cover');
      await delay(900);
      if (gen !== flowGen.current) return;

      setPhase('collecting');
      setStatusSub('Cover open — clean rainwater flows into the storage tank');
      for (let i = 0; i < 8; i++) {
        await delay(280);
        if (gen !== flowGen.current) return;
        setTankFill((v) => Math.min(1, v + 0.08));
      }
      setTestedRain(true);
      setStatusSub('Tank filling while rain is detected and the cover stays open');
    } else {
      setStatusSub('Program did not open the cover — check your IF_RAIN → SERVO_OPEN blocks');
    }
    setScenarioRunning(false);
  }, [applyReading, programReady, scenarioRunning]);

  const onStopRain = useCallback(async () => {
    if (!programReady || scenarioRunning) return;
    playSimulationToolClick();
    const gen = ++flowGen.current;
    setScenarioRunning(true);
    setPhase('dry');
    setRaining(false);
    setStatusSub('Shower ends — servo should close the cover');
    await delay(500);
    if (gen !== flowGen.current) return;
    applyReading(DRY_READING);
    setStatusSub('Cover closed to keep debris out until the next shower');
    if (testedRain) {
      setTestedStop(true);
      setPhase('complete');
    }
    setScenarioRunning(false);
  }, [applyReading, programReady, scenarioRunning, testedRain]);

  const selectDay = useCallback(() => {
    playSimulationToolClick();
    setTimeOfDay('day');
  }, []);

  const selectNight = useCallback(() => {
    playSimulationToolClick();
    setTimeOfDay('night');
  }, []);

  const selectFarmView = useCallback(() => {
    playSimulationToolClick();
    setCameraView('farm');
  }, []);

  const selectStorageTankView = useCallback(() => {
    playSimulationToolClick();
    setCameraView('storage-tank');
  }, []);

  const onMissionComplete = useCallback(() => {
    if (!canComplete || showFinale) return;
    playSimulationToolClick();
    setShowFinale(true);
  }, [canComplete, showFinale]);

  const onReset = useCallback(() => {
    playSimulationToolClick();
    flowGen.current += 1;
    setScenarioRunning(false);
    setPhase('idle');
    setRaining(false);
    setTimeOfDay('day');
    setCameraView('farm');
    setGateOpen(false);
    setTankFill(0.08);
    setSensorValue(DRY_READING);
    setTestedRain(false);
    setTestedStop(false);
    setShowFinale(false);
    setStatusLine('Start a shower to open the smart harvesting gate');
    setStatusSub('');
  }, []);

  return (
    <div
      ref={containerRef}
      className="relative flex h-full min-h-[460px] overflow-hidden bg-slate-950"
      style={isFullscreen ? { width: '100vw', height: '100vh' } : undefined}
    >
      {!showFinale ? (
      <aside
        className="flex w-44 shrink-0 flex-col gap-2 overflow-y-auto p-2 sm:w-48"
        style={{ background: 'rgba(0,0,0,0.45)', borderRight: '1px solid rgba(255,255,255,0.06)' }}
      >
        <div className="flex min-h-0 flex-1 flex-col gap-2">
          <p className="m-0 px-1 text-[10px] font-black uppercase tracking-widest text-sky-400">
            Simulation Tools
          </p>

          <RainwaterStatusPills
            programReady={programReady}
            raining={raining}
            gateOpen={gateOpen}
            sensorValue={sensorValue}
            threshold={threshold}
            tankFill={tankFill}
            scenarioRunning={scenarioRunning}
            missionComplete={canComplete}
          />

          <button
            type="button"
            title="Bright daytime — sun in the sky"
            onClick={selectDay}
            className="inline-flex items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-bold text-white"
            style={{
              background: timeOfDay === 'day' ? 'rgba(251,191,36,0.28)' : 'rgba(255,255,255,0.04)',
              border: `1px solid ${timeOfDay === 'day' ? 'rgba(251,191,36,0.55)' : 'rgba(255,255,255,0.1)'}`,
            }}
          >
            <Sun size={14} />
            Day
          </button>
          <button
            type="button"
            title="Dark night — moon in the sky"
            onClick={selectNight}
            className="inline-flex items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-bold text-white"
            style={{
              background: timeOfDay === 'night' ? 'rgba(129,140,248,0.28)' : 'rgba(255,255,255,0.04)',
              border: `1px solid ${timeOfDay === 'night' ? 'rgba(165,180,252,0.55)' : 'rgba(255,255,255,0.1)'}`,
            }}
          >
            <Moon size={14} />
            Night
          </button>

          <button
            type="button"
            title="Close-up of the water storage tank"
            onClick={selectStorageTankView}
            className="inline-flex items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-bold text-white"
            style={{
              background:
                cameraView === 'storage-tank' ? 'rgba(14,165,233,0.35)' : 'rgba(255,255,255,0.04)',
              border: `1px solid ${
                cameraView === 'storage-tank' ? 'rgba(56,189,248,0.55)' : 'rgba(255,255,255,0.1)'
              }`,
            }}
          >
            <Droplets size={14} />
            Storage Tank View
          </button>
          <button
            type="button"
            title="Wide farm overview"
            onClick={selectFarmView}
            className="inline-flex items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-bold text-white"
            style={{
              background: cameraView === 'farm' ? 'rgba(74,222,128,0.22)' : 'rgba(255,255,255,0.04)',
              border: `1px solid ${
                cameraView === 'farm' ? 'rgba(74,222,128,0.5)' : 'rgba(255,255,255,0.1)'
              }`,
            }}
          >
            <Trees size={14} />
            Farm View
          </button>

          <button
            type="button"
            disabled={!programReady || scenarioRunning || raining}
            onClick={onStartRain}
            className="inline-flex items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-bold text-white disabled:opacity-40"
            style={{ background: 'rgba(14,165,233,0.35)', border: '1px solid rgba(56,189,248,0.45)' }}
          >
            <CloudRain size={14} />
            Start Rain
          </button>
          <button
            type="button"
            disabled={!programReady || scenarioRunning || !raining}
            onClick={onStopRain}
            className="inline-flex items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-bold text-white disabled:opacity-40"
            style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.12)' }}
          >
            <CloudOff size={14} />
            Stop Rain
          </button>

          <p className="m-0 px-1 text-[10px] leading-snug text-slate-500">
            Drag to orbit · scroll to zoom
          </p>
          <p className="m-0 px-1 text-[10px] tabular-nums text-slate-500">
            {testedRain ? 'Rain ✓' : '—'}
            {testedStop ? ' · Stop ✓' : ''}
          </p>

          <div
            className="mt-1 rounded-lg px-2.5 py-2"
            style={{ background: 'rgba(14,165,233,0.12)', border: '1px solid rgba(56,189,248,0.28)' }}
          >
            <p className="m-0 text-[11px] font-semibold leading-snug text-sky-100">{statusLine}</p>
            {statusSub ? (
              <p className="m-0 mt-1 text-[10px] leading-snug text-slate-300">{statusSub}</p>
            ) : null}
            {!programReady ? (
              <p className="m-0 mt-1 text-[10px] font-semibold leading-snug text-amber-200">
                Finish block programming first, then use Simulation Tools.
              </p>
            ) : null}
          </div>
        </div>

        <button
          type="button"
          disabled={scenarioRunning}
          onClick={onReset}
          className="mt-auto shrink-0 inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/8 px-2.5 py-2 text-[11px] font-bold text-slate-200 transition hover:bg-white/12 disabled:opacity-40"
        >
          <RotateCcw size={13} />
          Reset experiment
        </button>
      </aside>
      ) : null}

      <div className="relative min-h-0 min-w-0 flex-1">
        {!showFinale ? (
          <>
        <FarmCanvas
          raining={raining}
          gateOpen={gateOpen}
          tankFill={tankFill}
          irrigating={false}
          timeOfDay={timeOfDay}
          cameraView={cameraView}
        />
        <SimulationViewportActions
          isFullscreen={isFullscreen}
          onToggleFullscreen={toggleFullscreen}
        />
        {canComplete ? (
          <div className="pointer-events-none absolute inset-0 z-20">
            <div className="pointer-events-auto absolute bottom-3 right-3">
              <button
                type="button"
                onClick={onMissionComplete}
                className="rounded-xl px-4 py-2 text-xs font-black text-white shadow-lg sm:text-sm"
                style={{ background: 'linear-gradient(135deg,#43a047,#2e7d32)' }}
              >
                Mission Complete
              </button>
            </div>
          </div>
        ) : null}
          </>
        ) : null}
      </div>

      <SimulationFinale
        visible={showFinale}
        onFinish={() => {
          onComplete?.();
          onBack?.();
        }}
      />
    </div>
  );
}
