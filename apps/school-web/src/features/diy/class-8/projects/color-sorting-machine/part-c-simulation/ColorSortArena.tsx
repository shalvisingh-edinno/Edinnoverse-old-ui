'use client';

import { useCallback, useMemo, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import {
  SimulationCameraHint,
  SimulationViewportActions,
  useSimulationFullscreen,
} from '@/features/diy/shared/simulation/SimulationFullscreenControls';
import {
  Class6ArenaInstructionSidebar,
  Class6ArenaInstructionToast,
} from '@/features/diy/class-6/shared/Class6ArenaInstruction';
import { useArenaAlertPhase } from '@/features/diy/class-6/shared/useArenaAlertPhase';
import { playSimulationToolClick } from '@/features/diy/shared/simulation/playSimulationToolClick';
import { MissionCompleteButton } from '@/features/diy/shared/simulation/MissionCompleteButton';
import { CLASS8_BLOCK_PROGRAMS } from '@/features/diy/class-8/shared/class8BlockPrograms';
import { ColorSortViewer3D } from './ColorSortViewer3D';
import {
  executeColorSortProgram,
  loadColorSortArenaProgram,
} from './colorSortProgramExecution';
import {
  allColorsSorted,
  COLOR_HEX,
  COLOR_LABEL,
  createEmptyBucketCounts,
  sortedColorCount,
  totalPackagesSorted,
  type BucketCounts,
  type ColorSortCameraMode,
  type ColorSortStoryStep,
  type ColorSortTimeOfDay,
  type PackageColor,
} from './colorSortRuntime';

const SIMULATION_TOOLS = [
  {
    id: 'feed-red',
    label: 'Feed Red Package',
    emoji: '🟥',
    color: 'red' as PackageColor,
    description: 'Place a red package on the belt',
  },
  {
    id: 'feed-green',
    label: 'Feed Green Package',
    emoji: '🟩',
    color: 'green' as PackageColor,
    description: 'Place a green package on the belt',
  },
  {
    id: 'feed-blue',
    label: 'Feed Blue Package',
    emoji: '🟦',
    color: 'blue' as PackageColor,
    description: 'Place a blue package on the belt',
  },
  {
    id: 'view-inside',
    label: 'Inside Factory View',
    emoji: '🏭',
    description: 'Look inside the factory — belt, sensor pads, and sorting crates',
  },
] as const;

interface ColorSortArenaProps {
  accent: string;
  onMissionComplete?: () => void;
}

function SensorRow({ label, value, highlight }: { label: string; value: string; highlight?: string }) {
  return (
    <div
      className="flex items-center justify-between rounded-lg px-3 py-2"
      style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)' }}
    >
      <span className="text-[11px] font-semibold text-slate-400">{label}</span>
      <span className="text-xs font-bold tabular-nums" style={{ color: highlight ?? '#fff' }}>
        {value}
      </span>
    </div>
  );
}

function playSortChime(muted: boolean) {
  if (muted || typeof window === 'undefined') return;
  try {
    const ctx = new (window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, ctx.currentTime);
    osc.frequency.linearRampToValueAtTime(780, ctx.currentTime + 0.18);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.28);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.28);
    setTimeout(() => ctx.close(), 400);
  } catch {
    /* optional */
  }
}

