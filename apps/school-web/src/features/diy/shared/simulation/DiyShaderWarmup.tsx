'use client';

import { useCallback, useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Object3D } from 'three';
import type * as THREE from 'three';
import { conditionSceneMaterials } from './conditionSceneMaterials';
import { isDiyPerfProbeEnabled } from './DiyPerfProbe';
import { beginDiyShaderCompile, isDiyLoadingCoverVisible } from './shaderWarmupStore';

type CompilableRenderer = {
  compileAsync?: (scene: unknown, camera: unknown) => Promise<unknown>;
  /** three r169 returns the Set of materials it prepared. */
  compile: (scene: unknown, camera: unknown, targetScene?: unknown) => Set<THREE.Material> | void;
  initTexture: (texture: THREE.Texture) => void;
};

const SCAN_INTERVAL_S = 0.75;
/** Uploads are the expensive half; a couple per frame keeps every frame short. */
const TEXTURE_UPLOADS_PER_FRAME = 2;
/** Behind the cover nothing is interactive, so upload faster. */
const TEXTURE_UPLOADS_PER_FRAME_COVERED = 6;
/**
 * Never hold the canvas longer than this in total. Each warm pass supersedes
 * the last, so a scene whose object count keeps changing behind the cover
 * would otherwise renew the hold forever. Drivers without real parallel
 * compile still finish; this only bounds a pathological case.
 */
const MAX_COMPILE_HOLD_MS = 6000;

function collectTextures(scene: THREE.Scene, seen: WeakSet<THREE.Texture>, out: THREE.Texture[]) {
  const take = (value: unknown) => {
    const tex = value as THREE.Texture | null;
    if (!tex || !(tex as { isTexture?: boolean }).isTexture) return;
    if (seen.has(tex)) return;
    seen.add(tex);
    out.push(tex);
  };

  scene.traverse((object) => {
    const mesh = object as THREE.Mesh;
    if (!mesh.material) return;
    const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const material of materials) {
      for (const value of Object.values(material as unknown as Record<string, unknown>)) take(value);
    }
  });

  take(scene.background);
  take(scene.environment);
}

/** Warm soon after new objects are gated — they stay hidden until it lands. */
const GATED_WARM_INTERVAL_S = 0.1;
/** Never keep an object hidden longer than this waiting for its shaders. */
const MAX_GATE_MS = 5000;
/** Gated objects shown per frame once linked — spreads their GPU uploads. */
const OPEN_PER_FRAME = 24;

type RendererProperties = {
  get: (material: THREE.Material) => { currentProgram?: { isReady?: () => boolean } } | undefined;
};

type GatedObject = { release: () => void; isLight: boolean; object: THREE.Object3D };

/** Objects whose `visible` is currently intercepted by a gate. */
const gatedObjects = new WeakSet<THREE.Object3D>();

/**
 * While true, gates read as their owner's intended value. Set only around the
 * synchronous compile() calls, so shaders are built for the scene as it will
 * look once the gates open — including gated lights — without any frame ever
 * rendering that state early.
 */
let gatesTransparent = false;

function isLight(object: THREE.Object3D): boolean {
  return Boolean((object as { isLight?: boolean }).isLight);
}

type LinkableProgram = { isReady?: () => boolean };

/**
 * compile(), then resolve once the programs it produced have linked.
 *
 * Not compileAsync: that polls each material's *current* program, and while a
 * light is gated the render loop keeps switching existing materials back to
 * their program for the present light count — so it would report ready while
 * the programs for the new count are still linking, and the gate would open
 * onto a synchronous wait. Capturing the programs right after compile() and
 * polling those avoids that.
 */
