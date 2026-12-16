'use client';

import { motion, AnimatePresence } from 'framer-motion';
import type { BlockPreviewProps, SimBehavior } from './types';

export type CircuitPreviewMode =
  | 'soil-led'
  | 'gas-alert'
  | 'pir-motion'
  | 'ldr-dark'
  | 'ultrasonic-servo'
  | 'temperature'
  | 'visitor-lcd'
  | 'speedometer'
  | 'keypad-access'
  | 'distance-alert'
  | 'tank-monitor'
  | 'launch-countdown';

export interface CircuitPreviewOptions {
  ledPin?: string;
  buzzerPin?: string;
  sensorLabel?: string;
  unit?: string;
}

function LedDot({ on, pin }: { on: boolean; pin: string }) {
  return (
    <div className="flex flex-col items-center gap-1">
      <motion.div
        className="rounded-full"
        animate={{
          background: on ? '#ef4444' : '#3d1010',
          boxShadow: on ? '0 0 16px 5px #ef444488' : 'none',
        }}
        style={{
          width: 32,
          height: 32,
          border: `2px solid ${on ? '#ef4444' : '#ffffff18'}`,
        }}
      />
      <span className="text-[8px] font-mono" style={{ color: on ? '#ef4444' : '#475569' }}>
        {on ? 'ON' : 'OFF'}
      </span>
      <span className="text-[8px] font-mono text-slate-500">LED {pin}</span>
    </div>
  );
}

function BuzzerDot({ on }: { on: boolean }) {
  return (
    <div className="flex flex-col items-center gap-1">
      <div
        className="w-8 h-8 rounded-full flex items-center justify-center text-sm"
        style={{
          border: `2px solid ${on ? '#fbbf24' : 'rgba(255,255,255,0.1)'}`,
          background: on ? 'rgba(251,191,36,0.15)' : 'rgba(255,255,255,0.04)',
        }}
      >
        🔔
      </div>
      <span className="text-[8px] font-mono text-slate-500">BUZZER</span>
    </div>
  );
}

function OledBox({ text, active }: { text: string; active: boolean }) {
  return (
    <div className="flex flex-col items-center gap-1">
      <div
        className="px-2 py-1.5 rounded font-mono text-[9px] min-w-[52px] text-center"
        style={{
          background: '#111',
          border: `1px solid ${active ? '#ce93d844' : '#333'}`,
          color: active ? '#86efac' : '#64748b',
        }}
      >
        {text}
      </div>
      <span className="text-[8px] font-mono text-slate-500">OLED</span>
    </div>
  );
}

function StatusPill({ text, tone }: { text: string; tone: 'idle' | 'ok' | 'alert' | 'warn' }) {
  const styles = {
    idle: { bg: 'rgba(255,255,255,0.06)', color: '#64748b' },
    ok: { bg: 'rgba(34,197,94,0.10)', color: '#22c55e' },
    alert: { bg: 'rgba(239,68,68,0.14)', color: '#ef4444' },
    warn: { bg: 'rgba(251,191,36,0.12)', color: '#fbbf24' },
  }[tone];

  return (
    <motion.div
      className="px-3 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest text-center w-full"
      animate={{ background: styles.bg, color: styles.color }}
      style={{ border: '1px solid rgba(255,255,255,0.08)' }}
    >
      {text}
    </motion.div>
  );
}

function ValueBar({
  value,
  max,
  threshold,
  color,
  label,
  unit,
  invertThreshold,
}: {
  value: number;
  max: number;
  threshold: number;
  color: string;
  label: string;
  unit?: string;
  invertThreshold?: boolean;
}) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  const threshPct = Math.max(0, Math.min(100, (threshold / max) * 100));

  return (
    <div className="w-full">
      <div className="flex justify-between items-center mb-1">
        <span className="text-[10px] font-mono uppercase tracking-widest text-slate-500">{label}</span>
        <span className="text-[11px] font-black font-mono" style={{ color }}>
          {Math.round(value)}{unit ?? ''}
        </span>
      </div>
      <div className="h-2.5 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.07)' }}>
        <motion.div
          className="h-full rounded-full"
          animate={{ width: `${pct}%` }}
          transition={{ type: 'spring', stiffness: 120, damping: 18 }}
          style={{ background: `linear-gradient(90deg, ${color}88, ${color})` }}
        />
      </div>
      <div className="relative mt-1 h-3">
        <div
          className="absolute top-0 w-0.5 h-3 rounded-full"
          style={{
            left: `${threshPct}%`,
            background: invertThreshold ? '#22c55e' : '#f43f5e',
            transform: 'translateX(-50%)',
          }}
        />
        <span
          className="absolute text-[8px] font-mono"
          style={{
            left: `${threshPct}%`,
            top: 14,
            color: invertThreshold ? '#22c55e' : '#f43f5e',
            transform: 'translateX(-50%)',
          }}
        >
          threshold
        </span>
      </div>
    </div>
  );
}

