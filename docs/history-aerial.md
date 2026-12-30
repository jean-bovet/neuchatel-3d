# Port and Jeunes-Rives from above

The [City of Neuchâtel](https://www.neuchatelville.ch/sortir-et-decouvrir/nature/parc-des-jeunes-rives/un-peu-dhistoire)
dates the fill to 1960–1970. These views bracket the work and also show unrelated changes.

Both orthophotos are © swisstopo. Keep this credit visible under the
[source terms](https://www.swisstopo.admin.ch/en/terms-of-use-free-geodata-and-geoservices).
Use [SWISSIMAGE HIST 1946](https://www.swisstopo.admin.ch/en/orthoimage-swissimage-hist-1946)
only as an interactive [federal geoservice](https://www.geo.admin.ch/en/general-terms-of-use-fsdi).
The full dataset is unavailable for free download. No historical tiles in the
repository, map download or offline pack. One opening requests just the visible
24 tiles, four at a time, respecting HTTP caching. No prefetch or automatic
retries. Check aggregate traffic against FSDI fair use before scaling up.

The [LV95 capabilities](https://wmts.geo.admin.ch/EPSG/2056/1.0.0/WMTSCapabilities.xml)
give time 1946 and matrix 25 at 1 m per pixel. From E 2420000 N 1350000,
advance east by column and south by row in steps of 256 m. Columns 551–556,
rows 566–569 give E 2561056–2562592, N 1204080–1205104 (EPSG:2056).

The colour layer uses the existing SWISSIMAGE orthophoto-4k.jpg, north up,
with the 6000 × 5000 m bounds from scripts/geography.py. Its original WMS
request was undated. Checked against [the 2023 edition](https://wms.geo.admin.ch/?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ch.swisstopo.swissimage-product&TIME=2023&STYLES=&CRS=EPSG:2056&BBOX=2561000,1204100,2562600,1205000&WIDTH=1600&HEIGHT=900&FORMAT=image/jpeg)
on the waterfront. The same boats, building sites and shadows appear in both
images. Mean absolute grey difference was 3.1/255 after cropping the local
JPEG at pixel (1911, 1365), size 1092 × 615, and comparing at 400 × 225.
Recheck the edition if replacing the JPEG.

## Local alignment estimate

In a nominal LV95 overlay the old image appears slightly northwest of the new
one. For this comparison only, display the historic mosaic 8 m east and 3 m
south. Crop both to E 2561064–2562588 and N 1204085–1205101 at 1 m/pixel.
This translation is a visual estimate for the port area. It does not change
any surveyed geometry.

The table gives 1946 minus 2023 displacement in metres east and south.
Centres are pixel offsets east and south from E 2561056 N 1205104, before
cropping. Compare grey images blurred with a 1.5 pixel Gaussian, sampling
every second pixel within ±40 m of each centre. Maximise normalized cross
correlation over integer shifts up to 16 m per axis.

| Patch | Centre | Raw | Display |
| --- | --- | --- | --- |
| Place Pury | 200,680 | −6,−4 | 2,−1 |
| DuPeyrou garden paths | 539,239 | −7,−2 | 1,1 |
| West breakwater tip | 570,697 | −10,−3 | −2,0 |
| Harbour basin corner | 475,565 | −9,−3 | −1,0 |
| Quay bend west of port | 260,810 | −9,−2 | −1,1 |
| Old town street block | 320,475 | −4,−4 | 4,−1 |
| Inland block north of port | 630,395 | −7,−2 | 1,1 |
| Inland block east of port | 790,310 | −7,−1 | 1,2 |

The first four offsets average −8,−3. Across all eight patches RMS distance
falls from 8.1 to 2.2 m, with 4.1 m maximum residual. These are relative
matches on persistent features, including some roofs. Shadows, parallax and
reconstruction limit precision. A changed circular garden farther east gave
weak correlation and was excluded. No equivalent checks are possible on
the reclaimed land.
