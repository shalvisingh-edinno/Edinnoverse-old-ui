from pathlib import Path
import shutil
import subprocess
import tempfile

from PIL import Image
import imageio_ffmpeg

ffmpeg = imageio_ffmpeg.get_ffmpeg_exe()
root = Path(__file__).resolve().parents[1] / "public"
scenes = {
    "sim": root / "scenes" / "sim.png",
    "mentor": root / "scenes" / "mentor.png",
    "hardware": root / "scenes" / "hardware.png",
}
out_dir = root / "videos"
out_dir.mkdir(exist_ok=True)

W, H = 1280, 720
FPS = 24
DURATION = 5.0
N = int(FPS * DURATION)


def ken_burns(src: Path, out_mp4: Path, zoom_end=1.18, pan=(0.15, -0.08)):
    img = Image.open(src).convert("RGB")
    scale = max(W / img.width, H / img.height) * 1.25
    base = img.resize((int(img.width * scale), int(img.height * scale)), Image.Resampling.LANCZOS)
    frames_dir = Path(tempfile.mkdtemp(prefix="kb_"))
    try:
        for i in range(N):
            t = i / (N - 1)
            z = 1.0 + (zoom_end - 1.0) * t
            cw, ch = int(W * z), int(H * z)
            max_x = max(0, base.width - cw)
            max_y = max(0, base.height - ch)
            x = int(max_x * (0.5 + pan[0] * (t - 0.5) * 2))
            y = int(max_y * (0.5 + pan[1] * (t - 0.5) * 2))
            x = max(0, min(x, max_x))
            y = max(0, min(y, max_y))
            crop = base.crop((x, y, x + cw, y + ch)).resize((W, H), Image.Resampling.LANCZOS)
            crop.save(frames_dir / f"f{i:04d}.jpg", quality=88)
        pattern = str(frames_dir / "f%04d.jpg")
        cmd = [
            ffmpeg,
            "-y",
            "-framerate",
            str(FPS),
            "-i",
            pattern,
            "-c:v",
            "libx264",
            "-pix_fmt",
            "yuv420p",
            "-movflags",
            "+faststart",
            "-crf",
            "23",
            str(out_mp4),
        ]
        subprocess.run(cmd, check=True, capture_output=True)
        print("wrote", out_mp4, out_mp4.stat().st_size)
    finally:
        shutil.rmtree(frames_dir, ignore_errors=True)


tmp_parts = []
for name, pan, zoom in [
    ("sim", (0.18, -0.1), 1.2),
    ("mentor", (-0.12, 0.08), 1.16),
    ("hardware", (0.1, 0.12), 1.22),
]:
    out = out_dir / f"edinnoverse-{name}.mp4"
    ken_burns(scenes[name], out, zoom_end=zoom, pan=pan)
    tmp_parts.append(out)

combo_out = out_dir / "edinnoverse-stories.mp4"
list_file = out_dir / "_concat.txt"
list_file.write_text("\n".join(f"file '{p.resolve().as_posix()}'" for p in tmp_parts), encoding="utf-8")
cmd = [ffmpeg, "-y", "-f", "concat", "-safe", "0", "-i", str(list_file), "-c", "copy", str(combo_out)]
subprocess.run(cmd, check=True, capture_output=True)
list_file.unlink(missing_ok=True)
print("wrote", combo_out, combo_out.stat().st_size)
print("done")
