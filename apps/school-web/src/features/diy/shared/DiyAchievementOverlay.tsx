'use client';

import { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';
import type { DiyJourneyAchievement } from '../registry/types';
import { Sparkles } from 'lucide-react';

interface DiyAchievementOverlayProps {
  visible: boolean;
  achievement: DiyJourneyAchievement;
  accent?: string;
  onPrimary: () => void;
  visual?: React.ReactNode;
}

export function DiyAchievementOverlay({
  visible,
  achievement,
  accent = '#ab47bc',
  onPrimary,
  visual,
}: DiyAchievementOverlayProps) {
  useEffect(() => {
    if (!visible) return;
    confetti({
      particleCount: 140,
      spread: 90,
      origin: { y: 0.55 },
      colors: [accent, '#4caf50', '#ffffff', '#ffd740', '#00e676'],
    });
    const t = setTimeout(() => {
      confetti({
        particleCount: 60,
        spread: 60,
        origin: { y: 0.65, x: 0.3 },
        colors: [accent, '#ffffff'],
      });
      confetti({
        particleCount: 60,
        spread: 60,
        origin: { y: 0.65, x: 0.7 },
        colors: [accent, '#4caf50'],
      });
    }, 400);
    return () => clearTimeout(t);
  }, [visible, accent]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[200] flex items-center justify-center p-4"
          style={{
            background: 'rgba(4, 6, 14, 0.92)',
            backdropFilter: 'blur(10px)',
          }}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 260, damping: 22 }}
            className="w-full max-w-lg rounded-2xl overflow-hidden"
            style={{
              border: `1px solid ${accent}55`,
              boxShadow: `0 0 60px ${accent}33, 0 24px 48px rgba(0,0,0,0.5)`,
            }}
          >
            <div
              className="px-6 pt-8 pb-5 text-center relative overflow-hidden"
              style={{
                background: `linear-gradient(160deg, ${accent}22 0%, rgba(8,10,20,0.95) 55%)`,
              }}
            >
              <motion.div
                className="absolute inset-0 pointer-events-none"
                animate={{ opacity: [0.3, 0.6, 0.3] }}
                transition={{ duration: 2.5, repeat: Infinity }}
                style={{
                  background: `radial-gradient(circle at 50% 0%, ${accent}33, transparent 65%)`,
                }}
              />
              <motion.span
                className="text-6xl block mb-3 relative"
                animate={{ y: [0, -10, 0], scale: [1, 1.08, 1] }}
                transition={{ duration: 1.2, repeat: Infinity, ease: 'easeInOut' }}
              >
                {achievement.emoji}
              </motion.span>
              <h2 className="text-2xl font-black text-white mb-1 relative">
                {achievement.headline}
              </h2>
              <p className="text-sm text-slate-300 relative leading-relaxed max-w-md mx-auto">
                {achievement.title}
              </p>
            </div>

            {visual && (
              <div className="px-6 py-4 border-t border-white/8"
                style={{ background: 'rgba(0,0,0,0.35)' }}>
                {visual}
              </div>
            )}

            <div className="px-6 py-5 border-t border-white/8"
              style={{ background: 'rgba(171,71,188,0.08)' }}>
              <div>
                {achievement.messageLines.map((line) => (
                  <p key={line.slice(0, 28)} className="text-sm text-slate-300 leading-relaxed mb-1 last:mb-0">
                    {line}
                  </p>
                ))}
              </div>
            </div>

            <div className="flex justify-center px-6 pb-6">
              <motion.button
                type="button"
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                onClick={onPrimary}
                className="flex items-center justify-center gap-2 rounded-xl px-8 py-3 text-sm font-black"
                style={{
                  background: `linear-gradient(135deg, ${accent}, ${accent}cc)`,
                  boxShadow: `0 4px 24px ${accent}55`,
                  color: '#fff',
                }}
              >
                <Sparkles size={16} />
                {achievement.primaryCta}
              </motion.button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
