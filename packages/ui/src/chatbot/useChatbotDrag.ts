'use client';

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
} from 'react';

const LAUNCHER_WIDTH = 58;
/** Matches `edibot-face.png` (847×867) at launcher width. */
const LAUNCHER_HEIGHT = Math.round((LAUNCHER_WIDTH * 867) / 847);
const STORAGE_KEY = 'edibot-widget-position-v2';
const LEGACY_STORAGE_KEY = 'edibot-widget-position';
const DRAG_THRESHOLD = 6;
const VIEWPORT_MARGIN = 12;

export interface ChatbotPosition {
  x: number;
  y: number;
}

/** Older builds persisted a position that could restore off-corner. */
function clearStoredPositions(): void {
  if (typeof window === 'undefined') return;
  try {
    sessionStorage.removeItem(STORAGE_KEY);
    sessionStorage.removeItem(LEGACY_STORAGE_KEY);
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(LEGACY_STORAGE_KEY);
  } catch {
    /* ignore */
  }
}

function tailwindSpacing(token: string): number {
  const n = Number.parseInt(token, 10);
  if (Number.isNaN(n)) return 24;
  return n * 4;
}

function defaultPosition(
  launcherClassName: string,
  width: number,
  height: number,
): ChatbotPosition {
  const bottomMatch = launcherClassName.match(/bottom-(\d+)/);
  const rightMatch = launcherClassName.match(/right-(\d+)/);
  const bottom = bottomMatch ? tailwindSpacing(bottomMatch[1]) : 24;
  const right = rightMatch ? tailwindSpacing(rightMatch[1]) : 24;

  return {
    x: Math.max(VIEWPORT_MARGIN, window.innerWidth - width - right),
    y: Math.max(VIEWPORT_MARGIN, window.innerHeight - height - bottom),
  };
}

export function clampChatbotPosition(
  x: number,
  y: number,
  width: number,
  height: number,
): ChatbotPosition {
  const maxX = Math.max(VIEWPORT_MARGIN, window.innerWidth - width - VIEWPORT_MARGIN);
  const maxY = Math.max(VIEWPORT_MARGIN, window.innerHeight - height - VIEWPORT_MARGIN);
  return {
    x: Math.min(Math.max(VIEWPORT_MARGIN, x), maxX),
    y: Math.min(Math.max(VIEWPORT_MARGIN, y), maxY),
  };
}

/**
 * Always clamp against launcher size — never the open chat panel.
 * Measuring the panel used to shove the icon toward the center and persist it.
 */
function clampLauncherPosition(x: number, y: number): ChatbotPosition {
  return clampChatbotPosition(x, y, LAUNCHER_WIDTH, LAUNCHER_HEIGHT);
}

export function useChatbotDrag(
  _rootRef: RefObject<HTMLElement | null>,
  launcherClassName: string,
) {
  const [position, setPosition] = useState<ChatbotPosition | null>(null);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
  } | null>(null);
  const movedRef = useRef(false);

  const clampCurrent = useCallback(() => {
    setPosition((prev) => {
      if (!prev) return prev;
      const next = clampLauncherPosition(prev.x, prev.y);
      if (next.x === prev.x && next.y === prev.y) return prev;
      return next;
    });
  }, []);

  // Always start docked at the bottom-right; dragging lasts only until reload.
  useEffect(() => {
    clearStoredPositions();
    setPosition(defaultPosition(launcherClassName, LAUNCHER_WIDTH, LAUNCHER_HEIGHT));
  }, [launcherClassName]);

  useEffect(() => {
    if (!position) return;
    const onResize = () => clampCurrent();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [position, clampCurrent]);

  const startDrag = useCallback(
    (e: ReactPointerEvent<HTMLElement>) => {
      if (e.button !== 0 || !position) return;
      movedRef.current = false;
      dragRef.current = {
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        originX: position.x,
        originY: position.y,
      };
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    [position],
  );

  const onDragMove = useCallback((e: ReactPointerEvent<HTMLElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;

    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    if (Math.abs(dx) > DRAG_THRESHOLD || Math.abs(dy) > DRAG_THRESHOLD) {
      movedRef.current = true;
    }

    setPosition(clampLauncherPosition(drag.originX + dx, drag.originY + dy));
  }, []);

  const endDrag = useCallback(
    (e: ReactPointerEvent<HTMLElement>) => {
      const drag = dragRef.current;
      if (!drag || drag.pointerId !== e.pointerId) return;

      dragRef.current = null;
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }

      if (!movedRef.current) return;

      setPosition((prev) => {
        if (!prev) return prev;
        return clampLauncherPosition(prev.x, prev.y);
      });
    },
    [],
  );

  const consumeDrag = useCallback(() => {
    const wasDrag = movedRef.current;
    movedRef.current = false;
    return wasDrag;
  }, []);

  const dragHandleProps = {
    onPointerDown: startDrag,
    onPointerMove: onDragMove,
    onPointerUp: endDrag,
    onPointerCancel: endDrag,
  };

  const positionStyle: CSSProperties | undefined = position
    ? { left: position.x, top: position.y }
    : undefined;

  return {
    position,
    positionStyle,
    dragHandleProps,
    consumeDrag,
    clampCurrent,
  };
}