function compileAndWait(
  renderer: CompilableRenderer,
  properties: RendererProperties,
  roots: readonly THREE.Object3D[],
  camera: THREE.Camera,
  scene: THREE.Scene,
): Promise<void> {
  const programs = new Set<LinkableProgram>();
  for (const root of roots) {
    // A subtree compiles with the whole scene's lights (targetScene).
    const materials = renderer.compile(root, camera, root === scene ? null : scene);
    if (!materials) continue;
    materials.forEach((material) => {
      const program = properties.get(material)?.currentProgram;
      if (program) programs.add(program);
    });
  }
  return new Promise<void>((resolve) => {
    const check = () => {
      programs.forEach((program) => {
        if (typeof program.isReady !== 'function' || program.isReady()) programs.delete(program);
      });
      if (programs.size === 0) resolve();
      else window.setTimeout(check, 16);
    };
    check();
  });
}

function isDrawable(object: THREE.Object3D): boolean {
  const o = object as { isMesh?: boolean; isPoints?: boolean; isLine?: boolean; isSprite?: boolean };
  return Boolean(o.isMesh || o.isPoints || o.isLine || o.isSprite);
}

/** True when every material on this object already has a linked program. */
function hasLinkedPrograms(object: THREE.Object3D, properties: RendererProperties): boolean {
  const material = (object as THREE.Mesh).material;
  if (!material) return true;
  const materials = Array.isArray(material) ? material : [material];
  for (const m of materials) {
    const program = properties.get(m)?.currentProgram;
    if (!program) return false;
    if (typeof program.isReady === 'function' && !program.isReady()) return false;
  }
  return true;
}

/** The visibility each gated object's owner last asked for. */
const intendedVisibility = new WeakMap<THREE.Object3D, () => boolean>();

/**
 * A clone of a gated object must get the owner's visibility, not the gate's.
 *
 * Object3D.copy reads `source.visible`, which reads false while gated — so a
 * component cloning a model that another component renders directly would get
 * a copy that stays hidden for good. Every Object3D subclass copies through
 * this method, so one guarded patch covers them all.
 */
let object3DPatched = false;

/**
 * Bumped on every Object3D add / remove anywhere (attach, clear and
 * removeFromParent go through these). Lets the frame loop notice new objects
 * with one integer compare instead of walking the whole scene every frame —
 * which, profiled on a 4×-throttled CPU, was one of the largest costs of
 * every frame while a scene loaded.
 */
let sceneGraphVersion = 0;

function patchObject3D() {
  if (object3DPatched) return;
  object3DPatched = true;
  type Proto = {
    copy: (this: THREE.Object3D, source: THREE.Object3D, recursive?: boolean) => THREE.Object3D;
    add: (this: THREE.Object3D, ...objects: THREE.Object3D[]) => THREE.Object3D;
    remove: (this: THREE.Object3D, ...objects: THREE.Object3D[]) => THREE.Object3D;
  };
  const proto = Object3D.prototype as unknown as Proto;

  const copy = proto.copy;
  proto.copy = function patchedCopy(this: THREE.Object3D, source: THREE.Object3D, recursive?: boolean) {
    const result = copy.call(this, source, recursive);
    const intended = intendedVisibility.get(source);
    if (intended) this.visible = intended();
    return result;
  };

  const add = proto.add;
  proto.add = function patchedAdd(this: THREE.Object3D, ...objects: THREE.Object3D[]) {
    sceneGraphVersion++;
    return add.apply(this, objects);
  };
  const remove = proto.remove;
  proto.remove = function patchedRemove(this: THREE.Object3D, ...objects: THREE.Object3D[]) {
    sceneGraphVersion++;
    return remove.apply(this, objects);
  };
}

/**
 * Hide an object until released, without losing what its owner does meanwhile.
 *
 * Gated on `visible` rather than on the material: WebGLShadowMap skips hidden
 * objects entirely, but still uploads the geometry of a mesh whose material is
 * hidden — which, measured, put a whole second wave's buffer uploads into one
 * shadow pass. `visible` becomes an accessor that reads false and records
 * writes: if the simulation shows or hides the object while it waits (a
 * toggle, R3F applying a changed prop), release applies that value instead of
 * assuming it should come back visible.
 */
