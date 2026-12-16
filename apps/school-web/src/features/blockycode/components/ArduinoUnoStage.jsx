import { useEffect, useMemo, useRef, useState } from 'react';
import { getSimState, onSim, simSetPinInput, simSetUltrasonicCm } from '../simulator/hardwareSim.js';
import { inferCircuit } from '../simulator/circuitFromWorkspace.js';
import {
  BOARD, BOARD_IMG, BOARD_PINS, layoutCircuit, buildWires,
} from '../simulator/circuitLayout.js';
import { generateArduinoSketch } from '../blocks/arduinoBlocks.js';

function pinGlow(pins, key) {
  const slot = pins?.[key];
  if (!slot) return 0;
  if (slot.pwm) return slot.analog / 255;
  return slot.digital ? 1 : 0;
}

/** Lightweight Arduino C++ token highlight for the output panel. */
function highlightCpp(src) {
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const kwRe = /^(void|int|float|double|char|bool|byte|long|short|unsigned|const|static|if|else|for|while|do|switch|case|break|continue|return|true|false|HIGH|LOW|INPUT|OUTPUT|INPUT_PULLUP)$/;
  const fnRe = /^(setup|loop|pinMode|digitalWrite|digitalRead|analogWrite|analogRead|delay|Serial|begin|print|println)$/;

  return src.split('\n').map((line) => {
    const commentAt = line.indexOf('//');
    const codePart = commentAt >= 0 ? line.slice(0, commentAt) : line;
    const commentPart = commentAt >= 0 ? line.slice(commentAt) : '';

    let out = '';
    const re = /("(?:\\.|[^"\\])*")|([A-Za-z_]\w*)|([^A-Za-z_"]+)/g;
    let m;
    while ((m = re.exec(codePart))) {
      if (m[1]) out += `<span class="cpp-str">${esc(m[1])}</span>`;
      else if (m[2]) {
        const t = m[2];
        if (kwRe.test(t)) out += `<span class="cpp-kw">${esc(t)}</span>`;
        else if (fnRe.test(t)) out += `<span class="cpp-fn">${esc(t)}</span>`;
        else out += esc(t);
      } else out += esc(m[3]);
    }
    if (commentPart) out += `<span class="cpp-cmt">${esc(commentPart)}</span>`;
    return out || ' ';
  }).join('\n');
}

function SketchPanel({ sketch }) {
  const [copied, setCopied] = useState(false);
  const text = sketch?.trim()
    || 'void setup() {\n  // add setup blocks\n}\n\nvoid loop() {\n  // add loop blocks\n}';
  const lines = text.split('\n');
  const html = highlightCpp(text);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      /* ignore */
    }
  };

  return (
    <section className="cpp-output" aria-label="C++ output">
      <div className="cpp-output-bar">
        <h3 className="cpp-output-title">C++ OUTPUT</h3>
        <div className="cpp-output-actions">
          <span className="cpp-live-badge" title="Updates as you change blocks">live update</span>
          <button type="button" className="cpp-copy-btn" onClick={copy}>
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>
      </div>
      <div className="cpp-output-box">
        <div className="cpp-output-gutter" aria-hidden="true">
          {lines.map((_, i) => (
            <span key={i}>{i + 1}</span>
          ))}
        </div>
        <pre
          className="cpp-output-code"
          dangerouslySetInnerHTML={{ __html: html }}
        />
      </div>
    </section>
  );
}

const CKT_VB_W = 900;
const CKT_VB_H = 560;
const CKT_ZOOM_MIN = 0.6;
const CKT_ZOOM_MAX = 2.5;
const CKT_ZOOM_STEP = 0.15;

