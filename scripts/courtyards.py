"""Classify exposed ground from a north-up terrain ID pass (RGB magenta).
3 px/m, east -300..900, south -400..200. Hide vegetation and activity.
Use the same overhead projection for all geometry, including masked roads.
"""
import sys
from pathlib import Path
import numpy as np
from scipy import ndimage as nd
from PIL import Image

root = Path(__file__).resolve().parents[1] / 'public/data'
pixels = np.asarray(Image.open(sys.argv[1]).convert('RGB'))
assert pixels.shape == (1800, 3600, 3)
r, g, b = pixels.transpose(2, 0, 1)
visible = (r > 245) & (g < 10) & (b > 245)
mask = visible.reshape(600, 3, 1200, 3).sum((1, 3)) >= 5
labels, count = nd.label(mask)
sizes = np.bincount(labels.ravel())[1:]
print(count, 'patches;', (sizes >= 25).sum(), 'at least 25 square metres;', mask.sum(), 'cells')

# SWISSIMAGE is north-up. Infer planting from green dominance, even under
# tree shadows. Suppress isolated pixels of vehicles and painted roofs.
photo = Image.open(root / 'centre.jpg').resize((1400, 800))
red, green, blue = np.asarray(photo, dtype=float)[:600, :1200].transpose(2, 0, 1)
lawn = nd.gaussian_filter(green - np.maximum(red, blue), 1.35) > 2
lawn = nd.binary_closing(lawn, iterations=2)
# Light mineral clearings in the eastern waterfront park.
z, x = np.indices(mask.shape)
gravel = (x > 900) & (z > 135) & (nd.gaussian_filter(red, 2) > 133)
classes = np.where(mask, np.where(lawn, 2, np.where(gravel, 3, 1)), 0)
image = Image.fromarray(classes.astype('uint8'), mode='P')
image.putpalette([c for c in (0, 85, 170, 255) for _ in range(3)])
image.save(root / 'courtyards.png', bits=2, optimize=True)