function gateObject(object: THREE.Object3D): GatedObject {
  patchObject3D();
  let intended = object.visible;
  Object.defineProperty(object, 'visible', {
    configurable: true,
    enumerable: true,
    get: () => (gatesTransparent ? intended : false),
    set: (value: boolean) => {
      intended = value;
    },
  });
  intendedVisibility.set(object, () => intended);
  gatedObjects.add(object);
  let released = false;
  return {
    isLight: isLight(object),
    object,
    release: () => {
      if (released) return;
      released = true;
      delete (object as { visible?: boolean }).visible;
      object.visible = intended;
      intendedVisibility.delete(object);
      gatedObjects.delete(object);
    },
  };
}

/**
 * Compile shaders and upload textures while the loading cover is still up.
 *
 * Three.js otherwise does both lazily, on the first frame an object is actually
 * drawn — which is why the *first* Night / lights-on / run click freezes the tab
 * and later clicks are fine. Re-runs whenever the scene grows, because Suspense
 * waves keep adding meshes long after the canvas mounts; cached programs and
 * already-uploaded textures make repeat passes cheap.
 *
 * While the loading cover is visible, rendering is paused until the async
 * compile resolves. Drawing an object whose program is still linking makes
 * WebGL block the main thread until it finishes — so rendering behind the cover
 * turned the parallel `compileAsync` back into one long serial freeze, landing
 * right as the cover disappeared. Pausing lets the driver link every program
 * concurrently while the cover keeps animating.
 *
 * After the cover is gone the same rule applies per object: anything that
 * mounts later (second-wave scenery, people, a toggled effect) stays hidden
 * until its programs have linked, then appears. Measured on an Iris Xe
 * (D3D11) laptop, drawing a Class 8 street's second wave straight away spent
 * 18 s inside getProgramInfoLog — one ~170 ms synchronous wait per program —
 * with the page frozen for 24 s in a single task. Gated, the same linking
 * happens in parallel off the main thread.
 */
