'use client';

import { motion } from 'framer-motion';

export function SoilDrynessBlockAchievementVisual() {
  return (
    <div className="flex flex-col items-center gap-3 py-2">
      <p className="text-[10px] font-mono uppercase tracking-widest text-green-400">
        Your program is running
      </p>
      <div className="flex items-end justify-center gap-8">
        <div className="flex flex-col items-center gap-1">
          <motion.span
            className="text-2xl"
            animate={{ opacity: [0.6, 1, 0.6] }}
            transition={{ duration: 1.5, repeat: Infinity }}
          >
            🌱
          </motion.span>
          <span className="text-[9px] text-slate-500 font-mono">Sensor A0</span>
        </div>
        <motion.div
          className="w-10 h-10 rounded-full"
          animate={{
            background: ['#ef4444', '#3d1010', '#ef4444'],
            boxShadow: [
              '0 0 20px 6px #ef444488',
              'none',
              '0 0 20px 6px #ef444488',
            ],
          }}
          transition={{ duration: 1.2, repeat: Infinity }}
          style={{ border: '2px solid #ef4444' }}
        />
        <div className="flex flex-col items-center gap-1">
          <motion.div
            className="px-2 py-1 rounded font-mono text-[10px]"
            animate={{ color: ['#f87171', '#86efac', '#f87171'] }}
            transition={{ duration: 2, repeat: Infinity }}
            style={{ background: '#111', border: '1px solid #333' }}
          >
            Soil Dry!
          </motion.div>
          <span className="text-[9px] text-slate-500 font-mono">OLED</span>
        </div>
      </div>
    </div>
  );
}

export default SoilDrynessBlockAchievementVisual;
