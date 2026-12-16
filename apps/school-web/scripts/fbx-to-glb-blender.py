"""Convert Mixamo FBX → GLB (keeps armature + animations). Usage via Blender --background --python."""
import sys
from pathlib import Path

import bpy

argv = sys.argv
argv = argv[argv.index("--") + 1 :] if "--" in argv else []
if len(argv) < 2:
    raise SystemExit("Usage: blender --background --python fbx-to-glb-blender.py -- <in.fbx> <out.glb>")

src = Path(argv[0]).resolve()
dst = Path(argv[1]).resolve()
dst.parent.mkdir(parents=True, exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(
    filepath=str(src),
    automatic_bone_orientation=True,
    use_anim=True,
)
bpy.ops.export_scene.gltf(
    filepath=str(dst),
    export_format="GLB",
    export_animations=True,
    export_skins=True,
    export_morph=False,
    export_apply=False,
)
print(f"OK {src.name} → {dst} ({dst.stat().st_size} bytes)")
