# Regional aerial imagery

`regional-orthophoto.jpg` is an original SWISSIMAGE WMS mosaic from the Federal Office of Topography, **© swisstopo**, acquired 15 December 2026.

LV95 / EPSG:2056 bounds: west 2550000, south 1195000, east 2570000, north 1215000. Image 4096×4096 pixels, approximately 4.883 metres per pixel. Image top is north. Relative to the scene origin E 2561200 N 1204500, use u=(x+11200)/20000 and v=1−(z+10500)/20000 for Three.js UVs. This is rendered aerial imagery, not a dated single survey or original-resolution orthophoto. Missing coverage must not be interpreted as white ground material.

Reproduce with `.venv/bin/python scripts/download/regional-imagery.py`. The single 20 km request returned HTTP 504; the script instead requests four georeferenced 10 km quadrants at 2048² each and joins their matching pixel grids using Rasterio, retaining the exact 4096² extent and resolution. Raw quadrants are cached outside Git. The script records exact WMS parameters; existing geographic inputs are unchanged.

[Official source WMS](https://wms.geo.admin.ch/) · [swisstopo free-geodata terms](https://www.swisstopo.admin.ch/en/terms-of-use-free-geodata-and-geoservices). Retain **© swisstopo** in scene credits and exported images, following LICENSES.md.
