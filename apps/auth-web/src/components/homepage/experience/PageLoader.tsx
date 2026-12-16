'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import gsap from 'gsap';
import { EDIBOT } from '../assets';
import { CutoutImg } from '../CutoutImg';

export function PageLoader({ onDone }: { onDone: () => void }) {
  const [progress, setProgress] = useState(0);
  const [exit, setExit] = useState(false);

  useEffect(() => {
    const state = { value: 0 };
    const tween = gsap.to(state, {
      value: 100,
      duration: 2.1,
      ease: 'power2.inOut',
      onUpdate: () => setProgress(Math.round(state.value)),
      onComplete: () => {
        setExit(true);
        window.setTimeout(onDone, 650);
      }});
    return () => {
      tween.kill();
    };
  }, [onDone]);

  return (
    <motion.div
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden"
      style={{ background: '#0b1229' }}
      initial={{ clipPath: 'inset(0% 0% 0% 0%)' }}
      animate={exit ? { clipPath: 'inset(0% 0% 100% 0%)' } : { clipPath: 'inset(0% 0% 0% 0%)' }}
      transition={{ duration: 0.65, ease: [0.76, 0, 0.24, 1] }}
    >
      <motion.div
        className="absolute inset-0 opacity-40"
        animate={{
          background: [
            'radial-gradient(circle at 20% 30%, #1A2B8C 0%, transparent 45%), radial-gradient(circle at 80% 70%, #F5A62355 0%, transparent 40%)',
            'radial-gradient(circle at 70% 20%, #1A2B8C 0%, transparent 45%), radial-gradient(circle at 30% 80%, #F5A62355 0%, transparent 40%)',
            'radial-gradient(circle at 20% 30%, #1A2B8C 0%, transparent 45%), radial-gradient(circle at 80% 70%, #F5A62355 0%, transparent 40%)',
          ]}}
        transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
      />

      <motion.div
        animate={{ y: [0, -14, 0], rotate: [0, 6, -4, 0] }}
        transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
      >
        <CutoutImg src={EDIBOT.playful} alt="" className="h-28 w-28 object-contain drop-shadow-2xl sm:h-36 sm:w-36" />
      </motion.div>

      <p className="mt-8 text-sm font-medium uppercase tracking-[0.25em] text-white/50">Entering the studio</p>

      <div className="mt-10 w-56 overflow-hidden rounded-full bg-white/10 sm:w-72">
        <motion.div className="h-1.5 rounded-full bg-[#F5A623]" style={{ width: `${progress}%` }} />
      </div>
      <p className="mt-3 font-mono text-xs text-white/60">{progress}%</p>
    </motion.div>
  );
}
