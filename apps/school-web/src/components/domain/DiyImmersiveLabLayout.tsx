'use client';

import type { ReactNode } from 'react';
import type { DomainId } from '@edinnoverse/config';
import { useDiyLabTheme } from '@/context/DiyLabThemeContext';
import {
  getDiyImmersiveLabConfig,
  type CircuitLegendItem,
} from '@/lib/diy-immersive-lab-config';

interface DiyImmersiveLabLayoutProps {
  placedCount: number;
  totalCount: number;
  stepMessage: string;
  /** @deprecated Circuit pin hints overlay removed from assembly. */
  circuitLegend?: CircuitLegendItem[];
  sidebar: ReactNode;
  children: ReactNode;
  domainId?: DomainId;
  workspaceOverlay?: ReactNode;
}

export function DiyImmersiveLabLayout({
  placedCount,
  totalCount,
  stepMessage,
  circuitLegend: _circuitLegend,
  sidebar,
  children,
  domainId: domainIdProp,
  workspaceOverlay,
}: DiyImmersiveLabLayoutProps) {
  const labTheme = useDiyLabTheme();
  const domainId = domainIdProp ?? labTheme?.domainId ?? 'agritech';
  const config = getDiyImmersiveLabConfig(domainId);
  const progress = totalCount > 0 ? (placedCount / totalCount) * 100 : 0;
  const allPlaced = placedCount >= totalCount && totalCount > 0;

  return (
    <div className={`diy-immersive-lab flex h-full min-h-0 flex-1 flex-col overflow-hidden ${config.sceneClass}`}>
      <div className="diy-immersive-body flex h-full min-h-0 flex-1 overflow-hidden">
        <aside
          className="diy-immersive-tray relative flex h-full min-h-0 w-[188px] shrink-0 flex-col sm:w-[200px]"
          style={{
            background: config.trayGradient,
            borderRight: `1px solid ${config.trayBorder}`,
          }}
        >
          <div className="diy-tray-scroll flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto overscroll-contain p-2 pb-3">
            <div className="shrink-0">
              <div
                className="mb-1 flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.12em]"
                style={{ color: config.trayText }}
              >
                <span className="text-sm">{config.trayIcon}</span>
                <span>Components</span>
              </div>

              <p className="mb-1 text-[10px] font-semibold" style={{ color: config.trayTextMuted }}>
                {placedCount}/{totalCount} placed
              </p>

              <div
                className="mb-1.5 h-1 overflow-hidden rounded-full"
                style={{ background: `color-mix(in srgb, ${config.trayText} 12%, transparent)` }}
              >
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{ width: `${progress}%`, background: config.progressGradient }}
                />
              </div>
            </div>

            {!allPlaced && (
              <div
                className="diy-tray-step-banner shrink-0 flex items-center gap-2 rounded-xl px-2 py-1.5"
                style={{ background: config.trayStepBanner }}
              >
                <span
                  className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] text-white shadow-sm"
                  style={{ background: config.accent }}
                >
                  {config.trayIcon}
                </span>
                <p
                  className="m-0 text-[10px] font-bold leading-snug"
                  style={{ color: config.trayText }}
                >
                  {stepMessage}
                </p>
              </div>
            )}

            <div className="flex shrink-0 flex-col gap-1.5">{sidebar}</div>
          </div>
        </aside>

        <div className="diy-immersive-workspace relative flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
          {workspaceOverlay}

          <div className="diy-immersive-canvas relative z-[5] flex min-h-0 flex-1 flex-col overflow-hidden">
            <div className="diy-immersive-scene-bg pointer-events-none absolute inset-0" aria-hidden />
            <div
              className="pointer-events-none absolute inset-0"
              style={{ background: config.viewportOverlay }}
            />
            <div className="relative z-[1] min-h-0 flex-1">{children}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
