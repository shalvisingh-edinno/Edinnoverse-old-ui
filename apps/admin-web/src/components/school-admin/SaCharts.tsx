'use client';

import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

const MIN_POINT_GAP = 64;

type TipRow = { label: string; value: string; color?: string };

type HoverTip = {
  x: number;
  y: number;
  boxW: number;
  boxH: number;
  title: string;
  rows: TipRow[];
};

function useHoverTip() {
  const rootRef = useRef<HTMLDivElement>(null);
  const [tip, setTip] = useState<HoverTip | null>(null);

  const show = (event: { clientX: number; clientY: number }, title: string, rows: TipRow[]) => {
    const box = rootRef.current?.getBoundingClientRect();
    if (!box) return;
    setTip({
      x: event.clientX - box.left,
      y: event.clientY - box.top,
      boxW: box.width,
      boxH: box.height,
      title,
      rows,
    });
  };

  const hide = () => setTip(null);
  return { rootRef, tip, show, hide };
}

function ChartHoverTip({ tip }: { tip: HoverTip }) {
  const width = 228;
  const height = 40 + tip.rows.length * 22;
  let left = tip.x + 14;
  if (left + width > tip.boxW - 6) left = tip.x - width - 14;
  left = Math.max(6, Math.min(left, Math.max(6, tip.boxW - width - 6)));
  let top = tip.y - height - 10;
  if (top < 6) top = tip.y + 16;
  if (top + height > tip.boxH - 6) top = Math.max(6, tip.boxH - height - 6);

  return (
    <div
      className="pointer-events-none absolute z-30 rounded-lg border border-[#E2EBF2] bg-white px-3 py-2 shadow-[0_10px_28px_rgba(18,59,109,0.14)]"
      style={{ left, top, width }}
    >
      <p className="mb-1.5 text-[12px] font-bold text-[#1A4B7C]">{tip.title}</p>
      <div className="flex flex-col gap-1">
        {tip.rows.map((row) => (
          <div key={row.label} className="flex items-center justify-between gap-3 text-[12px]">
            <span className="inline-flex min-w-0 items-center gap-1.5 font-medium text-[#5E7A90]">
              {row.color ? (
                <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: row.color }} />
              ) : null}
              <span className="truncate">{row.label}</span>
            </span>
            <span className="shrink-0 font-bold tabular-nums text-[#123B6D]">{row.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function formatPlain(value: number, format?: (value: number) => string) {
  if (format) return format(value);
  return Number.isInteger(value) ? value.toLocaleString() : String(value);
}

function ChartXScroll({
  contentKey,
  onScroll,
  children,
}: {
  contentKey: string;
  onScroll?: () => void;
  children: (viewportWidth: number) => ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const scrolledKey = useRef('');
  const onScrollRef = useRef(onScroll);
  const [width, setWidth] = useState(0);
  onScrollRef.current = onScroll;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => setWidth(el.clientWidth);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    const onWheel = (event: WheelEvent) => {
      if (el.scrollWidth <= el.clientWidth + 1) return;
      if (Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return;
      event.preventDefault();
      el.scrollLeft += event.deltaY;
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    const onScrollEvent = () => onScrollRef.current?.();
    el.addEventListener('scroll', onScrollEvent);
    return () => {
      observer.disconnect();
      el.removeEventListener('wheel', onWheel);
      el.removeEventListener('scroll', onScrollEvent);
    };
  }, []);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || width === 0) return;
    if (scrolledKey.current === contentKey) return;
    scrolledKey.current = contentKey;
    el.scrollLeft = el.scrollWidth - el.clientWidth;
  }, [contentKey, width]);

  return (
    <div ref={ref} className="sa-no-scrollbar min-w-0 flex-1 overflow-x-auto overscroll-x-contain">
      {children(width)}
    </div>
  );
}

type Series = {
  key: string;
  label: string;
  color: string;
  values: number[];
};

function niceMax(values: number[]): number {
  const m = Math.max(...values, 1);
  const pow = 10 ** Math.floor(Math.log10(m));
  return Math.ceil(m / pow) * pow;
}

export function SaLineChart({
  labels,
  series,
  height = 220,
  yMax,
  yAxisLabel,
  yTickFormat,
  pointLabels = false,
  legendCentered = false,
}: {
  labels: string[];
  series: Series[];
  height?: number;
  yMax?: number;
  yAxisLabel?: string;
  yTickFormat?: (value: number) => string;
  pointLabels?: boolean;
  legendCentered?: boolean;
}) {
  const { rootRef, tip, show, hide } = useHoverTip();
  const [active, setActive] = useState<number | null>(null);
  const pointerRef = useRef<{ x: number; y: number } | null>(null);
  const plotRef = useRef<SVGSVGElement>(null);
  const hoverAt = useRef<((clientX: number, clientY: number) => void) | null>(null);
  const padL = yAxisLabel ? 56 : 44;
  const padT = pointLabels ? 28 : 16;
  const padB = 28;
  const innerH = height - padT - padB;
  const all = series.flatMap((s) => s.values);
  const maxY = yMax ?? niceMax(all);
  const n = Math.max(labels.length, 2);
  const tickCount = 5;
  const ticks = Array.from({ length: tickCount + 1 }, (_, i) => (maxY / tickCount) * i);
  const yAt = (v: number) => padT + innerH - (v / maxY) * innerH;
  const formatTick = (tick: number) =>
    yTickFormat ? yTickFormat(tick) : tick === 1000 ? '1,000' : String(Math.round(tick));

  const clearHover = () => {
    pointerRef.current = null;
    setActive(null);
    hide();
  };

  const syncHover = () => {
    const point = pointerRef.current;
    const plot = plotRef.current;
    if (!point || !plot) return;
    const rect = plot.getBoundingClientRect();
    const inside =
      point.x >= rect.left && point.x <= rect.right && point.y >= rect.top && point.y <= rect.bottom;
    if (!inside) {
      setActive(null);
      hide();
      return;
    }
    hoverAt.current?.(point.x, point.y);
  };

  return (
    <div ref={rootRef} className="relative w-full">
      <div className="flex">
        <svg
          width={padL}
          height={height}
          viewBox={`0 0 ${padL} ${height}`}
          className="shrink-0"
          aria-hidden
        >
          {ticks.map((tick) => (
            <text
              key={tick}
              x={padL - 8}
              y={yAt(tick) + 3}
              textAnchor="end"
              fill="#8AA4B8"
              style={{ fontSize: 11, fontWeight: 600 }}
            >
              {formatTick(tick)}
            </text>
          ))}
          {yAxisLabel ? (
            <text
              x={14}
              y={padT + innerH / 2}
              fill="#8AA4B8"
              textAnchor="middle"
              style={{ fontSize: 11, fontWeight: 600 }}
              transform={`rotate(-90 14 ${padT + innerH / 2})`}
            >
              {yAxisLabel}
            </text>
          ) : null}
        </svg>
        <ChartXScroll
          contentKey={`${labels.length}:${labels[0] ?? ''}:${labels[labels.length - 1] ?? ''}`}
          onScroll={syncHover}
        >
          {(viewW) => {
            const minW = Math.max(n - 1, 1) * MIN_POINT_GAP;
            const plotW = Math.max(viewW, minW);
            const pointR = 4.2;
            const xAt = (i: number) =>
              n <= 1 ? pointR : pointR + (i / (n - 1)) * (plotW - pointR * 2);
            const anchorAt = (i: number) => (i === 0 ? 'start' : i === labels.length - 1 ? 'end' : 'middle');
            const pathFor = (values: number[]) => {
              const head = `M 0 ${yAt(values[0] ?? 0).toFixed(1)}`;
              const body = values
                .map((v, i) => `L ${xAt(i).toFixed(1)} ${yAt(v).toFixed(1)}`)
                .join(' ');
              return `${head} ${body}`;
            };
            const bandAt = (i: number) => {
              const left = i <= 0 ? 0 : (xAt(i - 1) + xAt(i)) / 2;
              const right = i >= labels.length - 1 ? plotW : (xAt(i) + xAt(i + 1)) / 2;
              return { left, width: Math.max(0, right - left) };
            };
            const onPlotMove = (event: MouseEvent<SVGSVGElement>) => {
              pointerRef.current = { x: event.clientX, y: event.clientY };
              hoverAt.current?.(event.clientX, event.clientY);
            };
            hoverAt.current = (clientX, clientY) => {
              if (labels.length === 0) return;
              const rect = plotRef.current?.getBoundingClientRect();
              if (!rect || rect.width === 0) return;
              const x = ((clientX - rect.left) / rect.width) * plotW;
              let index = 0;
              let best = Number.POSITIVE_INFINITY;
              for (let i = 0; i < labels.length; i += 1) {
                const dist = Math.abs(xAt(i) - x);
                if (dist < best) {
                  best = dist;
                  index = i;
                }
              }
              setActive(index);
              show(
                { clientX, clientY },
                labels[index] ?? '',
                series.map((s) => ({
                  label: s.label,
                  color: s.color,
                  value: formatPlain(s.values[index] ?? 0, yTickFormat),
                })),
              );
            };
            const band = active == null ? null : bandAt(active);
            return (
              <svg
                ref={plotRef}
                width={plotW}
                height={height}
                viewBox={`0 0 ${plotW} ${height}`}
                role="img"
                className="cursor-crosshair"
                onMouseMove={onPlotMove}
                onMouseLeave={clearHover}
              >
                {ticks.map((tick) => (
                  <line
                    key={tick}
                    x1={0}
                    x2={plotW}
                    y1={yAt(tick)}
                    y2={yAt(tick)}
                    stroke="#E8F0F6"
                    strokeWidth={1}
                  />
                ))}
                {band ? (
                  <rect x={band.left} y={padT} width={band.width} height={innerH} fill="#123B6D" opacity={0.05} />
                ) : null}
                {active != null ? (
                  <line
                    x1={xAt(active)}
                    x2={xAt(active)}
                    y1={padT}
                    y2={padT + innerH}
                    stroke="#B7D0E2"
                    strokeDasharray="3 3"
                  />
                ) : null}
                {series.map((s) => (
                  <g key={s.key}>
                    <path
                      d={pathFor(s.values)}
                      fill="none"
                      stroke={s.color}
                      strokeWidth={2.6}
                      strokeLinejoin="round"
                      strokeLinecap="round"
                    />
                    {s.values.map((v, i) => (
                      <g key={`${s.key}-${i}`}>
                        <circle
                          cx={xAt(i)}
                          cy={yAt(v)}
                          r={active === i ? 6 : 4.2}
                          fill={s.color}
                          stroke={active === i ? '#ffffff' : 'none'}
                          strokeWidth={active === i ? 2 : 0}
                        />
                        {pointLabels ? (
                          <text
                            x={xAt(i)}
                            y={yAt(v) - 10}
                            textAnchor={anchorAt(i)}
                            fill={s.color}
                            style={{ fontSize: 11, fontWeight: 700 }}
                          >
                            {yTickFormat ? yTickFormat(v) : v}
                          </text>
                        ) : null}
                      </g>
                    ))}
                  </g>
                ))}
                {labels.map((label, i) => (
                  <text
                    key={`${label}-${i}`}
                    x={xAt(i)}
                    y={height - 8}
                    textAnchor={anchorAt(i)}
                    fill={active === i ? '#1A4B7C' : '#8AA4B8'}
                    style={{ fontSize: 11, fontWeight: 600 }}
                  >
                    {label}
                  </text>
                ))}
              </svg>
            );
          }}
        </ChartXScroll>
      </div>
      <div className={cn('mt-2 flex flex-wrap gap-5 text-[12px] font-medium text-[#5E7A90]', legendCentered && 'justify-center')}>
        {series.map((s) => (
          <span key={s.key} className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: s.color }} />
            {s.label}
          </span>
        ))}
      </div>
      {tip ? <ChartHoverTip tip={tip} /> : null}
    </div>
  );
}

