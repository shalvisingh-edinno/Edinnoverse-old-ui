/**
 * In-session Arduino sketch from Block Programming.
 * Push to Hardware reads the latest generated C++ for the open DIY lab.
 */

type SketchState = {
  sketch: string;
  projectKey: string | null;
};

let state: SketchState = { sketch: '', projectKey: null };
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((fn) => {
    try {
      fn();
    } catch {
      /* ignore */
    }
  });
}

export function setDiyArduinoSketch(sketch: string, projectKey?: string | null) {
  state = {
    sketch: String(sketch || ''),
    projectKey: projectKey ?? state.projectKey,
  };
  emit();
}

export function clearDiyArduinoSketch() {
  state = { sketch: '', projectKey: null };
  emit();
}

export function getDiyArduinoSketch(): SketchState {
  return { ...state };
}

export function subscribeDiyArduinoSketch(fn: () => void): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function sketchLooksValid(sketch: string): boolean {
  return Boolean(sketch && sketch.includes('void setup'));
}
