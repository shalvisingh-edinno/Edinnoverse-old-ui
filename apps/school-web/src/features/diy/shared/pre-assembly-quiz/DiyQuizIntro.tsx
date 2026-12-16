'use client';

import { motion } from 'framer-motion';
import { ArrowRight, ClipboardCheck, Lightbulb, Sparkles } from 'lucide-react';
import type { DiyPreAssemblyQuizConfig } from './types';

interface DiyQuizIntroProps {
  config: DiyPreAssemblyQuizConfig;
  accent: string;
  onStart: () => void;
  /** Temporary: leave the quiz and open the lab. */
  onSkip?: () => void;
}

function MissionText({ text }: { text: string }) {
  const parts = text.split(/(\bON\b|\bOFF\b)/g);

  return (
    <>
      {parts.map((part, i) => {
        if (part === 'ON') {
          return (
            <strong key={i} className="font-bold text-red-500">
              {part}
            </strong>
          );
        }
        if (part === 'OFF') {
          return (
            <strong key={i} className="font-bold" style={{ color: 'var(--status-success)' }}>
              {part}
            </strong>
          );
        }
        return <span key={i}>{part}</span>;
      })}
    </>
  );
}

function AnimatedGreeting({
  greetingLine,
  accent,
}: {
  greetingLine: string;
  accent: string;
}) {
  const words = greetingLine.split(' ').filter(Boolean);

  return (
    <div className="diy-quiz-intro-greeting mb-3 pb-3">
      <h2
        className="m-0 flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 text-lg font-bold leading-tight sm:text-xl"
        style={{ color: 'var(--color-text-primary)' }}
      >
        {words.map((word, index) => {
          const isInnovator = word.toLowerCase().replace(/[!?,]/g, '') === 'innovator';

          return (
            <motion.span
              key={`${word}-${index}`}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                delay: 0.12 + index * 0.1,
                duration: 0.45,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="inline-block"
            >
              {isInnovator ? (
                <motion.span
                  className="inline-block"
                  style={{ color: accent }}
                  animate={{ scale: [1, 1.06, 1] }}
                  transition={{
                    delay: 0.12 + words.length * 0.1 + 0.3,
                    duration: 0.6,
                    ease: 'easeInOut',
                  }}
                >
                  {word}
                </motion.span>
              ) : (
                word
              )}
            </motion.span>
          );
        })}
      </h2>

      <motion.div
        className="mt-2 h-0.5 max-w-[96px] rounded-full"
        initial={{ scaleX: 0, opacity: 0 }}
        animate={{ scaleX: 1, opacity: 1 }}
        transition={{ delay: 0.7, duration: 0.6, ease: 'easeOut' }}
        style={{
          transformOrigin: 'left',
          background: `linear-gradient(90deg, ${accent}, transparent)`,
        }}
      />
    </div>
  );
}

export function DiyQuizIntro({ config, accent, onStart, onSkip }: DiyQuizIntroProps) {
  const greetingLine = config.greetingLine ?? 'Hey there, innovator!';
  return (
    <div className="diy-quiz-intro-shell diy-quiz-surface relative flex h-full min-h-0 flex-1 flex-col overflow-hidden">
      <div
        className="pointer-events-none absolute -left-24 top-10 h-72 w-72 rounded-full opacity-60 blur-3xl"
        style={{ background: `color-mix(in srgb, ${accent} 22%, transparent)` }}
        aria-hidden
      />
      <div
        className="pointer-events-none absolute -right-16 bottom-0 h-80 w-80 rounded-full blur-3xl"
        style={{ background: `color-mix(in srgb, var(--color-secondary) 20%, transparent)` }}
        aria-hidden
      />

      <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden p-3 sm:p-4">
        <motion.article
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: 'easeOut' }}
          className="diy-quiz-intro-card mx-auto flex min-h-0 w-full max-w-3xl flex-1 flex-col overflow-hidden rounded-2xl backdrop-blur-md"
        >
          <header
            className="shrink-0 border-b px-4 py-2.5"
            style={{
              borderColor: 'var(--color-border)',
              background: `linear-gradient(135deg, color-mix(in srgb, ${accent} 14%, var(--color-bg-card)), color-mix(in srgb, ${accent} 6%, var(--color-bg-card)))`,
            }}
          >
            <div className="flex flex-wrap items-center gap-2">
              <div
                className="flex h-8 w-8 items-center justify-center rounded-xl shadow-md"
                style={{
                  background: `linear-gradient(135deg, ${accent}, color-mix(in srgb, ${accent} 68%, #0f172a))`,
                }}
              >
                <ClipboardCheck className="h-4 w-4 text-white" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="m-0 text-[11px] font-bold uppercase tracking-[0.2em]" style={{ color: 'var(--color-primary)' }}>
                  {config.title}
                </p>
                <p className="m-0 mt-0.5 text-xs font-semibold opacity-70" style={{ color: 'var(--color-text-secondary)' }}>
                  Knowledge check before assembly
                </p>
              </div>
              <span className="diy-quiz-badge inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold">
                <Sparkles className="h-3.5 w-3.5" />
                {config.questions?.length ?? 0} questions
              </span>
            </div>
          </header>

          <div className="flex min-h-0 flex-1 flex-col justify-center overflow-hidden px-4 py-3">
            <AnimatedGreeting greetingLine={greetingLine} accent={accent} />

            <motion.div
              className="diy-quiz-intro-mission mb-3 rounded-xl p-3"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.75, duration: 0.45 }}
            >
              <div className="diy-quiz-intro-mission-badge mb-2 inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5">
                <Lightbulb className="h-3.5 w-3.5" style={{ color: 'var(--color-accent)' }} />
                <span className="text-[11px] font-bold uppercase tracking-wider">Your Mission</span>
              </div>
              <p className="m-0 text-sm font-medium leading-snug" style={{ color: 'var(--color-text-primary)' }}>
                &ldquo;
                <MissionText text={config.missionLine} />
                &rdquo;
              </p>
            </motion.div>

            <motion.div
              className="diy-quiz-intro-prompt rounded-xl p-3"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.9, duration: 0.45 }}
            >
              <p className="m-0 text-sm font-semibold leading-snug" style={{ color: 'var(--color-text-primary)' }}>
                &ldquo;{config.introLine}&rdquo;
              </p>
              <p className="m-0 mt-1.5 text-xs" style={{ color: 'var(--color-text-secondary)' }}>
                Answer all {config.questions?.length ?? 0} questions to unlock project Assembly.
              </p>
            </motion.div>
          </div>

          <footer className="diy-quiz-intro-footer shrink-0 px-4 py-2.5">
            <div className="flex flex-col items-stretch gap-2 sm:flex-row sm:items-center sm:justify-end">
              {onSkip ? (
                <button type="button" onClick={onSkip} className="diy-domain-btn-secondary px-4 py-2 text-xs font-bold">
                  Skip quiz
                </button>
              ) : null}
              <motion.button
                type="button"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 1.05 }}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={onStart}
                className="diy-domain-btn-primary inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-bold"
              >
                {config.startCta}
                <ArrowRight className="h-4 w-4" />
              </motion.button>
            </div>
          </footer>
        </motion.article>
      </div>
    </div>
  );
}
