'use client';

import { useEffect, useMemo, useRef, useState, type MutableRefObject } from 'react';
import { useAnimations } from '@react-three/drei';

import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { clone as skeletonClone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { SECURE_ACCESS_MODELS, SCHOOL_FLOOR_Y } from './secureAccessAssets';
import {
  AMBIENT_CROWD,
  CLASSROOM_GATE_HEIGHT,
  CLASSROOM_GATE_WIDTH,
  DOOR_CENTER_X,
  DOOR_Z,
  type AmbientCrowdKind,
} from './controlRoomTypes';
import { playKeypadClickSound } from './playKeypadClickSound';
import { useDiyGltf, useDiyCharacter } from '@/features/diy/shared/models';

const STUDENT_HEIGHT = 1.68;
const SOLE_EPSILON = 0.02;
/** Student footsteps SFX (reuse soil-dryness footsteps asset). */
const STUDENT_WALK_SOUND = '/sounds/soil-dryness-detection/footsteps.mp3';
let studentWalkAudio: HTMLAudioElement | null = null;

function ensureStudentWalkAudio() {
  if (typeof window === 'undefined') return null;
  if (!studentWalkAudio) {
    const a = new Audio(STUDENT_WALK_SOUND);
    a.loop = true;
    a.preload = 'auto';
    a.volume = 0.6;
    studentWalkAudio = a;
  }
  return studentWalkAudio;
}

function setStudentWalkSound(playing: boolean) {
  try {
    const a = ensureStudentWalkAudio();
    if (!a) return;
    // Play slightly faster than real-time so the audio better matches the
    // compressed Mixamo walk cycles used in these students.
    a.playbackRate = 1.25;
    if (playing) {
      if (a.paused) void a.play().catch(() => undefined);
    } else {
      a.pause();
      a.currentTime = 0;
    }
  } catch {
    /* ignore autoplay / missing file errors */
  }
}

export type StudentAnim = 'idle' | 'walk' | 'push';
export type StudentVariant = 'boy' | 'girl';

/** `mixamorig:LeftArm`, `Armature|LeftArm` and `LeftArm` all collapse to `leftarm`. */
function normalizeBone(name: string) {
  return name.toLowerCase().replace(/^.*[:|]/, '').replace(/[^a-z0-9]/g, '');
}

/**
 * The push clip ships in a different FBX than the mesh, so its tracks can target
 * a different bone naming scheme. Tracks that fail to bind animate nothing and
 * the skeleton falls back to its bind pose — the T-pose. Rename every track onto
 * the rig's real bone names and drop what cannot be matched. Root translation is
 * dropped too, since the parent group owns world movement.
 */
function retargetClip(clip: THREE.AnimationClip, rig: THREE.Object3D, name: string) {
  const exact = new Set<string>();
  const normalized = new Map<string, string>();
  rig.traverse((node) => {
    if (!node.name) return;
    exact.add(node.name);
    const key = normalizeBone(node.name);
    if (!normalized.has(key)) normalized.set(key, node.name);
  });

  const tracks: THREE.KeyframeTrack[] = [];
  clip.tracks.forEach((track) => {
    const dot = track.name.lastIndexOf('.');
    if (dot < 0) return;
    const target = track.name.slice(0, dot);
    const property = track.name.slice(dot + 1);
    if (property === 'position') return;

    const bone = exact.has(target) ? target : normalized.get(normalizeBone(target));
    if (!bone) return;

    const copy = track.clone();
    copy.name = `${bone}.${property}`;
    tracks.push(copy);
  });

  return tracks.length ? new THREE.AnimationClip(name, clip.duration, tracks) : null;
}

function prepareStudent(source: THREE.Object3D, height = STUDENT_HEIGHT) {
  const root = skeletonClone(source);
  root.position.set(0, 0, 0);
  root.rotation.set(0, 0, 0);
  root.scale.set(1, 1, 1);
  root.updateMatrixWorld(true);

  const box = new THREE.Box3().setFromObject(root);
  const size = box.getSize(new THREE.Vector3());
  root.scale.setScalar(height / Math.max(size.y, 0.01));
  root.updateMatrixWorld(true);

  root.traverse((child) => {
    const mesh = child as THREE.SkinnedMesh;
    if (!mesh.isMesh) return;
    mesh.frustumCulled = false;
    mesh.castShadow = true;
    mesh.receiveShadow = true;

    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    const converted = mats.map((mat) => {
      const old = mat as THREE.MeshPhongMaterial | null;
      const map = old && 'map' in old ? old.map : null;
      if (map) {
        map.colorSpace = THREE.SRGBColorSpace;
        map.needsUpdate = true;
      }
      return new THREE.MeshStandardMaterial({
        color: map ? new THREE.Color('#ffffff') : new THREE.Color('#c8b9a6'),
        map: map ?? null,
        roughness: 0.68,
        metalness: 0.03,
        side: THREE.DoubleSide,
      });
    });
    mesh.material = Array.isArray(mesh.material) ? converted : converted[0];
  });

  const box2 = new THREE.Box3().setFromObject(root);
  root.position.y -= box2.min.y;
  root.updateMatrixWorld(true);
  return root;
}

function fitClone(source: THREE.Object3D, targetSize: number, mode: 'center' | 'ground' = 'ground') {
  const root = source.clone(true);
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  const size = box.getSize(new THREE.Vector3());
  root.scale.setScalar(targetSize / Math.max(size.x, size.y, size.z, 0.01));
  root.updateMatrixWorld(true);
  const box2 = new THREE.Box3().setFromObject(root);
  const center = box2.getCenter(new THREE.Vector3());
  root.position.x -= center.x;
  root.position.z -= center.z;
  if (mode === 'ground') root.position.y -= box2.min.y;
  else root.position.y -= center.y;
  root.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
  });
  return root;
}

