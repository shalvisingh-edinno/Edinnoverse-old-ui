'use client';

import { motion } from 'framer-motion';
import { ChevronRight, Sparkles } from 'lucide-react';
import type { DiyHappyEndingConfig } from './types';

interface DiyHappyEndingFinalMessageProps {
  config: DiyHappyEndingConfig;
  accent: string;
  onFinish: () => void;
}

/**
 * Mission Complete — centered celebration card (no scene image).
 * Dark text on white so it stays readable on every domain.
 */
export function DiyHappyEndingFinalMessage({
  config,
  accent,
  onFinish,
}: DiyHappyEndingFinalMessageProps) {
  const messageLines = config.finalBodyLines ?? config.messageLines;

  return (
    <div className="diy-problem-story diy-onboarding-shell relative flex h-full min-h-0 flex-1 flex-col overflow-hidden">
      <div className="relative z-10 flex min-h-0 flex-1 items-center justify-center overflow-auto px-4 py-6 sm:px-8 sm:py-8">
        <motion.article
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: 'easeOut' }}
          className="diy-mission-complete-card flex w-full max-w-lg flex-col items-center gap-4 rounded-3xl px-6 py-8 text-center sm:gap-5 sm:px-8 sm:py-10"
        >
          <Sparkles size={40} strokeWidth={2} style={{ color: accent }} aria-hidden />

          <h2 className="diy-mission-complete-title m-0 text-2xl font-bold sm:text-[1.75rem]">
            Mission Complete
          </h2>

          <div className="w-full space-y-3">
            {messageLines.map((line) => (
              <p
                key={line.slice(0, 48)}
                className="diy-mission-complete-body m-0 text-sm leading-relaxed sm:text-[15px]"
              >
                {line}
              </p>
            ))}
          </div>

          <motion.button
            type="button"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={onFinish}
            className="diy-domain-btn-primary mt-2 inline-flex items-center gap-2 px-6 py-3 text-sm font-bold"
            style={{
              background: `linear-gradient(135deg, ${accent}, color-mix(in srgb, ${accent} 55%, #0f172a))`,
              color: '#ffffff',
            }}
          >
            {config.finishCta ?? 'Finish Lab'}
            <ChevronRight size={16} />
          </motion.button>
        </motion.article>
      </div>
    </div>
  );
}