export function SaBarChart({
  labels,
  values,
  color = '#12B5A7',
  accent = 'blue',
  height = 200,
  yMax,
  yTickFormat,
  valueFormat,
  seriesLabel = 'Value',
  onBarClick,
}: {
  labels: string[];
  values: number[];
  color?: string;
  accent?: 'blue' | 'orange';
  height?: number;
  yMax?: number;
  yTickFormat?: (value: number) => string;
  valueFormat?: (value: number) => string;
  seriesLabel?: string;
  onBarClick?: (payload: { index: number; label: string; value: number }) => void;
}) {
  const { rootRef, tip, show, hide } = useHoverTip();
  const [active, setActive] = useState<number | null>(null);
  const isOrange =
    accent === 'orange' ||
    color.toLowerCase().includes('f5a') ||
    color.toLowerCase().includes('orange');
  const barColor = isOrange ? '#f5a623' : color;
  const maxY = yMax ?? niceMax(values);
  const padL = 36;
  const padT = 22;
  const padB = 28;
  const innerH = height - padT - padB;
  const n = Math.max(values.length, 1);
  const tickCount = 5;
  const ticks = Array.from({ length: tickCount + 1 }, (_, i) => (maxY / tickCount) * i);
  const clickable = typeof onBarClick === 'function';
  const yAt = (v: number) => padT + innerH - (v / maxY) * innerH;

  const clearHover = () => {
    setActive(null);
    hide();
  };

  return (
    <div ref={rootRef} className="relative flex w-full">
      <svg width={padL} height={height} viewBox={`0 0 ${padL} ${height}`} className="shrink-0" aria-hidden>
        {ticks.map((tick) => (
          <text
            key={tick}
            x={padL - 6}
            y={yAt(tick) + 3}
            textAnchor="end"
            fill="#8AA4B8"
            style={{ fontSize: 10, fontWeight: 600 }}
          >
            {yTickFormat ? yTickFormat(tick) : String(Math.round(tick))}
          </text>
        ))}
      </svg>
      <ChartXScroll
        contentKey={`${labels.length}:${labels[0] ?? ''}:${labels[labels.length - 1] ?? ''}`}
        onScroll={clearHover}
      >
        {(viewW) => {
          const minBar = 28;
          const minGap = 16;
          const minW = n * minBar + Math.max(0, n - 1) * minGap;
          const plotW = Math.max(viewW, minW);
          const barW = Math.min(42, (plotW - Math.max(0, n - 1) * minGap) / n);
          const gap = n > 1 ? (plotW - n * barW) / (n - 1) : 0;
          const slot = barW + gap;
          const onPlotMove = (event: MouseEvent<SVGSVGElement>) => {
            if (values.length === 0) return;
            const rect = event.currentTarget.getBoundingClientRect();
            if (rect.width === 0) return;
            const x = ((event.clientX - rect.left) / rect.width) * plotW;
            const index = Math.min(values.length - 1, Math.max(0, Math.floor(x / Math.max(slot, 1))));
            const label = labels[index] ?? String(index + 1);
            const value = values[index] ?? 0;
            setActive(index);
            show(event, label, [
              {
                label: seriesLabel,
                color: barColor,
                value: formatPlain(value, valueFormat ?? yTickFormat),
              },
            ]);
          };
          return (
            <svg
              width={plotW}
              height={height}
              viewBox={`0 0 ${plotW} ${height}`}
              role="img"
              className={clickable ? 'cursor-pointer' : 'cursor-crosshair'}
              onMouseMove={onPlotMove}
              onMouseLeave={clearHover}
              onClick={() => {
                if (active == null || !clickable) return;
                onBarClick?.({
                  index: active,
                  label: labels[active] ?? String(active + 1),
                  value: values[active] ?? 0,
                });
              }}
            >
              {ticks.map((tick) => (
                <line
                  key={tick}
                  x1={0}
                  x2={plotW}
                  y1={yAt(tick)}
                  y2={yAt(tick)}
                  stroke="#E8F0F6"
                  strokeWidth={1}
                />
              ))}
              {values.map((v, i) => {
                const x = i * (barW + gap);
                const y = yAt(v);
                const h = Math.max(2, padT + innerH - y);
                const label = labels[i] ?? String(i + 1);
                const labelAnchor = i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle';
                const labelX = i === 0 ? x : i === n - 1 ? x + barW : x + barW / 2;
                return (
                  <g key={`${label}-${i}`}>
                    <rect
                      x={x}
                      y={y}
                      width={barW}
                      height={h}
                      rx={6}
                      fill={barColor}
                      opacity={active == null || active === i ? 1 : 0.45}
                      stroke={active === i ? '#ffffff' : 'none'}
                      strokeWidth={active === i ? 2 : 0}
                    />
                    <text
                      x={x + barW / 2}
                      y={y - 6}
                      textAnchor="middle"
                      fill="#1A4B7C"
                      style={{ fontSize: 11, fontWeight: 700 }}
                    >
                      {valueFormat ? valueFormat(v) : v}
                    </text>
                    <text
                      x={labelX}
                      y={height - 8}
                      textAnchor={labelAnchor}
                      fill="#8AA4B8"
                      style={{ fontSize: 11, fontWeight: 600 }}
                    >
                      {label}
                    </text>
                  </g>
                );
              })}
            </svg>
          );
        }}
      </ChartXScroll>
      {tip ? <ChartHoverTip tip={tip} /> : null}
    </div>
  );
}