export interface SchoolStudentActorProps {
  variant: StudentVariant;
  anim: StudentAnim;
  x: number;
  z: number;
  faceX?: number;
  faceZ?: number;
  floorY?: number;
  /** Increments on each digit so the push clip plays again for every key. */
  pushTick?: number;
  /** Seconds into the push clip. The employee entering-code gesture raises the hand after the start. */
  pushStart?: number;
  /** When false, this rig does not play its own footsteps. */
  footsteps?: boolean;
  /** Live walk position — updated off the React render loop so the clip is never reset mid-stride. */
  walkPosRef?: MutableRefObject<{ x: number; z: number }>;
}

/**
 * Loads one gender’s walk + push pair. Keep as a child of SchoolStudentActor so
 * hooks stay unconditional when the visitor swaps girl ↔ boy.
 */
function StudentRig({
  walkUrl,
  pushUrl,
  anim,
  x,
  z,
  faceX,
  faceZ,
  floorY = SCHOOL_FLOOR_Y,
  pushTick = 0,
  pushStart = 0,
  footsteps = true,
  walkPosRef,
}: SchoolStudentActorProps & { walkUrl: string; pushUrl: string }) {
  const wrapRef = useRef<THREE.Group>(null);
  const modelRef = useRef<THREE.Group>(null);
  const target = useRef(new THREE.Vector3(x, floorY, z));
  const prev = useRef({ x, z });
  const playingAnimRef = useRef<StudentAnim | null>(null);
  const keypadClickTimersRef = useRef<number[]>([]);

  const walkFbx = useDiyCharacter(walkUrl);
  const pushFbx = useDiyCharacter(pushUrl);

  const person = useMemo(() => prepareStudent(walkFbx), [walkFbx]);

  const clips = useMemo(() => {
    const walkSrc = (walkFbx.animations ?? [])[0] ?? null;
    const pushSrc = (pushFbx.animations ?? [])[0] ?? null;
    const walk = walkSrc ? retargetClip(walkSrc, person, 'walk') : null;
    // If the push rig cannot be matched at all, reuse the walk clip under the
    // push name — a slightly wrong motion still beats snapping to a T-pose.
    const push =
      (pushSrc ? retargetClip(pushSrc, person, 'push') : null) ??
      (walkSrc ? retargetClip(walkSrc, person, 'push') : null);
    return [walk, push].filter((clip): clip is THREE.AnimationClip => Boolean(clip));
  }, [walkFbx.animations, pushFbx.animations, person]);

  const { actions } = useAnimations(clips, modelRef);
  // The rig is only shown once a clip is driving it, so the FBX bind pose
  // (the T-pose) can never appear between states.
  const [posed, setPosed] = useState(false);

  useEffect(() => {
    target.current.set(x, floorY, z);
  }, [x, z, floorY]);

  useEffect(() => {
    const walk = actions.walk ?? null;
    const push = actions.push ?? actions.walk ?? null;
    // Idle and push share the push clip — a standing first frame, never bind pose.
    const preferred = anim === 'walk' ? walk ?? push : push;
    if (!preferred) return;

    // Keep the same walk clip across doorway waypoints — resetting it is the hitch.
    if (
      anim === 'walk' &&
      playingAnimRef.current === 'walk' &&
      preferred.isRunning() &&
      !preferred.paused
    ) {
      setPosed(true);
      return;
    }

    Object.values(actions).forEach((action) => {
      if (!action || action === preferred) return;
      // Hard switch — fadeOut drops weight to 0 and the mixer shows a T-pose.
      action.stop();
      action.reset();
      action.setEffectiveWeight(0);
      action.enabled = false;
    });

    preferred.enabled = true;
    preferred.setEffectiveWeight(1);

    if (anim === 'walk') {
      preferred.reset();
      preferred.setLoop(THREE.LoopRepeat, Infinity);
      preferred.clampWhenFinished = false;
      preferred.timeScale = 1;
      preferred.paused = false;
      preferred.play();
    } else if (anim === 'push') {
      // Restart the press without fading — fadeIn from 0 is the T-pose flash.
      preferred.reset();
      preferred.setLoop(THREE.LoopOnce, 1);
      preferred.clampWhenFinished = true;
      preferred.timeScale = 1.15;
      preferred.paused = false;
      preferred.play();
      preferred.time = pushStart;
    } else if (playingAnimRef.current !== 'idle') {
      preferred.reset();
      preferred.setLoop(THREE.LoopOnce, 1);
      preferred.clampWhenFinished = true;
      preferred.time = 0;
      preferred.paused = true;
      preferred.play();
    }

    playingAnimRef.current = anim;
    setPosed(true);
  }, [actions.walk, actions.push, anim, pushTick, pushStart]);

  // Click plays when the GLB arm is up on the keypad, not when the HUD is tapped.
  useEffect(() => {
    if (anim !== 'push') return;
    const id = window.setTimeout(() => playKeypadClickSound(), 420);
    keypadClickTimersRef.current.push(id);
  }, [anim, pushTick]);

  useEffect(
    () => () => {
      keypadClickTimersRef.current.forEach((id) => window.clearTimeout(id));
      keypadClickTimersRef.current = [];
    },
    [],
  );

  // Drive footsteps sound when walking.
  useEffect(() => {
    setStudentWalkSound(footsteps && anim === 'walk');
    return () => {
      // Ensure sound stops when component unmounts.
      setStudentWalkSound(false);
    };
  }, [anim, footsteps]);

  useFrame(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;

    const live = walkPosRef?.current;
    if (live) {
      target.current.set(live.x, floorY, live.z);
    }

    const snap = anim === 'idle';
    const follow = anim === 'walk' ? 0.42 : 0.16;
    wrap.position.x = snap ? target.current.x : THREE.MathUtils.lerp(wrap.position.x, target.current.x, follow);
    wrap.position.z = snap ? target.current.z : THREE.MathUtils.lerp(wrap.position.z, target.current.z, follow);
    wrap.position.y = floorY;

    const dx = wrap.position.x - prev.current.x;
    const dz = wrap.position.z - prev.current.z;
    prev.current = { x: wrap.position.x, z: wrap.position.z };

    let yaw = wrap.rotation.y;
    if (anim === 'walk' && Math.hypot(dx, dz) > 0.0008) {
      yaw = Math.atan2(dx, dz);
    } else if (faceX !== undefined && faceZ !== undefined) {
      yaw = Math.atan2(faceX - wrap.position.x, faceZ - wrap.position.z);
    }
    wrap.rotation.y = THREE.MathUtils.lerp(wrap.rotation.y, yaw, 0.14);
  });

  return (
    <group ref={wrapRef} position={[x, floorY, z]}>
      <group ref={modelRef} position={[0, SOLE_EPSILON, 0]} visible={posed}>
        <primitive object={person} />
      </group>
      {/* Contact shadow — the hall is lit by point lights that cast no shadow map. */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]} visible={posed}>
        <circleGeometry args={[0.33, 24]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.2} depthWrite={false} />
      </mesh>
    </group>
  );
}

