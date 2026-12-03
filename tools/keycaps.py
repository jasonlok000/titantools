"""Draws the key cap pictures in assets/keys (lib/keycaps.ts): one per key that can hold an action, in Inter on a dark key.

Run from the repo root: python3 tools/keycaps.py (needs Pillow).
"""
import string

from PIL import Image, ImageDraw, ImageFont

FONT = "assets/fonts/Inter-Medium.otf"
SUPERSAMPLE = 4
SIZE = 128

caps = {c.lower(): c for c in string.ascii_uppercase}
caps.update({"space": "Space", "enter": "Enter", "backspace": "Backspace", "shift": "Shift", "alt": "Alt", "sym": "Sym",
             "fn": "fn", "back": "Back", "square": "Square"})

S = SUPERSAMPLE
for name, label in caps.items():
    image = Image.new("RGBA", (SIZE * S, SIZE * S), (0, 0, 0, 0))
    draw = ImageDraw.Draw(image)
    radius = 22 * S
    # The key's edge, thicker at the bottom, then its top.
    draw.rounded_rectangle((4 * S, 4 * S, (SIZE - 4) * S, (SIZE - 4) * S), radius=radius, fill=(58, 58, 58, 255))
    draw.rounded_rectangle((6 * S, 6 * S, (SIZE - 6) * S, (SIZE - 12) * S), radius=radius - 2 * S, fill=(38, 38, 38, 255))
    size = 64 if len(label) == 1 else 40
    while True:
        font = ImageFont.truetype(FONT, size * S)
        box = draw.textbbox((0, 0), label, font=font)
        if box[2] - box[0] <= 104 * S or size <= 14:
            break
        size -= 1
    width, height = box[2] - box[0], box[3] - box[1]
    x = (SIZE * S - width) / 2 - box[0]
    y = ((SIZE - 6) * S - height) / 2 - box[1]
    draw.text((x, y), label, font=font, fill=(255, 241, 230, 255))
    image.resize((SIZE, SIZE), Image.LANCZOS).save(f"assets/keys/{name}.png", optimize=True)
