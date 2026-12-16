'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { loadAssemblySnapshot } from '@/features/diy/shared/assembly/assemblySnapshot';
import {
  SimulationViewportActions,
  useSimulationFullscreen,
} from '@/features/diy/shared/simulation/SimulationFullscreenControls';
import { OBSTACLE_ASSEMBLY_SESSION_KEY, OBSTACLE_ROVER_CIRCUIT_LAYOUT } from '../circuitLayout';
import { marsObstacleDeploymentConfig as config } from '../deployment.config';
import { loadObstacleProgram } from '../programStorage';
import { playSimulationToolClick } from '@/features/diy/shared/simulation/playSimulationToolClick';
import { MarsEnvironment } from './MarsEnvironment';
import { useMarsArenaAudio } from './useMarsArenaAudio';
import { useMarsRoverSim, type ObstacleType } from './useMarsRoverSim';

const TOOLS: { id: ObstacleType; label: string; emoji: string }[] = [
  { id: 'rock', label: 'Rock', emoji: '🪨' },
  { id: 'boulder', label: 'Boulder', emoji: '🗿' },
  { id: 'debris', label: 'Debris', emoji: '🛸' },
  { id: 'astronaut', label: 'Astronaut', emoji: '👨‍🚀' },
];

function buzzerTone(
  distance: number,
  threshold: number,
  active: boolean,
): 'off' | 'warn' | 'rapid' | 'emergency' {
  if (!active) return 'off';
  if (distance < threshold * 0.4) return 'emergency';
  if (distance < threshold * 0.7) return 'rapid';
  return 'warn';
}

interface MarsObstacleArenaProps {
  onComplete?: () => void;
}