/** Girl and boy alternate — each uses their own walk + button-push FBX pair. */
export function SchoolStudentActor(
  props: SchoolStudentActorProps & { walkUrl?: string; pushUrl?: string },
) {
  if (props.walkUrl && props.pushUrl) {
    return <StudentRig key={props.walkUrl} walkUrl={props.walkUrl} pushUrl={props.pushUrl} {...props} />;
  }
  if (props.variant === 'boy') {
    return (
      <StudentRig
        key="boy"
        walkUrl={SECURE_ACCESS_MODELS.walkBoy}
        pushUrl={SECURE_ACCESS_MODELS.pushBoy}
        {...props}
      />
    );
  }
  return (
    <StudentRig
      key="girl"
      walkUrl={SECURE_ACCESS_MODELS.walkGirl}
      pushUrl={SECURE_ACCESS_MODELS.pushGirl}
      {...props}
    />
  );
}

export function TeacherAtDoor({
  position,
  rotationY = 0,
  mood,
}: {
  position: [number, number, number];
  rotationY?: number;
  mood: 'idle' | 'watching' | 'approved' | 'denied';
}) {
  const { scene, animations } = useDiyGltf(SECURE_ACCESS_MODELS.teacher);
  const groupRef = useRef<THREE.Group>(null);
  const teacher = useMemo(() => {
    const root = skeletonClone(scene);
    root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(root);
    root.scale.setScalar(1.62 / Math.max(box.getSize(new THREE.Vector3()).y, 0.01));
    root.updateMatrixWorld(true);
    const box2 = new THREE.Box3().setFromObject(root);
    const center = box2.getCenter(new THREE.Vector3());
    root.position.x -= center.x;
    root.position.z -= center.z;
    root.position.y -= box2.min.y;
    root.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = true;
      mesh.frustumCulled = false;
    });
    return root;
  }, [scene]);

  const { actions } = useAnimations(animations, groupRef);

  useEffect(() => {
    const first = Object.values(actions)[0];
    if (!first) return;
    // Never restart or fade out on a mood change — the clip is the only thing
    // holding this rig out of its bind pose.
    if (!first.isRunning()) first.reset().fadeIn(0.25).play();
    first.setLoop(THREE.LoopRepeat, Infinity);
    first.timeScale = mood === 'idle' ? 0.75 : 1;
  }, [actions, mood]);

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <group ref={groupRef}>
        <primitive object={teacher} />
      </group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]}>
        <circleGeometry args={[0.32, 24]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.2} depthWrite={false} />
      </mesh>
    </group>
  );
}

