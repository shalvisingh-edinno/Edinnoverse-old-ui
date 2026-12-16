'use client';

import { motion } from 'framer-motion';
import { ChevronRight } from 'lucide-react';
import type { DiyHappyEndingConfig } from './types';

interface DiyHappyEndingSceneProps {
  config: DiyHappyEndingConfig;
  onNext: () => void;
}

/** Same left-image / right-narration layout as problem-story scenes. */
export function DiyHappyEndingScene({ config, onNext }: DiyHappyEndingSceneProps) {
  const narration = config.narration ?? config.caption;

  return (
    <div className="diy-problem-story diy-onboarding-shell flex h-full min-h-0 flex-1 flex-col overflow-hidden">
      <div className="diy-story-responsive-viewport relative min-h-0 flex-1 overflow-hidden">
        <div className="diy-story-responsive-shell">
          <div className="diy-story-responsive-body">
            <div className="diy-story-responsive-media">
              <div className="diy-story-scene-image diy-story-responsive-frame">
                {config.imageUrl ? (
                  <img
                    src={config.imageUrl}
                    alt={config.title}
                    className="diy-story-responsive-img"
                    draggable={false}
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-slate-950 px-6 text-center text-white">
                    <p className="m-0 text-lg font-black">{config.title}</p>
                  </div>
                )}
              </div>
            </div>

            <aside className="diy-story-modern-narration diy-story-responsive-copy">
              <p className="diy-story-modern-label mb-1.5 shrink-0 text-sm font-bold sm:mb-2">
                {config.showSceneHeading
                  ? `Scene ${config.sceneNumber} — ${config.title}`
                  : 'Narration'}
              </p>
              <p className="diy-story-responsive-copy-text m-0">{narration}</p>
              {config.showSceneHeading && config.caption && config.caption !== narration ? (
                <p className="m-0 mt-3 text-sm font-bold leading-relaxed">{config.caption}</p>
              ) : null}
              {config.asideExtra}
            </aside>
          </div>

          <div className="diy-story-responsive-footer">
            <span className="sr-only">Happy ending</span>
            <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
              <motion.button
                type="button"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={onNext}
                className="diy-story-modern-next inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold sm:px-5 sm:py-2.5 sm:text-sm"
              >
                Continue
                <ChevronRight size={16} />
              </motion.button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