function previewIdle(running: boolean, simEffective: boolean, hint: string) {
  if (!running) return { tone: 'idle' as const, text: 'Press Preview' };
  if (!simEffective) return { tone: 'idle' as const, text: hint };
  return null;
}

function SoilLedPreview(props: BlockPreviewProps & CircuitPreviewOptions) {
  const { moistureLevel, threshold, running, simEffective, behavior, ledPin = 'D7' } = props;
  const active = running && simEffective;
  // Raw analog soil sensor: higher reading = drier soil (matches sensorValue > threshold).
  const isDry = active && moistureLevel > threshold;
  const idle = previewIdle(running, simEffective, 'Add sensor + if + LED blocks');

  return (
    <div className="flex flex-col items-center gap-3 py-1 w-full">
      <ValueBar value={moistureLevel} max={1023} threshold={threshold} color={isDry ? '#d97706' : '#22c55e'} label="Soil Sensor A0" />
      <div className="flex items-end justify-center gap-5 w-full">
        <span className="text-[8px] font-mono text-slate-500">A0</span>
        <LedDot on={Boolean(isDry && behavior.hasLedOn)} pin={ledPin} />
      </div>
      <StatusPill
        text={idle?.text ?? (isDry ? '🌵 Soil DRY — LED ON' : '🌿 Soil MOIST — LED OFF')}
        tone={idle?.tone ?? (isDry ? 'alert' : 'ok')}
      />
    </div>
  );
}

function GasAlertPreview(props: BlockPreviewProps & CircuitPreviewOptions) {
  const { moistureLevel, threshold, running, simEffective, behavior, ledPin = 'D7' } = props;
  const active = running && simEffective;
  const detected = active && moistureLevel > threshold;
  const idle = previewIdle(running, simEffective, 'Add read + if + LED blocks');
  const ledOn = detected ? Boolean(behavior.hasLedOn) : false;
  const buzzerOn = detected ? Boolean(behavior.hasBuzzerOn) : false;

  return (
    <div className="flex flex-col items-center gap-3 py-1 w-full">
      <ValueBar value={moistureLevel} max={1023} threshold={threshold} color={detected ? '#ef4444' : '#22c55e'} label="Sensor A0" />
      <div className="flex items-end justify-center gap-4 w-full">
        <LedDot on={ledOn} pin={ledPin} />
        {behavior.hasBuzzerOn !== undefined && <BuzzerDot on={buzzerOn} />}
      </div>
      <StatusPill
        text={idle?.text ?? (detected ? '⚠️ Alert ON' : '✅ Level OK')}
        tone={idle?.tone ?? (detected ? 'alert' : 'ok')}
      />
    </div>
  );
}

function PirMotionPreview(props: BlockPreviewProps & CircuitPreviewOptions) {
  const { moistureLevel, running, simEffective, behavior, ledPin = 'D7', buzzerPin } = props;
  const active = running && simEffective;
  const motion = active && moistureLevel > 50;
  const idle = previewIdle(running, simEffective, 'Add PIR read + if + LED blocks');
  const ledOn = motion ? Boolean(behavior.hasLedOn) : false;
  const buzzerOn = motion ? Boolean(behavior.hasBuzzerOn) : false;

  return (
    <div className="flex flex-col items-center gap-3 py-1 w-full">
      <div className="text-4xl">{motion ? '🚶' : '💤'}</div>
      <span className="text-[10px] font-mono text-slate-500">PIR D2 — {motion ? 'MOTION' : 'No motion'}</span>
      <div className="flex items-end justify-center gap-4 w-full">
        <LedDot on={ledOn} pin={ledPin} />
        {buzzerPin && behavior.hasBuzzerOn !== undefined && <BuzzerDot on={buzzerOn} />}
      </div>
      <StatusPill
        text={idle?.text ?? (motion ? '🚨 Motion detected' : '✅ Area clear')}
        tone={idle?.tone ?? (motion ? 'alert' : 'ok')}
      />
    </div>
  );
}

