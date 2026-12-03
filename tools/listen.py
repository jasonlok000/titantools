"""Draws assets/listen.png, step 2's listening picture (mockup D): a keyboard in a dashed orange ring, with room at the bottom
right for the pressed key's cap (lib/keycaps.ts), which step 2 lays over it.

Run from the repo root: python3 tools/listen.py (needs Pillow).
"""

from PIL import Image, ImageDraw

SUPERSAMPLE = 4
SIZE = 360
ORANGE = (239, 128, 78, 255)
MUTED = (153, 145, 138, 255)

S = SUPERSAMPLE
image = Image.new("RGBA", (SIZE * S, SIZE * S), (0, 0, 0, 0))
draw = ImageDraw.Draw(image)

# The dashed ring, centred, so the cap at the bottom right sits on its edge.
c = SIZE * S / 2
r = SIZE * 0.36 * S
width = 7 * S
dashes = 28
for i in range(dashes):
    start = i * 360 / dashes
    draw.arc((c - r, c - r, c + r, c + r), start, start + 360 / dashes * 0.55, fill=ORANGE, width=width)

# The keyboard: a rounded outline, three rows of keys and a space bar.
kw, kh = 150 * S, 96 * S
x0, y0 = c - kw / 2, c - kh / 2
line = 9 * S
draw.rounded_rectangle((x0, y0, x0 + kw, y0 + kh), radius=16 * S, outline=MUTED, width=line)
key = 12 * S
for row, count in enumerate((6, 6)):
    y = y0 + 24 * S + row * 22 * S
    step = (kw - 44 * S) / (count - 1)
    for k in range(count):
        x = x0 + 22 * S + k * step
        draw.rectangle((x - key / 2, y - key / 2, x + key / 2, y + key / 2), fill=MUTED)
draw.rounded_rectangle((c - 40 * S, y0 + 70 * S - key / 2, c + 40 * S, y0 + 70 * S + key / 2), radius=3 * S, fill=MUTED)

image.resize((SIZE, SIZE), Image.LANCZOS).save("assets/listen.png", optimize=True)