/** Keypad lock mounted on the school's existing gate. */
export function KeypadDoorLock({
  position,
  rotationY = 0,
  highlightKey,
  unlocked,
}: {
  position: [number, number, number];
  rotationY?: number;
  highlightKey?: string | null;
  unlocked?: boolean;
}) {
  const { scene } = useDiyGltf(SECURE_ACCESS_MODELS.doorLock);
  const lock = useMemo(() => fitClone(scene, 0.4, 'center'), [scene]);
  const glowRef = useRef<THREE.PointLight>(null);

  useFrame(({ clock }) => {
    if (!glowRef.current) return;
    const pulse = highlightKey ? 0.55 + Math.sin(clock.elapsedTime * 12) * 0.2 : unlocked ? 0.5 : 0.18;
    glowRef.current.intensity = pulse;
  });

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <primitive object={lock} />
      <pointLight
        ref={glowRef}
        color={unlocked ? '#4ade80' : '#67e8f9'}
        intensity={0.18}
        distance={1.6}
        position={[0, 0.1, 0.14]}
      />
    </group>
  );
}

/**
 * Wooden classroom gate in the school doorway.
 * Opens only when `open` is true (correct password); stays shut on deny.
 */
export function ClassroomGateDoor({
  position,
  rotationY = 0,
  open,
  width = CLASSROOM_GATE_WIDTH,
  height = CLASSROOM_GATE_HEIGHT,
}: {
  position: [number, number, number];
  rotationY?: number;
  open: boolean;
  /** Opening width. Defaults to the school doorway. */
  width?: number;
  /** Opening height. Defaults to the school doorway. */
  height?: number;
}) {
  const phaseRef = useRef<'closed' | 'opening' | 'open' | 'closing'>('closed');
  const mixerRef = useRef<THREE.AnimationMixer | null>(null);
  const openActionRef = useRef<THREE.AnimationAction | null>(null);
  const closeActionRef = useRef<THREE.AnimationAction | null>(null);
  const { scene, animations } = useDiyGltf(SECURE_ACCESS_MODELS.classroomDoor);

  const door = useMemo(() => {
    const root = skeletonClone(scene);
    root.position.set(0, 0, 0);
    root.rotation.set(0, 0, 0);
    root.scale.set(1, 1, 1);
    root.updateMatrixWorld(true);

    const box = new THREE.Box3().setFromObject(root);
    const size = box.getSize(new THREE.Vector3());
    // Non-uniform fit: stretch X to seal wall gaps; keep Y to storey height.
    const scaleX = width / Math.max(size.x, 0.01);
    const scaleY = height / Math.max(size.y, 0.01);
    const scaleZ = Math.min(scaleX, scaleY);
    root.scale.set(scaleX, scaleY, scaleZ);
    root.updateMatrixWorld(true);

    const box2 = new THREE.Box3().setFromObject(root);
    const center = box2.getCenter(new THREE.Vector3());
    root.position.x -= center.x;
    root.position.z -= center.z;
    root.position.y -= box2.min.y;

    root.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      mats.forEach((mat) => {
        const std = mat as THREE.MeshStandardMaterial;
        if (std && 'color' in std) {
          std.side = THREE.DoubleSide;
          if (std.map) {
            std.map.colorSpace = THREE.SRGBColorSpace;
            std.map.needsUpdate = true;
          }
          std.needsUpdate = true;
        }
      });
    });
    return root;
  }, [scene, width, height]);

  useEffect(() => {
    const list = (animations ?? []).filter((c) => c.duration > 0.01);
    const by = (re: RegExp) => list.find((c) => re.test(c.name));
    const openClip =
      by(/^4_open_left$/i) ?? by(/open_left/i) ?? by(/open_right/i) ?? list[0];
    const closeClip =
      by(/^4_close_left$/i) ?? by(/close_left/i) ?? by(/close_right/i);

    const mixer = new THREE.AnimationMixer(door);
    mixerRef.current = mixer;

    if (openClip) {
      const action = mixer.clipAction(openClip);
      action.enabled = true;
      action.setLoop(THREE.LoopOnce, 1);
      action.clampWhenFinished = true;
      action.play();
      action.paused = true;
      action.time = 0;
      openActionRef.current = action;
    } else {
      openActionRef.current = null;
    }

    if (closeClip) {
      const action = mixer.clipAction(closeClip);
      action.enabled = true;
      action.setLoop(THREE.LoopOnce, 1);
      action.clampWhenFinished = true;
      closeActionRef.current = action;
    } else {
      closeActionRef.current = null;
    }

    phaseRef.current = 'closed';

    return () => {
      mixer.stopAllAction();
      mixerRef.current = null;
      openActionRef.current = null;
      closeActionRef.current = null;
    };
  }, [door, animations]);

  useEffect(() => {
    const openAction = openActionRef.current;
    const closeAction = closeActionRef.current;
    if (!openAction) return;

    if (open) {
      if (phaseRef.current === 'open' || phaseRef.current === 'opening') return;
      phaseRef.current = 'opening';
      closeAction?.stop();
      openAction.reset();
      openAction.setLoop(THREE.LoopOnce, 1);
      openAction.clampWhenFinished = true;
      openAction.timeScale = 2.35;
      openAction.paused = false;
      openAction.fadeIn(0.05).play();
      return;
    }

    if (phaseRef.current === 'closed' || phaseRef.current === 'closing') return;
    phaseRef.current = 'closing';

    if (closeAction) {
      openAction.stop();
      closeAction.reset();
      closeAction.setLoop(THREE.LoopOnce, 1);
      closeAction.clampWhenFinished = true;
      closeAction.timeScale = 2.2;
      closeAction.paused = false;
      closeAction.fadeIn(0.05).play();
      return;
    }

    openAction.paused = false;
    openAction.timeScale = -2.2;
    openAction.play();
  }, [open, door]);

  useFrame((_, delta) => {
    const mixer = mixerRef.current;
    const openAction = openActionRef.current;
    const closeAction = closeActionRef.current;
    if (mixer) mixer.update(delta);

    if (phaseRef.current === 'opening' && openAction) {
      if (openAction.time >= openAction.getClip().duration - 0.02) {
        openAction.time = openAction.getClip().duration;
        openAction.paused = true;
        phaseRef.current = 'open';
      }
    }

    if (phaseRef.current === 'closing') {
      if (closeAction) {
        if (closeAction.time >= closeAction.getClip().duration - 0.02) {
          closeAction.time = closeAction.getClip().duration;
          closeAction.paused = true;
          phaseRef.current = 'closed';
        }
      } else if (openAction && openAction.time <= 0.02) {
        openAction.time = 0;
        openAction.paused = true;
        openAction.timeScale = 1;
        phaseRef.current = 'closed';
      }
    }
  });

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <primitive object={door} />
    </group>
  );
}