function LdrDarkPreview(props: BlockPreviewProps & CircuitPreviewOptions) {
  const { moistureLevel, threshold, running, simEffective, behavior, ledPin = 'D7' } = props;
  const active = running && simEffective;
  // Matches lightValue > threshold (dark = higher analog reading in this circuit).
  const isDark = active && moistureLevel > threshold;
  const idle = previewIdle(running, simEffective, 'Add LDR read + if + LED blocks');

  return (
    <div className="flex flex-col items-center gap-3 py-1 w-full">
      <ValueBar value={moistureLevel} max={1023} threshold={threshold} color={isDark ? '#1e293b' : '#fbbf24'} label="Light Value" />
      <div className="flex items-end justify-center gap-4 w-full">
        <span className="text-2xl">{isDark ? '🌙' : '☀️'}</span>
        <LedDot on={Boolean(isDark && behavior.hasLedOn)} pin={ledPin} />
      </div>
      <StatusPill
        text={idle?.text ?? (isDark ? '🌙 Dark — Headlight ON' : '☀️ Bright — Headlight OFF')}
        tone={idle?.tone ?? (isDark ? 'warn' : 'ok')}
      />
    </div>
  );
}

function UltrasonicServoPreview(props: BlockPreviewProps & CircuitPreviewOptions) {
  const { moistureLevel, threshold, running, simEffective, behavior } = props;
  const active = running && simEffective;
  const near = active && moistureLevel < threshold;
  const idle = previewIdle(running, simEffective, 'Add ultrasonic + if + servo blocks');

  return (
    <div className="flex flex-col items-center gap-3 py-1 w-full">
      <ValueBar value={moistureLevel} max={100} threshold={threshold} color={near ? '#69f0ae' : '#38bdf8'} label="Distance" unit=" cm" invertThreshold />
      <div className="flex items-end justify-center gap-5 w-full">
        <motion.div
          className="text-3xl"
          animate={{ rotateX: near ? -55 : 0 }}
          style={{ transformOrigin: 'bottom center' }}
        >
          🗑️
        </motion.div>
        <div className="flex flex-col items-center gap-1">
          <span className="text-lg">{near ? '🔓' : '🔒'}</span>
          <span className="text-[8px] font-mono text-slate-500">Servo D6</span>
        </div>
      </div>
      <StatusPill
        text={idle?.text ?? (near ? '📏 Object near — Lid OPEN' : '📏 Clear — Lid closed')}
        tone={idle?.tone ?? (near ? 'warn' : 'ok')}
      />
    </div>
  );
}

function TemperaturePreview(props: BlockPreviewProps & CircuitPreviewOptions) {
  const { moistureLevel, threshold, running, simEffective, behavior } = props;
  const active = running && simEffective;
  const hot = active && moistureLevel > threshold;
  const humidity = Math.round(Math.min(85, Math.max(45, 52 + (moistureLevel - 24) * 2.2)));
  const idle = previewIdle(running, simEffective, 'Add temp read + LCD + buzzer blocks');

  return (
    <div className="flex flex-col items-center gap-3 py-1 w-full">
      <ValueBar value={moistureLevel} max={45} threshold={threshold} color={hot ? '#ef4444' : '#29b6f6'} label="Temperature" unit="°C" />
      <div
        className="px-3 py-2 rounded font-mono text-[10px] min-w-[120px] text-center"
        style={{ background: '#0d2818', border: '1px solid #26a69a44', color: '#86efac' }}
      >
        <div>Temp: {active ? moistureLevel.toFixed(1) : '--'} C</div>
        <div>Humidity: {active ? `${humidity}%` : '--'}</div>
      </div>
      <span className="text-[8px] font-mono text-slate-500">LCD I2C · A4/A5</span>
      <div className="flex items-end justify-center gap-4 w-full">
        <span className="text-3xl">{hot ? '🥵' : '😊'}</span>
        <BuzzerDot on={Boolean(hot && behavior.hasBuzzerOn)} />
      </div>
      <StatusPill
        text={idle?.text ?? (hot ? '🌡 Too hot — buzzer ON!' : '🌡 Ward temperature safe')}
        tone={idle?.tone ?? (hot ? 'alert' : 'ok')}
      />
    </div>
  );
}

function VisitorLcdPreview(props: BlockPreviewProps) {
  const { moistureLevel, running, simEffective, behavior } = props;
  const active = running && simEffective;
  const visitor = active && moistureLevel > 50;
  const count = visitor ? Math.min(99, Math.floor(moistureLevel / 10)) : 0;
  const idle = previewIdle(running, simEffective, 'Add IR read + count + LCD blocks');

  return (
    <div className="flex flex-col items-center gap-3 py-1 w-full">
      <div className="text-3xl">{visitor ? '🚶' : '—'}</div>
      <div
        className="px-3 py-2 rounded font-mono text-[10px] min-w-[100px] text-center"
        style={{ background: '#0d2818', border: '1px solid #26a69a44', color: '#86efac' }}
      >
        Visitors: {count}
      </div>
      <span className="text-[8px] font-mono text-slate-500">LCD I2C</span>
      <StatusPill
        text={idle?.text ?? (visitor ? '➕ Visitor counted!' : '👁 Waiting for visitor…')}
        tone={idle?.tone ?? (visitor ? 'ok' : 'idle')}
      />
    </div>
  );
}

