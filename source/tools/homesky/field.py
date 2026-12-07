"""A deep-field texture for the background of the constellation charts (art/home/field.webp): only faint, randomly placed
stars and a soft haze, so no real star is drawn in the wrong place; the chart draws the real stars on top."""
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
W, H = 1800, 1100
rng = np.random.default_rng(11)
img = np.zeros((H, W, 3)); img[:] = np.array([4, 7, 15]) / 255
# haze
n = rng.random((H // 40 + 2, W // 40 + 2)); n = np.array(Image.fromarray((n * 255).astype(np.uint8)).resize((W, H), Image.BICUBIC)) / 255
img += (gaussian_filter(n, 30) ** 2)[..., None] * np.array([.05, .05, .08])
L = np.zeros((H, W, 3))
for _ in range(26000):
    x, y = rng.integers(0, W), rng.integers(0, H); m = rng.uniform(7.5, 10.5)
    t = rng.uniform(0, 1); col = np.array([.75 + .25 * t, .8 + .1 * t, 1 - .25 * t])
    L[y, x] += col * 10 ** (-0.4 * (m - 1.5))
img += np.tanh(np.stack([gaussian_filter(L[..., k], .7) for k in range(3)], -1) * 60) * .75
Image.fromarray((np.clip(img, 0, 1) * 255).astype(np.uint8)).save('field.webp', quality=78)
