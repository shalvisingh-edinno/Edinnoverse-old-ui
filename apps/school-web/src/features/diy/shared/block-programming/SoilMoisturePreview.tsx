'use client';

import { motion, AnimatePresence } from 'framer-motion';
import type { SimBehavior } from './types';

export interface SoilMoisturePreviewProps {
  moistureLevel: number;
  threshold: number;
  running: boolean;
  simEffective: boolean;
  behavior: SimBehavior;
  ledPin?: string;
  showOled?: boolean;
  showBuzzer?: boolean;
}

export function SoilMoisturePreview({
  moistureLevel,
  threshold,
  running,
  simEffective,
  behavior,
  ledPin = 'D7',
  showOled = true,
  showBuzzer = false,
}: SoilMoisturePreviewProps) {
  const active = running && simEffective;
  const isDry = active && moistureLevel < threshold;

  const moisturePct = Math.max(0, Math.min(100, moistureLevel));
  const soilColor = moisturePct > 60
    ? '#4ade80'
    : moisturePct > threshold
      ? '#a3e635'
      : '#d97706';

  const oledText = !running
    ? 'Idle…'
    : !simEffective
      ? 'Add blocks…'
      : isDry && behavior.hasOledDry
        ? 'Soil Dry!'
        : !isDry && behavior.hasOledOk
          ? 'Soil Wet'
          : isDry
            ? 'DRY'
            : 'Wet';

  return (
    <div className="flex flex-col items-center gap-3 py-1 select-none w-full">
      <div className="w-full">
        <div className="flex justify-between items-center mb-1">
          <span className="text-[10px] font-mono uppercase tracking-widest text-slate-500">Soil Moisture</span>
          <span className="text-[11px] font-black font-mono" style={{ color: soilColor }}>
            {Math.round(moisturePct)}%
          </span>
        </div>
        <div className="h-2.5 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.07)' }}>
          <motion.div
            className="h-full rounded-full"
            animate={{ width: `${moisturePct}%` }}
            transition={{ type: 'spring', stiffness: 120, damping: 18 }}
            style={{ background: `linear-gradient(90deg, ${soilColor}88, ${soilColor})` }}
          />
        </div>
        <div className="relative mt-1 h-3">
          <div
            className="absolute top-0 w-0.5 h-3 rounded-full"
            style={{ left: `${threshold}%`, background: '#f43f5e', transform: 'translateX(-50%)' }}
          />
          <span
            className="absolute text-[8px] font-mono"
            style={{ left: `${threshold}%`, top: 14, color: '#f43f5e', transform: 'translateX(-50%)' }}
          >
            threshold
          </span>
        </div>
      </div>

      <div className="flex items-end justify-center gap-5 w-full">
        <div className="flex flex-col items-center gap-1">
          <div className="relative w-8 h-12 flex gap-1 justify-center">
            {[0, 1].map((i) => (
              <div
                key={i}
                className="w-1.5 rounded-b-sm"
                style={{
                  height: 44,
                  background: moisturePct > threshold
                    ? 'linear-gradient(180deg, #64748b, #22c55e66)'
                    : 'linear-gradient(180deg, #64748b, #d9770666)',
                  border: '1px solid rgba(255,255,255,0.08)',
                }}
              />
            ))}
            <AnimatePresence>
              {moisturePct > threshold && (
                <motion.span
                  className="absolute -right-2 text-sm"
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                >
                  💧
                </motion.span>
              )}
            </AnimatePresence>
          </div>
          <span className="text-[8px] font-mono text-slate-500">A0</span>
        </div>

        <div className="flex flex-col items-center gap-1">
          <motion.div
            className="rounded-full"
            animate={{
              background: isDry ? '#ef4444' : '#3d1010',
              boxShadow: isDry ? '0 0 16px 5px #ef444488' : 'none',
            }}
            style={{
              width: 32,
              height: 32,
              border: `2px solid ${isDry ? '#ef4444' : '#ffffff18'}`,
            }}
          />
          <span className="text-[8px] font-mono" style={{ color: isDry ? '#ef4444' : '#475569' }}>
            {isDry ? 'ON' : 'OFF'}
          </span>
          <span className="text-[8px] font-mono text-slate-500">LED {ledPin}</span>
        </div>

        {showOled && (
          <div className="flex flex-col items-center gap-1">
            <div
              className="px-2 py-1.5 rounded font-mono text-[9px] min-w-[52px] text-center"
              style={{
                background: '#111',
                border: `1px solid ${active ? '#ce93d844' : '#333'}`,
                color: isDry ? '#f87171' : '#86efac',
              }}
            >
              {oledText}
            </div>
            <span className="text-[8px] font-mono text-slate-500">OLED</span>
          </div>
        )}

        {showBuzzer && (
          <div className="flex flex-col items-center gap-1">
            <div
              className="w-8 h-8 rounded-full flex items-center justify-center text-sm"
              style={{
                border: `2px solid ${isDry ? '#fbbf24' : 'rgba(255,255,255,0.1)'}`,
                background: isDry ? 'rgba(251,191,36,0.15)' : 'rgba(255,255,255,0.04)',
              }}
            >
              🔔
            </div>
            <span className="text-[8px] font-mono text-slate-500">BUZZER</span>
          </div>
        )}
      </div>

      <motion.div
        className="px-3 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest text-center"
        animate={{
          background: !running
            ? 'rgba(255,255,255,0.06)'
            : isDry
              ? 'rgba(239,68,68,0.14)'
              : 'rgba(34,197,94,0.10)',
          color: !running ? '#64748b' : isDry ? '#ef4444' : '#22c55e',
        }}
        style={{ border: '1px solid rgba(255,255,255,0.08)' }}
      >
        {!running
          ? 'Press Preview'
          : !simEffective
            ? 'Add sensor + if + LED blocks'
            : isDry
              ? '🌵 Soil DRY — Alert ON'
              : '🌿 Soil MOIST — All OK'}
      </motion.div>
    </div>
  );
}