function SpeedometerPreview(props: BlockPreviewProps & CircuitPreviewOptions) {
  const { moistureLevel, threshold, running, simEffective, behavior, ledPin = 'D8' } = props;
  const active = running && simEffective;
  const speed = Math.round(moistureLevel);
  const overLimit = active && speed > threshold;
  const idle = previewIdle(running, simEffective, 'Add joystick + OLED + if blocks');

  return (
    <div className="flex flex-col items-center gap-3 py-1 w-full">
      <ValueBar value={speed} max={120} threshold={threshold} color={overLimit ? '#ef4444' : '#f97316'} label="Speed" unit=" km/h" />
      <div className="flex items-end justify-center gap-4 w-full">
        <OledBox text={active ? `${speed} km/h` : '---'} active={active} />
        <LedDot on={Boolean(overLimit && behavior.hasLedOn)} pin={ledPin} />
      </div>
      <StatusPill
        text={idle?.text ?? (overLimit ? '⚡ Over speed limit!' : '✅ Speed OK')}
        tone={idle?.tone ?? (overLimit ? 'alert' : 'ok')}
      />
    </div>
  );
}

function KeypadAccessPreview(props: BlockPreviewProps & CircuitPreviewOptions) {
  const { moistureLevel, running, simEffective, behavior } = props;
  const active = running && simEffective;
  /** Slider simulates correct (#) vs wrong keypad entry */
  const accessGranted = active && moistureLevel > 50;
  const idle = previewIdle(running, simEffective, 'Add keypad read + password check + LCD blocks');

  return (
    <div className="flex flex-col items-center gap-3 py-1 w-full">
      <div className="grid grid-cols-4 gap-1 text-[10px] font-mono">
        {['1', '2', '3', 'A', '4', '5', '6', 'B', '7', '8', '9', 'C', '*', '0', '#', 'D'].map((k) => (
          <div
            key={k}
            className="w-7 h-7 rounded flex items-center justify-center"
            style={{
              background: accessGranted && k === '#' ? 'rgba(34,197,94,0.2)' : 'rgba(255,255,255,0.06)',
              border: '1px solid rgba(255,255,255,0.1)',
              color: accessGranted && k === '#' ? '#22c55e' : '#94a3b8',
            }}
          >
            {k}
          </div>
        ))}
      </div>
      <div
        className="w-full max-w-[200px] rounded-md px-3 py-2 font-mono text-[11px] leading-snug"
        style={{
          background: '#0b3d2e',
          border: '1px solid rgba(34,197,94,0.35)',
          color: active ? '#86efac' : '#64748b',
          minHeight: 52,
        }}
      >
        <div>{!active ? 'Enter Password:' : accessGranted ? 'Access Granted' : 'Access Denied'}</div>
        <div className="opacity-70">{!active ? '' : accessGranted ? '' : '****'}</div>
      </div>
      <StatusPill
        text={
          idle?.text ??
          (accessGranted
            ? '🔐 Access Granted — LCD updated'
            : '⛔ Access Denied — try again')
        }
        tone={idle?.tone ?? (accessGranted ? 'ok' : 'alert')}
      />
      {!behavior.hasOledDry && active ? (
        <span className="text-[9px] text-slate-500">Add LCD Access Granted block for full preview</span>
      ) : null}
    </div>
  );
}

function DistanceAlertPreview(props: BlockPreviewProps & CircuitPreviewOptions) {
  const { moistureLevel, threshold, running, simEffective, behavior, ledPin = 'D7' } = props;
  const active = running && simEffective;
  const close = active && moistureLevel < threshold;
  const idle = previewIdle(running, simEffective, 'Add distance read + if + alert blocks');

  return (
    <div className="flex flex-col items-center gap-3 py-1 w-full">
      <ValueBar value={moistureLevel} max={100} threshold={threshold} color={close ? '#ef4444' : '#38bdf8'} label="Distance" unit=" cm" invertThreshold />
      <div className="flex items-end justify-center gap-4 w-full">
        <LedDot on={Boolean(close && behavior.hasLedOn)} pin={ledPin} />
        <BuzzerDot on={Boolean(close && behavior.hasBuzzerOn)} />
      </div>
      <StatusPill
        text={idle?.text ?? (close ? '⚠️ Obstacle close!' : '✅ Path clear')}
        tone={idle?.tone ?? (close ? 'alert' : 'ok')}
      />
    </div>
  );
}

