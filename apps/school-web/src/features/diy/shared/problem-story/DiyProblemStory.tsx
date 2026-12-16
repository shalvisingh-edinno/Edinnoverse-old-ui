'use client';

import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { DiyProblemStoryConfig, DiyProblemStoryScene } from './types';
import { StoryboardSceneImage } from './StoryboardSceneImage';
import { ProblemStatementSlide } from './ProblemStatementSlide';

interface DiyProblemStoryProps {
  config: DiyProblemStoryConfig;
  onComplete: () => void;
}

const slideVariants = {
  enter: { opacity: 0, y: 10 },
  center: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -10 },
};

function SceneArt({
  scene,
  config,
}: {
  scene: DiyProblemStoryScene;
  config: DiyProblemStoryConfig;
}) {
  const grid = config.storyboardGrid ?? { cols: 3, rows: 2 };

  if (scene.imageUrl) {
    return (
      <img
        src={scene.imageUrl}
        alt={scene.title}
        className="diy-story-responsive-img"
        draggable={false}
      />
    );
  }

  if (config.storyboardUrl && scene.storyboardIndex != null) {
    return (
      <StoryboardSceneImage
        src={config.storyboardUrl}
        index={scene.storyboardIndex}
        cols={grid.cols}
        rows={grid.rows}
        alt={scene.title}
        className="diy-story-responsive-img"
      />
    );
  }

  if (scene.visual) {
    return <div className="flex h-full w-full items-center justify-center">{scene.visual}</div>;
  }

  return null;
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

export function DiyProblemStory({
  config,
  onComplete,
}: DiyProblemStoryProps) {
  const totalSlides = config.scenes.length + 1;
  const [slideIndex, setSlideIndex] = useState(0);
  const isProblemSlide = slideIndex >= config.scenes.length;
  const currentScene = !isProblemSlide ? config.scenes[slideIndex] : null;
  const lastSceneImage =
    config.problemStatementBackgroundUrl ??
    config.scenes[config.scenes.length - 1]?.imageUrl;
  const captionLabel = config.captionLabel ?? 'Narration';

  function goNext() {
    if (slideIndex < totalSlides - 1) {
      setSlideIndex((i) => i + 1);
    }
  }

  function goPrevious() {
    if (slideIndex > 0) {
      setSlideIndex((i) => i - 1);
    }
  }

  return (
    <div className="diy-problem-story diy-onboarding-shell flex h-full min-h-0 flex-1 flex-col overflow-hidden">
      <div className="diy-story-responsive-viewport relative min-h-0 flex-1 overflow-hidden">
        <AnimatePresence mode="wait">
          {!isProblemSlide && currentScene && (
            <motion.div
              key={currentScene.id}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.28, ease: 'easeOut' }}
              className="diy-story-responsive-shell"
            >
              <div className="diy-story-responsive-body">
                <div className="diy-story-responsive-media">
                  <div className="diy-story-scene-image diy-story-responsive-frame">
                    <SceneArt scene={currentScene} config={config} />
                  </div>
                </div>

                <aside className="diy-story-modern-narration diy-story-responsive-copy">
                  <p className="diy-story-modern-label mb-1.5 shrink-0 text-sm font-bold sm:mb-2">
                    {captionLabel}
                  </p>
                  <p className="diy-story-responsive-copy-text m-0">
                    {currentScene.narration}
                  </p>
                </aside>
              </div>

              <div className="diy-story-responsive-footer">
                <ProgressPill current={slideIndex + 1} total={totalSlides} />
                <div className="flex flex-wrap items-center justify-end gap-2">
                  {slideIndex > 0 ? (
                    <motion.button
                      type="button"
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={goPrevious}
                      className="diy-story-modern-back inline-flex items-center gap-1 rounded-full px-3 py-2 text-xs font-bold sm:px-3.5 sm:text-sm"
                    >
                      <ChevronLeft size={16} />
                      Back
                    </motion.button>
                  ) : null}
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={goNext}
                    className="diy-story-modern-next inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold sm:px-5 sm:py-2.5 sm:text-sm"
                  >
                    Next
                    <ChevronRight size={16} />
                  </motion.button>
                </div>
              </div>
            </motion.div>
          )}

          {isProblemSlide && (
            <motion.div
              key="problem-statement"
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.28, ease: 'easeOut' }}
              className="h-full min-h-0 w-full"
            >
              <ProblemStatementSlide
                config={config}
                totalSlides={totalSlides}
                currentSlide={totalSlides}
                sceneBackgroundUrl={lastSceneImage}
                onBack={() => setSlideIndex(totalSlides - 2)}
                onComplete={onComplete}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