export function SaSparkline({
  values,
  color = 'var(--sa-sea)',
  className,
}: {
  values: number[];
  color?: string;
  className?: string;
}) {
  const width = 120;
  const height = 36;
  const maxY = Math.max(...values, 1);
  const minY = Math.min(...values, 0);
  const span = Math.max(1, maxY - minY);
  const n = Math.max(values.length, 2);
  const pts = values
    .map((v, i) => {
      const x = (i / (n - 1)) * width;
      const y = height - ((v - minY) / span) * (height - 4) - 2;
      return `${x},${y}`;
    })
    .join(' ');

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className={cn('h-9 w-[7.5rem]', className)} aria-hidden>
      <polyline fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" points={pts} />
    </svg>
  );
}

export function SaInsightCard({
  tone,
  title,
  detail,
}: {
  tone: 'up' | 'down' | 'flat';
  title: string;
  detail: string;
}) {
  const toneClass =
    tone === 'up'
      ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
      : tone === 'down'
        ? 'border-rose-200 bg-rose-50 text-rose-900'
        : 'border-[var(--sa-line)] bg-[var(--sa-wash)] text-[var(--sa-ink)]';
  const badge =
    tone === 'up' ? 'Rising' : tone === 'down' ? 'Softening' : 'Stable';

  return (
    <div className={cn('rounded-lg border px-4 py-3', toneClass)}>
      <p className="text-[10px] font-bold uppercase tracking-[0.14em] opacity-70">{badge}</p>
      <p className="mt-1 font-display text-lg leading-tight">{title}</p>
      <p className="mt-1 text-xs font-medium opacity-80">{detail}</p>
    </div>
  );
}

