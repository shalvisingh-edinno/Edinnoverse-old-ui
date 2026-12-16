import { useCallback, useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { getTourStepsForDomain, markTutorialDone } from '../tutorial/tourSteps.js';

const PAD = 10;
const DIALOG_W = 380;

function measureTarget(selector) {
  if (!selector) return null;
  const el = document.querySelector(selector);
  if (!el) return null;
  const r = el.getBoundingClientRect();
  if (r.width < 2 && r.height < 2) return null;
  return {
    top: Math.max(0, r.top - PAD),
    left: Math.max(0, r.left - PAD),
    width: Math.min(window.innerWidth - 4, r.width + PAD * 2),
    height: Math.min(window.innerHeight - 4, r.height + PAD * 2),
  };
}

function placeDialog(hole, preferred, dialogH = 280) {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const margin = 16;
  const w = Math.min(DIALOG_W, vw - margin * 2);

  if (!hole || preferred === 'center') {
    return {
      left: (vw - w) / 2,
      top: Math.max(margin, (vh - dialogH) / 2),
      width: w,
    };
  }

  const candidates = [];
  const below = { left: hole.left, top: hole.top + hole.height + 12, width: w };
  const above = { left: hole.left, top: hole.top - dialogH - 12, width: w };
  const right = { left: hole.left + hole.width + 12, top: hole.top, width: w };
  const left = { left: hole.left - w - 12, top: hole.top, width: w };

  const order =
    preferred === 'top' ? [above, below, right, left]
      : preferred === 'left' ? [left, right, below, above]
        : preferred === 'right' ? [right, left, below, above]
          : [below, above, right, left];

  for (const c of order) candidates.push(c);

  for (const c of candidates) {
    let { left: L, top: T, width: W } = c;
    L = Math.max(margin, Math.min(L, vw - W - margin));
    T = Math.max(margin, Math.min(T, vh - dialogH - margin));
    const overlapsHole =
      hole &&
      L < hole.left + hole.width &&
      L + W > hole.left &&
      T < hole.top + hole.height &&
      T + dialogH > hole.top;
    if (!overlapsHole || preferred === 'center') {
      return { left: L, top: T, width: W };
    }
  }

  return {
    left: (vw - w) / 2,
    top: Math.min(vh - dialogH - margin, Math.max(margin, hole.top + hole.height + 12)),
    width: w,
  };
}

export default function PlatformTutorial({ open, onClose, domain = 'games' }) {
  const [index, setIndex] = useState(0);
  const [hole, setHole] = useState(null);
  const [dialogPos, setDialogPos] = useState({ left: 0, top: 0, width: DIALOG_W });

  const steps = useMemo(() => getTourStepsForDomain(domain), [domain]);
  const step = steps[index] || steps[0];
  const total = steps.length;
  const isFirst = index <= 0;
  const isLast = index >= total - 1;

  const refresh = useCallback(() => {
    const s = steps[index];
    if (!s) return;
    const h = s.target ? measureTarget(s.target) : null;
    setHole(h);
    setDialogPos(placeDialog(h, s.place || (h ? 'bottom' : 'center')));
  }, [index, steps]);

  useLayoutEffect(() => {
    if (!open) return undefined;
    refresh();
    const id = requestAnimationFrame(refresh);
    return () => cancelAnimationFrame(id);
  }, [open, index, refresh, domain]);

  useEffect(() => {
    if (!open) return undefined;
    const onResize = () => refresh();
    window.addEventListener('resize', onResize);
    window.addEventListener('scroll', onResize, true);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('scroll', onResize, true);
    };
  }, [open, refresh]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        finish(true);
      } else if (e.key === 'ArrowRight' || e.key === 'Enter') {
        e.preventDefault();
        goNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goPrev();
      }
    };
    document.addEventListener('keydown', onKey);
    document.getElementById('blockycode-root')?.classList.add('tour-open');
    return () => {
      document.removeEventListener('keydown', onKey);
      document.getElementById('blockycode-root')?.classList.remove('tour-open');
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, index]);

  useEffect(() => {
    if (open) setIndex(0);
  }, [open, domain]);

  const finish = (skipped) => {
    markTutorialDone();
    onClose({ skipped: !!skipped });
  };

  const goNext = () => {
    if (isLast) finish(false);
    else setIndex((i) => Math.min(total - 1, i + 1));
  };

  const goPrev = () => {
    setIndex((i) => Math.max(0, i - 1));
  };

  if (!open) return null;

  return (
    <div
      id="platform-tour"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tour-title"
      aria-describedby="tour-body"
    >
      {/* Blocks interaction with the app while the tour is open */}
      <div className="tour-click-catcher" aria-hidden="true" />
      {!hole && <div className="tour-dim" aria-hidden="true" />}

      {hole && (
        <div
          className="tour-spotlight"
          style={{
            top: hole.top,
            left: hole.left,
            width: hole.width,
            height: hole.height,
          }}
          aria-hidden="true"
        />
      )}

      <div
        className="tour-card"
        style={{
          left: dialogPos.left,
          top: dialogPos.top,
          width: dialogPos.width,
        }}
      >
        <div className="tour-progress" aria-hidden="true">
          <div
            className="tour-progress-bar"
            style={{ width: `${((index + 1) / total) * 100}%` }}
          />
        </div>

        <p className="tour-step-label">
          Step {index + 1} of {total}
        </p>
        <h2 id="tour-title">{step.title}</h2>
        <p id="tour-body" className="tour-body">{step.body}</p>
        {step.example && (
          <p className="tour-example">
            <span className="tour-example-label">Real life:</span> {step.example}
          </p>
        )}

        <div className="tour-actions">
          <button type="button" className="tour-btn tour-skip" onClick={() => finish(true)}>
            Skip
          </button>
          <div className="tour-nav">
            <button
              type="button"
              className="tour-btn tour-prev"
              onClick={goPrev}
              disabled={isFirst}
            >
              ← Previous
            </button>
            <button type="button" className="tour-btn tour-next" onClick={goNext}>
              {isLast ? 'Finish ✓' : 'Next →'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
