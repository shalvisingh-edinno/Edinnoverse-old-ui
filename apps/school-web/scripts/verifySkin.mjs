/**
 * Post-encode skin integrity check.
 *
 * The v1 pipeline refused geometry compression on every skinned mesh, because
 * meshopt's quantization had produced "spiky black meshes" at some point. That
 * blanket rule is expensive: the astronaut is 9.65 MB, over 7 MB of which is
 * uncompressed vertex data it is never allowed to compress.
 *
 * The actual failure modes are narrow and both testable:
 *   - JOINTS_0 quantized to u8 while a skin addresses more than 256 joints
 *   - WEIGHTS_0 quantized so coarsely that per-vertex weights stop summing to 1
 *
 * So compress, then verify, and fall back only when verification fails.
 */

/** @returns {Promise<{ok: true} | {ok: false, reason: string}>} */
export async function verifySkin(io, path) {
  const root = (await io.read(path)).getRoot();
  if (root.listSkins().length === 0) return { ok: true };

  /**
   * A node targeted by a skin must have an identity transform.
   *
   * glTF says the transform of a skinned mesh node is ignored — the joints
   * define where the mesh goes — and three obeys that literally, binding with
   * an identity matrix. So a scale left on such a node is silently dropped at
   * render time. When it was the thing restoring real size (a Mixamo FBX in
   * centimetres exports as `scale: [100, 100, 100]`), the character draws at
   * 1/100 and is invisible, while its skeleton — and anything parented to a
   * bone — stays correct. Nothing in the file is malformed, so every other
   * check here passes.
   */
  for (const node of root.listNodes()) {
    if (!node.getMesh() || !node.getSkin()) continue;
    const scale = node.getScale();
    const translation = node.getTranslation();
    const offBy = (v, expected) => Math.abs(v - expected) > 1e-4;
    if (scale.some((v) => offBy(v, 1)) || translation.some((v) => offBy(v, 0))) {
      return {
        ok: false,
        reason:
          `skinned mesh node "${node.getName() || "(unnamed)"}" has a non-identity transform ` +
          `(scale ${scale.map((v) => +v.toFixed(3)).join(",")}, translation ` +
          `${translation.map((v) => +v.toFixed(3)).join(",")}) — renderers ignore it, ` +
          `so the mesh will draw at the wrong scale or position`,
      };
    }
  }

  const element = [0, 0, 0, 0];

  for (const mesh of root.listMeshes()) {
    for (const prim of mesh.listPrimitives()) {
      const joints = prim.getAttribute("JOINTS_0");
      const weights = prim.getAttribute("WEIGHTS_0");
      if (!joints || !weights) continue;

      // An index must address a real joint in *some* skin. Primitives do not
      // carry a skin reference, so compare against the largest skin present.
      const maxJoints = Math.max(...root.listSkins().map((s) => s.listJoints().length));
      const jointArray = joints.getArray();
      for (let i = 0; i < jointArray.length; i++) {
        if (jointArray[i] >= maxJoints) {
          return {
            ok: false,
            reason: `JOINTS_0 index ${jointArray[i]} exceeds largest skin (${maxJoints} joints)`,
          };
        }
      }

      for (let i = 0; i < weights.getCount(); i++) {
        weights.getElement(i, element);
        const sum = element[0] + element[1] + element[2] + element[3];
        // Unweighted vertices legitimately sum to 0; anything else must be ~1.
        if (sum > 0.001 && Math.abs(sum - 1) > 0.02) {
          return { ok: false, reason: `WEIGHTS_0 sums to ${sum.toFixed(3)}, expected 1` };
        }
      }
    }
  }

  return { ok: true };
}