function CircuitCanvas({ wires, placed, state, handlers, running }) {
  const [zoom, setZoom] = useState(1);
  const wrapRef = useRef(null);

  const clampZoom = (z) => Math.min(CKT_ZOOM_MAX, Math.max(CKT_ZOOM_MIN, Math.round(z * 100) / 100));

  const zoomBy = (delta) => setZoom((z) => clampZoom(z + delta));
  const zoomReset = () => setZoom(1);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return undefined;
    const onWheel = (e) => {
      e.preventDefault();
      const dir = e.deltaY > 0 ? -CKT_ZOOM_STEP : CKT_ZOOM_STEP;
      setZoom((z) => clampZoom(z + dir));
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  const vw = CKT_VB_W / zoom;
  const vh = CKT_VB_H / zoom;
  const vx = (CKT_VB_W - vw) / 2;
  const vy = (CKT_VB_H - vh) / 2;

  return (
    <div className="ckt-canvas-wrap" ref={wrapRef}>
      <div className="ckt-zoom-bar" role="toolbar" aria-label="Circuit zoom">
        <button type="button" className="ckt-zoom-btn" onClick={() => zoomBy(-CKT_ZOOM_STEP)} aria-label="Zoom out" title="Zoom out">−</button>
        <button type="button" className="ckt-zoom-pct" onClick={zoomReset} title="Reset zoom">
          {Math.round(zoom * 100)}%
        </button>
        <button type="button" className="ckt-zoom-btn" onClick={() => zoomBy(CKT_ZOOM_STEP)} aria-label="Zoom in" title="Zoom in">+</button>
      </div>
      <svg
        viewBox={`${vx} ${vy} ${vw} ${vh}`}
        className="ckt-canvas"
        role="img"
        aria-label="Arduino live circuit"
      >
        <defs>
          <pattern id="ckt-grid" width="20" height="20" patternUnits="userSpaceOnUse">
            <circle cx="1" cy="1" r="1" fill="#3a3a45" />
          </pattern>
        </defs>
        <rect width={CKT_VB_W} height={CKT_VB_H} fill="#2b2b33" />
        <rect width={CKT_VB_W} height={CKT_VB_H} fill="url(#ckt-grid)" />

        {wires.map((w) => (
          <path key={w.id} d={w.d} className="ckt-wire" stroke={w.colour} fill="none" />
        ))}

        <UnoBoard pins={state.pins} running={running} />
        <BoardPinMarkers pins={state.pins} />

        {placed.map((comp) => renderPart(comp, state, handlers))}

        {placed.length === 0 && (
          <text x={450} y={530} textAnchor="middle" className="ckt-empty">
            Add Sensors / Output blocks — parts and wires appear automatically
          </text>
        )}
      </svg>
    </div>
  );
}

function LedPart({ comp, on, glow }) {
  const lit = on || glow > 0.05;
  return (
    <g transform={`translate(${comp.x},${comp.y})`}>
      <rect width={comp.w} height={comp.h} rx={8} className="ckt-part" />
      <text x={comp.w / 2} y={14} textAnchor="middle" className="ckt-part-label">{comp.label}</text>
      <circle cx={comp.w / 2} cy={34} r={12} className={'ckt-led-body' + (lit ? ' is-on' : '')}
        style={lit ? { opacity: 0.45 + glow * 0.55 } : undefined} />
      <rect x={comp.w / 2 - 3} y={44} width={6} height={8} className="ckt-led-leg" />
      {comp.pads.map((p) => (
        <circle key={p.name} cx={p.lx} cy={p.ly} r={2.4} className="ckt-pad" />
      ))}
    </g>
  );
}

function BuzzerPart({ comp, buzzing }) {
  return (
    <g transform={`translate(${comp.x},${comp.y})`}>
      <rect width={comp.w} height={comp.h} rx={8} className="ckt-part" />
      <text x={comp.w / 2} y={14} textAnchor="middle" className="ckt-part-label">{comp.label}</text>
      <circle cx={comp.w / 2} cy={36} r={16} className={'ckt-buzzer' + (buzzing ? ' is-on' : '')} />
      <circle cx={comp.w / 2} cy={36} r={6} className="ckt-buzzer-hole" />
      {buzzing && <text x={comp.w / 2} y={58} textAnchor="middle" className="ckt-part-sub">♪</text>}
      {comp.pads.map((p) => (
        <circle key={p.name} cx={p.lx} cy={p.ly} r={2.4} className="ckt-pad" />
      ))}
    </g>
  );
}

function ServoPart({ comp, angle }) {
  const a = Number.isFinite(angle) ? angle : 90;
  return (
    <g transform={`translate(${comp.x},${comp.y})`}>
      <rect width={comp.w} height={comp.h} rx={8} className="ckt-part" />
      <text x={comp.w / 2} y={14} textAnchor="middle" className="ckt-part-label">{comp.label}</text>
      <rect x={22} y={22} width={56} height={40} rx={6} className="ckt-servo-body" />
      <g transform={`translate(50,42) rotate(${a - 90})`}>
        <rect x={-4} y={-6} width={36} height={12} rx={3} className="ckt-servo-horn" />
        <circle r={5} className="ckt-servo-hub" />
      </g>
      <text x={comp.w / 2} y={72} textAnchor="middle" className="ckt-part-sub">{Math.round(a)}°</text>
      {comp.pads.map((p) => (
        <circle key={p.name} cx={p.lx} cy={p.ly} r={2.4} className="ckt-pad" />
      ))}
    </g>
  );
}

function LcdPart({ comp, text }) {
  const line1 = String(text || '').slice(0, 16).padEnd(16, ' ');
  const line2 = String(text || '').length > 16
    ? String(text).slice(16, 32).padEnd(16, ' ')
    : ''.padEnd(16, ' ');
  return (
    <g transform={`translate(${comp.x},${comp.y})`}>
      <rect width={comp.w} height={comp.h} rx={6} className="ckt-lcd-frame" />
      <rect x={10} y={10} width={148} height={48} rx={3} className="ckt-lcd-glass" />
      <text x={18} y={30} className="ckt-lcd-text">{line1}</text>
      <text x={18} y={48} className="ckt-lcd-text">{line2}</text>
      <text x={comp.w / 2} y={72} textAnchor="middle" className="ckt-part-sub">{comp.label}</text>
      {comp.pads.map((p) => (
        <circle key={p.name} cx={p.lx} cy={p.ly} r={2.2} className="ckt-pad" />
      ))}
    </g>
  );
}

function OledPart({ comp, text }) {
  return (
    <g transform={`translate(${comp.x},${comp.y})`}>
      <rect width={comp.w} height={comp.h} rx={6} className="ckt-part" />
      <rect x={10} y={18} width={100} height={40} rx={3} className="ckt-oled-glass" />
      <text x={60} y={42} textAnchor="middle" className="ckt-oled-text">{text || 'OLED'}</text>
      <text x={comp.w / 2} y={14} textAnchor="middle" className="ckt-part-label">{comp.label}</text>
      {comp.pads.map((p) => (
        <circle key={p.name} cx={p.lx} cy={p.ly} r={2.2} className="ckt-pad" />
      ))}
    </g>
  );
}

function SensorPart({ comp, kind, valueLabel, onToggle, onSlide }) {
  const isAnalog = ['ldr', 'sound', 'soil', 'mq2', 'flame', 'rain'].includes(kind);
  return (
    <g transform={`translate(${comp.x},${comp.y})`}>
      <rect width={comp.w} height={comp.h} rx={8} className="ckt-part ckt-sensor"
        onClick={isAnalog ? undefined : onToggle}
        style={{ cursor: onToggle || onSlide ? 'pointer' : 'default' }}
      />
      <text x={comp.w / 2} y={14} textAnchor="middle" className="ckt-part-label">{comp.label}</text>
      <rect x={14} y={22} width={comp.w - 28} height={22} rx={4} className="ckt-sensor-face" />
      <text x={comp.w / 2} y={37} textAnchor="middle" className="ckt-part-sub">
        {valueLabel}
      </text>
      {!isAnalog && (
        <text x={comp.w / 2} y={52} textAnchor="middle" className="ckt-hint">click to toggle</text>
      )}
      {isAnalog && (
        <foreignObject x={10} y={44} width={comp.w - 20} height={18}>
          <input
            type="range"
            min="0"
            max="1023"
            defaultValue="512"
            className="ckt-slider"
            onChange={(e) => onSlide?.(Number(e.target.value))}
          />
        </foreignObject>
      )}
      {comp.pads.map((p) => (
        <circle key={p.name} cx={p.lx} cy={p.ly} r={2.2} className="ckt-pad" />
      ))}
    </g>
  );
}

function UltrasonicPart({ comp, onSlide }) {
  return (
    <g transform={`translate(${comp.x},${comp.y})`}>
      <rect width={comp.w} height={comp.h} rx={8} className="ckt-part" />
      <text x={comp.w / 2} y={14} textAnchor="middle" className="ckt-part-label">{comp.label}</text>
      <circle cx={36} cy={38} r={14} className="ckt-ultra-eye" />
      <circle cx={74} cy={38} r={14} className="ckt-ultra-eye" />
      <foreignObject x={10} y={54} width={comp.w - 20} height={16}>
        <input
          type="range"
          min="2"
          max="200"
          defaultValue="30"
          className="ckt-slider"
          title="Simulated distance (cm)"
          onChange={(e) => onSlide?.(Number(e.target.value))}
        />
      </foreignObject>
      {comp.pads.map((p) => (
        <circle key={p.name} cx={p.lx} cy={p.ly} r={2.2} className="ckt-pad" />
      ))}
    </g>
  );
}

function MotorPart({ comp, motor }) {
  const spinning = motor && motor.dir !== 'stop' && motor.speed > 0;
  return (
    <g transform={`translate(${comp.x},${comp.y})`}>
      <rect width={comp.w} height={comp.h} rx={8} className="ckt-part" />
      <text x={comp.w / 2} y={14} textAnchor="middle" className="ckt-part-label">{comp.label}</text>
      <circle cx={comp.w / 2} cy={40} r={18} className={'ckt-motor' + (spinning ? ' is-spin' : '')} />
      <text x={comp.w / 2} y={64} textAnchor="middle" className="ckt-part-sub">
        {spinning ? `${motor.dir} @ ${motor.speed}` : 'stopped'}
      </text>
      {comp.pads.map((p) => (
        <circle key={p.name} cx={p.lx} cy={p.ly} r={2.2} className="ckt-pad" />
      ))}
    </g>
  );
}

function MatrixPart({ comp, matrix }) {
  const cells = matrix || [];
  return (
    <g transform={`translate(${comp.x},${comp.y})`}>
      <rect width={comp.w} height={comp.h} rx={8} className="ckt-part" />
      <text x={comp.w / 2} y={12} textAnchor="middle" className="ckt-part-label">{comp.label}</text>
      {cells.slice(0, 6).map((row, r) =>
        row.slice(0, 8).map((cell, c) => (
          <rect
            key={`${r}-${c}`}
            x={18 + c * 8}
            y={20 + r * 8}
            width={6}
            height={6}
            rx={1}
            fill={cell.on ? `rgb(${cell.r},${cell.g},${cell.b})` : '#1f2937'}
          />
        )),
      )}
      {comp.pads.map((p) => (
        <circle key={p.name} cx={p.lx} cy={p.ly} r={2.2} className="ckt-pad" />
      ))}
    </g>
  );
}

function SevenSegPart({ comp, text }) {
  return (
    <g transform={`translate(${comp.x},${comp.y})`}>
      <rect width={comp.w} height={comp.h} rx={8} className="ckt-part" />
      <text x={comp.w / 2} y={14} textAnchor="middle" className="ckt-part-label">{comp.label}</text>
      <rect x={16} y={22} width={64} height={32} rx={4} className="ckt-7seg" />
      <text x={48} y={44} textAnchor="middle" className="ckt-7seg-text">
        {String(text || '8').slice(0, 4)}
      </text>
      {comp.pads.map((p) => (
        <circle key={p.name} cx={p.lx} cy={p.ly} r={2.2} className="ckt-pad" />
      ))}
    </g>
  );
}

function UnoBoard({ pins, running }) {
  const builtin = pinGlow(pins, '13');
  return (
    <g>
      <image
        href={BOARD_IMG}
        x={BOARD.x}
        y={BOARD.y}
        width={BOARD.w}
        height={BOARD.h}
        preserveAspectRatio="xMidYMid meet"
      />
      {builtin > 0.02 && (
        <circle
          cx={BOARD.x + BOARD.w * 0.34}
          cy={BOARD.y + BOARD.h * 0.22}
          r={10}
          className="ckt-board-glow"
          style={{ opacity: 0.25 + builtin * 0.65 }}
        />
      )}
      {running && (
        <circle
          cx={BOARD.x + BOARD.w * 0.18}
          cy={BOARD.y + BOARD.h * 0.38}
          r={5}
          className="ckt-uno-led-tx is-blink"
        />
      )}
    </g>
  );
}

function BoardPinMarkers({ pins }) {
  return BOARD_PINS.map((p, idx) => {
    const glow = pinGlow(pins, p.key);
    const lit = glow > 0.02;
    return (
      <g key={`${p.label}-${p.x}-${idx}`} className={'ckt-board-pin' + (lit ? ' is-lit' : '')}>
        {lit && (
          <circle cx={p.x} cy={p.y} r={7} className="ckt-board-glow"
            style={{ opacity: 0.2 + glow * 0.7 }} />
        )}
        <circle cx={p.x} cy={p.y} r={2.8} className={'ckt-board-hole' + (lit ? ' is-lit' : '')} />
      </g>
    );
  });
}

function renderPart(comp, state, handlers) {
  const pins = state.pins || {};
  const sig = comp.pins.SIG;
  const glow = sig ? pinGlow(pins, sig) : 0;
  const ledOn = sig ? state.leds?.[sig]?.on : false;

  switch (comp.kind) {
    case 'led':
      return <LedPart key={comp.id} comp={comp} on={ledOn} glow={glow} />;
    case 'buzzer':
      return (
        <BuzzerPart
          key={comp.id}
          comp={comp}
          buzzing={!!state.buzzer && (!state.tone || state.tone.pin === sig)}
        />
      );
    case 'servo': {
      const port = comp.meta?.port || `S${sig}`;
      return <ServoPart key={comp.id} comp={comp} angle={state.servos?.[port] ?? 90} />;
    }
    case 'lcd':
      return <LcdPart key={comp.id} comp={comp} text={state.displayText} />;
    case 'oled':
      return <OledPart key={comp.id} comp={comp} text={state.displayText} />;
    case 'ultrasonic':
      return (
        <UltrasonicPart
          key={comp.id}
          comp={comp}
          onSlide={handlers.onUltrasonic}
        />
      );
    case 'motor': {
      const port = comp.meta?.port || 'M1';
      return <MotorPart key={comp.id} comp={comp} motor={state.motors?.[port]} />;
    }
    case 'matrix':
      return <MatrixPart key={comp.id} comp={comp} matrix={state.matrix} />;
    case 'sevenseg':
      return <SevenSegPart key={comp.id} comp={comp} text={state.displayText} />;
    default: {
      const pin = sig;
      const slot = pin ? pins[pin] : null;
      const label = slot
        ? (['ldr', 'sound', 'soil', 'mq2', 'flame', 'rain'].includes(comp.kind)
          ? String(Math.round((slot.analog || 0) * 4))
          : (slot.digital ? 'HIGH' : 'LOW'))
        : '—';
      return (
        <SensorPart
          key={comp.id}
          comp={comp}
          kind={comp.kind}
          valueLabel={label}
          onToggle={pin ? () => {
            const cur = pins[pin]?.digital ? 1 : 0;
            simSetPinInput(pin, { digital: cur ? 0 : 1 });
          } : undefined}
          onSlide={pin ? (v) => simSetPinInput(pin, { analog: v }) : undefined}
        />
      );
    }
  }
}

export default function ArduinoUnoStage({
  running,
  workspaceRef,
  blockCount = 0,
  fullscreen = false,
  onRun,
  onStop,
  onExitFullscreen,
}) {
  const [state, setState] = useState(() => getSimState());
  const [components, setComponents] = useState([]);
  const [sketch, setSketch] = useState('');

  useEffect(() => onSim('state', setState), []);

  useEffect(() => {
    const ws = workspaceRef?.current;
    if (!ws) {
      setComponents([]);
      setSketch('');
      return undefined;
    }
    const refresh = () => {
      try {
        setComponents(inferCircuit(ws).components);
        setSketch(generateArduinoSketch(ws) || '');
      } catch {
        setComponents([]);
      }
    };
    refresh();
    ws.addChangeListener(refresh);
    return () => ws.removeChangeListener(refresh);
  }, [workspaceRef, blockCount]);

  const placed = useMemo(() => layoutCircuit(components), [components]);
  const wires = useMemo(() => buildWires(placed), [placed]);

  const handlers = useMemo(() => ({
    onUltrasonic: (cm) => {
      simSetUltrasonicCm(cm);
    },
  }), []);

  /* Fullscreen: circuit → Exit / Run+Stop (no C++). Fits one viewport. */
  if (fullscreen) {
    return (
      <div className="uno-stage ckt-stage is-fs">
        <CircuitCanvas
          wires={wires}
          placed={placed}
          state={state}
          handlers={handlers}
          running={running}
        />
        <div className="hw-fs-bar">
          <button
            type="button"
            className="hdr-btn grey"
            onClick={onExitFullscreen}
            aria-label="Exit fullscreen"
          >
            ✕ Exit
          </button>
          <div className="hw-fs-bar-right">
            <button type="button" className="hdr-btn run" onClick={onRun} aria-label="Run program">▶ Run</button>
            <button type="button" className="hdr-btn stop" onClick={onStop} aria-label="Stop program">■ Stop</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="uno-stage ckt-stage">
      <div className="uno-stage-head">
        <span className="uno-stage-title">Arduino Uno · live circuit</span>
        <span className={'uno-stage-power' + (running ? ' is-live' : '')}>
          {running ? 'Running' : 'Idle'}
        </span>
      </div>

      <CircuitCanvas
        wires={wires}
        placed={placed}
        state={state}
        handlers={handlers}
        running={running}
      />

      <div className="uno-readout ckt-readout">
        <div className="uno-readout-row">
          <span className="uno-readout-key">Parts</span>
          <span className="uno-readout-val">
            {placed.length
              ? placed.map((c) => (
                <span key={c.id} className="uno-pin-chip">{c.kind}</span>
              ))
              : <span className="uno-readout-muted">board only — drop hardware blocks to auto-wire</span>}
          </span>
        </div>
      </div>

      <SketchPanel sketch={sketch} />
    </div>
  );
}
