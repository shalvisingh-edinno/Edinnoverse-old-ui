import { useEffect, useRef, useState } from 'react';
import { BOARDS } from '../boards/boardConfig.js';

/** Wheel/arrow-driven carousel: one board in focus, neighbours peeking either side. */
export default function BoardPicker({ open, selectedBoardId, onSelect, onClose }) {
  const startIndex = Math.max(0, BOARDS.findIndex((b) => b.id === selectedBoardId));
  const [index, setIndex] = useState(startIndex);
  const wheelLock = useRef(0);

  useEffect(() => {
    if (open) setIndex(Math.max(0, BOARDS.findIndex((b) => b.id === selectedBoardId)));
  }, [open, selectedBoardId]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'ArrowRight') setIndex((i) => Math.min(BOARDS.length - 1, i + 1));
      else if (e.key === 'ArrowLeft') setIndex((i) => Math.max(0, i - 1));
      else if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  /* Throttled so one trackpad flick advances a single board, not five. */
  const handleWheel = (e) => {
    const now = Date.now();
    if (now - wheelLock.current < 260) return;
    const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (Math.abs(delta) < 4) return;
    wheelLock.current = now;
    setIndex((i) => Math.max(0, Math.min(BOARDS.length - 1, i + (delta > 0 ? 1 : -1))));
  };

  const focused = BOARDS[index];
  const focusedComingSoon = Boolean(focused?.comingSoon);

  const trySelect = (board) => {
    if (!board || board.comingSoon) return;
    onSelect(board.id);
  };

  return (
    <div
      id="board-picker-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Select your board"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div id="board-carousel">
        <div className="board-picker-head">
          <div>
            <h2>Select your board</h2>
            <p>Scroll or use the arrows, then start building. Your blocks match the board you pick.</p>
          </div>
          <button type="button" className="board-picker-close" onClick={onClose} aria-label="Close">×</button>
        </div>

        <div className="board-carousel-stage" onWheel={handleWheel}>
          <button
            type="button"
            className="board-carousel-nav prev"
            onClick={() => setIndex((i) => Math.max(0, i - 1))}
            disabled={index === 0}
            aria-label="Previous board"
          >
            ‹
          </button>

          <div className="board-carousel-viewport">
            <div
              className="board-carousel-track"
              style={{ transform: `translateX(calc(50% - ${index * 320 + 160}px))` }}
            >
              {BOARDS.map((board, i) => {
                const comingSoon = Boolean(board.comingSoon);
                return (
                  <button
                    key={board.id}
                    type="button"
                    className={
                      'board-slide' +
                      (i === index ? ' is-focused' : '') +
                      (board.id === selectedBoardId ? ' is-selected' : '') +
                      (comingSoon ? ' is-coming-soon' : '')
                    }
                    style={{ '--board-accent': board.accent }}
                    onClick={() => {
                      if (i !== index) {
                        setIndex(i);
                        return;
                      }
                      trySelect(board);
                    }}
                    aria-current={i === index}
                    aria-disabled={comingSoon && i === index}
                  >
                    {comingSoon ? <span className="board-slide-badge">Coming soon</span> : null}
                    <span className="board-slide-media">
                      <img src={board.image} alt="" />
                    </span>
                    <span className="board-slide-name">{board.name}</span>
                    <span className="board-slide-tagline">{board.tagline}</span>
                    <span className="board-slide-specs">
                      {board.specs.map((s) => <span key={s}>{s}</span>)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            className="board-carousel-nav next"
            onClick={() => setIndex((i) => Math.min(BOARDS.length - 1, i + 1))}
            disabled={index === BOARDS.length - 1}
            aria-label="Next board"
          >
            ›
          </button>
        </div>

        <div className="board-carousel-dots">
          {BOARDS.map((board, i) => (
            <button
              key={board.id}
              type="button"
              className={'board-dot' + (i === index ? ' active' : '')}
              onClick={() => setIndex(i)}
              aria-label={`Show ${board.name}`}
            />
          ))}
        </div>

        <button
          type="button"
          className={'board-carousel-cta' + (focusedComingSoon ? ' is-disabled' : '')}
          style={{ '--board-accent': focused.accent }}
          onClick={() => trySelect(focused)}
          disabled={focusedComingSoon}
          aria-disabled={focusedComingSoon}
        >
          {focusedComingSoon
            ? `${focused.name} — Coming soon`
            : `Start building with ${focused.name}`}
        </button>
      </div>
    </div>
  );
}
