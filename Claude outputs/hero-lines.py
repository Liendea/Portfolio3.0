import numpy as np
from PIL import Image, ImageOps, ImageFilter

SRC = '/mnt/user-data/uploads/6f59f5c1-image.png'
W, H = 3840, 2160
PORTRAIT_H = 0.70

# --- same composition as before: B&W portrait, lots of space, white top fading to black
src = Image.open(SRC).convert('RGB').crop((0, 0, 4630, 6176))
g = ImageOps.autocontrast(ImageOps.grayscale(src), cutoff=1)
a = np.asarray(g).astype(np.float32) / 255
a = np.clip((a - 0.5) * 1.25 + 0.5, 0, 1)
wall = np.median(a[: a.shape[0] // 6, : a.shape[1] // 6])
a = np.clip(a / (wall * 0.9), 0, 1) ** 1.35  # wall and near-wall tones -> pure white  # wall -> pure white, darker mids for the face
ph = int(H * PORTRAIT_H); pw = int(src.width * ph / src.height)
P = np.asarray(Image.fromarray((a * 255).astype(np.uint8)).resize((pw, ph), Image.LANCZOS)).astype(np.float32) / 255
y = np.linspace(0, 1, H)[:, None]
fade = np.zeros_like(y)  # plain white page around the portrait
canvas = np.repeat(1 - fade, W, axis=1)
x0, y0 = (W - pw) // 2, H - ph
mask = np.ones((ph, pw), np.float32)
f = int(pw * 0.18); r = np.linspace(0, 1, f) ** 1.5
mask[:, :f] *= r; mask[:, -f:] *= r[::-1]
t = int(ph * 0.12); mask[:t] *= (np.linspace(0, 1, t) ** 1.5)[:, None]
reg = canvas[y0:y0 + ph, x0:x0 + pw]
canvas[y0:y0 + ph, x0:x0 + pw] = reg * (1 - mask) + P * mask
canvas = np.clip(canvas * (1 - fade), 0, 1)

def save(arr, name):
    img = Image.fromarray((np.clip(arr, 0, 1) * 255).astype(np.uint8))
    img.save(f'/mnt/user-data/outputs/{name}.jpg', quality=90, optimize=True, progressive=True)
    img.resize((1600, 900), Image.LANCZOS).save(f'/tmp/hero/{name}-preview.jpg', quality=85)

# --- A: tone lines. Each band takes the average tone of the image under it (per row,
# softened vertically), drawn as a line with a thin gap in the background tone.
BAND, LINE = 18, 13
bands = W // BAND
tone = canvas[:, : bands * BAND].reshape(H, bands, BAND).mean(axis=2)
tone = np.asarray(Image.fromarray((tone * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(radius=(0, 3)))).astype(np.float32) / 255
A = np.repeat(1 - fade, W, axis=1) * 0 + canvas.mean() * 0  # placeholder
gap = np.repeat(np.clip(1 - fade, 0, 1), W, axis=1)          # gaps: plain background
A = gap.copy()
for i in range(bands):
    s = i * BAND + (BAND - LINE) // 2
    A[:, s:s + LINE] = tone[:, i:i + 1]
save(A, 'hero-lines-tone')

# --- B: line halftone. Black lines on white; each line is wider where the image is dark.
BAND_B = 16
bands_b = W // BAND_B
dark = 1 - canvas[:, : bands_b * BAND_B].reshape(H, bands_b, BAND_B).mean(axis=2)
dark = np.asarray(Image.fromarray((dark * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(radius=(0, 2)))).astype(np.float32) / 255
SS = 4  # supersample horizontally for smooth line edges
xs = (np.arange(BAND_B * SS) + 0.5) / SS - BAND_B / 2  # position across a band, centred
B = np.ones((H, bands_b * BAND_B * SS), np.float32)
minw, maxw = 0.0, BAND_B * 0.92
for i in range(bands_b):
    w = minw + dark[:, i:i + 1] * (maxw - minw)            # (H,1) line width
    inside = (np.abs(xs)[None, :] <= w / 2).astype(np.float32)
    B[:, i * BAND_B * SS:(i + 1) * BAND_B * SS] = 1 - inside
B = np.asarray(Image.fromarray((B * 255).astype(np.uint8)).resize((bands_b * BAND_B, H), Image.LANCZOS)).astype(np.float32) / 255
B = np.pad(B, ((0, 0), (0, W - B.shape[1])), constant_values=1)
save(B, 'hero-lines-halftone')
print('ok')
