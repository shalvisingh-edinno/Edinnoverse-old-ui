"""Remove near-white backgrounds from domain mascot PNGs (in-place)."""
from pathlib import Path

from PIL import Image

MODELS_DIR = Path(__file__).resolve().parent.parent / "public" / "assets" / "edinnoverse-image"
MASCOT_FILES = [
    "Aerospace.png",
    "Agri-Tech.png",
    "ai-it.png",
    "Automotive Tech.png",
    "Defence Tech.png",
    "Health Tech.png",
    "Smart Infra.png",
]


def alpha_for_pixel(r: int, g: int, b: int) -> int:
    spread = max(r, g, b) - min(r, g, b)
    lightness = (r + g + b) / 3

    if lightness >= 252 and spread <= 18:
        return 0
    if lightness >= 235 and spread <= 28:
        return max(0, int(255 - (lightness - 228) * 22))
    if lightness >= 210 and spread <= 35:
        return max(0, int(255 - (lightness - 200) * 6))
    return 255


def process_image(path: Path) -> None:
    image = Image.open(path).convert("RGBA")
    pixels = image.load()
    width, height = image.size

    for y in range(height):
        for x in range(width):
            r, g, b, a = pixels[x, y]
            new_alpha = min(a, alpha_for_pixel(r, g, b))
            pixels[x, y] = (r, g, b, new_alpha)

    image.save(path, "PNG", optimize=True)
    print(f"processed {path.name} ({width}x{height})")


def main() -> None:
    count = 0
    for name in MASCOT_FILES:
        file_path = MODELS_DIR / name
        if file_path.exists():
            process_image(file_path)
            count += 1
    print(f"Done. {count} mascot images updated.")


if __name__ == "__main__":
    main()