export function ColorSortArena({ accent, onMissionComplete }: ColorSortArenaProps) {
  const { loopBlocks } = useMemo(() => loadColorSortArenaProgram(), []);
  const [storyStep, setStoryStep] = useState<ColorSortStoryStep>('idle');
  const [activeColor, setActiveColor] = useState<PackageColor | null>(null);
  const [feedToken, setFeedToken] = useState(0);
  const [bucketCounts, setBucketCounts] = useState<BucketCounts>(() => createEmptyBucketCounts());
  const [muted, setMuted] = useState(false);
  const [missionReady, setMissionReady] = useState(false);
  const [cameraMode, setCameraMode] = useState<ColorSortCameraMode>('exterior');
  const [timeOfDay, setTimeOfDay] = useState<ColorSortTimeOfDay>('day');
  const { containerRef, isFullscreen, toggleFullscreen } = useSimulationFullscreen();

  const insideActive = cameraMode === 'interior';
  const isDay = timeOfDay === 'day';

  const displayColor =
    storyStep === 'sensing' || storyStep === 'sorting' || storyStep === 'dropped'
      ? activeColor
      : storyStep === 'feeding'
        ? null
        : activeColor;

  const program = useMemo(
    () => executeColorSortProgram(loopBlocks, displayColor),
    [loopBlocks, displayColor],
  );

  /** Only block while one package is already on the belt — colors stay re-feedable. */
  const canFeed = program.programReady && storyStep === 'idle';
  const colorsDone = sortedColorCount(bucketCounts);
  const packagesDone = totalPackagesSorted(bucketCounts);

  const toolHint = !program.programReady
    ? `Complete Part B: ${CLASS8_BLOCK_PROGRAMS.class8it.hint}`
    : storyStep === 'idle'
      ? colorsDone === 0
        ? 'Feed red, green, or blue packages onto the belt — you can send more anytime.'
        : colorsDone < 3
          ? `Sorted ${colorsDone}/3 colors (${packagesDone} packages) — keep feeding.`
          : 'All colors sorted — Mission Complete unlocked. You can still feed more packages.'
      : storyStep === 'feeding'
        ? 'Package moving on the blue belt…'
        : storyStep === 'sensing'
          ? 'Color sensor reading — OLED updating…'
          : storyStep === 'sorting'
            ? `Pusher diverting to ${activeColor ? COLOR_LABEL[activeColor] : ''} bucket…`
            : 'Package dropping into the bucket…';

  const hintPhase = useArenaAlertPhase(Boolean(toolHint));
  const hintActiveTool = insideActive
    ? 'view-inside'
    : activeColor
      ? `feed-${activeColor}`
      : null;

  const handleFeed = useCallback(
    (color: PackageColor) => {
      if (!canFeed) return;
      playSimulationToolClick(muted);
      setActiveColor(color);
      setFeedToken((t) => t + 1);
      setStoryStep('feeding');
    },
    [canFeed, muted],
  );

  const handleToggleInsideView = useCallback(() => {
    playSimulationToolClick(muted);
    setCameraMode((mode) => (mode === 'interior' ? 'exterior' : 'interior'));
  }, [muted]);

  const selectDay = useCallback(() => {
    playSimulationToolClick(muted);
    setTimeOfDay('day');
  }, [muted]);

  const selectNight = useCallback(() => {
    playSimulationToolClick(muted);
    setTimeOfDay('night');
  }, [muted]);

  const handlePhaseComplete = useCallback(
    (phase: ColorSortStoryStep) => {
      if (phase === 'feeding') {
        setStoryStep('sensing');
        return;
      }
      if (phase === 'sensing') {
        setStoryStep('sorting');
        return;
      }
      if (phase === 'sorting') {
        setStoryStep('dropped');
        return;
      }
      if (phase === 'dropped' && activeColor) {
        playSortChime(muted);
        setBucketCounts((prev) => {
          const next = { ...prev, [activeColor]: prev[activeColor] + 1 };
          if (allColorsSorted(next)) setMissionReady(true);
          return next;
        });
        setActiveColor(null);
        setStoryStep('idle');
      }
    },
    [activeColor, muted],
  );

  const servoAngle = program.programReady
    ? storyStep === 'sorting' || storyStep === 'dropped' || storyStep === 'sensing'
      ? program.servoAngle
      : 90
    : 90;

  return (
    <div
      ref={containerRef}
      className="flex h-full min-h-0 flex-col overflow-hidden bg-[#06080f] text-white"
      style={isFullscreen ? { width: '100vw', height: '100vh' } : undefined}
    >
      <div className="flex min-h-0 flex-1 overflow-hidden">
        <aside
          className="flex w-44 shrink-0 flex-col gap-2 overflow-y-auto border-r border-white/6 p-2 sm:w-48"
          style={{ background: 'rgba(0,0,0,0.4)' }}
        >
          <p className="m-0 px-1 text-[10px] font-black uppercase tracking-widest text-pink-400">
            Simulation Tools
          </p>
          <button
            type="button"
            title="Bright daytime — sun in the sky"
            onClick={selectDay}
            className="inline-flex items-center gap-2 rounded-xl px-2.5 py-2.5 text-left text-[11px] font-bold text-white"
            style={{
              background: isDay ? 'rgba(251,191,36,0.28)' : 'rgba(255,255,255,0.04)',
              border: `1px solid ${isDay ? 'rgba(251,191,36,0.55)' : 'rgba(255,255,255,0.1)'}`,
            }}
          >
            <Sun size={14} />
            Day
          </button>
          <button
            type="button"
            title="Dark night — moon in the sky"
            onClick={selectNight}
            className="inline-flex items-center gap-2 rounded-xl px-2.5 py-2.5 text-left text-[11px] font-bold text-white"
            style={{
              background: !isDay ? 'rgba(129,140,248,0.28)' : 'rgba(255,255,255,0.04)',
              border: `1px solid ${!isDay ? 'rgba(165,180,252,0.55)' : 'rgba(255,255,255,0.1)'}`,
            }}
          >
            <Moon size={14} />
            Night
          </button>
          {SIMULATION_TOOLS.map((tool) => {
            if (tool.id === 'view-inside') {
              return (
                <button
                  key={tool.id}
                  type="button"
                  title={tool.description}
                  onClick={handleToggleInsideView}
                  className="flex items-center gap-2 rounded-xl px-2.5 py-2.5 text-left text-[11px] font-bold transition"
                  style={{
                    background: insideActive ? 'rgba(45,212,191,0.25)' : 'rgba(255,255,255,0.04)',
                    border: `1px solid ${insideActive ? '#2dd4bf' : 'rgba(255,255,255,0.08)'}`,
                    color: '#fff',
                  }}
                >
                  <span>{tool.emoji}</span>
                  <span>{insideActive ? 'Exterior Factory View' : tool.label}</span>
                </button>
              );
            }

            const count = bucketCounts[tool.color];
            const disabled = !canFeed;
            const isActive = activeColor === tool.color && storyStep !== 'idle';
            return (
              <button
                key={tool.id}
                type="button"
                disabled={disabled}
                title={
                  disabled
                    ? storyStep !== 'idle'
                      ? 'Wait for the current package to finish'
                      : tool.description
                    : tool.description
                }
                onClick={() => handleFeed(tool.color)}
                className="flex items-center gap-2 rounded-xl px-2.5 py-2.5 text-left text-[11px] font-bold transition disabled:cursor-not-allowed disabled:opacity-45"
                style={{
                  background: isActive
                    ? `${COLOR_HEX[tool.color]}33`
                    : count > 0
                      ? 'rgba(52,211,153,0.12)'
                      : 'rgba(255,255,255,0.04)',
                  border: `1px solid ${
                    isActive ? COLOR_HEX[tool.color] : count > 0 ? '#34d399' : 'rgba(255,255,255,0.08)'
                  }`,
                  color: '#fff',
                }}
              >
                <span>{tool.emoji}</span>
                <span>
                  {tool.label}
                  {count > 0 ? ` ×${count}` : ''}
                </span>
              </button>
            );
          })}

          {insideActive && (
            <p className="m-0 rounded-lg bg-teal-950/50 px-2 py-1.5 text-[10px] font-semibold text-teal-200">
              Inside factory — belt, pads, and crates.
            </p>
          )}

          {storyStep !== 'idle' && activeColor && (
            <p
              className="m-0 rounded-lg px-2 py-1.5 text-[10px] font-semibold"
              style={{
                background: `${COLOR_HEX[activeColor]}22`,
                color: COLOR_HEX[activeColor],
              }}
            >
              Sorting {COLOR_LABEL[activeColor]}…
            </p>
          )}

          <SensorRow
            label="Detected Color"
            value={program.detectedColor ? COLOR_LABEL[program.detectedColor] : '—'}
            highlight={program.detectedColor ? COLOR_HEX[program.detectedColor] : '#94a3b8'}
          />
          <SensorRow label="OLED" value={program.oledLine2 || program.oledLine1} highlight="#80cbc4" />
          <SensorRow
            label="Servo / Bin"
            value={
              program.programReady && program.detectedColor
                ? `${program.servoAngle}° → ${program.targetBin}`
                : '90° idle'
            }
            highlight="#ce93d8"
          />
          <SensorRow
            label="Sorted"
            value={`${colorsDone} / 3 colors · ${packagesDone} pkg`}
            highlight={colorsDone === 3 ? '#34d399' : '#94a3b8'}
          />
          <SensorRow
            label="Logic"
            value={program.programReady ? program.decision : 'Awaiting program'}
            highlight={program.programReady ? accent : '#fbbf24'}
          />
          <Class6ArenaInstructionSidebar
            phase={hintPhase}
            hint={toolHint}
            activeTool={hintActiveTool}
          />
        </aside>

        <div className="relative min-h-0 min-w-0 flex-1">
          <ColorSortViewer3D
            activeColor={activeColor}
            feedToken={feedToken}
            storyStep={storyStep}
            servoAngle={servoAngle}
            bucketCounts={bucketCounts}
            cameraMode={cameraMode}
            timeOfDay={timeOfDay}
            onPhaseComplete={handlePhaseComplete}
          />
          <SimulationViewportActions
            muted={muted}
            onToggleMute={() => setMuted((m) => !m)}
            isFullscreen={isFullscreen}
            onToggleFullscreen={toggleFullscreen}
          />
          <SimulationCameraHint />
          <Class6ArenaInstructionToast
            phase={hintPhase}
            hint={toolHint}
            activeTool={hintActiveTool}
          />

          {!program.programReady && (
            <div className="pointer-events-none absolute bottom-3 left-1/2 z-20 w-[min(92%,28rem)] -translate-x-1/2 rounded-xl border border-amber-400/30 bg-amber-950/80 px-3 py-2 text-center text-[11px] font-semibold text-amber-100">
              Finish Part B block programming first — {CLASS8_BLOCK_PROGRAMS.class8it.hint}
            </div>
          )}

          {missionReady && onMissionComplete ? (
            <MissionCompleteButton onClick={() => onMissionComplete()} />
          ) : null}
        </div>
      </div>
    </div>
  );
}