export function SaDonutChart({
  segments,
  centerLabel,
  centerValue,
  size = 180,
}: {
  segments: Array<{ label: string; value: number; color: string }>;
  centerLabel?: string;
  centerValue?: string;
  size?: number;
}) {
  const { rootRef, tip, show, hide } = useHoverTip();
  const [active, setActive] = useState<number | null>(null);
  const total = segments.reduce((sum, s) => sum + s.value, 0) || 1;
  const r = 58;
  const c = 2 * Math.PI * r;
  let offset = 0;

  return (
    <div
      ref={rootRef}
      className="relative flex flex-col items-center gap-4 sm:flex-row sm:items-center sm:justify-center sm:gap-6"
    >
      <div className="relative" style={{ width: size, height: size }}>
        <svg viewBox="0 0 160 160" className="h-full w-full -rotate-90">
          {segments.map((s, i) => {
            const len = (s.value / total) * c;
            const dash = `${len} ${c - len}`;
            const el = (
              <circle
                key={s.label}
                cx={80}
                cy={80}
                r={r}
                fill="none"
                stroke={s.color}
                strokeWidth={active === i ? 28 : 22}
                strokeDasharray={dash}
                strokeDashoffset={-offset}
                strokeLinecap="butt"
                className="cursor-pointer"
                onMouseMove={(event) => {
                  setActive(i);
                  show(event, s.label, [{ label: 'Share', color: s.color, value: `${s.value}%` }]);
                }}
                onMouseLeave={() => {
                  setActive(null);
                  hide();
                }}
              />
            );
            offset += len;
            return el;
          })}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
          {centerValue ? (
            <p className="text-[28px] font-extrabold leading-none tracking-tight text-[#123B6D]">{centerValue}</p>
          ) : null}
          {centerLabel ? (
            <p className="mt-1.5 max-w-[5.5rem] text-[11px] font-semibold leading-tight text-[#8AA4B8]">
              {centerLabel}
            </p>
          ) : null}
        </div>
      </div>
      <div className="flex flex-col gap-2">
        {segments.map((s) => (
          <div key={s.label} className="flex items-center gap-2 text-sm">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: s.color }} />
            <span className="text-[13px] font-medium text-[#5E7A90]">{s.label}</span>
            <span className="text-[13px] font-bold text-[#1A4B7C]">{s.value}%</span>
          </div>
        ))}
      </div>
      {tip ? <ChartHoverTip tip={tip} /> : null}
    </div>
  );
}

