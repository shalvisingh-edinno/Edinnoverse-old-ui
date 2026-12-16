'use client';

import type { DragEvent, ReactNode } from 'react';
import { useDiyLabTheme } from '@/context/DiyLabThemeContext';
import {
  getDiyImmersiveLabConfig,
  type CircuitLegendItem,
} from '@/lib/diy-immersive-lab-config';
import { DiyImmersiveLabLayout } from './DiyImmersiveLabLayout';

export interface DiyImmersiveAssemblyShellProps {
  placedCount: number;
  totalCount: number;
  allPlaced: boolean;
  status: { msg: string; ok: boolean } | null;
  showCelebration: boolean;
  previewMode: boolean;
  onOpenPreview: () => void;
  onContinue: () => void;
  onClosePreview: () => void;
  circuitLegend: CircuitLegendItem[];
  sidebar: ReactNode;
  dragOver: boolean;
  onDragOver: (e: DragEvent<HTMLDivElement>) => void;
  onDragLeave: () => void;
  onDrop: (e: DragEvent<HTMLDivElement>) => void;
  children: ReactNode;
}

export function DiyImmersiveAssemblyShell({
  placedCount,
  totalCount,
  allPlaced,
  status,
  showCelebration,
  previewMode,
  onOpenPreview,
  onContinue,
  onClosePreview: _onClosePreview,
  circuitLegend,
  sidebar,
  dragOver,
  onDragOver,
  onDragLeave,
  onDrop,
  children,
}: DiyImmersiveAssemblyShellProps) {
  const labTheme = useDiyLabTheme();
  const config = getDiyImmersiveLabConfig(labTheme?.domainId ?? 'agritech');

  const interactionLocked = showCelebration || previewMode;

  const stepMessage = allPlaced
    ? '✓ All placed! Now wire the pins →'
    : 'Step 1: Drag components onto the Arduino board';

  const celebrationOverlay = showCelebration ? (
    <div className="absolute inset-0 z-[200] flex flex-col items-center justify-center rounded-2xl bg-black/82 backdrop-blur-md">
      <div
        className="mb-3 text-7xl drop-shadow-[0_0_20px_rgba(255,215,64,0.55)]"
        style={{ animation: 'diy-bounce 0.6s ease infinite alternate' }}
        aria-hidden
      >
        🎉
      </div>
      <div
        className="text-3xl font-black tracking-tight"
        style={{ color: config.accentSoft, textShadow: `0 0 24px ${config.accent}` }}
      >
        Circuit Complete!
      </div>
      <p className="mt-2 mb-7 text-sm text-white/65">All connections wired correctly — time to celebrate!</p>
      <div className="flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={onOpenPreview}
          className="rounded-full px-6 py-2.5 text-sm font-extrabold text-white shadow-lg"
          style={{ background: `linear-gradient(90deg, ${config.accent}, ${config.accentSoft})` }}
        >
          🔍 Show Preview
        </button>
        <button
          type="button"
          onClick={onContinue}
          className="rounded-full border border-white/20 bg-white/10 px-6 py-2.5 text-sm font-bold text-white"
        >
          Continue to Block Programming →
        </button>
      </div>
      <style>{`@keyframes diy-bounce{from{transform:translateY(0) scale(1)}to{transform:translateY(-18px) scale(1.15)}}`}</style>
    </div>
  ) : null;

  return (
    <div className="relative flex h-full min-h-0 flex-1 flex-col overflow-hidden">
      <DiyImmersiveLabLayout
        placedCount={placedCount}
        totalCount={totalCount}
        stepMessage={stepMessage}
        circuitLegend={circuitLegend}
        sidebar={
          <div className={interactionLocked ? 'pointer-events-none opacity-50' : undefined}>{sidebar}</div>
        }
        workspaceOverlay={celebrationOverlay}
      >
        <div
          className="relative h-full min-h-0 w-full"
          onDragOver={interactionLocked ? undefined : onDragOver}
          onDragLeave={interactionLocked ? undefined : onDragLeave}
          onDrop={interactionLocked ? undefined : onDrop}
          style={{
            border: !interactionLocked && dragOver ? `2px dashed ${config.accentSoft}` : 'none',
            borderRadius: 'inherit',
          }}
        >
          {children}

          {!interactionLocked && dragOver && (
            <div
              className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center"
              style={{ background: `color-mix(in srgb, ${config.accent} 12%, transparent)` }}
            >
              <div
                className="rounded-xl px-7 py-3.5 text-[15px] font-bold text-white"
                style={{ background: `color-mix(in srgb, ${config.accent} 90%, black)` }}
              >
                Drop to place on board
              </div>
            </div>
          )}

          {status && (!status.ok || placedCount > 0) && !showCelebration && (
            <div
              className="pointer-events-none absolute bottom-3 left-1/2 z-20 max-w-[90%] -translate-x-1/2 rounded-lg px-4 py-2 text-center text-xs font-bold text-white"
              style={{ background: status.ok ? config.accent : '#b71c1c' }}
            >
              {status.msg}
            </div>
          )}
        </div>
      </DiyImmersiveLabLayout>
    </div>
  );
}
