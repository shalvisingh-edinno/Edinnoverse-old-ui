'use client';

import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface StorySlideNavProps {
  currentSlide: number;
  totalSlides: number;
  onPrevious?: () => void;
  onNext: () => void;
  nextLabel?: string;
  nextIcon?: ReactNode;
  previousDisabled?: boolean;
  className?: string;
}

const navButtonClass =
  'diy-domain-btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-sm font-bold transition';

export function StorySlideNav({
  currentSlide,
  totalSlides,
  onPrevious,
  onNext,
  nextLabel = 'Next',
  nextIcon = <ChevronRight size={16} />,
  previousDisabled = false,
  className = 'mt-4',
}: StorySlideNavProps) {
  const showPrevious = Boolean(onPrevious) && !previousDisabled;

  return (
    <div className={`grid grid-cols-[1fr_auto_1fr] items-center gap-3 ${className}`}>
      <div className="justify-self-start">
        {showPrevious ? (
          <motion.button
            type="button"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={onPrevious}
            className={navButtonClass}
          >
            <ChevronLeft size={16} />
            Previous
          </motion.button>
        ) : (
          <span className={`${navButtonClass} invisible pointer-events-none`} aria-hidden>
            <ChevronLeft size={16} />
            Previous
          </span>
        )}
      </div>

      <span className="justify-self-center text-xs font-semibold opacity-60 tabular-nums">
        {currentSlide} of {totalSlides}
      </span>

      <motion.button
        type="button"
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        onClick={onNext}
        className={`${navButtonClass} justify-self-end`}
      >
        {nextLabel}
        {nextIcon}
      </motion.button>
    </div>
  );
}