/**
 * Extends the green hall wall into the doorway so no gap shows left/right of the gate.
 * School cutout is ~1.60 m; gate is wider — these strips cover any remaining slits.
 */
export function ClassroomGateWallSeals() {
  const wallColor = '#9cb892';
  const thickness = 0.1;
  const height = CLASSROOM_GATE_HEIGHT + 0.12;
  const midY = SCHOOL_FLOOR_Y + height / 2;
  const z = DOOR_Z - 0.01;
  const gateHalf = CLASSROOM_GATE_WIDTH / 2;
  // Opening edges (school cutout) → pull wall cheeks inward to meet the gate frame.
  const cheeks = [
    { x: 8.4 - 0.02, w: 0.28 }, // left jamb stretch
    { x: 10.0 + 0.02, w: 0.28 }, // right jamb stretch
    { x: DOOR_CENTER_X - gateHalf + 0.02, w: 0.22 },
    { x: DOOR_CENTER_X + gateHalf - 0.02, w: 0.22 },
  ];

  return (
    <group>
      {cheeks.map((s, i) => (
        <mesh key={i} position={[s.x, midY, z]} castShadow receiveShadow>
          <boxGeometry args={[s.w, height, thickness]} />
          <meshStandardMaterial color={wallColor} roughness={0.92} metalness={0.02} />
        </mesh>
      ))}
      <mesh
        position={[DOOR_CENTER_X, SCHOOL_FLOOR_Y + CLASSROOM_GATE_HEIGHT + 0.05, z]}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[CLASSROOM_GATE_WIDTH + 0.36, 0.16, thickness]} />
        <meshStandardMaterial color={wallColor} roughness={0.92} metalness={0.02} />
      </mesh>
    </group>
  );
}

