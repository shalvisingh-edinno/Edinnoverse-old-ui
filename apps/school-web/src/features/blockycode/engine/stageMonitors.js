/* Scratch-style stage monitors — canvas draw + HTML overlay on the stage. */

/** @type {Map<string, {
 *   id: string,
 *   visible: boolean,
 *   label: string,
 *   colour: string,
 *   getValue: () => unknown,
 *   x: number,
 *   y: number,
 * }>} */
const monitors = new Map();

let layoutDirty = true;
let monitorRaf = 0;
let renderHook = null;

export function setMonitorRenderHook(fn) {
  renderHook = typeof fn === 'function' ? fn : null;
}

function requestRedraw() {
  try { renderHook?.(); } catch (_) { /* ignore */ }
  try { syncStageMonitorDom(); } catch (_) { /* ignore */ }
  ensureMonitorLoop();
}

function ensureMonitorLoop() {
  if (monitorRaf) return;
  if (![...monitors.values()].some((m) => m.visible)) return;
  const tick = () => {
    monitorRaf = 0;
    if (![...monitors.values()].some((m) => m.visible)) return;
    try { renderHook?.(); } catch (_) { /* ignore */ }
    try { syncStageMonitorDom(); } catch (_) { /* ignore */ }
    monitorRaf = requestAnimationFrame(tick);
  };
  monitorRaf = requestAnimationFrame(tick);
}

const VALUE_MONITOR_H = 22;
const MONITOR_GAP = 6;
const LIST_W = 140;
const LIST_HEADER_H = 22;
const LIST_ROW_H = 18;
const LIST_ROWS = 6;
const LIST_FOOTER_H = 20;
const LIST_H = LIST_HEADER_H + LIST_ROWS * LIST_ROW_H + LIST_FOOTER_H;

function monitorHeight(m) {
  return m.kind === 'list' ? LIST_H : VALUE_MONITOR_H;
}

function listItems(m) {
  try {
    const items = m.getItems?.();
    return Array.isArray(items) ? items : [];
  } catch (_) {
    return [];
  }
}

function nextSlot() {
  const used = [...monitors.values()].filter((m) => m.visible);
  const y = used.reduce((top, m) => top + monitorHeight(m) + MONITOR_GAP, 8);
  return { x: 8, y };
}

/**
 * @param {string} id
 * @param {{ visible?: boolean, kind?: 'value' | 'list', label: string, colour: string,
 *   getValue?: () => unknown, getItems?: () => unknown[] }} spec
 */
export function setStageMonitor(id, spec) {
  if (!id || !spec) return;
  const prev = monitors.get(id);
  const visible = spec.visible !== false;
  if (!visible) {
    if (prev) {
      prev.visible = false;
      layoutDirty = true;
      requestRedraw();
    }
    return;
  }
  const slot = prev && prev.visible ? { x: prev.x, y: prev.y } : nextSlot();
  monitors.set(id, {
    id,
    visible: true,
    kind: spec.kind === 'list' ? 'list' : 'value',
    label: spec.label || id,
    colour: spec.colour || '#4C97FF',
    getValue: typeof spec.getValue === 'function' ? spec.getValue : () => 0,
    getItems: typeof spec.getItems === 'function' ? spec.getItems : () => [],
    x: slot.x,
    y: slot.y,
  });
  layoutDirty = true;
  requestRedraw();
}

export function hideStageMonitor(id) {
  const m = monitors.get(id);
  if (!m) return;
  m.visible = false;
  layoutDirty = true;
  requestRedraw();
}

export function isStageMonitorVisible(id) {
  return !!monitors.get(id)?.visible;
}

export function getVisibleStageMonitors() {
  if (layoutDirty) relayout();
  return [...monitors.values()].filter((m) => m.visible);
}

export function clearAllStageMonitors() {
  monitors.clear();
  layoutDirty = true;
  if (monitorRaf) {
    cancelAnimationFrame(monitorRaf);
    monitorRaf = 0;
  }
  requestRedraw();
}

function relayout() {
  let y = 8;
  [...monitors.values()].filter((m) => m.visible).forEach((m) => {
    m.x = 8;
    m.y = y;
    y += monitorHeight(m) + MONITOR_GAP;
  });
  layoutDirty = false;
}

function formatValue(v) {
  if (v == null || v === '') return '';
  if (typeof v === 'number') {
    if (!Number.isFinite(v)) return String(v);
    const r = Math.round(v * 100) / 100;
    return String(r);
  }
  if (typeof v === 'boolean') return v ? 'true' : 'false';
  return String(v);
}

function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

/** Canvas fallback (also used while screenshots / export). */
export function drawStageMonitors(ctx) {
  if (!ctx) return;
  const list = getVisibleStageMonitors();
  if (!list.length) return;

  ctx.save();
  ctx.textBaseline = 'middle';
  list.forEach((m) => {
    if (m.kind === 'list') {
      drawListMonitor(ctx, m);
      return;
    }
    let value = '';
    try { value = formatValue(m.getValue()); } catch (_) { value = ''; }

    ctx.font = '12px Nunito, system-ui, sans-serif';
    const labelW = ctx.measureText(m.label).width;
    ctx.font = 'bold 12px Nunito, system-ui, sans-serif';
    const valueW = Math.max(24, ctx.measureText(value || ' ').width + 14);
    const padL = 8;
    const padR = 4;
    const gap = 6;
    const h = 22;
    const w = Math.min(384, padL + labelW + gap + valueW + padR);
    const x = m.x;
    const y = m.y;

    roundRect(ctx, x, y, w, h, 11);
    ctx.fillStyle = 'rgba(255,255,255,.92)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,.12)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = '#575e75';
    ctx.font = '12px Nunito, system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(m.label, x + padL, y + h / 2 + 0.5);

    const vx = x + w - padR - valueW;
    roundRect(ctx, vx, y + 2, valueW, h - 4, 9);
    ctx.fillStyle = m.colour;
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 12px Nunito, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(value, vx + valueW / 2, y + h / 2 + 0.5);
  });
  ctx.restore();
}

