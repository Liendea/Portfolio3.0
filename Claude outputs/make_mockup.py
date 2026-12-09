"""Browser-window scroll mockup from a full-page screenshot.
Usage: python3 make_mockup.py page.jpg out.mp4
"""
import subprocess
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

SRC, OUT = sys.argv[1], sys.argv[2]
W, H, FPS, SUB = 1600, 1000, 30, 4  # SUB = subframes averaged per frame (motion blur)
URL = 'valhallkampcenter.se'

# Window geometry (matches the earlier Valhall mockup)
WX0, WY0, WX1, WY1 = 220, 120, 1380, 890
BAR = 45
CX0, CY0 = WX0, WY0 + BAR
CW, CH = WX1 - WX0, WY1 - CY0
R = 14

# Section rules found in the screenshot (page px), stop a bit above each
RULES = [877, 2202, 3238, 4489, 5290, 6086, 6864, 99999]  # last: Första passet + footer (clamped to bottom)
OFFSET = 110

page = Image.open(SRC).convert('RGB')
scale = CW / page.width
page = page.resize((CW, round(page.height * scale)), Image.LANCZOS)
P = np.asarray(page).astype(np.float32)
max_scroll = P.shape[0] - CH
stops = [0] + [min(max_scroll, round((r - OFFSET) * scale)) for r in RULES]

# ---- timeline: (t_start, t_end, from, to) ----
HOLD_FIRST, MOVE, HOLD, BACK, HOLD_END = 1.6, 1.0, 1.4, 1.3, 0.5
segs, t = [], HOLD_FIRST
for a, b in zip(stops, stops[1:]):
    segs.append((t, t + MOVE, a, b))
    t += MOVE + HOLD
segs.append((t, t + BACK, stops[-1], 0))
DURATION = t + BACK + HOLD_END


def ease(x):  # easeInOutCubic
    return 4 * x ** 3 if x < 0.5 else 1 - (-2 * x + 2) ** 3 / 2


def ease_back(x):  # quicker start for the jump back to top
    return 1 - (1 - x) ** 4


def scroll_at(time):
    pos = 0.0
    for i, (t0, t1, a, b) in enumerate(segs):
        if time < t0:
            return pos
        e = ease_back if i == len(segs) - 1 else ease
        pos = b if time >= t1 else a + (b - a) * e((time - t0) / (t1 - t0))
    return pos


# ---- static chrome, drawn at 2x for antialiasing ----
S = 2
font = ImageFont.truetype('/usr/share/fonts/opentype/inter/Inter-Medium.otf', 14 * S)

bg = Image.new('RGB', (W * S, H * S), (15, 15, 15))
glow = Image.new('L', (W * S, H * S), 0)
ImageDraw.Draw(glow).rounded_rectangle([(WX0 - 40) * S, (WY0 - 20) * S, (WX1 + 40) * S, (WY1 + 40) * S], R * S, fill=255)
glow = glow.filter(ImageFilter.GaussianBlur(90 * S))
bg.paste(Image.new('RGB', bg.size, (34, 28, 14)), mask=glow.point(lambda v: v * 0.55))
shadow = Image.new('L', bg.size, 0)
ImageDraw.Draw(shadow).rounded_rectangle([WX0 * S, (WY0 + 18) * S, WX1 * S, (WY1 + 18) * S], R * S, fill=200)
shadow = shadow.filter(ImageFilter.GaussianBlur(30 * S))
bg.paste(Image.new('RGB', bg.size, (0, 0, 0)), mask=shadow)

d = ImageDraw.Draw(bg)
d.rounded_rectangle([WX0 * S, WY0 * S, WX1 * S, WY1 * S], R * S, fill=(28, 28, 28), outline=(52, 52, 52), width=S)
for i, col in enumerate([(255, 95, 87), (254, 188, 46), (40, 200, 64)]):
    cx, cy = (WX0 + 22 + i * 20) * S, (WY0 + 23) * S
    d.ellipse([cx - 6 * S, cy - 6 * S, cx + 6 * S, cy + 6 * S], fill=col)
pill = [(800 - 180) * S, (WY0 + 11) * S, (800 + 180) * S, (WY0 + 35) * S]
d.rounded_rectangle(pill, 7 * S, fill=(44, 44, 44))
tw = d.textlength(URL, font=font)
tx = 800 * S - tw / 2 + 8 * S
d.text((tx, (WY0 + 23) * S), URL, font=font, fill=(205, 205, 205), anchor='lm')
lx, ly = tx - 16 * S, (WY0 + 23) * S  # padlock
d.rounded_rectangle([lx - 4 * S, ly - 1 * S, lx + 4 * S, ly + 6 * S], 1 * S, fill=(170, 170, 170))
d.arc([lx - 3 * S, ly - 7 * S, lx + 3 * S, ly + 2 * S], 180, 360, fill=(170, 170, 170), width=int(1.5 * S))
bg = bg.resize((W, H), Image.LANCZOS)
BG = np.asarray(bg).astype(np.float32)

# Content mask: rounded bottom corners
m = Image.new('L', (CW * S, CH * S), 0)
ImageDraw.Draw(m).rounded_rectangle([0, -R * S, CW * S - 1, CH * S - 1], R * S, fill=255)
MASK = (np.asarray(m.resize((CW, CH), Image.LANCZOS)).astype(np.float32) / 255)[..., None]

THUMB = max(40, round(CH * CH / P.shape[0]))


def render(pos):
    y = int(round(pos))
    view = P[y:y + CH].copy()
    # overlay scrollbar
    ty = 4 + round((CH - THUMB - 8) * (pos / max_scroll))
    view[ty:ty + THUMB, CW - 9:CW - 4] = view[ty:ty + THUMB, CW - 9:CW - 4] * 0.35 + 150 * 0.65
    return view


ff = subprocess.Popen([
    'ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
    '-an', '-c:v', 'libx264', '-crf', '26', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', OUT,
], stdin=subprocess.PIPE)

frames = round(DURATION * FPS)
for f in range(frames):
    acc = np.zeros((CH, CW, 3), np.float32)
    for s in range(SUB):
        acc += render(scroll_at((f + s / SUB) / FPS))
    frame = BG.copy()
    region = frame[CY0:CY0 + CH, CX0:CX0 + CW]
    frame[CY0:CY0 + CH, CX0:CX0 + CW] = region * (1 - MASK) + (acc / SUB) * MASK
    ff.stdin.write(np.clip(frame, 0, 255).astype(np.uint8).tobytes())
ff.stdin.close()
ff.wait()
print(f'{frames} frames, {DURATION:.1f}s, stops={stops}')
