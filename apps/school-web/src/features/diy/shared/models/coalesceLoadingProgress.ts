'use client';

import { DefaultLoadingManager } from 'three';

type Handler = ((...args: unknown[]) => void) | undefined;
type Event = { name: CallbackName; args: unknown[] };

const CALLBACKS = ['onStart', 'onProgress', 'onLoad', 'onError'] as const;
type CallbackName = (typeof CALLBACKS)[number];

let installed = false;

/**
 * Deliver DefaultLoadingManager callbacks once per task, in order.
 *
 * drei's `useProgress` store sets React state from every one of these. When a
 * model's many sub-resources finish in one synchronous burst (cache hits,
 * textures), three calls `onProgress` once per item inside that same task —
 * sometimes mid-render — and React aborts with "Maximum update depth exceeded"
 * (seen in smart drip, and intrusion with its GLB characters). Each event
 * schedules a synchronous re-render, and texture loads keep finishing between
 * those commits; React only resets its nesting count between tasks, so a
 * microtask flush is not enough. Queuing the events and replaying them in a
 * later task (setTimeout 0) breaks the chain and keeps their order, so the
 * store ends in exactly the state it would have: runs of `onProgress` collapse
 * to their last call, which is the only one that can have loaded === total
 * (three fires `onLoad` straight after that).
 *
 * Handlers assigned later (drei creates its store lazily) are wrapped too.
 */
export function coalesceLoadingProgress() {
  if (installed || typeof window === 'undefined') return;
  installed = true;

  const manager = DefaultLoadingManager as unknown as Record<CallbackName, Handler>;
  const handlers: Partial<Record<CallbackName, Handler>> = {};
  let queue: Event[] = [];
  let scheduled = false;

  const flush = () => {
    scheduled = false;
    const events = queue;
    queue = [];
    events.forEach((event, i) => {
      const next = events[i + 1];
      if (event.name === 'onProgress' && next?.name === 'onProgress') return;
      handlers[event.name]?.(...event.args);
    });
  };

  for (const name of CALLBACKS) {
    handlers[name] = manager[name];
    const deferred = (...args: unknown[]) => {
      queue.push({ name, args });
      if (!scheduled) {
        scheduled = true;
        window.setTimeout(flush, 0);
      }
    };
    Object.defineProperty(manager, name, {
      configurable: true,
      enumerable: true,
      get: () => deferred,
      set: (fn: Handler) => {
        handlers[name] = fn;
      },
    });
  }
}