function ambientUrl(kind: AmbientCrowdKind) {
  if (kind === 'pair') return SECURE_ACCESS_MODELS.studentPair;
  if (kind === 'group') return SECURE_ACCESS_MODELS.studentGroup;
  if (kind === 'ps1Student') return SECURE_ACCESS_MODELS.ps1Student;
  return SECURE_ACCESS_MODELS.studentSolo;
}

/** Drop root/hip translation so Mixamo clips cannot lift the figure off the floor. */
function inPlaceAmbientClips(clips: THREE.AnimationClip[]) {
  return clips.map(
    (clip, i) =>
      new THREE.AnimationClip(
        clip.name || `ambient_${i}`,
        clip.duration,
        clip.tracks.filter((track) => !track.name.toLowerCase().endsWith('.position')),
      ),
  );
}

function fitAmbientStudent(source: THREE.Object3D, height: number) {
  const root = skeletonClone(source);
  root.position.set(0, 0, 0);
  root.rotation.set(0, 0, 0);
  root.scale.set(1, 1, 1);
  root.updateMatrixWorld(true);
  root.traverse((child) => {
    const skinned = child as THREE.SkinnedMesh;
    if (skinned.isSkinnedMesh) skinned.skeleton?.bones.forEach((b) => b.updateMatrixWorld(true));
  });

  const box = new THREE.Box3().setFromObject(root);
  const size = box.getSize(new THREE.Vector3());
  root.scale.setScalar(height / Math.max(size.y, 0.01));
  root.updateMatrixWorld(true);

  const box2 = new THREE.Box3().setFromObject(root);
  const center = box2.getCenter(new THREE.Vector3());
  root.position.x -= center.x;
  root.position.z -= center.z;
  // Plant soles on the parent origin (world floor is applied by the outer group).
  root.position.y -= box2.min.y;

  root.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
  });
  return root;
}

