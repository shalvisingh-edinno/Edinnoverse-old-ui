'use client';

import type { PointerEvent as ReactPointerEvent } from 'react';
import { EDIBOT_FACE } from './config';

interface DragHandleProps {
  onPointerDown: (e: ReactPointerEvent<HTMLElement>) => void;
  onPointerMove: (e: ReactPointerEvent<HTMLElement>) => void;
  onPointerUp: (e: ReactPointerEvent<HTMLElement>) => void;
  onPointerCancel: (e: ReactPointerEvent<HTMLElement>) => void;
}

interface ChatLauncherProps {
  onOpen: () => void;
  dragHandleProps: DragHandleProps;
}

const LAUNCHER_WIDTH = 58;

export function ChatLauncher({ onOpen, dragHandleProps }: ChatLauncherProps) {
  const faceSrc = typeof EDIBOT_FACE === 'string' ? EDIBOT_FACE : EDIBOT_FACE.src;

  return (
    <div className="edibot-launcher-wrap">
      <button
        type="button"
        onClick={onOpen}
        className="edibot-launcher-btn edibot-drag-handle"
        aria-label="Open Edibot chat assistant. Drag to move."
        {...dragHandleProps}
      >
        {/* Native img avoids Next/Image wrapper clipping the face. */}
        <img
          src={faceSrc}
          alt="Edibot"
          width={LAUNCHER_WIDTH}
          className="edibot-launcher-image"
          draggable={false}
        />
        <span className="edibot-online-dot" title="Edibot is online" aria-hidden />
      </button>
    </div>
  );
}