/** Scratch list monitor: title, numbered items (latest rows when it overflows), length. */
function drawListMonitor(ctx, m) {
  const items = listItems(m);
  const { x, y } = m;
  roundRect(ctx, x, y, LIST_W, LIST_H, 6);
  ctx.fillStyle = 'rgba(230,240,255,.96)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,.18)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = '#575e75';
  ctx.font = 'bold 12px Nunito, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(m.label, x + LIST_W / 2, y + LIST_HEADER_H / 2 + 0.5, LIST_W - 12);

  const first = Math.max(0, items.length - LIST_ROWS);
  ctx.font = '11px Nunito, system-ui, sans-serif';
  if (!items.length) {
    ctx.fillStyle = '#8a8fa3';
    ctx.fillText('(empty)', x + LIST_W / 2, y + LIST_HEADER_H + LIST_ROW_H / 2);
  }
  items.slice(first).forEach((item, i) => {
    const rowY = y + LIST_HEADER_H + i * LIST_ROW_H;
    ctx.fillStyle = '#575e75';
    ctx.textAlign = 'left';
    ctx.fillText(String(first + i + 1), x + 6, rowY + LIST_ROW_H / 2);
    roundRect(ctx, x + 24, rowY + 2, LIST_W - 30, LIST_ROW_H - 4, 4);
    ctx.fillStyle = m.colour;
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.fillText(formatValue(item), x + 28, rowY + LIST_ROW_H / 2, LIST_W - 38);
  });

  ctx.fillStyle = '#575e75';
  ctx.textAlign = 'center';
  ctx.fillText(`length ${items.length}`, x + LIST_W / 2, y + LIST_H - LIST_FOOTER_H / 2);
}

function syncListMonitorEl(el, m) {
  const items = listItems(m);
  const first = Math.max(0, items.length - LIST_ROWS);
  const title = el.querySelector('.stage-monitor-list-title');
  const body = el.querySelector('.stage-monitor-list-items');
  const footer = el.querySelector('.stage-monitor-list-length');
  if (title) title.textContent = m.label;
  if (footer) footer.textContent = `length ${items.length}`;
  if (!body) return;
  const rows = items.slice(first).map((item) => formatValue(item));
  const signature = JSON.stringify([first, rows]);
  if (body.dataset.signature === signature) return;
  body.dataset.signature = signature;

  if (!rows.length) {
    const empty = document.createElement('div');
    empty.className = 'stage-monitor-list-empty';
    empty.textContent = '(empty)';
    body.replaceChildren(empty);
    return;
  }
  body.replaceChildren(...rows.map((text, i) => {
    const row = document.createElement('div');
    row.className = 'stage-monitor-list-row';
    const index = document.createElement('span');
    index.className = 'stage-monitor-list-index';
    index.textContent = String(first + i + 1);
    const value = document.createElement('span');
    value.className = 'stage-monitor-list-value';
    value.textContent = text;
    row.append(index, value);
    return row;
  }));
}

/**
 * HTML overlay on the stage — guaranteed visible above the canvas.
 * Matches Scratch: pale chip + coloured value bubble.
 */
export function syncStageMonitorDom() {
  const canvas = document.getElementById('stage');
  const host = canvas?.parentElement;
  if (!host) return;

  if (getComputedStyle(host).position === 'static') {
    host.style.position = 'relative';
  }

  let layer = host.querySelector('.stage-monitor-layer');
  if (!layer) {
    layer = document.createElement('div');
    layer.className = 'stage-monitor-layer';
    layer.setAttribute('aria-hidden', 'true');
    host.appendChild(layer);
  }

  const list = getVisibleStageMonitors();
  if (!list.length) {
    layer.innerHTML = '';
    layer.style.display = 'none';
    return;
  }
  layer.style.display = 'block';

  const existing = new Map(
    [...layer.querySelectorAll('[data-id]')].map((el) => [el.dataset.id, el]),
  );
  const seen = new Set();

  list.forEach((m) => {
    seen.add(m.id);
    let el = existing.get(m.id);
    if (el && el.dataset.kind !== m.kind) {
      el.remove();
      el = null;
    }
    if (!el) {
      el = document.createElement('div');
      el.dataset.id = m.id;
      el.dataset.kind = m.kind;
      if (m.kind === 'list') {
        el.className = 'stage-monitor-list';
        el.innerHTML = '<div class="stage-monitor-list-title"></div>'
          + '<div class="stage-monitor-list-items"></div>'
          + '<div class="stage-monitor-list-length"></div>';
      } else {
        el.className = 'stage-monitor';
        el.innerHTML = '<span class="stage-monitor-label"></span><span class="stage-monitor-value"></span>';
      }
      layer.appendChild(el);
    }
    el.style.left = `${m.x}px`;
    el.style.top = `${m.y}px`;
    el.style.setProperty('--mon-colour', m.colour);
    if (m.kind === 'list') {
      syncListMonitorEl(el, m);
      return;
    }
    const labelEl = el.querySelector('.stage-monitor-label');
    const valueEl = el.querySelector('.stage-monitor-value');
    if (labelEl) labelEl.textContent = m.label;
    let value = '';
    try { value = formatValue(m.getValue()); } catch (_) { value = ''; }
    if (valueEl) valueEl.textContent = value;
  });

  existing.forEach((el, id) => {
    if (!seen.has(id)) el.remove();
  });
}
