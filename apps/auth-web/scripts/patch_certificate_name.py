"""Replace certificate recipient name and write journey-achieve.png."""

from __future__ import annotations

import os
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

SRC = Path(
    r"C:\Users\THIS PC\.cursor\projects\c-Users-THIS-PC-Desktop-Edinnoverse-Edinnoverse-platform"
    r"\assets\c__Users_THIS_PC_AppData_Roaming_Cursor_User_workspaceStorage_"
    r"766095b2a2e72b55457cd8218d290bfb_images_Certificate-c60544c8-51fc-4f5f-bfed-7e7f82f6656b.png"
)
OUT = Path(__file__).resolve().parents[1] / "public" / "journey" / "journey-achieve.png"

NEW_NAME = "Ayushi Shukla"
NAME_COLOR = (26, 43, 140)

# Tight band covering "Amit Kumar Sharma" script only
COVER = (290, 228, 740, 278)

FONT_CANDIDATES = [
    r"C:\Windows\Fonts\segoesc.ttf",
    r"C:\Windows\Fonts\georgiai.ttf",
    r"C:\Windows\Fonts\timesi.ttf",
    r"C:\Windows\Fonts\ariali.ttf",
    r"C:\Windows\Fonts\georgia.ttf",
]


def load_font(size: int) -> ImageFont.ImageFont:
    for path in FONT_CANDIDATES:
        if os.path.exists(path):
            try:
                return ImageFont.truetype(path, size)
            except OSError:
                continue
    return ImageFont.load_default()


def sample_paper(im: Image.Image, box: tuple[int, int, int, int]) -> tuple[int, int, int]:
    """Median of light pixels just above the name band (certificate paper)."""
    x0, y0, x1, _ = box
    pixels = im.load()
    samples: list[tuple[int, int, int]] = []
    for y in range(max(0, y0 - 18), y0 - 2):
        for x in range(x0 + 40, x1 - 40, 3):
            r, g, b = pixels[x, y]
            if (r + g + b) / 3 > 240:
                samples.append((r, g, b))
    if not samples:
        return (252, 252, 252)
    samples.sort(key=lambda c: sum(c))
    return samples[len(samples) // 2]


def erase_name(im: Image.Image, box: tuple[int, int, int, int], fill: tuple[int, int, int]) -> None:
    """Opaque paper fill — no soft mask (avoids ghost ink + white rectangle)."""
    draw = ImageDraw.Draw(im)
    draw.rectangle(box, fill=fill)


def main() -> None:
    im = Image.open(SRC).convert("RGB")
    fill = sample_paper(im, COVER)
    erase_name(im, COVER, fill)

    draw = ImageDraw.Draw(im)
    box_w = COVER[2] - COVER[0]
    box_h = COVER[3] - COVER[1]

    chosen = load_font(50)
    for size in range(58, 34, -1):
        f = load_font(size)
        bbox = draw.textbbox((0, 0), NEW_NAME, font=f)
        tw, th = bbox[2] - bbox[0], bbox[3] - bbox[1]
        if tw <= box_w - 24 and th <= box_h - 6:
            chosen = f
            break

    bbox = draw.textbbox((0, 0), NEW_NAME, font=chosen)
    tw, th = bbox[2] - bbox[0], bbox[3] - bbox[1]
    x = COVER[0] + (box_w - tw) // 2
    y = COVER[1] + (box_h - th) // 2 - 2
    draw.text((x, y), NEW_NAME, fill=NAME_COLOR, font=chosen)

    OUT.parent.mkdir(parents=True, exist_ok=True)
    im.save(OUT, "PNG", optimize=True)
    print(f"saved {OUT} ({im.size}) fill={fill} font={getattr(chosen, 'path', 'default')}")


if __name__ == "__main__":
    main()