export function MarsObstacleArena({ onComplete }: MarsObstacleArenaProps) {
  const sim = useMarsRoverSim();
  const { containerRef, isFullscreen, toggleFullscreen } = useSimulationFullscreen();
  const [distanceCm, setDistanceCm] = useState(250);
  const saved = useMemo(() => loadObstacleProgram(), []);
  const [threshold, setThreshold] = useState(saved?.threshold ?? config.moistureThreshold ?? 20);
  const lastFrame = useRef(0);
  const assembly = useMemo(() => loadAssemblySnapshot(OBSTACLE_ASSEMBLY_SESSION_KEY), []);
  const circuitLayout = assembly?.layout ?? OBSTACLE_ROVER_CIRCUIT_LAYOUT;

  useEffect(() => {
    const prog = loadObstacleProgram();
    if (prog) setThreshold(prog.threshold);
  }, []);

  const isClose = distanceCm < threshold;
  const ledOn = isClose;
  const buzzerOn = isClose;
  const shouldStop = isClose;
  const tone = buzzerTone(distanceCm, threshold, buzzerOn);

  useMarsArenaAudio(tone, sim.rover.speed, true, sim.playing);

  const toolsUsed = sim.obstacles.length > 0;
  const canComplete = toolsUsed && Boolean(onComplete);

  const shouldStopRef = useRef(shouldStop);
  shouldStopRef.current = shouldStop;
  const playingRef = useRef(sim.playing);
  playingRef.current = sim.playing;
  const simSpeedRef = useRef(sim.simSpeed);
  simSpeedRef.current = sim.simSpeed;

  useEffect(() => {
    let raf = 0;
    const step = (now: number) => {
      const dt = lastFrame.current ? Math.min(0.05, (now - lastFrame.current) / 1000) : 0.016;
      lastFrame.current = now;
      sim.tick(dt, shouldStopRef.current && playingRef.current, simSpeedRef.current);
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [sim.tick]);

  const handleDistance = useCallback((cm: number) => {
    setDistanceCm(cm);
  }, []);

  const resetExperiment = useCallback(() => {
    sim.resetMission();
    setDistanceCm(250);
  }, [sim]);

  return (
    <div
      ref={containerRef}
      className="flex h-full min-h-0 flex-col overflow-hidden"
      style={{ background: '#0d0806', ...(isFullscreen ? { width: '100vw', height: '100vh' } : {}) }}
    >
      <div className="flex min-h-0 flex-1 overflow-hidden">
        <aside
          className="flex w-44 shrink-0 flex-col gap-2 overflow-y-auto p-2 sm:w-48"
          style={{ background: 'rgba(0,0,0,0.45)', borderRight: '1px solid rgba(255,255,255,0.06)' }}
        >
          <div className="flex min-h-0 flex-1 flex-col gap-2">
            <p className="m-0 px-1 text-[10px] font-black uppercase tracking-widest text-orange-400">
              Simulation Tools
            </p>
            {TOOLS.map((t) => {
              const selected = sim.activeTool === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    playSimulationToolClick();
                    sim.setActiveTool(selected ? null : t.id);
                  }}
                  className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-bold transition"
                  style={{
                    background: selected ? 'rgba(255,87,34,0.85)' : 'rgba(255,255,255,0.05)',
                    border: `1px solid ${selected ? '#ff7043' : 'rgba(255,255,255,0.1)'}`,
                    color: '#fff',
                  }}
                >
                  <span>{t.emoji}</span>
                  <span>{t.label}</span>
                </button>
              );
            })}

            <hr className="border-white/10" />

            <button
              type="button"
              onClick={() => {
                playSimulationToolClick();
                sim.setPlaying(!sim.playing);
              }}
              className="rounded-lg px-2.5 py-2 text-left text-xs font-bold text-white"
              style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)' }}
            >
              {sim.playing ? '⏸ Pause' : '▶ Play'}
            </button>

            <label className="px-1 text-[10px] text-slate-400">Speed {sim.simSpeed}×</label>
            <input
              type="range"
              min={0.5}
              max={4}
              step={0.5}
              value={sim.simSpeed}
              onChange={(e) => sim.setSimSpeed(Number(e.target.value))}
              className="w-full"
            />

            <p className="m-0 px-1 text-[10px] leading-snug text-slate-500">
              {sim.activeTool
                ? 'Click the moon surface to place an obstacle.'
                : 'Drag to orbit · scroll to zoom. Select a tool, then click to place.'}
            </p>

            <p className="m-0 px-1 text-[10px] tabular-nums text-slate-500">
              Distance: {distanceCm} cm · Threshold: {threshold} cm
              {toolsUsed ? ` · Obstacles: ${sim.obstacles.length}` : ''}
            </p>
          </div>

          <button
            type="button"
            onClick={resetExperiment}
            className="mt-auto shrink-0 rounded-lg border border-white/20 bg-white/8 px-2.5 py-2 text-[11px] font-bold text-slate-200 transition hover:bg-white/12"
          >
            ↺ Reset experiment
          </button>
        </aside>

        <div className="relative min-h-[280px] min-w-0 flex-1">
          <MarsEnvironment
            rover={sim.rover}
            obstacles={sim.obstacles}
            ledOn={ledOn}
            buzzerOn={buzzerOn}
            activeTool={sim.activeTool}
            circuitLayout={circuitLayout}
            measuredDistanceCm={distanceCm}
            onTerrainClick={sim.handleTerrainClick}
            onDistanceMeasured={handleDistance}
          />

          <SimulationViewportActions isFullscreen={isFullscreen} onToggleFullscreen={toggleFullscreen} />

          {canComplete && (
            <div className="pointer-events-none absolute inset-0 z-20">
              <div className="pointer-events-auto absolute bottom-3 right-3">
                <button
                  type="button"
                  onClick={onComplete}
                  className="rounded-xl px-4 py-2 text-xs font-black text-white shadow-lg sm:text-sm"
                  style={{ background: 'linear-gradient(135deg,#43a047,#2e7d32)' }}
                >
                  Mission Complete
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
