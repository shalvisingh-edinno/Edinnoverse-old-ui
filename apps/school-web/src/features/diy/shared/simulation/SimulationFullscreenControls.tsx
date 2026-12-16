'use client';

import { useEffect, useRef, useState } from 'react';

export function useSimulationFullscreen() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      containerRef.current?.requestFullscreen();
    } else {
      document.exitFullscreen();
    }
  };

  return { containerRef, isFullscreen, toggleFullscreen };
}

const enterIcon = (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden>
    <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3" />
  </svg>
);

const exitIcon = (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden>
    <path d="M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3" />
  </svg>
);

interface SimulationFullscreenButtonProps {
  isFullscreen: boolean;
  onToggle: () => void;
  className?: string;
}

export function SimulationFullscreenButton({
  isFullscreen,
  onToggle,
  className = 'absolute top-3 right-3 z-20',
}: SimulationFullscreenButtonProps) {
  return (
    <button
      type="button"
      onClick={onToggle}
      title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
      className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-white transition-all hover:scale-105 active:scale-95 ${className}`}
      style={{
        background: 'rgba(15,23,42,0.75)',
        backdropFilter: 'blur(8px)',
        border: '1px solid rgba(255,255,255,0.12)',
      }}
    >
      {isFullscreen ? (
        <>
          {exitIcon}
          Exit
        </>
      ) : (
        <>
          {enterIcon}
          Fullscreen
        </>
      )}
    </button>
  );
}

export function SimulationCameraHint({ className = 'absolute top-12 right-3 z-10' }: { className?: string }) {
  return (
    <div className={`pointer-events-none ${className}`}>
      <div className="text-right text-[10px] leading-relaxed text-white/50">
        🖱 Drag · Scroll · Right-drag pan
      </div>
    </div>
  );
}

interface SimulationViewportActionsProps {
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  muted?: boolean;
  onToggleMute?: () => void;
}

export function SimulationViewportActions({
  isFullscreen,
  onToggleFullscreen,
  muted,
  onToggleMute,
}: SimulationViewportActionsProps) {
  return (
    <div className="pointer-events-none absolute inset-0 z-50">
      <div className="pointer-events-auto absolute top-3 right-3 flex items-center gap-2">
        {onToggleMute != null && muted != null && (
          <button
            type="button"
            onClick={onToggleMute}
            title={muted ? 'Unmute' : 'Mute'}
            className="flex items-center justify-center rounded-lg px-2.5 py-1.5 text-sm text-white transition-all hover:scale-105 active:scale-95"
            style={{
              background: 'rgba(15,23,42,0.75)',
              backdropFilter: 'blur(8px)',
              border: '1px solid rgba(255,255,255,0.12)',
            }}
          >
            {muted ? '🔇' : '🔊'}
          </button>
        )}
        <SimulationFullscreenButton
          isFullscreen={isFullscreen}
          onToggle={onToggleFullscreen}
          className="relative"
        />
      </div>
    </div>
  );
}