export function SaStackedBarChart({
  labels,
  series,
  height = 180,
  normalize = false,
  showSegmentLabels = false,
  legendPosition = 'bottom',
  barWidth = 46,
}: {
  labels: string[];
  series: Array<{
    key: string;
    label: string;
    color: string;
    values: number[];
    labelColor?: string;
  }>;
  height?: number;
  normalize?: boolean;
  showSegmentLabels?: boolean;
  legendPosition?: 'top' | 'bottom';
  barWidth?: number;
}) {
  const { rootRef, tip, show, hide } = useHoverTip();
  const [active, setActive] = useState<number | null>(null);
  const totals = labels.map((_, i) => series.reduce((sum, s) => sum + (s.values[i] ?? 0), 0));
  const maxY = niceMax(totals);
  const plotHeight = Math.max(110, height - 40);

  const showColumn = (event: MouseEvent, index: number) => {
    const label = labels[index] ?? '';
    const colTotal = totals[index] || 0;
    setActive(index);
    show(
      event,
      label,
      series.map((s) => {
        const value = s.values[index] ?? 0;
        const pct = colTotal > 0 ? Math.round((value / colTotal) * 100) : 0;
        return {
          label: s.label,
          color: s.color,
          value: `${value.toLocaleString()} (${pct}%)`,
        };
      }),
    );
  };

  const clearHover = () => {
    setActive(null);
    hide();
  };

  const legend = (
    <div className={cn('flex flex-wrap gap-4', legendPosition === 'top' ? 'mb-3' : 'mt-3')}>
      {series.map((s) => (
        <span
          key={s.key}
          className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#5B7B93]"
        >
          <span className="h-2 w-2 rounded-full" style={{ background: s.color }} />
          {s.label}
        </span>
      ))}
    </div>
  );

  if (normalize) {
    const ticks = [100, 80, 60, 40, 20, 0];
    return (
      <div ref={rootRef} className="relative w-full">
        {legendPosition === 'top' ? legend : null}
        <div className="flex gap-2">
          <div
            className="flex w-8 shrink-0 flex-col justify-between text-[10px] font-semibold tabular-nums text-[#8AA4B8]"
            style={{ height: plotHeight }}
          >
            {ticks.map((t) => (
              <span key={t} className="leading-none">
                {t}%
              </span>
            ))}
          </div>
          <ChartXScroll
            contentKey={`${labels.length}:${labels[0] ?? ''}:${labels[labels.length - 1] ?? ''}`}
            onScroll={clearHover}
          >
            {(viewW) => {
              const count = Math.max(labels.length, 1);
              const minCol = Math.max(barWidth, 72);
              const gap = 12;
              const minW = count * minCol + Math.max(0, count - 1) * gap;
              const fits = viewW >= minW;
              const rowW = fits ? Math.max(viewW, minW) : minW;
              const col = fits ? (rowW - Math.max(0, count - 1) * gap) / count : minCol;
              return (
                <div style={{ width: rowW }}>
                  <div className="relative" style={{ height: plotHeight }}>
                    <div className="pointer-events-none absolute inset-0 flex flex-col justify-between">
                      {ticks.map((t) => (
                        <span key={t} className="h-px w-full bg-[#EAF1F7]" />
                      ))}
                    </div>
                    <div
                      className="relative flex h-full items-end"
                      style={{ gap }}
                      role="img"
                      aria-label="Stacked bar chart"
                      onMouseLeave={clearHover}
                    >
                      {labels.map((label, i) => {
                        const colTotal = totals[i] || 0;
                        return (
                          <div
                            key={`${label}-${i}`}
                            className="h-full shrink-0"
                            style={{ width: col, background: active === i ? '#F4F9FC' : undefined }}
                            onMouseMove={(event) => showColumn(event, i)}
                          >
                            <div className="flex h-full flex-col-reverse overflow-hidden rounded-t-[3px]" style={{ width: barWidth }}>
                              {series.map((s) => {
                                const v = s.values[i] ?? 0;
                                const segPct = colTotal > 0 ? (v / colTotal) * 100 : 0;
                                return (
                                  <div
                                    key={s.key}
                                    className="flex items-center justify-center"
                                    style={{
                                      height: `${segPct}%`,
                                      background: s.color,
                                      color: s.labelColor ?? '#ffffff',
                                    }}
                                  >
                                    {showSegmentLabels && segPct >= 8 ? (
                                      <span className="text-[10px] font-bold tabular-nums">
                                        {Math.round(segPct)}%
                                      </span>
                                    ) : null}
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                  <div className="mt-2 flex" style={{ gap }}>
                    {labels.map((label, i) => (
                      <span
                        key={`${label}-${i}`}
                        className="shrink-0 text-left text-[11px] font-semibold leading-tight text-[#5B7B93]"
                        style={{ width: col }}
                      >
                        {label}
                      </span>
                    ))}
                  </div>
                </div>
              );
            }}
          </ChartXScroll>
        </div>
        {legendPosition === 'bottom' ? legend : null}
        {tip ? <ChartHoverTip tip={tip} /> : null}
      </div>
    );
  }

  return (
    <div ref={rootRef} className="relative w-full">
      <ChartXScroll
        contentKey={`${labels.length}:${labels[0] ?? ''}:${labels[labels.length - 1] ?? ''}`}
        onScroll={clearHover}
      >
        {(viewW) => {
          const minW = Math.max(labels.length, 1) * 72;
          const rowW = Math.max(viewW, minW);
          return (
            <div
              className="flex items-end gap-3"
              style={{ width: rowW }}
              role="img"
              aria-label="Stacked bar chart"
              onMouseLeave={clearHover}
            >
              {labels.map((label, i) => {
                const colTotal = totals[i] || 0;
                const colHeightPct = Math.max(colTotal > 0 ? 8 : 0, Math.round((colTotal / maxY) * 100));
                return (
                  <div
                    key={`${label}-${i}`}
                    className="flex min-w-[4.5rem] flex-1 flex-col items-start gap-1.5"
                    style={{ background: active === i ? '#F4F9FC' : undefined }}
                    onMouseMove={(event) => showColumn(event, i)}
                  >
                    <span className="text-[10px] font-bold tabular-nums text-[var(--sa-muted)]">{colTotal}</span>
                    <div className="flex w-full max-w-[3rem] items-end justify-center" style={{ height: plotHeight }}>
                      <div
                        className="flex w-full flex-col-reverse overflow-hidden rounded-t-md"
                        style={{ height: `${colHeightPct}%` }}
                      >
                        {series.map((s) => {
                          const v = s.values[i] ?? 0;
                          const segPct = colTotal > 0 ? Math.round((v / colTotal) * 100) : 0;
                          return (
                            <div
                              key={s.key}
                              style={{ height: `${segPct}%`, background: s.color, minHeight: v > 0 ? 2 : 0 }}
                            />
                          );
                        })}
                      </div>
                    </div>
                    <span className="w-full text-left text-xs font-semibold leading-tight text-[var(--sa-muted)]">
                      {label}
                    </span>
                  </div>
                );
              })}
            </div>
          );
        }}
      </ChartXScroll>
      <div className="mt-3 flex flex-wrap gap-3">
        {series.map((s) => (
          <span key={s.key} className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--sa-muted)]">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: s.color }} />
            {s.label}
          </span>
        ))}
      </div>
      {tip ? <ChartHoverTip tip={tip} /> : null}
    </div>
  );
}
