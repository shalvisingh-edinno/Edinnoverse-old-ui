'use client';

const TOOL_ICONS: Record<string, string> = {
  water: '💧',
  rain: '🌧️',
  sun: '☀️',
  cloud: '☁️',
  heat: '🔥',
  cold: '❄️',
  reset: '↺',
  'send-guard': '🚶',
  'run-car': '🚗',
  'send-intruder': '🥷',
  'send-visitor': '🚶',
};

export function ArenaToolHintBanner({
  hint,
  activeTool,
}: {
  hint: string | null | undefined;
  activeTool?: string | null;
}) {
  if (!hint) return null;

  const icon = (activeTool && TOOL_ICONS[activeTool]) || '💡';

  return (
    <div className="pointer-events-none absolute inset-x-0 top-3 z-30 flex justify-center px-3">
      <div
        className="flex max-w-lg items-center gap-2.5 rounded-2xl border px-4 py-2.5 shadow-2xl backdrop-blur-md"
        style={{
          background: 'linear-gradient(135deg, rgba(15,23,42,0.92), rgba(30,41,59,0.88))',
          borderColor: 'rgba(56,189,248,0.35)',
          boxShadow: '0 8px 32px rgba(0,0,0,0.45), inset 0 1px 0 rgba(255,255,255,0.06)',
        }}
      >
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-cyan-500/15 text-lg">
          {icon}
        </span>
        <p className="m-0 text-center text-xs font-semibold leading-snug text-slate-100 sm:text-sm">
          {hint}
        </p>
      </div>
    </div>
  );
}
