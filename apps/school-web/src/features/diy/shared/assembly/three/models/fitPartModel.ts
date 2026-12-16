import * as THREE from 'three';
import type { Vec3 } from '../types';

export interface FittedPart {
  object: THREE.Group;
  /** The cloned GLB scene; `localToWorld` maps GLB-space points into `object`'s parent space. */
  model: THREE.Object3D;
  localBox: THREE.Box3;
}

/**
 * Clones a part GLB, stands it upright (`zUp` CAD exports), turns it by `yaw`
 * around Y, scales the longest footprint side to `target`, and seats it
 * centred on the floor at the origin.
 */
export function fitPartModel(
  scene: THREE.Object3D,
  { target, yaw = 0, zUp = false }: { target: number; yaw?: number; zUp?: boolean },
): FittedPart {
  const model = scene.clone(true);
  if (zUp) model.rotation.x = -Math.PI / 2;
  const object = new THREE.Group();
  object.rotation.y = yaw;
  object.add(model);
  object.updateMatrixWorld(true);

  const size = new THREE.Box3().setFromObject(object).getSize(new THREE.Vector3());
  object.scale.setScalar(target / Math.max(size.x, size.z, 0.001));
  object.updateMatrixWorld(true);

  const fitted = new THREE.Box3().setFromObject(object);
  const center = fitted.getCenter(new THREE.Vector3());
  object.position.set(-center.x, -fitted.min.y, -center.z);
  object.updateMatrixWorld(true);

  object.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
  });

  return { object, model, localBox: new THREE.Box3().setFromObject(object) };
}

export function partPointsToLocal(model: THREE.Object3D, points: readonly Vec3[]): Vec3[] {
  return points.map(([x, y, z]) => model.localToWorld(new THREE.Vector3(x, y, z)).toArray() as Vec3);
}

export function offsetTerminals(
  position: Vec3,
  points: readonly Vec3[],
  ids: readonly string[],
): Record<string, Vec3> {
  const result: Record<string, Vec3> = {};
  ids.forEach((id, i) => {
    const p = points[i];
    if (!p) return;
    result[id] = [position[0] + p[0], position[1] + p[1], position[2] + p[2]];
  });
  return result;
}
