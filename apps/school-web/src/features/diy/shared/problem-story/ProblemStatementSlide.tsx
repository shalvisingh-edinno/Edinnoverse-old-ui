'use client';

import { ArrowRight, ChevronLeft } from 'lucide-react';
import { motion } from 'framer-motion';
import type { DiyProblemStoryConfig, DiyProblemStoryHighlight } from './types';

interface ProblemStatementSlideProps {
  config: DiyProblemStoryConfig;
  totalSlides: number;
  currentSlide: number;
  sceneBackgroundUrl?: string;
  onBack: () => void;
  onComplete: () => void;
}

const DEFAULT_HIGHLIGHTS: DiyProblemStoryHighlight[] = [
  { term: 'Soil Dryness Detection System', className: 'font-bold text-amber-300' },
  { term: 'Obstacle Alert System', className: 'font-bold text-amber-300' },
  { term: 'ON', className: 'font-bold text-red-400' },
  { term: 'OFF', className: 'font-bold text-emerald-400' },
  { term: 'Rover Arjun', className: 'font-bold text-sky-300' },
  { term: 'ultrasonic sensor', className: 'font-bold text-cyan-300' },
  { term: 'Arduino Uno', className: 'font-bold text-violet-300' },
];

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function HighlightedText({
  text,
  highlights,
}: {
  text: string;
  highlights: DiyProblemStoryHighlight[];
}) {
  if (highlights.length === 0) {
    return <>{text}</>;
  }

  const pattern = highlights
    .map((h) => escapeRegex(h.term))
    .sort((a, b) => b.length - a.length)
    .join('|');

  const parts = text.split(new RegExp(`(${pattern})`, 'gi'));

  return (
    <>
      {parts.map((part, i) => {
        const match = highlights.find((h) => h.term.toLowerCase() === part.toLowerCase());
        if (match) {
          return (
            <strong
              key={i}
              className={match.className ?? 'font-bold'}
              style={{ color: 'var(--color-accent)' }}
            >
              {part}
            </strong>
          );
        }
        return <span key={i}>{part}</span>;
      })}
    </>
  );
}

function ProgressPill({ current, total }: { current: number; total: number }) {
  return (
    <div
      className="diy-story-modern-progress inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 sm:gap-2 sm:px-3"
      aria-label={`${current} of ${total}`}
    >
      <span className="text-[11px] font-bold tabular-nums sm:text-xs">
        {current} / {total}
      </span>
      <span className="flex items-center gap-1" aria-hidden>
        {Array.from({ length: total }, (_, i) => (
          <span
            key={i}
            className={`h-1.5 w-1.5 rounded-full ${
              i < current ? 'diy-story-modern-dot--on' : 'diy-story-modern-dot--off'
            }`}
          />
        ))}
      </span>
    </div>
  );
}

export function ProblemStatementSlide({
  config,
  totalSlides,
  currentSlide,
  sceneBackgroundUrl = '/assets/problem-story/soil-dryness-indicator/scene-2-ramesh-ground-v2.png',
  onBack,
  onComplete,
}: ProblemStatementSlideProps) {
  const { problemStatement, startCta } = config;
  const highlights = problemStatement.highlightTerms ?? DEFAULT_HIGHLIGHTS;

  return (
    <div className="diy-story-responsive-shell">
      <div className="diy-story-responsive-body">
        <div className="diy-story-responsive-media">
          {sceneBackgroundUrl ? (
            <div className="diy-story-scene-image diy-story-responsive-frame">
              <img
                src={sceneBackgroundUrl}
                alt=""
                className="diy-story-responsive-img"
                draggable={false}
              />
            </div>
          ) : null}
        </div>

        <aside className="diy-story-modern-narration diy-story-responsive-copy diy-story-responsive-copy--problem">
          <div className="diy-story-responsive-copy-scroll">
            <p className="diy-story-modern-label mb-1.5 text-sm font-bold sm:mb-2">
              {problemStatement.title || 'Problem Statement'}
            </p>
            {problemStatement.body.split('\n\n').map((paragraph) => (
              <p
                key={paragraph.slice(0, 40)}
                className="diy-story-responsive-copy-text m-0 mb-3 last:mb-0"
              >
                <HighlightedText text={paragraph} highlights={highlights} />
              </p>
            ))}

            {problemStatement.studentChallenge ? (
              <>
                <p className="diy-story-modern-label mb-1.5 mt-3 text-sm font-bold sm:mb-2 sm:mt-4">
                  Student Challenge
                </p>
                <p className="diy-story-responsive-copy-text m-0">
                  <HighlightedText
                    text={problemStatement.studentChallenge}
                    highlights={highlights}
                  />
                </p>
              </>
            ) : null}
          </div>
        </aside>
      </div>

      <div className="diy-story-responsive-footer">
        <ProgressPill current={currentSlide} total={totalSlides} />
        <div className="flex flex-wrap items-center justify-end gap-2">
          <motion.button
            type="button"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={onBack}
            className="diy-story-modern-back inline-flex items-center gap-1 rounded-full px-3 py-2 text-xs font-bold sm:px-3.5 sm:text-sm"
          >
            <ChevronLeft size={16} />
            Back
          </motion.button>
          <motion.button
            type="button"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={onComplete}
            className="diy-story-modern-next inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold sm:px-5 sm:py-2.5 sm:text-sm"
          >
            {startCta}
            <ArrowRight size={16} />
          </motion.button>
        </div>
      </div>
    </div>
  );
}
