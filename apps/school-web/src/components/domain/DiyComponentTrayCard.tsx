'use client';

import { useState, type DragEvent, type ReactNode } from 'react';
import { useDiyLabTheme } from '@/context/DiyLabThemeContext';
import { getDiyImmersiveLabConfig } from '@/lib/diy-immersive-lab-config';
import { DiyModelPreview } from './DiyModelPreview';

interface DiyComponentTrayCardProps {
  id: string;
  label: string;
  modelUrl: string;
  /** Replaces the GLB thumbnail. */
  preview?: ReactNode;
  placed: boolean;
  stepNum: number;
  /** Preview / celebration — no drag or remove */
  locked?: boolean;
  onDragStart?: (id: string) => void;
  onRemove?: (id: string) => void;
}

export function DiyComponentTrayCard({
  id,
  label,
  modelUrl,
  preview,
  placed,
  stepNum,
  locked = false,
  onDragStart,
  onRemove,
}: DiyComponentTrayCardProps) {
  const labTheme = useDiyLabTheme();
  const config = getDiyImmersiveLabConfig(labTheme?.domainId ?? 'agritech');
  const [hovered, setHovered] = useState(false);
  const badgeColor = config.stepBadgeColors[(stepNum - 1) % config.stepBadgeColors.length];
  const canDrag = !placed && !locked;

  return (
    <div
      draggable={canDrag}
      onDragStart={(e: DragEvent<HTMLDivElement>) => {
        if (!canDrag) {
          e.preventDefault();
          return;
        }
        e.dataTransfer.setData('componentId', id);
        onDragStart?.(id);
      }}
      onMouseEnter={() => canDrag && setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className={`diy-tray-card relative rounded-xl border p-1.5 transition-all duration-200 ${
        placed ? 'diy-tray-card--placed' : hovered ? 'diy-tray-card--hover' : ''
      } ${canDrag ? 'cursor-grab active:cursor-grabbing' : 'cursor-default'}`}
      style={{
        background: config.trayCardSurface,
        borderColor: placed ? config.accent : config.trayBorder,
        boxShadow: hovered && canDrag ? `0 4px 16px color-mix(in srgb, ${config.accent} 16%, transparent)` : undefined,
        opacity: locked && !placed ? 0.55 : undefined,
      }}
    >
      <div
        className="absolute left-1.5 top-1.5 z-10 flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-extrabold text-white shadow-sm"
        style={{ background: placed ? config.accent : badgeColor }}
      >
        {placed ? '✓' : stepNum}
      </div>

      {placed && onRemove && !locked && (
        <button
          type="button"
          onClick={() => onRemove(id)}
          className="absolute right-1 top-1 z-10 rounded bg-black/40 px-1 py-0.5 text-[9px] font-bold text-white hover:bg-black/60"
        >
          ✕
        </button>
      )}

      <div
        className="diy-tray-card-preview relative overflow-hidden rounded-lg"
        style={{
          height: '96px',
          background: config.trayPreviewBg,
          filter: placed ? 'brightness(0.9) saturate(0.75)' : undefined,
        }}
      >
        {preview ?? <DiyModelPreview url={modelUrl} />}
        {canDrag && <div className="absolute inset-0 z-[4] cursor-grab" aria-hidden />}
      </div>

      <p
        className="mt-1 truncate px-0.5 text-center text-[11px] font-bold leading-tight"
        style={{ color: config.trayText }}
      >
        {label}
      </p>

      {!placed && !locked && (
        <p
          className="flex items-center justify-center gap-0.5 truncate text-center text-[9px] font-semibold"
          style={{ color: config.trayTextMuted }}
        >
          <span>{config.trayIcon}</span>
          Drag onto board →
        </p>
      )}
      {!placed && locked && (
        <p
          className="truncate text-center text-[9px] font-semibold"
          style={{ color: config.trayTextMuted }}
        >
          Preview locked
        </p>
      )}
    </div>
  );
}
