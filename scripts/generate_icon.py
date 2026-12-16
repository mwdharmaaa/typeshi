#!/usr/bin/env python3
"""Generate Typeshi application icons in standard PNG sizes and an ICO bundle."""

import os
from PIL import Image, ImageDraw


def draw_typeshi_icon(size: int = 512) -> Image.Image:
    scale = size / 512.0
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)

    def box(values: list[int]) -> list[int]:
        return [int(round(value * scale)) for value in values]

    def width(value: int) -> int:
        return max(1, int(round(value * scale)))

    # Deep monochrome tile with a hairline edge to match the studio chrome.
    draw.rounded_rectangle(box([24, 24, 488, 488]), radius=int(round(104 * scale)), fill=(10, 10, 10, 255))
    draw.rounded_rectangle(
        box([34, 34, 478, 478]),
        radius=int(round(96 * scale)),
        outline=(46, 46, 46, 255),
        width=width(8),
    )

    # Prompt chevron on the left.
    chevron = [box([170, 196]), box([252, 256]), box([170, 316])]
    draw.line(chevron, fill=(229, 229, 229, 255), width=width(34), joint="curve")
    for x, y in (chevron[0], chevron[2]):
        radius = width(17)
        draw.ellipse([x - radius, y - radius, x + radius, y + radius], fill=(229, 229, 229, 255))

    # Solid caret cursor block on the right.
    draw.rounded_rectangle(box([284, 184, 362, 330]), radius=int(round(18 * scale)), fill=(229, 229, 229, 255))
    draw.rounded_rectangle(box([286, 290, 360, 342]), radius=int(round(16 * scale)), fill=(115, 115, 115, 255))

    return img


def main() -> None:
    assets_dir = os.path.join(os.path.dirname(__file__), "..", "assets", "logo")
    os.makedirs(assets_dir, exist_ok=True)
    master = draw_typeshi_icon(512)
    master_path = os.path.join(assets_dir, "logo.png")
    master.save(master_path, "PNG")
    print(f"Saved: {master_path} (512x512)")

    sizes = [256, 128, 64, 48, 32, 16]
    for size in sizes:
        resized = master.resize((size, size), Image.Resampling.LANCZOS)
        resized.save(os.path.join(assets_dir, f"logo-{size}.png"), "PNG")

    master.save(
        os.path.join(assets_dir, "logo.ico"),
        format="ICO",
        sizes=[(256, 256), (128, 128), (64, 64), (48, 48), (32, 32), (16, 16)],
    )


if __name__ == "__main__":
    main()
