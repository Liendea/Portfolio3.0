import numpy as np
from PIL import Image, ImageOps, ImageFilter
from scipy import ndimage

SRC = '/mnt/user-data/uploads/6f59f5c1-image.png'
W, H = 3840, 2160
PORTRAIT_H = 0.70
BAND = 16
BG = 0.05    # near-black page (#0d0d0d)
INK = 0.90   # light lines (#e5e5e5-ish), a touch under pure white

SRC2 = '/mnt/user-data/uploads/b349d0aa-image.png'
src = Image.open(SRC2).convert('RGB').crop((330, 440, 1170, 1358))   # her head and shoulders
g = ImageOps.autocontrast(ImageOps.grayscale(src), cutoff=1)
a = np.asarray(g).astype(np.float32) / 255
a = np.clip((a - 0.5) * 1.3 + 0.5, 0, 1)

ph = int(H * PORTRAIT_H); pw = int(src.width * ph / src.height)
P = np.asarray(Image.fromarray((a * 255).astype(np.uint8)).resize((pw, ph), Image.LANCZOS)).astype(np.float32) / 255

# Person cut out with rembg (u2net_human_seg): the busy wall behind becomes the black page
from scipy import ndimage as ndi
m = Image.open('/tmp/hero/mask2.png').convert('L').crop((330, 440, 1170, 1358)).resize((pw, ph), Image.LANCZOS)
subject = ndi.gaussian_filter(np.asarray(m).astype(np.float32) / 255, 2)
def place(arr2d, fill):
    c = np.full((H, W), fill, np.float32)
    x0, y0 = (W - pw) // 2, H - ph
    c[y0:y0 + ph, x0:x0 + pw] = arr2d
    return c

def halftone(strength, name):
    """strength 0..1 per pixel -> light vertical lines on a dark page, wider where stronger"""
    bands = W // BAND
    s = strength[:, : bands * BAND].reshape(H, bands, BAND).mean(axis=2)
    s = np.asarray(Image.fromarray((np.clip(s, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(radius=(0, 2)))).astype(np.float32) / 255
    SS = 4
    xs = (np.arange(BAND * SS) + 0.5) / SS - BAND / 2
    out = np.full((H, bands * BAND * SS), BG, np.float32)
    for i in range(bands):
        w = s[:, i:i + 1] * BAND * 0.92
        inside = np.abs(xs)[None, :] <= w / 2
        out[:, i * BAND * SS:(i + 1) * BAND * SS] = np.where(inside, INK, BG)
    img = Image.fromarray((out * 255).astype(np.uint8)).resize((bands * BAND, H), Image.LANCZOS)
    arr = np.pad(np.asarray(img).astype(np.float32) / 255, ((0, 0), (0, W - bands * BAND)), constant_values=BG)
    img = Image.fromarray((arr * 255).astype(np.uint8))
    img.save(f'/mnt/user-data/outputs/{name}.jpg', quality=90, optimize=True, progressive=True)
    img.resize((1600, 900), Image.LANCZOS).save(f'/tmp/hero/{name}-preview.jpg', quality=85)

# Positive: bright skin = wide light lines, wall = nothing
halftone(place(P * subject, 0), 'hero-lines-dark-2')
# Negative: dark areas (shirt, cap, hair, eyes) = wide light lines
halftone(place((1 - P) * np.clip(subject * 1.2, 0, 1), 0), 'hero-lines-dark-negative-2')
print('ok')