export function DiyShaderWarmup() {
  // Before any scene change: the frame loop relies on add/remove bumping the
  // graph version. Idempotent.
  patchObject3D();
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);

  /** sceneGraphVersion at the last scan; -1 forces the first frame to scan. */
  const seenGraphVersion = useRef(-1);
  const lastWarmAt = useRef(-Infinity);
  const warmDue = useRef(false);
  const queue = useRef<THREE.Texture[]>([]);
  const seenTextures = useRef(new WeakSet<THREE.Texture>());
  /** Set while this component has hidden the scene for a compile. */
  const holdRelease = useRef<(() => void) | null>(null);
  /** When this canvas first held rendering; bounds the total hold budget. */
  const firstHoldAt = useRef<number | null>(null);
  /** Every drawable this canvas has seen; only unseen ones are gated. */
  const known = useRef(new WeakSet<THREE.Object3D>());
  /** Gated since the last warm pass, waiting to join the next compile. */
  const awaitingCompile = useRef<GatedObject[]>([]);
  /** Every gate still closed, so unmount can reopen them. */
  const openGates = useRef(new Set<GatedObject>());
  /** Linked and waiting to be shown, a few per frame. */
  const readyToOpen = useRef<GatedObject[]>([]);
  /** New hidden drawables to compile with the next pass (not gated). */
  const freshHidden = useRef<THREE.Object3D[]>([]);
  /** A new light arrived hidden; the next pass must be whole-scene. */
  const freshHiddenLight = useRef(false);
  /** Gated and waiting for a compile that covers them. */
  const pending = useRef<GatedObject[]>([]);
  /** Opens everything still pending if linking takes too long. */
  const pendingCap = useRef<number | null>(null);

  /** Move these gates (or all pending) to the per-frame release queue. */
  const openPending = useCallback((which?: readonly GatedObject[]) => {
    const moving = which ? new Set(which) : new Set(pending.current);
    const next = pending.current.filter((g) => moving.has(g));
    pending.current = pending.current.filter((g) => !moving.has(g));
    if (!pending.current.length && pendingCap.current !== null) {
      window.clearTimeout(pendingCap.current);
      pendingCap.current = null;
    }
    // Lights first: the per-frame release shows every queued light at once.
    readyToOpen.current.push(...next.filter((g) => g.isLight), ...next.filter((g) => !g.isLight));
  }, []);
  const openAllPending = useCallback(() => {
    pendingCap.current = null;
    openPending();
  }, [openPending]);

  /** Gate a light, or a drawable with unlinked programs; no-op otherwise. */
  const addGate = useCallback(
    (object: THREE.Object3D) => {
      if (gatedObjects.has(object)) return;
      if (!isLight(object)) {
        if (!isDrawable(object)) return;
        const properties = (gl as unknown as { properties?: RendererProperties }).properties;
        if (!properties || hasLinkedPrograms(object, properties)) return;
      }
      const gated = gateObject(object);
      if (!pending.current.length && pendingCap.current === null) {
        pendingCap.current = window.setTimeout(openAllPending, MAX_GATE_MS);
      }
      pending.current.push(gated);
      awaitingCompile.current.push(gated);
      openGates.current.add(gated);
    },
    [gl, openAllPending],
  );

  const releaseHold = useCallback(() => {
    const release = holdRelease.current;
    holdRelease.current = null;
    release?.();
  }, []);

  // Unmount mid-compile must never leave the scene hidden, objects gated, or
  // the cover stuck.
  useEffect(
    () => () => {
      releaseHold();
      if (pendingCap.current !== null) window.clearTimeout(pendingCap.current);
      openGates.current.forEach((gate) => gate.release());
      openGates.current.clear();
    },
    [releaseHold],
  );

  const warm = useCallback(
    (
      targets: readonly GatedObject[] = [],
      hiddenTargets: readonly THREE.Object3D[] = [],
      wholeScene = false,
    ) => {
      const renderer = gl as unknown as CompilableRenderer;
      const warmStart = performance.now();

      // Before compiling: drop per-frame material features the device can't
      // afford, so the programs we compile are the ones we'll actually render.
      const { glassConverted } = conditionSceneMaterials(scene);
      if (glassConverted > 0 && isDiyPerfProbeEnabled()) {
        // eslint-disable-next-line no-console
        console.info(
          `[diy-perf] converted ${glassConverted} transmissive (glass) material(s) to alpha — ` +
            'skips a full extra scene render every frame.',
        );
      }

      // The scene root itself may be hidden by an earlier hold.
      const sceneWasHeld = holdRelease.current !== null;
      scene.visible = true;

      const properties = (gl as unknown as { properties?: RendererProperties }).properties;

      // Recompiling the whole scene each time a few models arrive re-prepared
      // ~500 materials per pass — measured 1.4–1.7 s of blocked main thread per
      // wave on a cold load. Only a new *light* changes every material's
      // program; new meshes only need their own. So after the cover, a batch
      // without lights compiles just the subtrees it added.
      const objects = [...targets.map((g) => g.object), ...hiddenTargets];
      const targeted =
        !wholeScene &&
        objects.length > 0 &&
        !targets.some((g) => g.isLight) &&
        !sceneWasHeld &&
        !isDiyLoadingCoverVisible();
      const roots: THREE.Object3D[] = targeted
        ? Array.from(new Set(objects.map((o) => o.parent ?? o)))
        : [scene];
      const compileNow = (): Promise<unknown> | null => {
        if (properties) return compileAndWait(renderer, properties, roots, camera, scene);
        if (typeof renderer.compileAsync === 'function') return renderer.compileAsync(scene, camera);
        renderer.compile(scene, camera);
        return null;
      };

      // Two passes. First the scene exactly as it will render next frame, so
      // the reveal never compiles synchronously. Then with everything hidden
      // made visible: compile() only gathers lights and meshes from visible
      // objects, so whatever sits behind a Day/Night toggle would otherwise pay
      // on click. When both states share a light setup the second pass is all
      // cache hits.
      const hidden: THREE.Object3D[] = [];
      // Only the first pass — the state about to render — gates the reveal. The
      // second warms toggle states in the background; waiting on it would hold
      // objects back for variants that may never be drawn.
      let compiling: Promise<unknown> | null = null;
      gatesTransparent = true;
      try {
        compiling = compileNow();
        // Toggle-state warming is a whole-scene concern; targeted passes skip it.
        if (!targeted) scene.traverse((object) => {
          // Gated objects are compiled anyway (compile() gathers materials from
          // hidden objects too); writing `visible` would go through their gate.
          if (object !== scene && !object.visible && !gatedObjects.has(object)) {
            hidden.push(object);
            object.visible = true;
          }
        });
        if (hidden.length) compileNow()?.catch(() => undefined);
      } catch {
        /* context lost — fall back to lazy compile on first draw */
      } finally {
        // Restore before R3F renders this frame, so nothing flashes on screen.
        for (const object of hidden) object.visible = false;
        gatesTransparent = false;
      }

      const now = performance.now();
      const budgetLeft =
        firstHoldAt.current === null
          ? MAX_COMPILE_HOLD_MS
          : MAX_COMPILE_HOLD_MS - (now - firstHoldAt.current);

      if (compiling && budgetLeft > 0 && (sceneWasHeld || isDiyLoadingCoverVisible())) {
        // Hold rendering until the driver finishes linking. A newer warm pass
        // supersedes an older hold, so only the latest compile releases it.
        releaseHold();
        firstHoldAt.current ??= now;
        scene.visible = false;
        const endPending = beginDiyShaderCompile();
        let done = false;
        const finish = (timedOut = false) => {
          if (done) return;
          done = true;
          window.clearTimeout(cap);
          endPending();
          if (holdRelease.current === finish) holdRelease.current = null;
          if (timedOut && properties) {
            // Budget ran out with the driver still linking (a busy GPU, or a
            // scene with many lights). Revealing everything now would block the
            // next frame on the unfinished programs, so hide just those objects
            // and let the per-object gate bring them in as they link.
            scene.traverse((object) => {
              if (object !== scene && object.visible && isDrawable(object)) addGate(object);
            });
            warmDue.current = true;
          }
          scene.visible = true;
        };
        const cap = window.setTimeout(() => finish(true), budgetLeft);
        holdRelease.current = finish;
        compiling.then(
          () => finish(),
          () => finish(),
        );
      } else {
        // Budget spent: drop any hold still open and render normally.
        if (sceneWasHeld) {
          if (budgetLeft > 0) scene.visible = false;
          else releaseHold();
        }
        compiling?.catch(() => undefined);
      }

      collectTextures(scene, seenTextures.current, queue.current);

      const warmMs = performance.now() - warmStart;
      if (warmMs > 50 && isDiyPerfProbeEnabled()) {
        // eslint-disable-next-line no-console
        console.info(`[diy-perf] warm pass ${Math.round(warmMs)}ms`);
      }
      return compiling;
    },
    [gl, scene, camera, releaseHold, addGate],
  );

  /**
   * Hide what appeared since the last scan until its shaders are linked:
   *
   * - drawables whose materials have no linked program yet;
   * - lights, always. A light arriving late (its model's Suspense resolved
   *   after the cover) changes the light count, which is part of every
   *   material's program key — drawn straight away, the whole scene relinks
   *   synchronously. Held back, the warm pass compiles every material for the
   *   new count in parallel and the light switches on once that lands.
   *
   * Must run before this frame's render, which is why the object count is
   * checked every frame rather than on the warm-pass interval.
   */
  const gateNewObjects = useCallback((): boolean => {
    let found = false;
    scene.traverse((object) => {
      if (known.current.has(object)) return;
      known.current.add(object);
      found = true;
      if (object.visible) addGate(object);
      // Hidden now, drawn after a later toggle: compile it with this batch.
      // A hidden light changes every program once shown — whole-scene pass.
      else if (isLight(object)) freshHiddenLight.current = true;
      else if (isDrawable(object)) freshHidden.current.push(object);
    });
    return found;
  }, [scene, addGate]);

  useFrame(({ clock }) => {
    const renderer = gl as unknown as CompilableRenderer;
    const covered = isDiyLoadingCoverVisible();

    if (queue.current.length) {
      const budget = covered ? TEXTURE_UPLOADS_PER_FRAME_COVERED : TEXTURE_UPLOADS_PER_FRAME;
      for (let i = 0; i < budget && queue.current.length; i++) {
        const texture = queue.current.pop();
        if (!texture) break;
        try {
          renderer.initTexture(texture);
        } catch {
          /* unsupported format — renderer will handle it on first draw */
        }
      }
    }

    // Show linked objects a slice at a time: their first draw uploads their
    // geometry and textures, and a whole second wave in one frame measured
    // 2.6 s of uploads. Lights all go at once — a partial set is a light count
    // nothing was compiled for. Meshes follow in scene-traversal order, so each
    // model's parts come out together.
    if (readyToOpen.current.length) {
      const queue = readyToOpen.current;
      // At least a slice per frame, and the whole queue within ~4 frames: a
      // fixed count per frame took 20–40 s to reveal a scene at 1–2 fps.
      const perFrame = Math.max(OPEN_PER_FRAME, Math.ceil(queue.length / 4));
      let meshes = 0;
      let i = 0;
      while (i < queue.length) {
        const gated = queue[i];
        if (!gated.isLight) {
          if (meshes >= perFrame) {
            i++;
            continue;
          }
          meshes++;
        }
        gated.release();
        openGates.current.delete(gated);
        queue.splice(i, 1);
      }
    }

    if (sceneGraphVersion !== seenGraphVersion.current) {
      seenGraphVersion.current = sceneGraphVersion;
      // New objects wait hidden for their shaders instead of forcing a
      // synchronous compile on this frame's render. Also during a scene hold:
      // a hold can end (its compile landing) after the cover has dropped, and
      // anything that arrived since would otherwise be revealed unlinked.
      // Only never-seen objects count: re-adding known ones (remounts,
      // re-parenting) needs no compile, and treating that churn as change
      // re-ran a full-scene pass every 0.75 s — 4–7 s freezes on a slow CPU.
      if (gateNewObjects()) warmDue.current = true;
    }
    if (!warmDue.current) return;

    // Behind the cover, warm on every change: the first wave must be compiled
    // before the cover drops. After it, gated objects are waiting — warm soon —
    // but plain churn (particles, remounts) only on the slower interval.
    const now = clock.getElapsedTime();
    const interval = covered ? 0 : awaitingCompile.current.length ? GATED_WARM_INTERVAL_S : SCAN_INTERVAL_S;
    if (now - lastWarmAt.current < interval) return;
    lastWarmAt.current = now;
    warmDue.current = false;

    awaitingCompile.current = [];
    // Snapshot before compiling: this pass builds programs for exactly these
    // gates open (gatesTransparent), so exactly these may open when it lands.
    // Gates added later were not in the compile and must wait for their own —
    // opening them now would draw them, or a light count, unlinked.
    const covers = pending.current.slice();
    const hiddenBatch = freshHidden.current;
    freshHidden.current = [];
    const wholeScene = freshHiddenLight.current;
    freshHiddenLight.current = false;
    const compiling = warm(covers, hiddenBatch, wholeScene);
    if (!covers.length) return;
    const open = () => openPending(covers);
    if (compiling) compiling.then(open, open);
    else open();
  });

  return null;
}