/** Snap the rig so its lowest point sits on the outer group's floor plane. */
function plantSoles(rig: THREE.Object3D) {
  rig.updateMatrixWorld(true);
  rig.traverse((child) => {
    const skinned = child as THREE.SkinnedMesh;
    if (skinned.isSkinnedMesh) {
      skinned.skeleton?.update();
      skinned.updateMatrixWorld(true);
    }
  });
  const box = new THREE.Box3().setFromObject(rig);
  if (!Number.isFinite(box.min.y)) return;

  // Box3 is world-space — compare against the parent group's floor (local y = 0).
  const parent = rig.parent;
  if (!parent) {
    rig.position.y -= box.min.y - SOLE_EPSILON;
    return;
  }
  parent.updateMatrixWorld(true);
  const floorWorldY = new THREE.Vector3(0, 0, 0).applyMatrix4(parent.matrixWorld).y;
  rig.position.y += floorWorldY + SOLE_EPSILON - box.min.y;
}

/** One ambient figure / group — shared clone of the source GLB. */
function AmbientCrowdFigure({
  kind,
  position,
  yaw,
  height,
}: {
  kind: AmbientCrowdKind;
  position: [number, number, number];
  yaw: number;
  height: number;
}) {
  const { scene, animations } = useDiyGltf(ambientUrl(kind));
  const groupRef = useRef<THREE.Group>(null);
  const plantedRef = useRef(false);
  const person = useMemo(() => fitAmbientStudent(scene, height), [scene, height]);
  const clips = useMemo(() => inPlaceAmbientClips(animations ?? []), [animations]);
  const { actions } = useAnimations(clips, groupRef);

  useEffect(() => {
    plantedRef.current = false;
    const first = Object.values(actions)[0];
    if (first) {
      first.reset().fadeIn(0.15).play();
      first.setLoop(THREE.LoopRepeat, Infinity);
      first.timeScale = 0.85;
    }
    // Re-plant after the mixer poses the skeleton — bind-pose bbox is often wrong.
    const id = requestAnimationFrame(() => {
      if (groupRef.current) {
        plantSoles(groupRef.current);
        plantedRef.current = true;
      }
    });
    return () => cancelAnimationFrame(id);
  }, [actions]);

  useFrame(() => {
    // One extra correction on the first rendered posed frame.
    if (plantedRef.current || !groupRef.current) return;
    plantSoles(groupRef.current);
    plantedRef.current = true;
  });

  return (
    <group position={position} rotation={[0, yaw, 0]}>
      <group ref={groupRef}>
        <primitive object={person} />
      </group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
        <circleGeometry args={[kind === 'group' ? 0.85 : kind === 'pair' ? 0.55 : 0.28, 20]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.18} depthWrite={false} />
      </mesh>
    </group>
  );
}

/**
 * Fills the first-floor corridor and the campus grounds with background students
 * so the school feels busy — separate from the interactive boy/girl at the keypad.
 */
export function AmbientCrowdStudents() {
  return (
    <>
      {AMBIENT_CROWD.map((spot, i) => (
        <AmbientCrowdFigure
          key={`${spot.kind}-${i}`}
          kind={spot.kind}
          position={spot.position}
          yaw={spot.yaw}
          height={spot.height}
        />
      ))}
    </>
  );
}
