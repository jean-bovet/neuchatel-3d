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


def exposure(path, width, height):
    pixels = np.asarray(Image.open(path).convert('RGB'))
    assert pixels.shape == (height * 3, width * 3, 3)
    r, g, b = pixels.transpose(2, 0, 1)
    visible = (r > 245) & (g < 10) & (b > 245)
    return visible.reshape(height, 3, width, 3).sum((1, 3)) >= 5


def planting(photo):
    red, green, blue = np.asarray(photo, dtype=float).transpose(2, 0, 1)
    lawn = nd.gaussian_filter(green - np.maximum(red, blue), 1.35) > 2
    return nd.binary_closing(lawn, iterations=2)


# Centres in model metres in the same order as courtFinish.
# Each ID render is 1200 by 840, north up.
districts = [(-2040, 940), (-1630, 90), (1940, -1220),
             (2790, -2030), (-940, -1110), (-870, 250)]


# Approximate SWISSIMAGE traces in metres from the window's NW corner.
# Restrict roof infill to missing buildings around the two reviewed streets.
traces = {
    2: {
        'roof': [
            [(343, 113), (364, 98), (371, 109), (349, 125)],
            [(380, 90), (399, 96), (389, 145), (370, 139)],
        ],
        'garden': [[(338, 115), (344, 113), (353, 128), (338, 132)]],
        'hard': [
            [(89, 117), (167, 78), (182, 108), (105, 149)],
            [(162, 126), (189, 113), (196, 126), (170, 139)],
            [(96, 236), (160, 210), (171, 235), (108, 265)],
            [(161, 209), (194, 193), (202, 211), (170, 229)],
            [(333, 109), (377, 77), (378, 88), (360, 104), (338, 115)],
        ],
    },
    3: {
        'roof': [
            [(126, 174), (171, 149), (181, 165), (135, 191)],
            [(148, 135), (194, 108), (204, 124), (157, 150)],
            [(204, 99), (233, 81), (244, 96), (213, 114)],
            [(269, 96), (286, 85), (295, 101), (278, 111)],
        ],
        'garden': [
            [(99, 101), (130, 87), (141, 119), (108, 138)],
            [(133, 193), (204, 151), (210, 162), (139, 206)],
            [(284, 83), (312, 67), (320, 83), (294, 99)],
        ],
        'hard': [[(119, 143), (147, 132), (156, 150), (130, 163)]],
    },
}


def district_planting(photo, mask, index):
    """Do not treat the colour of a missing building as its ground finish."""
    from PIL import ImageDraw

    red, green, blue = np.asarray(photo, dtype=float).transpose(2, 0, 1)
    lawn = planting(photo)
    # Straw-coloured lawn adjoining live grass. Require yellow rather than
    # orange (clay courts, tile roofs), or neutral grey (asphalt, gravel).
    dry = (green > 105) & (green - blue > 18) & (red - green < .72 * (green - blue))
    lawn |= dry & (nd.distance_transform_edt(~lawn) <= 8)
    layers = {key: Image.new('1', photo.size) for key in ('roof', 'garden', 'hard')}
    for layer, polygons in traces.get(index, {}).items():
        for ring in polygons:
            ImageDraw.Draw(layers[layer]).polygon(ring, fill=1)

    lawn |= np.asarray(layers['garden'])
    hard = np.asarray(layers['hard'])
    lawn &= ~hard
    roofs = np.asarray(layers['roof'])
    missing = roofs & mask
    if missing.any():
        # Ignore roof edges too. Estimate the continuation of the surroundings
        # from exposed neighbours, with no vote from roofs or masked streets.
        ground = mask & ~nd.binary_dilation(roofs, iterations=2)
        votes = nd.gaussian_filter(ground * np.where(lawn, 1., -1.), 12)
        lawn[missing] = votes[missing] > 0

    # Round off single-cell teeth before the viewer's bilinear interpolation.
    return nd.gaussian_filter(lawn.astype(float), 1.4) >= .5, hard


def district_maps(renders, cache):
    import json
    from roof_materials import tile
    from PIL import ImageDraw

    vines = json.loads((root / 'vegetation.json').read_text())['vineyards']
    atlas = np.zeros((140, 1200), dtype=np.uint8)
    for i, (cx, cz) in enumerate(districts):
        mask = exposure(renders / f'{i}.png', 400, 280)
        x, z = cx - 200, cz - 140
        west, north = 2561200 + x, 1204500 - z
        photo = Image.new('RGB', (400, 280))
        for e in range(west // 1000, (west + 399) // 1000 + 1):
            for n in range((north - 280) // 1000, (north - 1) // 1000 + 1):
                dx, dz = 1000 * e - west, north - 1000 * (n + 1)
                if (e, n) == (2564, 1206):
                    # Eastern 190 m of Dîme, beyond the roof survey cache.
                    with Image.open(root / 'orthophoto-4k.jpg') as src:
                        a, b = src.width / 6000, src.height / 5000
                        crop = ((x + dx + 3000) * a, (z + 2500) * b,
                                (x + 3400) * a, (z + 2780) * b)
                        photo.paste(src.resize((400 - dx, 280), box=crop), (dx, 0))
                else:
                    rgb = tile(cache, e, n).transpose(1, 2, 0)
                    photo.paste(Image.fromarray(rgb).resize((1000, 1000)), (dx, dz))

        lawn, hard = district_planting(photo, mask, i)
        plots = Image.new('1', photo.size)
        for ring in vines:
            ImageDraw.Draw(plots).polygon([(u - x, v - z) for u, v in ring], fill=1)
        # Keep the nearest exposed finish under walls and simplified buildings.
        # Do not propagate across whole blocks or through broad car parks.
        distance, nearest = nd.distance_transform_edt(~mask, return_indices=True)
        lawn = np.where(distance <= 3, lawn[tuple(nearest)], lawn) | np.asarray(plots)
        lawn &= ~hard
        cells = 2 * mask.astype(np.uint8) + lawn
        print(i, 'exposed', mask.sum(), 'grass', (mask & lawn).sum())
        for row in range(2):
            for col in range(2):
                atlas[:, i * 200:(i + 1) * 200] |= cells[row::2, col::2] << (4 * row + 2 * col)
    (root / 'district-courts.bin').write_bytes(atlas.tobytes())


if sys.argv[1] == '--districts':
    district_maps(Path(sys.argv[2]), Path(sys.argv[3]))
    sys.exit()

mask = exposure(sys.argv[1], 1200, 600)
labels, count = nd.label(mask)
sizes = np.bincount(labels.ravel())[1:]
print(count, 'patches;', (sizes >= 25).sum(), 'at least 25 square metres;', mask.sum(), 'cells')

# SWISSIMAGE is north-up. Infer planting from green dominance, even under
# tree shadows. Suppress isolated pixels of vehicles and painted roofs.
photo = Image.open(root / 'centre.jpg').resize((1400, 800))
red = np.asarray(photo, dtype=float)[:600, :1200, 0]
lawn = planting(photo.crop((0, 0, 1200, 600)))
# Light mineral clearings in the eastern waterfront park.
z, x = np.indices(mask.shape)
gravel = (x > 900) & (z > 135) & (nd.gaussian_filter(red, 2) > 133)
classes = np.where(mask, np.where(lawn, 2, np.where(gravel, 3, 1)), 0)
image = Image.fromarray(classes.astype('uint8'), mode='P')
image.putpalette([c for c in (0, 85, 170, 255) for _ in range(3)])
image.save(root / 'courtyards.png', bits=2, optimize=True)