function TankMonitorPreview(props: BlockPreviewProps & CircuitPreviewOptions) {
  const { moistureLevel, threshold, running, simEffective, behavior, ledPin = 'D13' } = props;
  const active = running && simEffective;
  const fullLevel = 10;
  const full = active && moistureLevel <= fullLevel;
  const warning = active && !full && moistureLevel <= threshold;
  const idle = previewIdle(running, simEffective, 'Add distance read + tank alert blocks');
  const ledOn = warning && Boolean(behavior.hasLedOn);
  const buzzerOn = full && Boolean(behavior.hasBuzzerOn);
  const text = !active
    ? idle?.text ?? 'Press Preview'
    : full
      ? 'FULL LEVEL'
      : warning
        ? 'WARNING LEVEL'
        : `${Math.round(moistureLevel)} cm`;

  return (
    <div className="flex flex-col items-center gap-3 py-1 w-full">
      <ValueBar
        value={moistureLevel}
        max={100}
        threshold={threshold}
        color={full ? '#ef4444' : warning ? '#fbbf24' : '#38bdf8'}
        label="Distance"
        unit=" cm"
        invertThreshold
      />
      <div className="flex items-end justify-center gap-4 w-full">
        <LedDot on={ledOn} pin={ledPin} />
        <BuzzerDot on={buzzerOn} />
      </div>
      <StatusPill
        text={text}
        tone={idle?.tone ?? (full ? 'alert' : warning ? 'warn' : 'ok')}
      />
    </div>
  );
}

function LaunchCountdownPreview(props: BlockPreviewProps) {
  const { moistureLevel, running, simEffective, behavior } = props;
  const active = running && simEffective;
  const count = active ? Math.max(0, 9 - Math.floor((100 - moistureLevel) / 11)) : null;
  const launch = active && count === 0;
  const idle = previewIdle(running, simEffective, 'Add countdown + launch blocks');

  return (
    <div className="flex flex-col items-center gap-3 py-1 w-full">
      <div
        className="text-4xl font-black font-mono px-4 py-2 rounded tracking-widest"
        style={{ background: '#0f172a', border: '2px solid #3b82f644', color: launch ? '#ef4444' : '#60a5fa' }}
      >
        {active ? (launch ? 'GO!' : String(count).padStart(2, '0')) : '—'}
      </div>
      <span className="text-[8px] font-mono text-slate-500">TM1637 · CLK D2 · DIO D3</span>
      <div className="flex items-end justify-center gap-3 w-full">
        <LedDot on={Boolean(launch && behavior.hasLedOn)} pin="D4" />
        <BuzzerDot on={Boolean(launch && behavior.hasBuzzerOn)} />
        <span className="text-lg">{launch ? '🚀' : '🛸'}</span>
      </div>
      <StatusPill
        text={idle?.text ?? (launch ? '🚀 LAUNCH!' : active ? `⏱ T-${count}` : 'Ready')}
        tone={idle?.tone ?? (launch ? 'alert' : 'warn')}
      />
    </div>
  );
}

export function createCircuitPreview(
  mode: CircuitPreviewMode,
  options: CircuitPreviewOptions = {},
) {
  return function CircuitPreview(props: BlockPreviewProps) {
    switch (mode) {
      case 'soil-led': return <SoilLedPreview {...props} {...options} />;
      case 'gas-alert': return <GasAlertPreview {...props} {...options} />;
      case 'pir-motion': return <PirMotionPreview {...props} {...options} />;
      case 'ldr-dark': return <LdrDarkPreview {...props} {...options} />;
      case 'ultrasonic-servo': return <UltrasonicServoPreview {...props} {...options} />;
      case 'temperature': return <TemperaturePreview {...props} {...options} />;
      case 'visitor-lcd': return <VisitorLcdPreview {...props} />;
      case 'speedometer': return <SpeedometerPreview {...props} {...options} />;
      case 'keypad-access': return <KeypadAccessPreview {...props} {...options} />;
      case 'distance-alert': return <DistanceAlertPreview {...props} {...options} />;
      case 'tank-monitor': return <TankMonitorPreview {...props} {...options} />;
      case 'launch-countdown': return <LaunchCountdownPreview {...props} />;
      default: return null;
    }
  };
}
