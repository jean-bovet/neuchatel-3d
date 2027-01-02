# What is measured

Follow [the shared source and verification rules](contributing.md#choosing-evidence). The geography, building, terrain and regional imagery scripts share raw files under `~/.cache/neuchatel-3d` by default. Set `NEUCHATEL_CACHE` to an external directory for a fresh edition. Before regenerating imagery check whether the provider's RapidEye lake-centre attribution applies to the specific mosaic, including areas hidden by water. Verify cantonal licences per layer before importing.

### Live traffic

The [street network](traffic-network.md) uses OpenStreetMap directions and permissions.
[Cars and bicycles](road-users.md) represent illustrative traffic near the camera.
[Bus services](transn.md) use the Swiss timetable and mapped roads. The timetable
provides stops and times. Street paths, vehicle counts, lane positions, signal
phases and stops between rounded times are estimates.

### Playgrounds

The [Jardin anglais and Boine layouts](notes/playgrounds.md) use the existing SWISSIMAGE aerial and swissALTI3D terrain (© swisstopo), with equipment estimated from the author's photographs. The note records the image transform, placement adjustments and limits.

### Historical reconstruction

The History panel combines [dates for surviving buildings](time-blocks.md), [the changing waterfront](time-shore.md) and [roads, rail and vegetation](time-streets.md). From 1850 to 1946 the port and nearby districts follow historical accounts, with local estimates of the land exposed during the first correction of the Jura waters. The lake plane stays at 429 m LN02. The 1946 and 2023 aerials anchor the later reconstruction. Intermediate frames illustrate change between observations. The historical year is independent of the date used for sunlight.

The [Ostervald and Dufour details](time-shore.md#two-map-readings) guide the earlier port. The [Siegfried sheets](time-streets.md) indicate when street corridors are visible. The [1905 town plan](time-blocks.md) supplies evidence of built-up blocks. [Three town plans of 1826, 1861 and 1869–72](history-plans-1826-1872.md) date streets and fills between Ostervald and the first Siegfried sheet. Open **Historical sources → Maps** to inspect each image with or without the digitized lines. Registration and map scale limit the accuracy of individual features.

### Further historical sources

The [Historical sources page](https://neuchatel-3d.ch/sources.html), `sources.html`, opens without the 3D city and is shown over it by **History → Historical sources**. Its first section lists each source with its holder and what the model takes from it ([the list](../src/sources/list.ts)). It links to the collections and study below. Checked 1 January 2027. We use observations and links only. No scans or figures are served. The dates below describe photographs or prints, not upload dates. A print may depict an earlier scene. The study date is its publication year.

| Source and terms read | Wording on the record | Facts and links | If showing a thumbnail later |
| --- | --- | --- | --- |
| Walter Mittelholzer, [ETH-Bibliothek Zürich, Bildarchiv](https://www.e-pics.ethz.ch/de/ba_nutzungsbedingungen/) · “Die Bilder sind gemeinfrei.” | “Public Domain Mark 1.0” on each linked aerial | Yes to both | [Public domain mark](https://creativecommons.org/publicdomain/mark/1.0/), not a licence. Reuse where public domain. Include photographer, identifier and requested credit “ETH-Bibliothek Zürich, Bildarchiv”. |
| [Swiss National Library](https://www.nb.admin.ch/en/digitised-image-documents) · “freely usable images (public domain works)” | “This work is in the public domain” on each linked print | Yes to both | Reuse where public domain. Credit artist, library and shelfmark. |
| [Archives de l’État de Neuchâtel](https://www.ne.ch/themes/culture-et-patrimoine/archives-historiques/consultations-et-utilisation-des-archives) · 45PHO sample | “Creative Commons Attribution-Share Alike 2.0 France” | Yes to both | [CC BY-SA 2.0 FR](https://creativecommons.org/licenses/by-sa/2.0/fr/deed.en) permits copies, including commercial use. Credit author, title, archive and source, link the licence, note edits and share adaptations under the same licence. See qualification below. |
| Same archive · 63PHO sample | “This work is in the public domain” | Yes to both | Reuse where public domain. Credit photographer and archive. See qualification below. |
| [Bulletin](https://www.e-periodica.ch/journals/bsn-002) · [E-Periodica terms](https://www.e-periodica.ch/terms?lang=en) | “In Copyright” · “only permitted with the prior consent of the rights holders” | Cite facts and link to the article | Obtain permission first, even for small figures. |

The [Archives’ reading-room rules](https://www.ne.ch/sites/default/files/2025-11/OAEN_Dispositions.pdf#page=2) say “L'utilisation commerciale des reproductions de documents nécessite une autorisation écrite préalable de l'office des archives.” This is narrower than the Commons file notices. Clarify scope before commercial reproduction. The rules also request a source citation and a copy of publications.

**ETH aerials.** Each identifier links to its Commons file record. The ETH catalogue was unavailable for a cross-check of [000784](https://doi.org/10.3932/ethz-a-000341527) and [0682](https://doi.org/10.3932/ethz-a-000490738). The latter is titled *Neuenburg, Fabrik* on Commons and *Neuenburg, Port de la Maladière mit städtischem Gaswerk* in the DOI metadata. No file-level rights confirmed for LBS_MH03-0679 or LBS_MH03-0681. Both are excluded.

- 1919 · LBS_MH01 · Neuchâtel aus 800 m [000784](https://commons.wikimedia.org/?curid=54122152), aus 1000 m [000785](https://commons.wikimedia.org/?curid=54122092), Hafen v. W. aus 800 m [000786](https://commons.wikimedia.org/?curid=54122102), aus 700 m [000787](https://commons.wikimedia.org/?curid=54122120).
- 29 July 1925 · LBS_MH03 · Neuenburg, Reutter Fils, Poutrelles Charbons [0677](https://commons.wikimedia.org/?curid=56084574), [0678](https://commons.wikimedia.org/?curid=56084580) · Wäscherei/Blanchisserie [0680](https://commons.wikimedia.org/?curid=56084748) · Fabrik [0682](https://commons.wikimedia.org/?curid=56084914), [0683](https://commons.wikimedia.org/?curid=56084950), [0684](https://commons.wikimedia.org/?curid=56085037), [0686](https://commons.wikimedia.org/?curid=56084864) · École de Mécanique et d’horlogerie [0685](https://commons.wikimedia.org/?curid=56085076) · Depot der Tramlinie Neuenburg-Boudry [0687](https://commons.wikimedia.org/?curid=56084940).

**Swiss National Library prints.** HelveticArchives says “Permission required: Keine” for the four GS-GRAF-ANSI-NE entries and “Gemeinfrei” for Gugelmann. The latter restricts physical access to archive staff. No conflicting reproduction terms found.

- [GS-GUGE-MORITZ-B-4](https://commons.wikimedia.org/?curid=37702208) · Neuchâtel, von Süden · 1821 · [catalogue](https://www.helveticarchives.ch/detail.aspx?id=480534).
- [GS-GRAF-ANSI-NE-167](https://commons.wikimedia.org/?curid=130718053) · Port de Neuchatel · c. 1827 · [catalogue](https://www.helveticarchives.ch/detail.aspx?id=1370020).
- [GS-GRAF-ANSI-NE-164](https://commons.wikimedia.org/?curid=130717976) · Neuchatel Entrée du Port · c. 1830–1850 · [catalogue](https://www.helveticarchives.ch/detail.aspx?id=1369968).
- [GS-GRAF-ANSI-NE-140](https://commons.wikimedia.org/?curid=130717386) · Neuchatel, Ansichten von Burgen, Schlössern und Ruinen der Schweiz, Kanton Neuenburg (feuille 1) · 1840–1844 · [catalogue](https://www.helveticarchives.ch/detail.aspx?id=1368337).
- [GS-GRAF-ANSI-NE-168](https://commons.wikimedia.org/?curid=130718089) · Neuchatel, depuis le Tertre · c. 1850–1855 · [catalogue](https://www.helveticarchives.ch/detail.aspx?id=1370046).

**Archives de l’État de Neuchâtel photographs.** The two series have different rights statements in this sample.

- Bruder Frères, [45PHO-4.3](https://commons.wikimedia.org/?curid=104385688) · Le port de Neuchâtel vers 1870-1875.
- Victor Attinger, [45PHO-4.13](https://commons.wikimedia.org/?curid=107045093) · Le port de Neuchâtel en 1895-1896.
- Edouard Jungmann, [45PHO-4.14](https://commons.wikimedia.org/?curid=107082164) · Le port de Neuchâtel en 1912 · 13 May.
- Bruder Frères, [63PHO-5.3](https://commons.wikimedia.org/?curid=106904796) · Le lac de Neuchâtel gelé and [63PHO-5.4A](https://commons.wikimedia.org/?curid=106905387) · Le lac de Neuchâtel gelé-vue 2 du port · January–February 1880.

**Study.** Joël Amossé, Jean-Pierre Jelmini, Elena Havlicek, Edward A. D. Mitchell, Renée-Claire Le Bayon and Jean-Michel Gobat. [Mille ans d’extension urbaine à Neuchâtel : évolution des paysages et des sols](https://doi.org/10.5169/seals-515562). *Bulletin de la Société neuchâteloise des sciences naturelles* 134 (2014), 45–66. [University of Neuchâtel copy](https://libra.unine.ch/handle/123456789/29542), ETH Library Zurich, E-Periodica. The scan’s cover says “nur mit vorheriger Genehmigung der Rechteinhaber” for publishing images.

### Centre junctions, 29 December 2026

The second paint review uses [SWISSIMAGE](https://wms.geo.admin.ch/?SERVICE=WMS&REQUEST=GetMap&VERSION=1.3.0&LAYERS=ch.swisstopo.swissimage&STYLES=&CRS=EPSG:2056&BBOX=2561072,1204503,2561100,1204531&WIDTH=280&HEIGHT=280&FORMAT=image/jpeg) (© swisstopo, latest mosaic viewed 29 December 2026, flight dates unknown) and [OpenStreetMap crossing nodes](https://www.openstreetmap.org/node/8899216402) checked that day via overpass.osm.ch (© OpenStreetMap contributors, ODbL). The author's own photographs provided context. In the same local LV95 frame, two yield rows and a dashed yellow lane edge follow the aerial at Balance and Evole. Counts at Evole, Balance and Oriette fit the model widths. Hidden bars, line widths and spacing are estimates.

On [Evole](https://www.openstreetmap.org/way/43141412), [aerial bars](https://wms.geo.admin.ch/?SERVICE=WMS&REQUEST=GetMap&VERSION=1.3.0&LAYERS=ch.swisstopo.swissimage&STYLES=&CRS=EPSG:2056&BBOX=2560678,1204430,2560706,1204458&WIDTH=280&HEIGHT=280&FORMAT=image/jpeg) near the Régional junction have no matching marked node in the extract. The seven bars fit the sheet. The Parcs paint moves 1.75 m east onto the full road at the [width transition](https://www.openstreetmap.org/node/768912531). The [Ecluse](https://www.openstreetmap.org/node/476555302) group stops short of the steep building edge. Original ramps remain in place. Western bar counts, island gaps and the two groups of three triangles on [Alpes](https://www.openstreetmap.org/node/444593108) are fitted estimates.

At [Charles-Knapp](https://www.openstreetmap.org/node/369027174) the map tags both a zebra and a lowered kerb. [SWISSIMAGE](https://wms.geo.admin.ch/?SERVICE=WMS&REQUEST=GetMap&VERSION=1.3.0&LAYERS=ch.swisstopo.swissimage&STYLES=&CRS=EPSG:2056&BBOX=2561101,1205252,2561129,1205280&WIDTH=280&HEIGHT=280&FORMAT=image/jpeg) shows no bars across the open road, so the model keeps the ramp alone pending a field check. Gaps on Cadolles, Plan and Cassarde are estimated at 1.1 to 1.3 m within the existing 7 m ribbons. The model reduces the visible groups to three bars each and fits the uninterrupted crossings on Cassarde, Parcs and Rocher separately.

The [Louis-Favre approach](https://www.openstreetmap.org/way/113470168) uses the angled white stop line and yellow cycle lane edge visible on SWISSIMAGE, shortened to the narrower model road. The [Gare crossing](https://www.openstreetmap.org/node/417799955) leaves a painted gap. Bar counts on the upper approach, Côte and Fahys are fitted estimates.

On the Premier-Mars approach, the [Maladière](https://www.openstreetmap.org/node/286861877) advance triangle and yield line follow SWISSIMAGE. The blank strips here and at [Pierre-à-Mazel](https://www.openstreetmap.org/node/2481887450) compress visible islands to 1.1 m, with fewer bars to fit. Only paint changes.

The latest [SWISSIMAGE](https://wms.geo.admin.ch/?SERVICE=WMS&REQUEST=GetMap&VERSION=1.3.0&LAYERS=ch.swisstopo.swissimage&STYLES=&CRS=EPSG:2056&BBOX=2561640,1204745,2561705,1204810&WIDTH=650&HEIGHT=650&FORMAT=image/jpeg) mosaic available on that date (© swisstopo, flight dates unknown) shows the yellow crossing on [Faubourg du Lac](https://www.openstreetmap.org/way/160034760) southwest of Rue de l’Orangerie, the divided crossing on [Pierre-à-Mazel](https://www.openstreetmap.org/way/240451385) and the splitter outline on [Premier-Mars](https://www.openstreetmap.org/way/471108666). Positions use LV95 east minus 2,561,200 and 1,204,500 minus north, fitted to the existing road axes (© OpenStreetMap contributors, ODbL). Bar counts on Parcs, Rocher, Côte, Fontaine-André and [Fahys](https://www.openstreetmap.org/way/26211758) follow visible paint. Spans, spacing and obscured bars are estimated. The model compresses each divided crossing into a 7 m road. [RTN’s photograph](https://www.rtn.ch/rtn/Actualite/Region/20200206-Six-mois-de-travaux-sur-l-Avenue-du-Premier-Mars.html) (published 6 February 2020, reference only, rights retained by the photographer) shows an avenue crossing before works. It cannot establish the present island section. No height was inferred from the photographs. See also [Place Pury](places/place-pury.md).

### Roof colours

The roof triangles come from swissBUILDINGS3D 3.0 Beta, tile 1164-21.
Their colours are inferred from 14 [SWISSIMAGE DOP10](https://data.geo.admin.ch/api/stac/v1/collections/ch.swisstopo.swissimage-dop10)
tiles (2023 edition, © swisstopo). The catalogue dates the imagery to the
year. The script pins each tile by checksum, checks its LV95 grid and
averages the 10 cm RGB imagery onto a 25 cm grid, north up.

For each building we join the roof projections, inset the outline by
60 cm and take the median per channel after excluding dark pixels
(estimated luma below 48/255). Red, green and blue dominance, brightness
and the surveyed pitch suggest a finish. The tint follows the measured
hue by at most six sRGB levels per channel. Only the resulting linear
RGB bytes ship. One colour covers all slopes. Trees, displaced outlines,
dark panels and mixed materials can fool this approximation.

Of 3,863 roofs, 3,176 have an inferred finish (1,257 slate, 1,056 aged
tile, 480 gravel, 234 clay, 61 light membrane, 48 green and 40 solar).
The original ID colours remain on buildings over 30 m high (51), open
canopies (54), projections under 80 m² (493), roofs with over 35% dark
pixels (88) and one with too little inset area (under 16 pixels).
Landmark overrides and the existing central aerial detail still apply.

With the packages in `scripts/requirements.txt`, run
`python3 scripts/preprocess-buildings.py --roof-cache "$HOME/.cache/neuchatel-roofs"`
on the packaged geometry. This also updates the building checksum in
the landmark data. Run `python3 scripts/validate-roof-materials.py` and
`python3 scripts/validate-landmarks.py`.
The cache stays outside the checkout. For a full survey rebuild, first
run the same preprocessor with `--source` and the external CityGML ZIP
instead of the cache argument, then run `node scripts/ground-walls.mjs`
until no buildings change. Apply the roof colours last so height checks
include the grounded walls.
### Conifers on the wooded slopes

Source: FOEN / BAFU, [Forest mix rate NFI](https://data.geo.admin.ch/api/stac/v1/collections/ch.bafu.landesforstinventar-waldmischungsgrad), 31 October 2023.
The Sentinel-1 and Sentinel-2 model estimates deciduous crown cover in 10 m cells across all stands.
It cannot identify species or count stems. The inferred types have no individual ground verification.

`scripts/forest_mix.py` reads the [national GeoTIFF](https://data.geo.admin.ch/ch.bafu.landesforstinventar-waldmischungsgrad/landesforstinventar-waldmischungsgrad/landesforstinventar-waldmischungsgrad_2056.tif)
at the final survey coordinates (LV95 east 2561200 + x, north 1204500 − z), including mapped points.
Run it after manual changes to the survey, then run `scripts/validate-forest-mix.py` with the packages in scripts/requirements.txt.
Both accept a local TIFF covering the complete 7 km square from E 2558000 to 2565000 and N 1202000 to 1209000. The sampler verifies the 2023 grid by SHA-256 of the north-first, little-endian signed 16-bit cells with missing cells set to −1. If it changes, check the edition and review the output before updating the pinned checksum.
Each character of `conifers` corresponds to one survey row. A 1 selects the conifer crown and darker colour.
The 6,428 trees at up to 25% deciduous cover get conifers, the 28,498 above 75% keep broadleaf crowns.
For the 15,263 in between, a stable draw based on position uses the deciduous percentage as the chance of a broadleaf crown.
This gives 13,533 inferred conifers. The 7,934 missing samples stay broadleaf without interpolation.
The 78 reservations for hand-placed trees use a zero placeholder. Estimated gap planting stays independent.
### Lake depth and shallow water

[swissBATHY3D](https://www.swisstopo.admin.ch/en/height-model-swissbathy3d)
© swisstopo, Lake Neuchâtel 2020, supplies 1 m lake-bed elevations in LV95 / LN02.
The product links to the [free geodata terms](https://www.swisstopo.admin.ch/en/terms-of-use-free-geodata-and-geoservices).
The standard swisstopo credit applies. No additional partner credit is specified for this product.
The [cantonal survey record](https://sitn.ne.ch/geoshop2_api/metadata/re45_zones_releve_sonar_lidar/html/)
describes sonar in 2012 and 2016 and bathymetric LiDAR in 2020 for water under 5 m.
These are gridded survey results. Individual cells may be interpolated.

Extract the 25 ASC files listed by the tile loop in `scripts/build-shore-distance.py`
from the [full ESRI grid archive](https://data.geo.admin.ch/ch.swisstopo.swissbathy3d/swissbathy3d_lacneuchatel/swissbathy3d_lacneuchatel_2056_5728.esriasciigrid.zip)
outside the project. Pass that directory to the script, then run
`python scripts/validate-shore-distance.py`. Each pixel samples the 1 m cell
containing its centre. The 1024 × 1024 grid spans E 2558200–2564200 and
N 1202000–1207000. The OSM lake polygon contains 500,298 centres.
Five lack elevations and use an approximate depth of one fifth of shore distance.

Depth is relative to the scene datum of 429 m, ignoring the 5 cm rendering
offset. Values below zero and above 12 m clamp to those limits. Green stores
depth in 255 steps and red retains shore distance for waves and foam.
The colour response and visibility of gravel are interpretations. The lake
stays opaque and the water level is fixed.

### Jeunes-Rives lawn shadows

The centre aerial is SWISSIMAGE © swisstopo. Beside the lawn north of
Café-bain, a dark strip along the west wall and dark lobes on the grass
remain when sun shadows are disabled. They disagree with the moving sun,
especially around noon. Compare these two views on 21 June at 08:00,
12:00 and 19:00 in clear weather and at 12:00 under overcast skies.

- Building `#v1/976,53,-290,1007,4,-310,44,12,2026-06-21,clear`
- Trees `#v1/1007,42,-236,1015,4,-273,44,12,2026-06-21,clear`

Six hand-traced masks approximate shade on grass. The offline correction
adds up to (49, 62, 30) in 8-bit sRGB, tapering over five pixels at the
edges and fading out as green reaches 96. This keeps local variation but
cannot recover the original unshaded colours. The narrow strip by the
wall, shade on paving and parts of the photographed crowns remain visible.
The correction is confined to a 272 × 304 pixel JPEG patch at (3840, 112)
from the top left. Re-encoding the patch can slightly change nearby pixels.
The normal phone build downsamples the corrected image.

Reproduce with project dependencies and libjpeg-turbo's `jpegtran` on macOS
or Linux. Use the original file, since applying the lift twice would bleach
the grass. The script checks its SHA-256.

```sh
git show 41d26f1:public/data/centre.jpg > original.jpg
node scripts/lift-lawn-shadows.mjs original.jpg > corrected.jpg
```

### Chemin de la Source

The [SWISSIMAGE photograph © swisstopo](https://wms.geo.admin.ch/?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap&LAYERS=ch.swisstopo.swissimage&STYLES=&SRS=EPSG:2056&BBOX=2559597,1204658,2559677,1204738&WIDTH=800&HEIGHT=800&FORMAT=image/jpeg)
shows the western cut alongside the road. Trees hide the eastern approach.
The 15.76 m crossing follows [911155436](https://www.openstreetmap.org/way/911155436),
between [268434655](https://www.openstreetmap.org/way/268434655) and
[911155435](https://www.openstreetmap.org/way/911155435) © OpenStreetMap contributors.
The [swisstopo profile](https://api3.geo.admin.ch/rest/services/profile.json?geom=%7B%22type%22%3A%22LineString%22%2C%22coordinates%22%3A%5B%5B2559624%2C1204707%5D%2C%5B2559627.53%2C1204696.55%5D%2C%5B2559628.98%2C1204696.31%5D%2C%5B2559644.24%2C1204700.25%5D%2C%5B2559647.13%2C1204701.07%5D%2C%5B2559651%2C1204716%5D%5D%7D&sr=2056&nb_points=48)
gives 520.8 m west, 523.4–524.0 m over the crossing and 519.1 m east (LN02).
The floor drops from 520.05 to 519.10 m to fit under the viewer’s smoothed road.
No ground-level photograph confirmed the western end or the floor. The 1.66 m wide rectangular opening,
2.6 m headroom, walls, slight adjustment to the western bend and continuous slopes
on the two mapped paths are estimates. The eastern descent rejoins the coarser wooded terrain.

The author's own photographs of July 2022, kept outside the project, show the east side. The slip road
[39752834](https://www.openstreetmap.org/way/39752834) stands on a concrete deck with an open edge.
Leaning ribs carry the edge from a low wall at the back of a shaded recess, the path passes through a gap
in that wall, and grass lies in front. The viewer's ground instead falls from the road in one smooth bank.
Along 22 m of the edge the bank is now cut back for 6 m, without changing the terrain data: the ground is
left out there and the passage draws the edge, the recess, five ribs and a lowered bank at 519.0 m that
falls to the old ground at its outer side. The tunnel lining stops at the back wall, 2.6 m inside the edge,
and the walking floor is unchanged. Measured or mapped: the east end of the crossing, the direction of
the slip road between its nodes 33 and 35, and the 519.1 m ground of the profile above. Estimates: a
straight edge through the mapped east end of the crossing, 3.5 m from the road axis; the 22 m shown of a
longer deck; the 1.25 m face; the 2.6 m recess; the 1 m wall; ribs 0.4 m wide about every 4.4 m; and the
earth faces that close the cut at both ends. The path is kept level where it leaves the lowered bank.
Colours are plain concrete, without the graffiti. A survey of the deck would replace these.

### Rue des Usines under the Moulin de la Voûte

Mapped as [1022328952](https://www.openstreetmap.org/way/1022328952) (`highway=footway`, `tunnel=yes`, no gate or access limit)
© OpenStreetMap contributors. It is a way through the ground floor of the mill at Rue des Usines 5, not a tunnel in the ground.
[Le Temps](https://www.letemps.ch/culture/serriere-vie-apres-suchard) walks it: "On se glisse sous le bâtiment par le passage du
Temple et l'on entre dans la rue des Usines." The [heritage trail](https://www.neuchatelville.ch/fileadmin/sites/ne_ville/fichiers/Suchard_neuchatel_serrieres2.pdf)
(stop 11) sends visitors along the same street to the footbridge, and its photograph shows the eastern mouth: an open arch
of yellow stone beside the ashlar pier of the stair tower, with pale rendered walls inside. The photograph is not reproduced here.

swissBUILDINGS3D leaves the passage open: two walls 3.2 m apart, 16.6 m long, under a house that starts at 440.59 m LN02 at
both ends. `ground-walls.mjs` had taken the western wall for a hanging one and drawn it down over the mouth;
the wall and contact shaders leave that part out again. The floor falls evenly from 438.3 to 437.4 m, the graded survey
ground at the two mouths, so the headroom is 2.2 m in the west. The ground model rises to 440 m under the house, where it is
only interpolated, and is left out there.

Interpreted: the springing and rise of the eastern arch (below the surveyed 440.59 m), its stone surround, the depth of the
walls, the even floor, plain finishes and daylight. No photograph of the western mouth or of the inside was found, so the west is
the plain surveyed rectangle, with plain wall over it instead of half a drawn window. A second, narrower arch in the
photograph, just north of the first, is not modelled: what lies behind it is not known.

### Passage de Prébarreau

The [SWISSIMAGE photograph © swisstopo](https://wms.geo.admin.ch/?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ch.swisstopo.swissimage&STYLES=&CRS=EPSG:2056&BBOX=2560850,1204670,2560910,1204735&WIDTH=1200&HEIGHT=1300&FORMAT=image/jpeg)
shows the pit north of Rue de l’Écluse: two parallel ramps, the landing where they turn,
the steps at its east end and the rail around its south-west corner. It also shows two
short flights beside Rue de Prébarreau. A large crown hides the street in between, and
the court inside the curve lies in shadow.
The crossing is mapped as [276776245](https://www.openstreetmap.org/way/276776245), a straight 25 m line,
with the ramps [276776250](https://www.openstreetmap.org/way/276776250), the steps
[1489776458](https://www.openstreetmap.org/way/1489776458) and the southern path
[276776248](https://www.openstreetmap.org/way/276776248) © OpenStreetMap contributors.
The swisstopo height service (LN02) reads
[443.9 m](https://api3.geo.admin.ch/rest/services/height?easting=2560885.5&northing=1204720.5) at the foot of the lower ramp,
[445.1 m](https://api3.geo.admin.ch/rest/services/height?easting=2560898.5&northing=1204721.5) on the landing,
[447.3 m](https://api3.geo.admin.ch/rest/services/height?easting=2560881&northing=1204722.5) at the head of the upper ramp,
[447.5 m](https://api3.geo.admin.ch/rest/services/height?easting=2560883.24&northing=1204707.59) on the street,
[443.8 m](https://api3.geo.admin.ch/rest/services/height?easting=2560872&northing=1204703) in the court and
[446.2 m](https://api3.geo.admin.ch/rest/services/height?easting=2560880.6&northing=1204690.1) on the pavement of Rue de Prébarreau.
The pit and the court share one level, 3.6 m below the street, so the floor is drawn level at 443.8 m.
No ground-level photograph of either mouth was found. The straight 17 m bore from the
rounded corner of the pit to the north-east corner of the court, its 2.4 m square section,
both portal faces, the fifteen risers in the south and twelve in the north, the walls,
rails, planted bank and finishes are estimates. The second short flight, which climbs
east under the crown, is not drawn. The 4 m terrain smeared both openings across the
carriageway, so its nodes above the passage are levelled onto two planes fitted to the
street readings; the kerb painted across both openings is cleared. South of the court the
planted bank climbs to the pavement through the readings
([444.9 m](https://api3.geo.admin.ch/rest/services/height?easting=2560868.5&northing=1204698.5) half-way up),
and the camera stands on the drawn ground rather than on the 4 m nodes.

### Covered passage between Place des Halles and Rue du Seyon

Mapped as [42713439](https://www.openstreetmap.org/way/42713439) (`tunnel=building_passage`) © OpenStreetMap contributors,
a line that follows the party wall between two surveyed houses.
[ArcInfo, 22 January 2024](https://www.arcinfo.ch/neuchatel-canton/littoral/neuchatel-commune/neuchatel-un-bar-reliera-la-place-des-halles-a-la-rue-du-seyon-1357820)
calls it the "passage public couvert" between the square and the street. Its two photographs of
17 January 2024 (Lucas Vuitel) show both ends open, with daylight from one to the other:
a segmental arch in the northern bay of the yellow stone house Place des Halles 11, and a wider one in the
northern bay of Rue du Seyon 1, each against the neighbouring white house. The photographs are not reproduced here.
The swisstopo height service (LN02) reads
[434.7 m](https://api3.geo.admin.ch/rest/services/height?easting=2561207.6&northing=1204542.0) at the square and
[434.6 m](https://api3.geo.admin.ch/rest/services/height?easting=2561236.3&northing=1204538.8) at the street, so the floor is level.
Both mouths stand on the swissBUILDINGS3D street walls of the southern house. Interpreted from the two
photographs: the 2.0 m and 2.7 m widths, the 2.7 m and 2.8 m crowns, the piers beside them, the straight
29 m run, its 2.95 m flat ceiling, the lights and the house-number plates. The owner's ground photographs (private)
show a light first bay at the square, stone reveals, a wood soffit and a glazed shop return. The depth of the bay,
pane spacing and reflected light are estimates. The rest of the lining remains plain.
The surveyed party wall bows up to 0.25 m into the straight run and is
left out there, below the ceiling only. One illustrative lamp post on the square moved 3.4 m south, out of the way in.

### Lift tunnel of the Tour des Prisons

Mapped as [114540667](https://www.openstreetmap.org/way/114540667) (footway, `tunnel=yes`, `lit=yes`) © OpenStreetMap contributors,
39 m long, with a lift marked at either end. It is not a way through the hill on foot: the swisstopo height service (LN02) reads
[435.5 m](https://api3.geo.admin.ch/rest/services/height?easting=2560995.45&northing=1204549) on the pavement of Rue de l'Évole and
[460.0 m](https://api3.geo.admin.ch/rest/services/height?easting=2560997&northing=1204588) at Rue Jehanne-de-Hochberg 3.
Texts describe a tunnel to a very small public lift: a
[travel report](https://onholidaysagain.com/europe/suisse/visiter-neuchatel-7-incontournables/), the
[Théâtre du Passage](https://www.theatredupassage.ch/programme/detail/67-grand-conseil), which gives its hours, 6:30 to 19:00 and
Thursdays to 20:30, and the [Tour du Fantastique](https://tourdufantastique.com/infos-pratiques/).

**Open or closed.** The entrance has glass doors, shut in the photograph described below. By day they are drawn shut from the
street and open once the camera is within 5 m, which is a choice of this viewer, so that the lit tunnel can be reached. After dark
they stay shut and nobody walks in; a camera already inside can still walk out. "After dark" is the rule of the evening lights,
from sunset to sunrise on the chosen date, and not the timetable: around 16:45 at the end of December, around 21:30 in June.

**Measured on the map.** The line, the pavement level, and the wall along the pavement, where the height service goes from 435.5 m
to [441.7 m](https://api3.geo.admin.ch/rest/services/height?easting=2560995.45&northing=1204550) within a metre. The 4 m ground of
the viewer turns that wall into a bank, so the pavement in front of the mouth is cut back to it over 11 m. The real wall is higher
and longer than the one drawn, and has no returns: the two short sides of the cut only hold the bank. The street's pavement is
drawn climbing towards that bank, so the paving slopes up to its back edge by 0.2 to 0.5 m. That slope comes from the drawing, not
from a survey.

**Read from a photograph** supplied for this review, not reproduced. Its date and author are unknown. The scale comes from the
usual sizes of the two parked cars, the height of the eye above the pavement and the 1 m door leaf: 59 pixels to the metre on the
wall, give or take 5. That gives an opening 2.35 m wide and 2.2 m to the crown of a segmental arch that springs at 1.75 m, each to
about 0.2 m. The steps of the pale ashlar around it are rounded to courses of 0.37 m; those measured are 0.33 to 0.47 m. The arch
stones, the notice board on the left, the middle door leaf between two panes, its long handle and the notices on it follow the
same photograph.

**Interpreted.** The doors stand 0.45 m behind the face. How they open is not visible: two halves fold back. The right end of the
stonework is hidden by a car and is assumed. The yellow layered rock and the ivy are colours and a rough face within 0.32 m of the
cut, over the measured ground, which is not dug any deeper; their pattern is invented, thicker to the left and further up as in
the photograph. The same colours cover the bank above for about 10 m, in place of paving that the ground image shows there. The
nets, the white wall higher up and the bushes that stand out from the rock are left out. The plain lit lining and the closed lift
doors 34 m in are estimates, as no photograph shows them. The sizes and colours of the mouth are constants in
`src/roads/chateauEvolePass.ts`.

The upper house front shows two round arches in yellow stone beside the medieval tower. Their sizes and places are read from a photograph
in [Batimag, 6 June 2023](https://www.batimag.ch/projets/la-tour-des-prisons-de-neuchatel-reconvertie-en-lieu-du-fantastique-5978), whose text puts the main entrance of the tower there, reached from the upper lift
station. The photograph shows both as open porches. The drawing differs: they are closed, with a dark leaf 5 cm proud of the surveyed
front, because nothing shows what lies behind them. Which of the two leads to the lift is not known. A
[2011 photograph](https://commons.wikimedia.org/wiki/File:Neuch%C3%A2tel_tour_des_prisons.jpg) (Federli, CC BY-SA 3.0) shows the
same street. None of the photographs is reproduced here.
### Covered footway under the Maison Sandoz-Travers, Rue du Château

The northern pavement of Rue du Château runs under Rue de la Collégiale 1 to 3:
[1125678761](https://www.openstreetmap.org/way/1125678761) (`footway=sidewalk`, `tunnel=yes`) © OpenStreetMap contributors.
The [Société neuchâteloise de généalogie](https://www.sngenealogie.ch/wp/bulletins/bulletin-44/salle-des-pasteurs-a-neuchatel/)
gives the history of the house. Four photographs show it, and none is reproduced here:

- [7 December 2013](https://commons.wikimedia.org/wiki/File:Neuch%C3%A2tel,_Switzerland_-_panoramio_(185).jpg)
  (Patrick Nouhailler, CC BY-SA 3.0): a round arch in the east wall and a wider one onto the street, no gate, no window
  above the eastern arch, a flat plastered ceiling and rock at the foot of the northern wall.
- [22 November 2014](https://commons.wikimedia.org/wiki/File:Neuch%C3%A2tel_24112014_d.jpg)
  (Gind2005, CC BY-SA 4.0): both arches in the evening, lit from inside.
- [The arcades](https://www.photos-neuch.net/Neuch/vb_arcades.html) (© D. Pfaff): the text says they lead under the house
  to what was the western gate of the town. The view goes in by the street arch and out to daylight at the western end.
- [Rue Jehanne-de-Hochberg](https://www.photos-neuch.net/Neuch/vb_tour-prisons.html) (© D. Pfaff): the round western arch
  beside the street corner, level with the pavement.

The swisstopo height service (LN02) reads
[459.6 m](https://api3.geo.admin.ch/rest/services/height?easting=2560979.6&northing=1204592.3) outside the western arch,
[460.9 m](https://api3.geo.admin.ch/rest/services/height?easting=2561012.2&northing=1204603.6) outside the eastern one and
[461.0 m](https://api3.geo.admin.ch/rest/services/height?easting=2561000.6&northing=1204596.6) over the house, which it bridges.
The three arches stand on the swissBUILDINGS3D walls. Their places and sizes were read off the photographs after fitting
each camera to the surveyed corners, to about 0.3 m: 2.55 m wide with the crown 2.6 m above the sill in the west, 2.05 m and
2.4 m in the east, 3.2 m and 2.9 m onto the street. The sills follow the paving drawn outside, up to 0.5 m above the readings.
Interpreted: the line of the two inner walls, the flat ceiling 3.1 m above the floor, the even slope of the floor, walls
0.85 m thick, the height of the rock and all colours. The owner's ground photographs (private) show pale plaster,
stone bases, a transverse arch and hanging lanterns. The arch position at the second bend, its curve, lantern spacing
and the brightness of the paving are estimates. A small dark opening further west could not be placed.
The door previously drawn in the street wall and the windows drawn over the western and eastern arches were illustrative and
are gone. Behind the walls stand a second pair of walls and a plastered slope. They are not real: they fill the view where the
camera's near plane cuts a wall.

### Hôtel du Faucon, Rue de l’Hôpital 20

The owner's ground photographs (private) show a stone balcony above the arched entrance.
The slab width, projection, bracket spacing and height relative to the first-floor sills are estimates.
The photographs do not establish the finish inside the vault.

### Arcades du Faubourg de l’Hôpital

The pavement runs under Faubourg de l’Hôpital 1, 3 and 5, from the Hôtel de Ville corner to
Passage Max-Meuron: [129222128](https://www.openstreetmap.org/way/129222128), a covered, lit
sidewalk © OpenStreetMap contributors. A
[2009 photograph](https://commons.wikimedia.org/wiki/File:Avantmaintenant_Maison_De_Commune_(23954631).jpeg)
(Mathieu Despont, CC BY-SA 3.0) shows open rectangular bays between square piers at the western end.
The shops are named after it (Mode des Arcades at 1, Optique des Arcades at 3, the Arcades cinema at 5).
A [2020 photograph](https://commons.wikimedia.org/wiki/File:Faubourg_de_l_hopital_nov_2020.jpg)
(PetOtools, CC BY-SA 4.0) shows a round arch on a stone pier at a corner where the kerb turns north
beside yellow no-stopping lines: it is not geotagged, and is read here as the eastern corner at
Passage Max-Meuron. The three street fronts, the 3.86 m return at the western corner and the eastern
side wall are the surveyed walls. The level soffits about 3.3 m above the sloping pavement, the pier
spacing, the round arches along number 3, the shop windows and both open ends are estimates: no
photograph shows the middle front closely, either end wall or the inside. The pavement under the arcade is the graded ground, which rises up to 0.3 m
towards the shops. The mapped ways east of the passage,
[1151956533](https://www.openstreetmap.org/way/1151956533) and
[1151956549](https://www.openstreetmap.org/way/1151956549), are not opened: no located photograph
shows an arcade there.

### Université · subway and Fun’ambule surface lift

For the [subway](places/universityPass.md#heights), the 31 December 2026 check used
[swissTLM3D 2026-02](#road-and-railway-heights-december-2026) road axes at level −2
and swissALTI3D 2021 (0.5 m tile 2561-1204, bilinear interpolation at pixel centres),
© swisstopo. Coordinates are LV95, heights LN02 less 429 m in the viewer.
Axes 8A66362E, 47D31961 and 862FFE15 give the descent from the Coulon portal to
the 429.05 m corridor. E8E3768C gives the north turn at 431.25 m and 810C06B8
the south descent. The [mapped ways](places/universityPass.md) and SWISSIMAGE
govern the openings. Grades, the south landing, stair runs and counts, clearances,
width changes, paving overlaps and the extension of the level floor through the
hall are interpretations detailed in the passage notes.

[OpenStreetMap way 1204640516](https://www.openstreetmap.org/way/1204640516/history/2)
(version 2, 1 November 2026, © OpenStreetMap contributors, ODbL) gives the single storey,
flat roof and eight corners. The WGS84 nodes projected to LV95 (EPSG:2056) are squared to
the avenue within 5 cm, including the 2.25 × 0.54 m projection. The roof orientation agrees
with [the station aerial](places/universityPass.md) (SWISSIMAGE, © swisstopo).
The author's own photographs inform the plum finish, recessed metal doors, projecting lintel
and side door. Door positions and the 3.65 m height above the existing swissALTI3D terrain
at the entrance are estimates. Only the surface building is drawn, with no shaft or connection
to the subway.

### Château gatehouse

The mapped link [114541530](https://www.openstreetmap.org/way/114541530) (`tunnel=yes`,
© OpenStreetMap contributors) is the gatehouse of the Château. It joins the forecourt of the Collégiale to
the castle courtyard, 5.3 m through the building between two towers. It is not part of Escalier du Château.

**Open or closed.** A [photograph from the courtyard](https://commons.wikimedia.org/wiki/File:Neuch%C3%A2tel_castle_courtyard.JPG)
(Ypsilon from Finland, 16 July 2014, CC0) shows it open right through to the apse of the Collégiale, with
level setts and a door leaf against the northern wall. From the forecourt,
[8 April 2007](https://commons.wikimedia.org/wiki/File:Collegiale_Neuchatel_mg_2391.jpg) (Rama, CC BY-SA 2.0 fr) shows
the large timber doors shut with the small door in them open. They are shut on
[12 October 2008](https://commons.wikimedia.org/wiki/File:Neuch%C3%A2tel._Entr%C3%A9e_du_ch%C3%A2teau.jpg) (Espirat, CC BY-SA 4.0),
[7 December 2013](https://commons.wikimedia.org/wiki/File:Neuch%C3%A2tel,_Switzerland_-_panoramio_(200).jpg) (Patrick Nouhailler, CC BY-SA 3.0) and
[8 August 2025](https://commons.wikimedia.org/wiki/File:Neuch%C3%A2tel_Ch%C3%A2teau_acc%C3%A8s_1.jpg) (Zieglhar, CC BY-SA 4.0).
A [local guide](https://evous.ch/neuchatel/15-lieux-incontournables-a-visiter.html) says that the courtyard is freely
accessible by day. The gate is therefore drawn open by day, with both leaves folded back. After dark both are shut, small door
included, and nobody walks through. Opening hours were not found: closing at night is a choice of this viewer, by the
rule of its evening lights, from sunset to sunrise on the chosen date.

**Measured.** Both arches stand on the swissBUILDINGS3D castle walls. The ground is the graded castle hill: 43.2 m
at the forecourt and 43.0 to 43.2 m at the court wall. The swisstopo height service gives
[472.3 m](https://api3.geo.admin.ch/rest/services/height?easting=2561059.4&northing=1204691.1) and
[472.4 m](https://api3.geo.admin.ch/rest/services/height?easting=2561065.1&northing=1204693.2) LN02 at the two ends, 43.3 and 43.4 m here.

**Scaled from the photographs** against the surveyed wall widths, to about 0.2 m: the pointed doorway 2.55 m wide and
3.4 m high, its moulded surround, and on the courtyard a low arch 2.33 m wide and 2.85 m high. That arch is the edge of a
shallow recess. A pointed arch stands at its back, about 2.0 m wide and 2.6 m high, its curve starting 1.6 to 1.7 m up.

**Interpreted.** The portal is simplified to three plain orders, 0.75 m deep, without its bases, hood stops, coat of arms
or lamp. The recess on the courtyard is drawn 0.18 m deep, without the stone feet of its jambs. The room inside is not visible in any photograph found: its 3.1 m width, flat 3.6 m ceiling and plain masonry
are assumptions, as is the way the leaves rest against it. Shut, the leaves show the posts, rails, small door, grille and
notice box of the 2007 and 2013 photographs, scaled against the doorway to about 0.1 m. Nails and hinges are left out,
and their inner side is plain. The owner's ground photographs (private) show yellow stone around both arches.
The tint and extent of this masonry are estimates. The adjoining wings retain their pale finish.
After dark the dressed stones of both openings and the shut leaves take the same light as the castle's other dressed stones, fading inwards;
the room between them stays dim. This lighting is interpreted.
The panels behind the lining are not real: they fill the view where the camera's near plane cuts a wall.
The kerb of the forecourt, which ran on inside the building, now stops at the wall.
The photographs are visual references only and are not bundled.

### Passage Matthias-Hipp

The [SWISSIMAGE photograph © swisstopo](https://wms.geo.admin.ch/?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ch.swisstopo.swissimage&STYLES=&CRS=EPSG:2056&BBOX=2563445,1205980,2563490,1206025&WIDTH=450&HEIGHT=450&FORMAT=image/jpeg)
shows the street approach, single track and uphill turn between walls.
The model follows [119830289](https://www.openstreetmap.org/way/119830289),
[119830284](https://www.openstreetmap.org/way/119830284) and
[119830283](https://www.openstreetmap.org/way/119830283) © OpenStreetMap contributors.
The swisstopo height service gives [458.4 m south](https://api3.geo.admin.ch/rest/services/height?easting=2563469.5&northing=1205998.16),
[461.5 m over the passage](https://api3.geo.admin.ch/rest/services/height?easting=2563467.61&northing=1206000.49)
and [458.6 m north](https://api3.geo.admin.ch/rest/services/height?easting=2563465.72&northing=1206002.82) in LN02.
The floor joins the two mouth samples. The upper track keeps its existing smoothed grade, about 0.9 m higher than the central sample.
The north ramp blends back to the coarser grid at the next bend.

The [city journal, 1 July 2015, page 12](https://www.neuchatelville.ch/fileadmin/sites/ne_ville/fichiers/presse/Journal_N_/imported/2015/No22_01_07_2015_LOW_20_2_.pdf#page=12)
shows a retaining wall and flat lintel on this street. The precise crossing in that photograph is uncertain.
Neither portal was confirmed from ground level. The 2 m width, 2.65 m headroom, flat soffit,
continuous slopes, wall heights and finishes are estimates.

### Road and railway heights, December 2026

[swissTLM3D 2026-02](https://data.geo.admin.ch/api/stac/v1/collections/ch.swisstopo.swisstlm3d/items/swisstlm3d_2026-02),
© swisstopo, [free geodata terms](https://www.swisstopo.admin.ch/en/terms-of-use-free-geodata-and-geoservices).
Use the 2056/5728 Shapefile ZIP. Keep the extracted files and reports
outside the project. Install pyshp 3.2.0 alongside the Python requirements.
With a new empty output directory, run:

```sh
node scripts/road-coverage.mjs "$out/roads.csv"
python scripts/audit-tlm.py "$shp" "$out"
python scripts/fit-road-grades.py --covered "$out/city.json" 317253539 1311531852
```

The first audit run selects whole axes intersecting the terrain rectangle
(E 2558210–2564190, N 1202010–1206990) from all 2,096,632 STRASSE,
56,026 EISENBAHN and 2,903 UEBRIGE_BAHN records. Subsequent runs reuse
city.json. Coordinates there are local x, z and LN02 metres. The fitter
prints local x, z and height above 429 m, before the asphalt lift.

- inventory.csv lists every bridge, tunnel, gallery and underpass, plus
  other structures and nonzero levels. Sample at intervals up to 5 m,
  within 6 m of a mapped axis of the same mode and within 20° either way.
  Compare level signs (including bridge and tunnel tags), keeping even
  zero-level galleries out of the open sample. OSM layer numbers and
  STUFE do not share a scale. Coverage follows the compatible way IDs in
  order. A tag or partial overlap alone cannot prove a rendered opening.
  Of 180 road and 31 rail records, 132 and 17 have candidates. These
  include 18 records meeting explicit road decks and 79 meeting tunnel
  ways. The other 62 need individual identification before use.
- crossings.csv gives 209 road/rail axis intersections, including paths,
  multiple tracks and shared endpoints. Interpolate Z separately on each
  axis. Height differences include the structure, not just clear space.
- grades.csv compares 13,097 open grade samples on 946 ways including
  paths (nearest aligned road within 3 m, STUFE 0, KUNSTBAUTE Keine).
  Median absolute difference 0.05 m, 90th percentile 0.22 m, 334 over
  0.5 m after rounding. Multiple candidates, lateral offsets and changes
  of level at portals make these review leads only. On 553052869 the
  435.6 m grade is above the rendered 432.77 m path (survey 432.65).
  At 1485336790 the 520.44 m surface differs from 518.61 m near a bend.
  Check the bank and adjoining path before moving it. At Les Deurres
  keep the ramp and pit together despite the 1.83 m ramp discrepancy.

**Checks retained without regrading** (metres LN02). Matile, Petit-Catéchisme
and Évole already have decks. At local (793, −1030), (−97, −670) and
(−559, 105) the bridge axes give 524.03, 538.13 and 442.08, consistent
with the approach interpolations below. The Petit-Catéchisme track is
4.97 m below its road axis. At Nid-du-Crô the motorway checks at 430.46
and 428.56 against 430.29 and 428.43, and the deck agrees at 437.06.
At Les Deurres the rail is 509.21 and the road 505.90, against the
modelled slab top 509.25 and pavement 506.28. The underside is 508.71.
At Faubourg de la Gare (351, −634) road and rail are 473.36 and 479.36,
against pavement 473.43 and rail 479.35. At Gibraltar (1182, −1031)
they are 472.33 and 479.04, against ground 472.64 and rail 479.36.
Neither rail axis supplies slab thickness or headroom.

At Monruz both Falaises Est gallery axes run several metres off the
mapped bore. The nearer one gives 427.67 west and 427.53 east at the
actual ends of 1311531852, against rendered 428.45 and 428.22. The
service bridge is near 434.96. The eastern merge is already at 430.49
only 17 m away. Lowering the bore alone would steepen the approach
from about 13% to 17%. Keep the 4.85 m opening and review the whole
merge with the adjoining slip before changing that grade.

### Chemin du Châble railway steps

On 31 December 2026 the [road and railway audit](#road-and-railway-heights-december-2026)
matched [way 49771177](https://www.openstreetmap.org/way/49771177)
(© OpenStreetMap contributors) to © swisstopo swissTLM3D 2026-02 STRASSE
`03B93911-4254-49B3-B44E-5940BCB0DF9F`, Chemin du Châble, Unterführung,
level −2. The LV95 endpoints (2563926.79, 1206452.55) and
(2563933.89, 1206440.55) are at 471.83 and 468.75 m LN02. Project the
model mouths onto that segment, clamp to its ends and interpolate height.
The north and south lips are 0.32 and 0.34 m off axis. Use 471.830 and
469.324 m for the walking surface, subtracting 429 m for model Y.
Stairs D13BD856 and 0AF0DC30 share the respective axis ends. The 2021
swissALTI3D 0.5 m grid mixes cover and ground here (472.585 and 474.760 m),
but falls to 468.88 m two metres beyond the south lip.

At the first node of [way 49771173](https://www.openstreetmap.org/way/49771173)
the same projection gives 469.04 m. Round the bed after a nominal 18 cm
paving allowance to 468.9 m. Before indexing grades, replace the first
height and compensate the next delta (424, −43 becomes 399, −18 in
decimetres above the lake). This keeps 467.1 m at 10 m and all later
samples. The [passage notes](places/gare.md#chemin-du-châble) describe
the estimated flights, landings, walls and joins.
### Ravines-Dessus to Pierre-de-Vingle railway passage

Plan from [OpenStreetMap](https://www.openstreetmap.org/way/114189053)
steps 464078255, tunnel 114189053 and footway 114189051. Heights in
metres LN02 from the swissTLM3D 2026-02 audit extract above, records
3BC8E324 (underpass), 2664BD13, F00C774B (steps), B2D223E6 and B8B06F10.
The surveyed axes lie 0.6 to 0.7 m west of the mapped tunnel.

| Place | Local z | Survey | Viewer |
| --- | ---: | ---: | ---: |
| Top, at Chemin des Ravines-Dessus | 905.1 | 484.95 | 485.62 |
| Head of the short flight | 924.57 | 481.01 | 481.01 |
| Foot of the flight | 928.71 | 479.20 | 479.20 |
| North mouth | 931.48 | 478.62 | 478.62 |
| South mouth | 943.64 | 478.19 | 478.19 |
| Fork | 950.8 | 475.7 | 477.04 |
| Rails | | 481.84 and 481.91 | 481.5 and 482.0 |

- The covered run falls 0.43 m in 12.4 m, 3.5 %, as surveyed. Until
  31 December 2026 the mouths stood at 477.60 and 476.40.
- The top and the fork keep the viewer's 20 m ground, so the mapped paths
  join without a step. The upper path is one ramp of 24 % against a
  surveyed 20 %. The south steps drop 1.15 m to the fork level, where the
  0.5 m swissALTI3D (2021) shows about 1.9 m down to 476.3.
- The 20 m ground falls from the southern track 2 m before the mouth, to
  479.3 where the 0.5 m terrain still reads 481.6 to 481.9. An abutment
  4 m wide holds the bank at 481.1 from the ballast shoulder to a headwall
  at the south mouth, with two wing walls. The rail bed keeps its level.
  Two short walls close the 3 m over which its shoulder returns to the
  ground. All of this masonry is an estimate.
- Estimates without ground photographs: 2 m width, 2.5 m headroom (the
  rails leave at most 3.4 m above the floor), eleven and seven risers of
  about 16.5 cm, wall and paving colours.
### Place Pury subway, north incline, 31 December 2026

Heights in metres LN02, positions in local metres (LV95 E − 2,561,200,
1,204,500 − N). Sources: swissALTI3D 2021 at 0.5 m, tile 2561-1204
(© swisstopo, EPSG 2056/5728, bilinear at pixel centres), the swissTLM3D
2026-02 axes of the audit above, and the
[SWISSIMAGE photograph © swisstopo](https://wms.geo.admin.ch/?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ch.swisstopo.swissimage&STYLES=&CRS=EPSG:2056&BBOX=2561210,1204395,2561250,1204450&WIDTH=1200&HEIGHT=1650&FORMAT=image/jpeg)
(viewed 31 December 2026, flight date unknown). The mapped way is
[OpenStreetMap 26203787](https://www.openstreetmap.org/way/26203787).
No file is bundled.

- **Measured.** Along the open incline the terrain falls evenly from
  434.34 at the head (42.48, 56.13) to 432.27 at the portal
  (32.78, 76.78): 2.07 m over 22.8 m, 9.1 %. The path axis FC427D1 reads
  432.41 at its end by the portal, and the underpass axis 828EF614
  (STUFE −2) 432.23 at the nearest point. Beyond the portal the terrain
  is the top of the planted mound in the photograph: 435.10 to 435.16
  from 4 to 7 m inside, back to the pavement near 434.3 by 13 m.
- **Fitted.** The model's open incline now ends at 432.27 instead of the
  shared floor (430.95), so its grade is 9 % instead of 15 %. The floor
  carries on down under the cover at the same 9 % and meets the shared
  floor 14.63 m inside, at the underpass axis's vertex (26.32, 89.92).
  The 9.1 % grade continued from the portal would reach 430.95 after
  14.5 m: the vertex is taken as the break for that reason.
- **Not used.** The underpass axis gives 430.18 at that vertex and 429.99
  under the road (18.6, 98.11), about a metre below the open feet
  measured on the terrain at the west stairs (431.12), the east incline
  (431.16) and the lake landing (431.02). Buried axis heights are not
  surveyed surfaces. The shared floor stays at 430.95.
- **Estimated.** The soffit runs parallel to the floor, 2.4 m above it:
  434.67 at the portal, 433.35 from the break on. The mound top (435.15)
  leaves 0.48 m for the cover there. No section, slab level or headroom
  was measured. The rendered 4 m ground is at pavement level around the
  portal (434.2 to 434.6), below that soffit. The portal is therefore
  drawn standing out of the ground: a front, two flanks 0.2 m outside
  the lining and a top tinted as planting, over the first 6 m, and the
  ground under that top is left out for 4 m. The real mound is wider
  and rounded. Its shape, the portal's face and the planting on it are
  not reproduced.
- **Still open.** No photograph of this portal was found, including in
  the owner's own index. The other four approaches are unchanged. The
  lakeside stair head (model 433.49, terrain 433.98) was not part of
  this refit.

### Monruz service road over the A5

The [SWISSIMAGE photograph © swisstopo](https://wms.geo.admin.ch/?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ch.swisstopo.swissimage&STYLES=&CRS=EPSG:2056&BBOX=2563470,1205760,2563770,1206060&WIDTH=1500&HEIGHT=1500&FORMAT=image/jpeg)
shows the service road between the two open trenches. [OpenStreetMap way 1311531852](https://www.openstreetmap.org/way/1311531852)
gives the 13.78 m axis under way 47279613. Swiss height samples put the
[deck](https://api3.geo.admin.ch/rest/services/height?easting=2563596&northing=1205896)
at 435.2 m LN02 and the A5 at [428.7 m west](https://api3.geo.admin.ch/rest/services/height?easting=2563577&northing=1205885)
and [428.1 m east](https://api3.geo.admin.ch/rest/services/height?easting=2563608&northing=1205905).
The inferred road profile returns to the rendered merge on the east.
The [westbound photographs](https://autobahnen.ch/index.php?direction=2&id=5&lg=000&page=015)
show concrete beams, pale barriers and two lanes. Both lintel profiles,
beam spacing, 9 m width and 4.85 m clearance are approximations.

### Vauseyon road tunnels

The [SWISSIMAGE aerial photograph © swisstopo](https://wms.geo.admin.ch/?SERVICE=WMS&REQUEST=GetMap&VERSION=1.3.0&LAYERS=ch.swisstopo.swissimage&STYLES=&CRS=EPSG:2056&BBOX=2559690,1204240,2560250,1204520&WIDTH=2240&HEIGHT=1120&FORMAT=image/jpeg)
shows the paired viaduct mouths, the two staggered ramps at Rue des
Poudrières and, towards Champ-Coco, a long open carriageway beside a
covered one. The axes follow OpenStreetMap ways
[82550039](https://www.openstreetmap.org/way/82550039),
[147233734](https://www.openstreetmap.org/way/147233734),
[24453539](https://www.openstreetmap.org/way/24453539) and
[264162243](https://www.openstreetmap.org/way/264162243). The ramps
[39751619](https://www.openstreetmap.org/way/39751619) and
[43094163](https://www.openstreetmap.org/way/43094163) share the
widened chambers before the mapped centre lines meet. No independent
portal was verified for service way 865754552.

The swisstopo height service gives
[498.8](https://api3.geo.admin.ch/rest/services/height?easting=2559754&northing=1204300&sr=2056)
and [499.1 m LN02](https://api3.geo.admin.ch/rest/services/height?easting=2559754&northing=1204292&sr=2056)
at the viaduct. On the open descent it gives
[481.7](https://api3.geo.admin.ch/rest/services/height?easting=2559998&northing=1204360&sr=2056)
and [474.8 m](https://api3.geo.admin.ch/rest/services/height?easting=2560090&northing=1204412&sr=2056),
then [468.1 m](https://api3.geo.admin.ch/rest/services/height?easting=2560198&northing=1204446&sr=2056)
outside the longer bore. The inferred road drops 7.1 cm per metre
eastward, with local transitions at the ramps and eastern joins. The
concrete boxes, 4.8 m clearance, lighting and divider tips are
interpretations. The aerial photograph does not show the portal profiles
and no ground-level photograph of the faces could be verified.

North of the ramp tunnel, Rue des Tunnels
([39267344](https://www.openstreetmap.org/way/39267344)) runs level across up
to a wall about 4 m south of its centre, as the swissALTI3D 2021 2 m tile
2559-1204 and the SWISSIMAGE picture above show. The 2 m ground of the
Vauseyon area began the bank up to 3 m too far north and blends into the 20 m
grid at its eastern edge. From local x = −1434 to −1392, `tunnelsBench.ts`
holds that ground at the surveyed centre heights already stored with the
street, and starts the bank at the edge of the asphalt. The bank stands for the
wall. Its crest, over the tunnel roof, is raised by 0.2 to 0.6 m to cover the
edge of the roof. Both are approximations. The tunnels keep
their shape. The parapet of the open ramp follows the ground beside it, so its
top is 0.73 m lower at the portal, 0.7 m above the asphalt. The street bends by
about a degree where this way meets
[1312964410](https://www.openstreetmap.org/way/1312964410). Both share one
mitred edge there (`network.ts`), so no slit opens on the outside of the bend.

### A5 · Tunnel Ouest

The two carriageways and the [slip road](https://www.openstreetmap.org/way/37323416)
follow OpenStreetMap ways 487824341, 31993679, 4719212, 487967720 and
1343526356, 1343526355, 1343526354 (© OpenStreetMap contributors).
[swissALTI3D 2019, 2 m](https://data.geo.admin.ch/ch.swisstopo.swissalti3d/swissalti3d_2019_2559-1203/swissalti3d_2019_2559-1203_2_2056_5728.tif)
puts the exposed approaches near 426.7, 433.8 and 430.3 m LN02 respectively
for the westbound, eastbound and slip lanes. [SWISSIMAGE](https://wms.geo.admin.ch/?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ch.swisstopo.swissimage-product&STYLES=&CRS=EPSG:2056&BBOX=2559610,1203550,2559960,1203900&WIDTH=1000&HEIGHT=1000&FORMAT=image/jpeg)
shows the separate cuts, narrow planted cover and open stretch after
Port-Roulant (both datasets © swisstopo).
[Approach](https://www.autobahnen.ch/images/600x450/pic01620.jpg),
[portal](https://www.autobahnen.ch/images/600x450/pic01621.jpg) and
[interior](https://www.autobahnen.ch/images/600x450/pic01622.jpg)
photographs from 2008 guide the concrete parapet and lighting. The other
portal profiles, underground grades, fork, 10 and 6.6 m widths and 4.85 m
clearance are approximations. The ramp junctions have no surface mouths.

### Port-Roulant motorway cover

[OSM way 37323360](https://www.openstreetmap.org/way/37323360) runs
58.51 m from LV95 2559678.38, 1203616.04 to 2559714.71, 1203661.91.
[swissALTI3D 2019, 2 m](https://data.geo.admin.ch/ch.swisstopo.swissalti3d/swissalti3d_2019_2559-1203/swissalti3d_2019_2559-1203_2_2056_5728.tif)
puts the road about 426.8 m LN02 just southwest and 426.9 m just
northeast. The surface above reaches about 433.5 m.
[SWISSIMAGE](https://wms.geo.admin.ch/?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ch.swisstopo.swissimage-product&STYLES=&CRS=EPSG:2056&BBOX=2559610,1203550,2559790,1203730&WIDTH=1000&HEIGHT=1000&FORMAT=image/jpeg) shows the shared southwest approach
and the rounded, separate northeast cut (both datasets © swisstopo).
[The southwest approach in 2008](https://www.autobahnen.ch/images/600x450/pic01619.jpg)
shows a flat concrete deck, a low median and daylight through the passage.
The bore grade interpolates the approaches. The 10 m width, 4.85 m clearance,
lighting, wall finishes and northeast elevation are approximations.
The open road continues towards the separate city tunnel.

### Escalier de l’Immobilière

The owner's ground photographs (private) show dark paving at the turn, a high stone retaining wall
beside the railway steps and a handrail. The wall height, rail profile and colours are estimates.

The walk, bore and stairs follow © OpenStreetMap contributors, ways
1218245281, [111648400](https://www.openstreetmap.org/way/111648400) and 111648398.
For the 31 December 2026 fit, use the [swissTLM3D extract](#road-and-railway-heights-december-2026)
above (© swisstopo, LV95 / LN02). The named underpass 1F1ADBFD runs from
473.85 m north to 471.93 m south. Its endpoints are 0.49 and 0.37 m from the mapped
mouths. The adjoining axes 6FA0E1FA and 9AA2697F confirm the turn and the descent
toward the service lane. Interpolating the four nearest pixel centres in
[swissALTI3D 2021, 2560-1204, 0.5 m](https://data.geo.admin.ch/ch.swisstopo.swissalti3d/swissalti3d_2021_2560-1204/swissalti3d_2021_2560-1204_0.5_2056_5728.tif)
gives 473.87 and 472.20 m. The 2 m grid gives 472.76 m south, likely including the bank.

Keep the north landing at 473.75 m and estimate the south lip at 472.15 m
between the axis and fine terrain. Assume a straight 11.3% rise, 2 m width and
3.15 to 2.65 m clearance below the unchanged soffit and railway. The south approach fans out to the
existing lane, with 7 cm paving allowance at the terrain join. The north flight
simplifies the surveyed switchback. Allow a shallow 40 cm rise, twelve equal
risers over the next 1.99 m of rise and about 1.1 m of flat paving at 476.14 m
to turn onto way 373750006. The camera follows a smooth incline over the treads
and rejoins the existing ground on the next flight. These transitions, the wall
and handrail ends and the extent of paving are estimates.

### Casse-Bras railway footbridge

The [walk](https://www.openstreetmap.org/way/32148542), [covered section](https://www.openstreetmap.org/way/387909319)
and [stairs](https://www.openstreetmap.org/way/150133738) follow © OpenStreetMap contributors.
[La Torpille’s Zone Nord photographs](https://torpille.ch/listing/gor-du-vauseyon/)
show a timber walkway suspended inside a masonry arch above the Seyon,
with metal guards and a turning staircase upstream. The covered axis is
21.37 m long. The Vauseyon swissALTI3D grid (© swisstopo) puts the rail
crossing at 488.56 m LN02 and the south path bend at 479.78 m.
The suspended deck (480.10 to 480.45 m), vault radius (3.1 m), clear width
(1.56 m), water levels, banks, railings and 46 steps to the existing
road bridge are approximations. The model simplifies the wire mesh guards
to rails and the channel to a short stretch at the crossing.

### Chemin des Mulets railway box

The lower Bern line follows [OpenStreetMap way 1150958137](https://www.openstreetmap.org/way/1150958137)
between ways 35567625 and 32479117. Its endpoints are 5.31 m apart in
plan. [SWISSIMAGE © swisstopo](https://wms.geo.admin.ch/?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ch.swisstopo.swissimage&STYLES=&CRS=EPSG:2056&BBOX=2562765,1205690,2562865,1205760&WIDTH=1000&HEIGHT=700&FORMAT=image/jpeg)
shows a single track on both approaches beside the yard. The
[2017 imagery](https://wms.geo.admin.ch/?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ch.swisstopo.swissimage-product&TIME=2017&STYLES=&CRS=EPSG:2056&BBOX=2562765,1205690,2562865,1205760&WIDTH=600&HEIGHT=420&FORMAT=image/jpeg)
also shows the short cover beside the higher road bridge. The bridge
and shadows obscure the opening. No face-on photographs were
verified, so the concrete finish, wings, 5 m clear width and 5.5 m height
remain visual estimates.

The swisstopo height service gives
[474.5 m west](https://api3.geo.admin.ch/rest/services/height?easting=2562805&northing=1205724.81)
and [473.9 m east](https://api3.geo.admin.ch/rest/services/height?easting=2562833.44&northing=1205732.10)
in LN02. At the mapped mouths the surface rises to 479.0 and 480.7 m.
Those are surface samples, not rail levels. The model continues the
existing lower cutting beneath the box, with an inferred track grade
from about 474.24 to 474.06 m LN02.
### Tunnel du Gibet

The three vertices of [OpenStreetMap way 24515110](https://www.openstreetmap.org/way/24515110)
give 679.25 m in LV95, with a very slight change of direction 15.57 m
from the east end. Daylight is visible along the line in the
[Les Deurres photograph](https://histoireferroviaire.wordpress.com/2010/10/04/).
It shows a narrow stone arch and grassy banks. The
[Vauseyon approach photograph](https://www.neuchatelville.ch/fileadmin/sites/ne_ville/fichiers/presse/Vivre_la_ville/imported/2012/VLV_20No_2025.pdf#page=3)
shows the overhead line and trackside brushes in 2012. The train hides
the east portal, so its masonry and wing walls are inferred.

The swisstopo height service gives
[507.4 m](https://api3.geo.admin.ch/rest/services/height?easting=2559065&northing=1204029&sr=2056)
west of the entrance and
[490.4 m](https://api3.geo.admin.ch/rest/services/height?easting=2559655&northing=1204386&sr=2056)
at the east end (LN02). The interpreted ballast grade runs from 508.4
to 490.65 m, allowing for the coarse western approach grid. The 5.3 m
opening, vault profile, cover, cutting and interior finishes are approximate.
The regular passenger animation runs on a separate line.
### Champréveyres railway tunnel

The western cutting follows OpenStreetMap [33900010](https://www.openstreetmap.org/way/33900010)
and the first 29.6 m of [33900009](https://www.openstreetmap.org/way/33900009)
from LV95 2564165.55, 1206528.13 to the city edge at easting 2564190.
The cantonal inventory, table 13 (roads office report on the thermal potential of tunnels, November 2023, p. 34)
lists a 160 m BLS tunnel. The canton has removed the file and the only
[archived copy](https://web.archive.org/web/20241213211807/https://www.ne.ch/autorites/DDTE/SPCH/Documents/231116_Rapport_PotentielThermique.pdf) is cut short. Its east portal is outside the model.

The swisstopo [height service](https://api3.geo.admin.ch/rest/services/height?easting=2564154.25&northing=1206519.57)
on 27 December 2026 gave 447.7, 446.9 and 446.8 m LN02 on the approach
at eastings 2564127.58, 2564154.25 and 2564160. The ground rises to 456.5 m
at 2564170, 1206531 and 456.7 m at 2564190, 1206545. Near the far end the
[open track](https://api3.geo.admin.ch/rest/services/height?easting=2564315.14&northing=1206603.11)
reads 444.1 m. These are surface samples. The ballast profile is inferred,
from 447.05 m at the western arch to 446.54 m at the cut. A steeper
transition joins the existing 20 m grid west of the cutting.

The [7 August 2013 L’Express photographs](https://www.c-vanoli.ch/wp-content/uploads/2022/11/13-07_tunnel-Gleisbau_franz_lexpres.pdf)
show a rock cutting, stone arch and track works. The excavator picture
does not identify the end. Separate verified views of both portals were
unavailable. The rock faces, coping, 5.3 m clear width and 7.25 m crown
are approximations. The dark section at the map edge masks distant scenery.

### La Boine railway crossings

In the bundled OpenStreetMap extract, Chaussée de la Boine (684786144)
passes beneath three railway bridges (26253735, 35434221, 35434223).
The two parallel footways (1149092677 and 1149633901) share its opening.
Chemin de la Boine (40033754) is a separate pedestrian passage.
The 4 m swissALTI3D terrain mixes both floors with the railway crest.
The model interpolates the floors between the approaches, about 473 to
470.5 m LN02 for the road and 472.8 to 473.9 m for the passage.
The skew, wall returns, slab thickness, finishes and railings are inferred.
Clearances in the road audit are visual checks on the model only.

The nearby Chemin du Pertuis-du-Sault (1149633896) climbs between the
surveyed approaches beneath railway spans 49689312–49689314. Its floor
is interpolated from approximately 473.1 to 475.3 m LN02. The common
deck, stone returns and path width are approximations.

### Faubourg de la Gare

The western station throat crosses the carriageway (32275865) and the
two parallel pedestrian links (1169604174 and 1169604176). Their mapped
ends set the skew of the reconstructed deck. The cut follows an estimated
2.3% incline between the 4 m survey samples beyond the portals. The deck
and abutments are inferred from the existing station track elevations.

### Gare, passage sous-voies

The open north court of the station subway was refitted on 31 December
2026 to [swissALTI3D](https://www.swisstopo.admin.ch/en/height-model-swissalti3d)
at 0.5 m (2021, tile 2561-1205, © swisstopo, EPSG 2056/5728), sampled
bilinearly at pixel centres. It gives the landing at 475.6 m, the ramp
top at 479.1 m and the 42 street steps as three flights with landings at
477.8 and 480.1 m up to 482.2 m. swissTLM3D 2026-02 confirms the head
(stair axis EEB0C3FD, 482.14 m). Its 475.05 m underground vertices are
not followed: they are hidden from the air and contradict the measured
landing 3 m away. Approximations: the head landing is extended 1.4 m to
the modelled pavement, because the 2 m terrain smooths the wall, and
the split into three flights of fourteen risers is inferred. The
platform tops of the island accesses belong to the platforms and are
unchanged. The table and the open points are in the
[place note](places/gare.md#height-check-31-december-2026).

### Rue de Grise-Pierre and Chemin de la Caille

On 2026-12-23 the [federal height service](https://docs.geo.admin.ch/access-data/get-point-height.html)
(© swisstopo, LV95, LN02) gave 471.3 and 471.8 m at the approaches to
36136022, 476.1 m on the railway and 476.7 m along the adjacent upper
road 36136125. The 20 m terrain blends the levels. A local 5 m grid
interpolates the lower grade, keeping the surrounding grid's perimeter.
The two upper decks, their widths and their abutments are inferred from
these samples and the mapped alignments.

### Rue de Gibraltar

The [city's opening announcement](https://www.neuchatelville.ch/fileadmin/sites/ne_ville/fichiers/presse/communiques_presse/imported/2013/CommPresse_Passerelle.pdf)
describes a 40 m span, 4.4 m wide, with steel and glass parapets.
OpenStreetMap way 233136626 runs 44.4 m including the landings.
The model represents the transparent sides with rails and posts.
On 2026-12-23 the federal height service (© swisstopo) returned 477.2
and 474.8 m LN02 at the ends and 461.9 m at the roadway underneath.
The 5 m terrain insert follows the lower road. The steel depth, retaining
walls and road grades between samples are estimates.

At the Belleroche hairpin the 5 m insert extends another 20 m east.
The upper landing ends at z = −955 so it does not intrude into Rue
de Gibraltar. Use a local plane below the north bank around the
hairpin, anchored at 470.60 m LN02 near (1210, −940). The upper
approach (386334774) passes within 4.76 m of the lower centreline.
Approximate it as a 3.1 m lane without separate pavements, tapering
the last segment of 86127843 into it. Sample the fifth height about
1 m towards the lane to avoid the upper bank. The road check uses a
3 m section along that narrow ledge and 4 m on ordinary roads.
Keep the original terrain heights under the adjoining building
between local x = 1145 and 1155 and z = −980 and −970.

The separate railway passage (29247445) joins approaches at 472.2 and
474.9 m LN02. The track yard sample was 479.3 m LN02. The reconstructed
roof follows the outer tracks and interpolates over the full width of
the crossing. Its construction and thickness are inferred.

### Rue du Stand in Peseux

The first 60 m of 36914255 use the existing surveyed rim, interpolated
every 10 m and rounded to decimetres for the ground. The street climbs
4.25 m in the first 35 m. Track 53561027 keeps its lower profile.
Above 51870994, the bank follows the straight part of service lane
1589182577 between its mapped bends (© OpenStreetMap contributors).
The 40 m square uses a 0.95 m grid. The level shoulder to 2.5 m from
the centre and the next metre of transition are inferred. The lane ends
at footway 1589182581, so the paving starts at their shared point.
The short link to Trembley (736304491) uses the same 6.5 cm extra
clearance as the uphill road to keep the crest clear of the asphalt.

The swissSURFACE3D crown centre at local (−2705.75, −129.75) falls
3.50 m from the street centre, inside the modelled 3.75 m outer edge
of the pavement. The trunk position is unknown. The model places the
11 m tree half a metre west and half a metre north on the bank, within
its 3.2 m crown radius. This leaves the trunk clear of both paved edges.

### Chemin de Maujobia and its service lane

The street (44680663), the service lane (1159140596) and the woodland path
(495547369) meet near local (−1405, −261). Heights come from the 2021
swissALTI3D tile 2559-1204 (© swisstopo) along © OpenStreetMap contributors’
lines, checked at 0.5 m across each one. The street grade continues from
38 m to 348 m, past the Spinner junction. From 128 m its level
strip is 3.9 m (`shelf`), an approximation that leaves the drop to the lane
at the pavement edge. Refining a 20 m square replaces its two flat triangles
with a curved surface. Between 255 and 275 m that would lift the street by up
to 0.4 m. From 298 m a second run with a 2.4 m level strip, also an
approximation, keeps the bank off the service lane below (1154058125).
There the 20 m grid held the street up to 1.1 m too high. It ends where
that grid meets the survey again, near 350 m.

The service lane below (1154058125) leaves the street near local (−1304, −325).
Its heights come from the 2021 swissALTI3D tile 2559-1204 (© swisstopo) over its
whole 57 m. The survey is nearly level across the lane, where the 20 m grid
held it up to 2 m too high, tilted by up to 38%. The first 10 m start 0.4 m above the
survey, an approximation that meets the street, which is drawn higher there.
Their level strip is 3.4 m, so that the ground does not cover the outer corner of
the mouth. From there it is 1.6 m and from 40 m, where the street stands 3 m above,
1.2 m (`shelf`), so that the street keeps its level ground up to the edge of the
asphalt. Several heights are 1 to 3 dm under the survey, because the 20 m grid
still lifts the edges there. The survey drops by 1.7 m on average at the edge of
the street’s pavement, the model by 1.8 m. That pavement narrows to its
24 cm kerb over the last 0.9 m before the mouth, an approximation. Its square end
stood on the asphalt of the lane. The bank, the retaining face above it
and the slope towards the houses are approximations.

Two woodland paths climb from this stretch. Path 1106323214 is mapped from the
street centre, so its grade now starts 5 m along it, beyond the pavement.
Path 1106320644 starts at the top of the short stair 1155599056, and its grade
1 m along it. Both keep surveyed heights and no longer tilt the street.

The lane falls from 129.0 m above the origin at the street to 127.5 m
after 20 m, then stays between 127.3 and 127.5 m at the foot of the bank.
The 20 m grid held it up to 2.6 m higher, tilted by up to 57%. The bank and
the retaining face between lane and street are approximations.

At its last bend the mapped path runs up to 3 m into the bank. The survey
shows a level bench beside it on the downhill side. Three path heights,
126.0, 124.5 and 125.0 m at 699, 709 and 719 m along the way, follow that
bench instead of the bank under the line, an approximation. The survey under
the trees does not show which line people walk.

Chemin Henri-Spinner (39529525) starts at this street near local
(−1371, −283). Between 10 and 35 m its mapped line follows the foot of the
uphill bank. The survey and SWISSIMAGE (© swisstopo) show the road beside it,
centred about 2 m to the south-west. The line stays as mapped. Its first 76 m
take the surveyed height of that road, so the bank is cut back up to 3.4 m
(`shelf`), an approximation. The heights at the first five points (`rim`)
follow the same road. The first two are 14 and 24 cm below the survey, so that
no kerb stands above the ground in the mouth. The woodland path 282511427
comes down to this level, up to 0.3 m under the survey over its last 3 m.

The Spinner grade continues with the surveyed road to 176 m, just past track
272460660. The 20 m grid tilted the road by up to 18% there. Its rim at 72,
125 and 175 m is 5 to 27 cm below the survey, so that no kerb stands beside
level ground. The track keeps surveyed heights to its end at Spinner. The
cut and filled banks to either side are approximations.

SWISSIMAGE shows the mouth on Maujobia about 10 m wide along the pavement
line. The model rounds both pavement corners to about that width and lowers
the kerb to the asphalt. The corner shape is an approximation. The apron
beside the concrete island and the unmapped drive opposite are not drawn.

### La Cernia, Route de Fenin and Route des Plaines-Roches

La Cernia is a named area in the official street directory (© swisstopo),
without a road of its own. Its outline follows the east side of Route de
Fenin (144833466) from local z = −1668 to −1855. Its two addressed buildings
stand beside that road, so Route de Fenin is its access. Route des
Plaines-Roches (34234795) passes its south end and yard road 1149182257 its
east side. Heights come from the 2021 swissALTI3D tile 2559-1206
(© swisstopo) along © OpenStreetMap contributors’ lines.

The wooded path (1174254693) from Route de Neuchâtel follows a surveyed bench.
The 20 m grid held it up to 2.8 m higher at its upper bend. It now carries a
grade over its whole length. From 130 m its level strip is 1.5 m (`shelf`), an
approximation that keeps the bank clear of Route de Fenin beside it.
Four heights, at 20, 30, 40 and 150 m, are set within about 30 cm of the survey
so that creases in the ground stay below the paving.

The first 50 m of the track above Route des Plaines-Roches (913275254) climb
at up to 30%. With the usual width the track counted its own lower stretch as
a lower street and sank by up to 40 cm around 32 m. A 3.1 m level strip
(`shelf`) keeps that stretch out of reach. Its surveyed heights are unchanged.

Between 66 and 75 m the same track runs along the top of the quarry face, 10 m
from the end of the yard road and 17 m above it. The level strip of the yard
road reached under the track and pulled its ground down. Over its last 15 m
that strip is now 3.4 m (`shelf`), an approximation that moves the drop back
towards the surveyed top of the face.

The path from Route de Neuchâtel down to the fork at (−1882, −1667)
(967342300) follows a surveyed bench 3.5 to 5 m wide, 1 to 3 m from the edge of
the road. The 2.9 m grid could not hold it: the path lay up to 1.4 m above the
survey and tilted by up to 114% with the bank. A 40 × 60 m patch at 0.95 × 1.43 m
(`narrow` in `groundCuts.ts`) now carries the bench. The ground keeps the level
of the road to 4.1 m from its centre. From there an even bank, an approximation
of the surveyed one, falls to 1.45 m from the path. The path carries surveyed heights
(swissALTI3D 2021, 0.5 m grid), except at 34 and 44 m, set 25 and 20 cm higher.
This eases the climb on to the shoulder of the road, where the path still
tilts by up to 31%. The other two paths at the fork (145774204 and 967643587)
now start their surveyed heights at 5 m instead of 15. The paving of all three
is sampled every metre and lies 16 cm above the ground instead of 10.

The first 70 m of Route de Neuchâtel (375524289), where that path ends, carry
road heights at their four points (`rim`) from the 0.5 m grid, the last two
5 cm above it, an approximation. They lift the asphalt a few centimetres, clear
of the end of the path. The ground under it is unchanged.

At the bend where path 56213200 meets Route des Plaines-Roches, the ground
crested through the asphalt. The first seven points carry surveyed road
heights (`rim`), which keep the surface above that crest. The height at the
bend is from the 0.5 m grid, the others from the 2 m grid. The last one, at
the yard road, is set 15 cm under its survey, level with the modelled ground.
The ground grade at 80 m is 10 cm higher. Both are approximations that avoid
a kerb face across the path.

The yard road falls from 316.0 to 312.0 m above the origin, and its short branch
(1149182258) climbs from 313.3 to 315.2 m. The 20 m grid carried the end of
the yard road 2.2 m up the quarry face. That face remains an approximation.
### Mater-Haut trail under the Chaumont funicular

The path 758367597 (© OpenStreetMap contributors, tunnel=yes, layer=−1,
foot=yes, mapped in 2019) is 2.95 m long and joins the service road
45068026 to the woodland trail 758367596 above Rue du Vully. The tag is
right about the cover and wrong about the ground: nothing is dug. SWISSIMAGE
shows the funicular from La Coudre to Chaumont on a viaduct over the route,
and the national map draws a bridge there (© swisstopo, seen on
2026-12-28). The line has [four viaducts, 570 m in all](https://en.wikipedia.org/wiki/Funiculaire_de_Chaumont).
The 2025 swissSURFACE3D points (tile 2563-1206, © swisstopo)
give open ground at 566.7 to 566.9 m LN02 on both sides and under the deck,
the top of the track near 569.6 m and about 3 m from ground to track. The
headroom under the beams is not measured. No ground-level photograph of the
crossing was found, so the piers and the underside are not known.

The funicular's first viaduct stands over the route
([its note](places/funicular.md)). The missing piece is drawn as open trail
(`materHautPath.ts`). SWISSIMAGE shows the asphalt end about 2 m east of the
deck and gravel under it and beyond. The model keeps the change of surface at
the mapped node, and the usual inferred trail width, 1.36 m. The real gravel
is wider, around 4 m.

The 20 m grid tilted the route by 2 m over 5 m across and held it up to
1.4 m too high. The road, the first 60 m of the trail and the stairs
75374991 now carry street grades, described under Hillside streets, from
medians of the laser ground points within 0.7 m of the mapped lines. The road
is graded from 92 m to its end, with a level strip of 3 m (`shelf`). The first
height is 20 cm under the survey, so that the asphalt stays clear where the
strip begins. Below that point the road keeps the 20 m grid, its raised heights
and the drawn retaining face: from 50 to 60 m the laser shows a drop of 4 m
within 3 m of the centre, which a strip on this grid would fill. Four raised
heights (`rim`) from there to the upper end sit 5 to 20 cm under the survey. The trail has two
runs, with the head of the stairs 75374992 between them, so that their last
flight still fits. The second run has a 1.5 m strip, which leaves the ground
standing beside Chemin de l'Abbaye (45067630) just above it. The stair heights
are within 20 cm of the points, chosen so that flights fit up to the road.
The banks beside the strips are approximations.

### Chemin de la Favarge
### Place de la Fontaine and Rue du Lac in Peseux

The map extract began at longitude 6.89° and left out ways lying wholly in
the last 50 m or so before the western edge of the model. Place de la Fontaine
(374364468, © OpenStreetMap contributors, ODbL, read 2026-12-27) joins Rue
du Lac (39953420) to Rue de la Chapelle (39438444) there. Its coordinates are
the mapped ones and SWISSIMAGE (© swisstopo) shows the same lane. It has the
standard street width, 5.26 m, against 5 m on the map. The aerial also shows
the two crossings at its traffic island. The island's kerb is drawn from the
corner between both lanes, 0.4 m wide, an approximation. The exit to Grand'Rue
(39438443) is described under Western edge in Peseux.

Heights come from the 2021 swissALTI3D 2 m tile 2558-1204 (© swisstopo).
The grades of Rue du Lac (35473273, 1485281222, 39953420) now run on from
139 m through its junction with Rue Jämes-Paris to the square, and
Rue Jämes-Paris (1485281220, 35473642) is graded from there to
12 m from the edge of the model. The map splits it at the bend by the crossing,
which left the outer corner without asphalt. Way 1485281220 therefore also
holds the points of 1485281221, unchanged. These grades replace the surveyed rim that
raised the upper part of Rue du Lac. The drive below (1485128306) and the
lane of the yard (35536187) follow the same survey. The lane's grade stops
12 m before Rue du Lac, where the street's own level strip begins. Extra
points every 2 m on the mapped lines of both let the asphalt follow the
ground, and one on Rue de la Chapelle, 6 m from the square, keeps the kerb of
that corner round. They lie on the mapped lines to within 1 cm.
The mapped footway beside both streets (1485281223) is drawn only around
their corner, because its two ends overlap the asphalt and the kerbs.

### Western edge in Peseux

The map extract began at longitude 6.89°, 36 to 71 m inside the western edge of the
ground at x = -2990. An audit on 2026-12-28 found 27 roads (966 m) and 13 paths
(255 m) that it left out. Two of the streets are drawn from OpenStreetMap
(© OpenStreetMap contributors, ODbL, read 2026-12-28), after a check against
SWISSIMAGE (© swisstopo): Grand'Rue (321473132) and the exit of Place de la
Fontaine (39438443). They meet 5 m beyond the edge, so each ends just inside it.

Both have the usual inferred widths and lie on the existing ground, within
0.22 m of the 2021 swissALTI3D 2 m tile 2558-1204 (© swisstopo), including the
lift of the road. Extra points on the mapped lines, within 1 cm, end the asphalt
and the kerbs at full width 10 cm inside the edge. The square runs straight on
into its exit and turns back sharply into its own lane, so that lane has an extra
point 2 m after the corner, on the mapped line. The exit and the rounded corner
pave those 2 m.

The car park between Rue Jämes-Paris and Avenue Fornachon (35536183 to 35536186,
1125456534, 1133002235, 1485126886 to 1485126888, 1485126890, 1485126891,
1485126896) and its delivery lane (1485126892) come from the same extract and
the same check. They have the usual inferred width of 3.4 m, so the bays between
the aisles are not paved or marked. Apart from the lane and the south-west
corner, they lie on the existing 20 m ground, which follows the survey to within
about half a metre.

That ground is up to 0.95 m too low at the south-west corner, near (−2983, 562),
where three aisles meet. Aisle 35536184 is graded over its first 14 m and
1485126896 over its last 12 m, from the same 2021 survey (© swisstopo). Both
have a 3 m level strip (`shelf`), an approximation that ends 11 cm inside the
edge of the model. The third aisle (1125456534) runs to the edge and has no
grade, because its strip would cross it. It climbs 0.3 m from the edge to the
corner, where the survey climbs 0.1 m. The ground beside it stays up to 1.3 m
too low against the edge.

The delivery lane runs behind the shop, above the yard of 35536187. The level
strip of the yard reached under it and lay 1.1 m too low. The lane carries a
surveyed grade from 29 to 49 m (swissALTI3D 2021 2 m tile 2558-1204,
© swisstopo), with a 3 m shelf, inside squares that were already refined. The same heights are repeated as `rim`, which keeps the lane level
across and draws the low wall towards the yard. The first `rim` value, 105, lies
below the ground and has no effect. The shape of that wall is inferred.

Three aisles run on for 0.5 m over the next strip (at 35536184, 35536186 and
1133002235), because two strips that meet at a slight angle leave a gap up to
10 cm wide. The other extra points lie on the mapped lines to within 1 cm.

Rue Jämes-Paris (35473642), Avenue Fornachon (374364465) and the aisles 35536183
and 1125456534 now stop where their full width is still 10 cm inside the edge.
A point beyond the edge has no ground: the asphalt fell over 100 m in its last
span and the ground hid its last metres. The mapped line of Avenue Fornachon
beyond the model, 288 m, is left out for that reason, and so is what footway
1133443979 would draw beyond the edge.

Grand'Rue, the Fontaine exit, Rue du Château (35474156), Rue du Stand (51870994),
Chemin de Trembley (114189353) and footway 1492239575 end the same way, on their
mapped lines to within 1 cm. Their asphalt fell under the ground over the last 1 to
3 m. The grades of Rue du Stand and Chemin de Trembley are counted from the new
end, so every height keeps its place. Footway 1133443979 leaves the model at
three places. Walkers follow it outside, so its mapped line stays whole and has
one more row at each place, where its full width is still 10 cm inside. The
paving beyond that row falls out of sight under the ground. At the last place an
extra point just outside turns the walk square to the edge, 0.95 m off the
mapped line, all of it beyond the row.

Three small ways come from the same extract: the drive north of Avenue Fornachon
(42098317), the passage to Grand'Rue (1593597796) and a woodland path
(353469965). The passage and the path end where their full width is still 10 cm
inside the edge. All have the usual inferred
widths and lie on the existing 20 m ground, without grades: within 0.4 m of the
2021 swissALTI3D 2 m tile 2558-1204 on the drive, 0.2 m on the passage and
0.7 m of tile 2558-1206 on the path (© swisstopo). Trees hide the path on
SWISSIMAGE. It shows the asphalt of the drive from about 2.7 m west to 0.7 m
east of the mapped line, 12 to 30 m from the avenue, where both edges are
visible. The drive is 3.4 m wide there, as drawn, with its centre about 1 m west
of the mapped line, which is kept. Trees hide its east edge farther on. The
drive starts on the centreline of the avenue, 2 mm above it there. It used to
hide half the width of one centre dash.

Avenue Fornachon has no centre line from Rue des Chansons to the edge of the
model (374364465, 264 m). SWISSIMAGE (© swisstopo, viewed on 28 December 2026)
shows none wherever trees, shadows and cars leave the asphalt visible, at the
drive or elsewhere. The dashes were the default of a tertiary road. The way is
listed in `centreGaps`. `network.ts` keeps the row of points along its centre, as
on a painted road, so its surface has the same heights as before. The yellow zigzag of
the bus stop and the give-way marks at Rue des Chansons are not drawn. The
eastern part of the avenue (31799621) is a separate way and was not reviewed.

Avenue Fornachon has a point 0.6 m on either side of the drive, within 7 mm of
its mapped line. They make it straight there: on a slight bend the junction
leaves a slit of a few millimetres across the road. The older path 61294453 has
points where its two legs beside the new path cross a crease of the ground. It
had sunk up to 39 cm into it.

The upper lane of Chemin des Prises (803029215, 93 m) is drawn from the same
extract, as mapped, from Chemin de Trembley to the paved yard in front of the
garage, where the mapped way ends. SWISSIMAGE (© swisstopo) shows the yard and
parts of the lane between the trees. The existing ground lay up to 1 m below
the 2021 survey there. The lane is graded over its whole length from the
swissALTI3D 2 m tile 2558-1204 (© swisstopo), 638.6 m LN02 at the top and
628.5 m at the end. Its centre heights (`rim`) sit 14 cm under that grade,
20 cm at one point of the bend, which keeps the asphalt clear of the 2.9 m grid
and draws no wall where the survey shows none. The bend passes 5.3 m from the edge
of the ground. A graded leg whose reach (its level strip plus 3.5 m) crosses
x = -2990 is not applied, so the level strip is 1.75 m wide there, and 2.9, 3.4 and
2.2 m on the other runs. These widths, and the usual 3.4 m of asphalt, are
approximations. The rest of the yard, the garage and its wall are not modelled.

Near (−2965, −180), swissBUILDINGS3D 3.0 (sheet 1164-12, 2023) gives a
6.7 by 9.9 m garage with a flat roof at 630.97 m LN02. The 2025 swissSURFACE3D
points agree within 3 cm in height, but the footprint is uncertain by about
0.5 m. A trial volume overlapped the drawn footway by up to that distance.
The wall between the lane and yard drops 1.9 m beside the garage and 0.2 m
at x = −2955. Its thickness is unknown. The 2.9 m ground grid cannot carry
that drop while keeping the yard and footway separate. Model these together
once the wall and footway alignment can be confirmed. © swisstopo.

The footway below that yard (983018543) stood up to 1 m above the foot of the
wall and tilted by up to 33%. It is graded over its first 28 m and from 34 to
64 m, from the 2021 swissALTI3D 0.5 m tile 2558-1204 (© swisstopo). The level
strips (`shelf`), 2.7 and 3 m to either side, are approximations, and so are the
low faces they leave below the lane above. Between the two runs SWISSIMAGE
(10 cm, © swisstopo) shows a short stair, which is not in OpenStreetMap: its
record has the number of the footway with a minus sign. The five risers, 0.32 m
apart from local (−2966.9, −173.94), are read on the image, and the survey rises
0.8 m over them, so each step is taken as 0.16 m high. The stair is drawn 1.56 m
wide on the mapped line. The image shows about 0.75 m, on the north half. This
width, the sloping stone cheeks, the ground held low under the treads and the
short stone edges that carry the paving for 2 m above the top step (`rim`) are
approximations.

At Chemin de Pierre Gelée (1246272042) the ground showed through the asphalt
where track 51820065 drops away. The lane has an extra point there, 3.2 m after
the junction and within 1 cm of its mapped line. Its width of 4.3 m, 10 cm more
than usual, is an approximation that lets the asphalt follow the ground along
its middle. Its level strip is 3.4 m to either side instead of 5.6 m from 90 to
120 m, also an approximation, so that the first metres of the track fall no more
steeply than they did. Track 803029217 on the other side of the lane now has a
grade too, from the same survey (tile 2558-1204, © swisstopo), within 10 cm of
its medians.

Three roads meet at (−2951.39, 292.03): the two parts of Grand'Rue (321473132 and
1485281218) and the lane south of them (1485281217), which stood up to 0.94 m
above the survey. Their grades are fitted together, because a grade on one of
them refines the ground under the others. They follow medians of the 2021
swissALTI3D 2 m tile 2558-1204 (© swisstopo) to within 20 cm. On 321473132 the
asphalt also has its own heights (`rim`), within 3 cm of the medians down to
(−2969.64, 304.77). The width of the level strips (`shelf`) is an approximation, and
so is the last of those heights, 15 cm below the medians at an extra point on the
mapped line. Wider strips and these heights keep the mapped footways, 10 cm above
graded ground, below the asphalt. The first 6.9 m from the edge of the model
have no grade, so the ground there still meets the regional terrain. Footway
1290641401 (© OpenStreetMap contributors, ODbL) has an extra point at
(−2877.32, 255.7), on its mapped line. Without it one straight span bridged the dip
beside the kerb and rose 2 cm through the asphalt.

The drive below Chemin de la Caille (36769861) follows a level bench at the foot of a
wall, which the 20 m grid replaced by a slope: up to 3.8 m too high, leaning by up to
28% and covered by up to 38 cm. It is graded from 6 to 76 m to medians of the 2021
swissALTI3D 2 m tile 2559-1204 (© swisstopo) within 2 m of its line. At 45 to 52 m that
line touches the foot of the wall, so the heights there follow the paved side. The last
27 m have no grade, because the railway is close. The level strip reaches 85 m, where
it meets the old ground, about 1 m above the survey. The 20 m square under that end is
now drawn on the finer grid, which lowers the drive between 85 and 99 m by up to 0.35 m,
towards the survey. The bank beside the drive stands for the wall.

The drive behind Rue des Fahys (73909155) ends in a yard that is level at 52.3 m in the
2021 tile 2562-1205, where the model climbed a bank by up to 4.3 m. It is graded from
32 m to its end. From x = 1070 it lies in the ground insert east of the station, which
sets its own heights: `groundCuts.ts` lets the grade of the drive through there, on its
own strip only. The row of garages north of the yard, buried until now, shows at the
foot of the bank. The bank still covers part of their fronts, and its shape is an
approximation. The first 32 m of the drive are unchanged in the map and stay up to
0.7 m above the survey.

Four private drives and a garden stair in the strip carry surveyed grades
(© OpenStreetMap contributors, ODbL, read 2026-12-28, checked against
SWISSIMAGE, © swisstopo). Heights are medians of the 2021 swissALTI3D 2 m tiles
2558-1204 and 2558-1205 (© swisstopo) within 2 m along and 1 m across. The
level strips, 2 to 3 m to either side, and the banks beyond them are
approximations. The drives have the usual inferred width of 3.4 m.

- 36288470, 71 m north from Rue du Stand, whole.
- 1589182574, 42 m north from Rue du Stand, whole, and the stair 43727509
  above it, 62 m. The survey medians differ by 0.4 m where they meet, so both
  take 167.4 m above 429 m LN02. The lane runs on for 0.8 m and the stair has an
  extra point 0.5 m from its foot, which close the gap between asphalt and
  bedding. Flights are fitted to the slope, not counted on site.
- 41993855, the first 42 m from Rue du Château into a car park. The 20 m ground
  lies up to 1.9 m too high there. A grade cannot reach the last 6 m
  before the edge, where the ground climbs back, so the asphalt stops 5 m
  before x = -2990. The parking bays are not drawn.
- 193383054, 38 m west from Place de la Fontaine, up to 10 cm inside the edge.
  Its last 4 m still tilt, up to 10%.

Two surveyed trees whose trunk would stand on the stair or beside the last
drive moved by 1 and 0.5 m (`scripts/clear-trunks.py`).

Not planned: ways with under 10 m inside the model (934023213, 684943982, 680513417, 43860056, 35536180,
35536182), a drive under a building (1593637301, `layer=-1`), the parking aisle
35474174, which touches no other drawn way and lies on a bank at the edge, and
the path 803029214, which weaves across the edge. The pavement 1492243716 and
the island footways 1361222836 to 1361222840 are already drawn as kerbs and
crossings.

The federal height service (© swisstopo, 2026-12-23) gives 476.8 m LN02
at the west end of 60690652 and 474.6 m at the east. The intermediate
sample rises to the rail embankment. The model interpolates the road
under both tracks with separate slopes on the approaches. The deck and
returns follow the viewer's existing approximate railway profile, higher
than the surveyed ground at this location.

The approach from Rue des Berthoudes and the service road beside it carry
street grades, described under Hillside streets.

Places searches locally. The first search loads a single address index (62 kB, about 23 kB gzipped). The index covers 3,435 existing official entrances on 231 streets in 2000 Neuchâtel. Coverage is approximate. We keep points within 3 m of a modelled building’s bounding box with walls, rounded to metres. Buildings and addresses can differ in date. Neighbourhoods use existing views or approximate centres along the corresponding street.

To regenerate, pass the [swisstopo LV95 CSV archive](https://data.geo.admin.ch/ch.swisstopo.amtliches-gebaeudeadressverzeichnis/amtliches-gebaeudeadressverzeichnis_ch/amtliches-gebaeudeadressverzeichnis_ch_2056.csv.zip) stored outside the project to `python3 scripts/addresses.py` and save stdout as `public/data/addresses.json`. Check coverage and update the date in [LICENSES.md](../LICENSES.md).

The viewer renders 3,863 buildings using Swiss survey geometry. It processes LV95 coordinates in metres and renders east, up and south relative to E 2,561,200, N 1,204,500 and 429 m LN02. The detailed area covers part of the city. Façade details, planting, traffic, water and atmospheric effects include artistic approximations.

## Place notes

Each note records the measurements, interpretations and references for one place.

- [Covered drive at Rue des Amandiers 2](places/amandiersPass.md)
- [Bellevaux roads](places/bellevaux.md)
- [Gare de Neuchâtel](places/gare.md)
- [Mémorial Bourbaki et 1914-18](places/bourbaki.md). The mapped point and the author's photographs of the step, plinth and plaques. The height of the stele and the side it faces are interpreted.
- [Bloc erratique de Pierre-à-Bot](places/bloc-erratique.md). Its top is the swissALTI3D 0.5 m surface (2021, © swisstopo), sampled in fourteen directions; the note gives the steps. The undercut of its south-west end is interpreted.
- [Escalier du Château 2](places/escalier2.md). A single blue-shuttered elevation with a balcony above the stair entrance and a lower door on the bend.
- [Escalier du Château 4 and Rue du Château 12](places/escalier4.md). The surveyed walls and hipped corner remain. The author's photographs supply the pink entrance, shuttered bays, fanlight and roof lights.
- [Faubourg de l’Hôpital 4 and 6](places/hopital4.md). Street fronts from the author's own ground photographs (private). The lower openings are estimates.
- [Faubourg de l’Hôpital 21](places/hopital21.md). The surveyed walls and roof remain. The author's photographs show the court and garden fronts. The short sides and partly hidden roof details are estimates.
- [The waterfront at Rue Pury](places/puryquay.md). Three surveyed shells retain their walls and roofs. The author's photographs inform the stonework, shutters, balconies and dormers. The hidden returns are estimates.
- [Grand-Rue 2](places/grandrue2.md). The surveyed street walls and roof carry a shop, shuttered windows and four dormers estimated from the author's photographs and SWISSIMAGE.
- [Rue du Château 7 and 9](places/chateau7.md). The surveyed walls and roofs remain in place. The author's photographs inform the two street fronts, with the partly hidden left bay of 9 estimated from its neighbour.
- [Rue du Musée 1, the former Grand Hôtel Bellevue](places/bellevue.md). swissBUILDINGS3D keeps its corners, ground and wall top. Storeys, bays and the glazed top floor are read off the author's photographs of two sides; the other two repeat them.
- [Rue des Sablons 35](places/sablons35.md). The surveyed shell of numbers 35 to 39 carries curved balconies, glazed bays and a ground floor of shops estimated from the author's photographs. The ends and most of the back are estimates.
- [Rue Jehanne-de-Hochberg 19](places/hochberg19.md). Three shuttered bays and a row of dormers on the west end, estimated from the author's own ground photographs (private).
- [Chemin de la Boine 27](places/boine27.md). Garden elevation and mansard details estimated from the author's own ground photographs (private).
- [Rue des Sablons 30 and 32](places/sablons30.md). Twin entrances and shuttered fronts beneath a shared ridge, including the east end of no. 32.
- [Rue du Régional 1 / Rue de l’Évole 35a](places/regional1.md). The yellow corner house with blue shutters. The balcony stack is visible in profile. The lake side is an estimate.
- [Au Cristal](places/cristal.md). The rounded junction front and roof sign at Faubourg du Lac 2, estimated from the author's own ground photographs (private).
- [Rue des Terreaux 2](places/terreaux2.md). Shuttered windows, shopfronts and the stone portal at the bend, estimated from the author's own ground photographs (private).
- [Faubourg du Lac 7 and 9](places/lac7.md). The two upper fronts on Place du Port, estimated from the author's own ground photographs (private).
- [Rue du Seyon 22](places/seyon22.md). The bakery on the corner of Rue des Chavannes. The surveyed shell carries two elevations estimated from the author's photographs.
- [The Évole chimney](places/evole-chimney.md). swissBUILDINGS3D keeps its axis, width and top. The wider foot is read off SWISSIMAGE; joints and aerials are estimates.
- [Thermes romains de Serrières](places/thermes-serrieres.md). SWISSIMAGE for the plan of the garden, the author's photograph for the wall and the panel. No Roman wall is drawn, because none is shown on site; heights are estimates.
- [Terrains des Charmettes](places/charmettes.md). SWISSIMAGE for the turf, the lines, the goals, the masts and the fence line; the swisstopo height service for the level of the turf. Every height above the turf is an estimate: no photograph was available.
- [Terraced houses, Rue de l'Évole 36–50](places/evole-terraces.md). swissBUILDINGS3D keeps the eight volumes. SWISSIMAGE gives the roofs, gardens and street layout, the author's photographs the material and the tiers. The second terrace band, the storey heights and every fitting are estimates.
- [La Case à Chocs](places/case-a-chocs.md). swissBUILDINGS3D keeps every volume of the former brewery. The pink block's Évole side, the east of the quay front and all window sizes are interpreted.
- [La Maladière](places/maladiere.md)
- [Maison du Prussien](places/prussien.md). The surveyed half-hips and terrace remain. The author’s photographs guide the shutters, bandstand and mill wheel. The rail follows the mapped walk.
- [Collège du Mail](places/le-mail.md)
- [Le Port](places/le-port.md) — SWISSIMAGE (2023, © swisstopo) for the two east quay rows, swissBUILDINGS3D for the ticket office wall and the owner's ground photographs for the poplars' upright form, café shade, kiosk colours and passenger railings. Tree dimensions and the layout of the fittings are estimates.
- [Les Parcs and Valangines](places/les-parcs.md)
- [Parking du Seyon](places/parking-seyon.md)
- [Place Pury](places/place-pury.md)
- [Rue du Tertre foot passage](places/tertrePass.md)
- [Serrières](places/serrieres.md)
- [Évole steps and the brewery drive](places/perrierPass.md). The top of the steps meets the drawn pavement, 0.55 m below the surveyed 440.8 m LN02, so the number of steps is approximate.
- [Serrières harbour foot passage](places/martenetPass.md)

The other places are described below.

At the Évole depot the tram doors face northeast towards Place Pury, with the street on the viewer’s right when looking southwest. The hall, barrel vault and adjoining lake-side workshops share the swissBUILDINGS3D shell beginning at LV95 E 2560767.54, N 1204392.35 (street-side entrance corner). [SWISSIMAGE](https://map.geo.admin.ch/#/map?lang=fr&center=2560775,1204380&z=20&bgLayer=ch.swisstopo.swissimage) guides the roof lights and paved track fan. The [2006 front view](https://tramtravels.com/foto/neuchatel-depot-evole-2006) and [2019 yard view](https://www.flickr.com/photos/fototak/50783387436) guide the masonry, doors and overhead lines. The later view shows a plain central header. The [historical construction view](https://imagesdupatrimoine.ch/notices/un-depot-pour-les-tramways/) shows earlier sheds behind the reclamation works. Door panels, colours, workshop fittings, grading, turnout curves and wire supports are visual approximations. No photographs are bundled.

The [Banque Cantonale at Place Pury](http://127.0.0.1:5173/#bcn) follows the swissBUILDINGS3D shell. The entrance, balconies, gates and planting are interpretations of the [square façade](https://www.rtn.ch/rtn/Actualite/Region/20240626-Un-projet-pour-des-entreprises-neuchateloises-plus-durables.html) and [lake façade](https://www.bcn.ch/la-bcn/actualites-et-medias/actualites/la-bcn-releve-ses-conditions-dinteret). The photographs are not bundled.

## Place pages

`scripts/place-pages.mjs` writes one page per place and language (`/en/chateau/` and so on) from the texts in
`scripts/place-pages.json`. A text makes two kinds of statement only. What the model shows and from which data
is taken from this file, the [place notes](places) and the place's code. What is said about the real place comes
from the public pages below, read on 29 December 2026 and checked again in a text audit on 30 December 2026.
The entries draw on the historical sources below. The pictures are renders of the model, from `public/places` and `public/places/large`,
described in LICENSES.md. For municipal text, see the city's [rights notice](https://www.neuchatelville.ch/mentions-legales-et-protection-des-donnees):
the city reserves reproduction, so the texts state facts in our own words and order, and a sentence that follows
a city page closely is rewritten. The Historical Dictionary of Switzerland publishes its texts under CC BY-SA.
The French, German and Italian texts are our translations of the English one.

- **City 1**: Ville de Neuchâtel, [Édifices remarquables](https://www.neuchatelville.ch/sortir-et-decouvrir/visiter-neuchatel/edifices-remarquables/).
- **City 2**: Ville de Neuchâtel, [La vieille ville](https://www.neuchatelville.ch/sortir-et-decouvrir/centre-ville/la-vieille-ville).
- **City 3**: Ville de Neuchâtel, [Les ports](https://www.neuchatelville.ch/sortir-et-decouvrir/le-lac-de-neuchatel/les-ports).
- **City 4**: Ville de Neuchâtel, [Parc des Jeunes-Rives](https://www.neuchatelville.ch/sortir-et-decouvrir/nature/parc-des-jeunes-rives).
- **City 5**: Ville de Neuchâtel, [Musées](https://www.neuchatelville.ch/sortir-et-decouvrir/culture/musees).
- **HDS**: Jean-Pierre Jelmini and others, [Neuchâtel (commune)](https://hls-dhs-dss.ch/fr/articles/002853/2021-09-08/), Historical Dictionary of Switzerland, version of 8 September 2021.
- **ISOS**: Federal Office of Culture, [ISOS Neuchâtel](https://api.isos.bak.admin.ch/ob/2700/doc/ISOS_2700.pdf#page=49).
- **Patrimoine**: Images du patrimoine, notices on [the Seyon](https://imagesdupatrimoine.ch/notices/le-seyon-au-coeur-de-la-ville/), [the harbour](https://imagesdupatrimoine.ch/notices/le-port-de-neuchatel-avant-la-correction-des-eaux-du-jura/), [the first station](https://imagesdupatrimoine.ch/notices/construction-de-la-premiere-gare-de-neuchatel/) and [the Tour de Chaumont](https://imagesdupatrimoine.ch/questions_du_jour/que-peut-on-voir-du-sommet-de-la-tour-de-chaumont/).
- **Canton**: République et Canton de Neuchâtel, [Salle des États](https://www.ne.ch/sites/default/files/migration/autorites/DESC/SCNE/patrimoine/Documents/RollupsSallesChateau_SalleDesEtats.pdf#page=1).
- **Collégiale**: [restoration](https://www.collegiale.ch/restauration) and the [parish page](https://www.eren.ch/neuchatel/culture/patrimoine-architectural/collegiale/).
- **Pury**: Ville de Neuchâtel, [David de Pury en quelques dates](https://www.neuchatelville.ch/fileadmin/sites/ne_ville/fichiers/Sortir_et_decouvrir/Neuchatel_fait_la_lumiere_sur_son_passe/David_de_Pury_en_quelques_dates_maj_20240414.pdf#page=1).
- **Jeunes-Rives**: Ville de Neuchâtel, [Grands projets](https://www.neuchatelville.ch/vivre-a-neuchatel/habitat/grands-projets) and [construction log](https://www.neuchatelville.ch/jeunes-rives/actu-chantier), and the [ATS report](https://www.swissinfo.ch/fre/jeunes-rives-%C3%A0-neuch%C3%A2tel%3A-d%C3%A9but-des-travaux-du-secteur-2/90760625).
- **MAHN**: Musée d'art et d'histoire, [the museum](https://www.mahn.ch/en/the-museum-1) and [the automata](https://www.mahn.ch/fr/expositions/automates-jaquet-droz).
- **DuPeyrou**: [Palais DuPeyrou](https://dupeyrou.ch/le-palais/historique/), [Lumières.Lausanne](https://lumieres.unil.ch/fiches/bio/2823/) and the [University of Neuchâtel](https://www.unine.ch/media/wp-content/uploads/sites/17/UNINE_Rapport-annuel_2012.pdf#page=22).
- **Chaumont**: [transN funiculars](https://www.transn.ch/voyageurs/entreprise/portrait/flotte/funiculaires) and [chaumont-ne.ch](https://www.chaumont-ne.ch/).

| Page | Facts about the real place | Source | Facts about the model |
| --- | --- | --- | --- |
| `bord-du-lac` | North shore of the lake. The town expanded over the delta of the Seyon and onto reclaimed land. No order between the two is claimed. | HDS, ISOS | Opening paragraph above, LICENSES.md (swissBATHY3D lake bed) |
| `vieille-ville` | Croix-du-Marché and Rue des Moulins before 1250, then across the Seyon, whose reach in town was diverted through a tunnel. Rue Fleury is not ranked by age: only City 2 says so. | HDS, ISOS, Patrimoine | [Old town streets](#old-town-streets) and the covered passages above. Roofs are based on survey data, and some are replaced by hand (the Collégiale) |
| `chateau` | A fortress recorded in 1011 as Novum Castellum gave the town its name. Parts of the present castle date from the 12th century. Seat of the cantonal government and parliament. | Canton, HDS, City 1 | [Model details](#collégiale-château-and-hochberg-model-details). The courtyard also draws on public photographs and an adapted frieze |
| `collegiale` | Begun around 1190, consecrated in 1276, second tower from the restoration of 1867 to 1875, monument (cenotaph) of the counts. | Collégiale, HDS, City 1 | [Model details](#collégiale-château-and-hochberg-model-details) |
| `place-des-halles` | Pedestrian zone, market since the 19th century. Grain and cloth were sold in the 16th-century Maison des Halles (HDS gives 1572, a local guide 1569 to 1575), now a restaurant: check again when its renovation starts. | City 1, City 2, HDS | [Landmark views](#landmark-views), [place note](places/halles-coq.md) |
| `hotel-de-ville` | Designed by Pierre-Adrien Pâris, built 1784 to 1790, seat of the city's executive and legislative authorities. David de Pury's bequest, a large part of his fortune, helped pay for it. | City 1, HDS, Pury | [Landmark views](#landmark-views) |
| `place-pury` | David de Pury left the town a large part of his fortune. The bequest helped fund the town hall and the tunnel diverting the Seyon. The square links the old town with the district toward the lake: see the city's [Place Pury section](https://www.neuchatelville.ch/sortir-et-decouvrir/neuchatel-fait-la-lumiere-sur-son-passe) and the mapped approaches in the place note. | Pury, HDS, Patrimoine | [Place note](places/place-pury.md) |
| `port` | Built in stages from 1824, rebuilt farther south after the lake level fell in 1877 and 1878 (correction of the Jura waters), LNM boats. City 3 dates the origins of the harbour, not a continuous use of the site. | Patrimoine, City 3 | [Place note](places/le-port.md), [steamer](places/steamer.md) |
| `jeunes-rives` | Shore filled in the 1960s. Park of 70,000 m² with an urban beach. The enlarged beach reopened in 2024, the pontoons followed in 2025, and the 2026 ceremony was for the promenade and the venues (café). Works continue behind. | HDS, City 4, Jeunes-Rives | [Place note](places/jeunes-rives.md): the shore as in 2026, from city and operator photos, swisstopo terrain and aerial images, and a mapped path |
| `musee-art-histoire` | Facing the lake. Opened as the fine arts museum in 1884, and the city's historical museum moved into the ground floor in 1885. Collections of fine art, applied arts, history and numismatics. The three Jaquet-Droz automata are on permanent display, which does not promise that they are shown on a given day. | MAHN, HDS, City 5 | [Place note](places/mah.md) |
| `hotel-dupeyrou` | Designed by Erasme Ritter of Bern for Pierre-Alexandre DuPeyrou and completed around 1771. The start is left out: City 1 gives 1764, the house and the University of Lausanne 1765. Rousseau entrusted him with several manuscripts. Now a restaurant. | DuPeyrou, City 1 | [Historic buildings](#historic-buildings), `src/places/dupeyrou-place.ts` |
| `gare` | On the hillside above the centre. First station built in 1859 (HDS gives 1857 to 1860 for the network). | Patrimoine, HDS | [Place note](places/gare.md). The clocks show the time of day selected in the viewer, which can differ from the time in Switzerland. The track layout at the platforms follows OpenStreetMap |
| `stade-de-la-maladiere` | Football stadium inaugurated in 2007. | HDS | [Place note](places/maladiere.md), [Modern landmarks](#modern-landmarks) |
| `tour-de-chaumont` | Built in 1912, reached by a footbridge from the funicular from La Coudre, view of three lakes. No altitude is given: the upper station is at 1,087 m and the summit of Chaumont at 1,171 m, and City 1's "nearly 1,200 m" fits neither. | City 1, Chaumont, Patrimoine | `src/places/chaumont.ts`, [funicular note](places/funicular.md). The 38 m is the height of the modelled tower (the historical account rounds to 40 m) |

The latitude and longitude in each page's structured data are computed from the target of its view (LV95 from
the scene origin above) with swisstopo's [approximate formulas](https://www.swisstopo.admin.ch/en/transformation-calculation-services),
good to about a metre, and rounded to five decimals. The five decimals are the precision of the conversion, not
a surveyed entrance. The waterfront has no single map point: its view looks across the lake at the castle hill,
so its entry in `scripts/place-pages.json` says `"geo": false` and its page carries no coordinates. The type of
each place in the structured data is `Place`, unless its entry names a closer one (`"type"`): a landmark type for
the Château, the Collégiale, the Hôtel de Ville and the Hôtel DuPeyrou, `Museum`, `TrainStation`,
`StadiumOrArena`, and `TouristAttraction` for the Tour de Chaumont.

## Landmark views

The following views use swissBUILDINGS3D for the main volumes. Windows, stonework, clocks, planting and sculpture are visual estimates from the linked references. The museum lunette is an original sketch. Photographs stay outside the viewer and its downloads.

| View fragment | Visual reference |
| --- | --- |
| `#maison`, `#oriel` | [Maison des Halles](https://www.neuchatelville.ch/sortir-et-decouvrir/visiter-neuchatel/edifices-remarquables/) |
| `#latin`, `#bibliotheque` | [Collège Latin](https://www.rfj.ch/Htdocs/Images/Pictures/1756402.jpg) and [entrance](https://www.neuchatelville.ch/fileadmin/_processed_/1/6/csm_Photo_Lucas_Vuitel__3__65455a1f94.jpg) |
| `#posteface` | [Hôtel des Postes](https://flatfox.ch/fr/flat/hotel-des-postes-2000-neuchatel/619138/) |
| `#cadran` | [Tour de Diesse](https://www.photos-neuch.net/Neuch/diesse_hiver.html) |
| `#ville`, `#fronton` | [Hôtel de Ville](https://www.j3l.ch/en/P34086/things-to-do/culture-museums/guided-city-tour/guided-tours-of-the-town-hall) |
| `#hotel` | [Hôtel Beau-Rivage](https://www.rtn.ch/rtn/Actualite/Region/20260605-Beau-Rivage-le-sentiment-que-le-vaisseau-amiral-de-l-hotellerie-neuchateloise-se-saborde.html) |
| `#eglise` | [Basilique Notre-Dame, FOFQ](https://commons.wikimedia.org/wiki/File:%C3%89glise_Notre-Dame_2.jpg) ([CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)) |
| `#museeface` | [Musée d’art et d’histoire](https://dominikgehl.com/neuchatel-mahn) |

## Historic buildings

The walls follow the survey. Roof ornaments, window spacing, planting and signage are approximations from the linked views. The courthouse view shows the cantonal court on Rue du Pommier.

- `#salon` [Hôtel DuPeyrou](https://commons.wikimedia.org/wiki/File:H%C3%B4tel_du_Peyrou_-_fa%C3%A7ade_sud.jpg) · Nfriedli · CC0
- `#temple` [Temple du Bas](https://www.eren.ch/neuchatel/culture/patrimoine-architectural/temple-du-bas/) · Paroisse de Neuchâtel
- `#rempart` [Tour des Prisons](https://www.neuchatelville.ch/fantastique/batiments) · Ville de Neuchâtel
- `#canons` [Maison des Chanoines](https://commons.wikimedia.org/wiki/File:Haus_der_Kanoniker.JPG) · Heddielise · [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)
- `#cercle` [Cercle National](https://aasn-archi.ch/projets/cercle-national/) · Reto Duriet · AASN
- `#tourelle` [Hôtel de l’Union commerciale](https://commons.wikimedia.org/wiki/File:L%E2%80%99Union_Commerciale_-_Neuch%C3%A2tel_(4871741621).jpg) · Yannick Bammert · CC BY 2.0
- `#universite` [Université de Neuchâtel](https://www.unine.ch/campus/heures-douverture/) · Université de Neuchâtel
- `#passage` [Théâtre du Passage](https://www.local.ch/fr/d/neuchatel/2000/theatre/theatre-du-passage-Z7-NJsn9QrcgrCPsPfbnjQ) · Benoît Frachebourg
- `#justice` [Hôtel judiciaire](https://www.photos-neuch.net/Neuch/vb_judiciaire.html) · Photos Neuchâtel

## Walls down to the ground

swissBUILDINGS3D normally carries outer walls about three metres below the
terrain. On 48 buildings outside the centre some walls end up to 4.5 m above
the ground drawn here. `scripts/ground-walls.mjs` extends those walls to one
metre below that ground, after the terrain or the building data change. The
added wall, with its windows, is inferred. Plan positions, roofs and every
other wall stay as surveyed. Four covered links and canopies that really are
raised are left alone.

The survey also has open roofs without any wall. The same script gives 20 of
them outside the centre plain posts, 144 in all. The posts are interpreted:
one per corner and one about every 7 m, never on a road, each just touching
the roof above it.
SWISSIMAGE shows the L-shaped roof at Nid-du-Crô over the water beside the
moored boats, so its posts stand in the lake.

## Modern landmarks

The survey sets the main volumes. Glazing, the station canopy, stadium panels and scoreboard, terraces, stone cladding and dome details are interpretations. The observatory view focuses on Pavillon Hirsch.

- `#stationfront` [Gare de Neuchâtel](https://www.rtn.ch/rtn/Actualite/Region/20201019-Debut-des-travaux-en-gare-de-Neuchatel.html) · RTN
- `#ofs` [Tour de l’OFS](https://dominikgehl.com/neuchatel-tour-ofs) · Dominik Gehl
- `#stade` [Stade de la Maladière](https://www.neuchatelville.ch/medias/actualites/detail/les-autorites-neuchateloises-autorisent-yverdon-sport-a-demarrer-sa-saison-de-super-league-au-stade-de-la-maladiere) · Ville de Neuchâtel
- `#beaulac` [Hôtel Beaulac](https://beaulac.ch/) · Hôtel Beaulac
- `#casino` [Casino de Neuchâtel](https://www.casino-neuchatel.ch/infos-pratiques/) · Casino Neuchâtel
- `#duerrenmatt` [Centre Dürrenmatt](https://www.nb.admin.ch/en/centre-duerrenmatt-neuchatel-en) · Swiss National Library
- `#observatoire` [Observatoire cantonal](https://commons.wikimedia.org/wiki/File:Neuch%C3%A2tel,_L%27Observatoire,_Le_Pavillon_Hirsch.JPG) · Sinenomine2 · [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)

Garden flowers, the shapes of individual crowns and groups of low shrubs around hillside trees are procedural approximations.

swissSURFACE3D gives the centre of each crown, not its trunk. Outside the
central terrain, `scripts/clear-trunks.py` moves 1,434 trees whose trunk would
stand on a drawn road, track or path to the nearest clear half-metre cell beside it
(4.3 m at most, never beyond the crown radius). Heights and radii stay as
measured. The survey also covers the lawns there, so estimated trees fill
gaps in the mapped woods only.

## Hillside streets

For Rue des Saars (37489239) and Rue de l’Orée (32046759 762650690
1067613136 1067613137, with `--smooth`), the 20 m terrain uses a local
approximation to the road bench. Run `scripts/fit-road-grades.py` once per
street in that order on the preceding terrain with the 2021 swissALTI3D
2 m tiles listed in the map, NumPy and rasterio. Apply the printed index
and LN02 height pairs to the coarse heights after checking adjacent roads.
The fit samples © swisstopo elevations every 2 m or less along © OpenStreetMap
contributors’ centrelines. It favours a level 5 m cross section, limits vertex
movement to 5 m and penalises changes around other ways. Residual cross slopes
are expected near junctions and retaining walls. Way 1067613138 retains its
original ground grid because fitting it introduced a steep longitudinal
kink.

The eastern half of Rue de l’Orée (32046759 1067613136 1067613138), Rue de
Sainte-Hélène (1081551259 32046758) and Avenue du Vignoble (373752973 from
5 to 262 m, 691236303 from 25 m) also carry surveyed 10 m grades, from
swissALTI3D 2021 at 0.5 m. These replace that coarse fit under the paving and
end the kink on the link. The avenue’s grade stops 13 m before the foot tunnel.
The level strip is 7 m on 32046759 and 373752973, an approximation that
carries both kerbs. Way 1067613136 has a surveyed `rim` like its neighbours,
and 373752973 has five more points with a rim, set on its mapped line where the
straight rim ran above a hollow. The service road 1589598880 is graded over its
whole length.

Where a path joins these streets the hillside is steeper than the ground grid
can draw beside a level kerb. Paths 236115086 (7 to 27 m), 1236015864 (8 to
38 m) and 45067958 (from 1,396 m) and footway 1482503773 (882 to 907 m and
1,366 to 1,430 m) therefore have a strip of their own, 1.2 to 1.5 m to each side
(`shelf`), and points added every 0.6 to 2 m on their mapped lines. All but
1236015864 also carry a `rim`, which holds both edges of the paving at that
level with a stone face below; a rim of 0 means none. The faces are an
approximation of the banks and walls there. The rims end before the kerbs. The
paths run down to the kerb earlier than in the survey: up to 0.5 m below it on
236115086, 0.75 m on 1236015864 and 1.1 m on 45067958. Track 236115087 starts
4 m from the street and lies up to 1.2 m off the survey over its first 20 m. The
pavement of the avenue (1482453365) carries one more run of 70 m, with a 2 m
`shelf`, after the 80 m described below for Chemin de la Favarge.
Chemin des Cibleries (32736203) has a 3.8 m `shelf` and Rue de Sainte-Hélène (32046758)
a 4.4 m one to keep their strips off the paths beside them.

The same process follows Chemin de Maujobia (44680663), Chemin Henri-Spinner
(39529525) and Chemin de la Source (36769820), in that order. The fine
city-centre grid and its boundary stay fixed. Their existing heights still
contribute to triangles that straddle the boundary.

Continue with Rue Emer-de-Vattel (43923812), Chemin du Chanet (35474184
886354097), Chemin du Soleil (35473580), Chemin Gabriel (334752466) and
Rue du Clos (35473639). Chemin Gabriel’s western way (51870993) extends
beyond the terrain. It is clipped 10 cm inside the edge, pavement included,
19.91 m along the mapped way. The part beyond lay hidden about 150 m under the
regional ground. The grade now starts 8.6 m from the new end, before
the bank that covered its north kerb near (−2975, 24). Its two added heights
are medians of the same survey as the yard below, and an extra point on
the mapped line, 34.1 m from the end, keeps the asphalt above the ground.

Three small ways beside Rue du Clos had ground showing through them. The steps
above it (36285606) carry two surveyed runs from the 2021 swissALTI3D 2 m tile
2558-1204 (© swisstopo), and two extra points within 0.1 m of their mapped line. The survey smooths
the retained banks, and the number and depth of the steps are approximations. The runs
stop clear of the lane they cross (41993827), so that it keeps its level to within
0.2 m. The paving is drawn within 0.4 m of the survey above the lane and up to 0.8 m
above it just below the lane, where the bank is steeper than the real one. Their
heights are set for an even slope, because a flight is only drawn as stairs where its
bed is nearly straight. A short run over their top eases the slope where the footway
(35474165) arrives, and levels its last metres to within 0.35 m of the survey. The first
0.75 m of the steps continues the line of the footway, so that the two edges meet, and the footway runs on
under it for 0.8 m, so that no grass shows below the edge of the steps. The
lane carries one extra point on its mapped line, at (−2791, 62.6), which keeps the ground
off its edge.

The steep lane (35473640) and the level lane (35473641) part at a sharp angle and
share one bank. Their heights near it are adjusted by up to 0.3 m from the
survey, and the steep lane has three extra points, within 0.1 m of its mapped line,
so that the asphalt follows the bank. Chemin de la Chênaie (35474175) has one height
0.1 m lower, at 30 m, and one extra point on its mapped line, for the same reason.

The yard of Chemin Gabriel (35474168, © OpenStreetMap contributors, ODbL, read
2026-12-28) leaves this street 14 m beyond the edge, so the two do not meet in
the model. It is clipped 38 cm inside the edge. Its 52.0 m, checked
against SWISSIMAGE (© swisstopo), keep the mapped lane width of 4 m and have no
pavement. The aerial shows a parking area about 10 m wide at the eastern end,
which is not drawn as asphalt. Heights are medians of the 2021 swissALTI3D 2 m
tile 2558-1204 (© swisstopo) within 2 m along and 1 m across. The level
strips, 3 m and then 4.5 m to either side, and the banks beyond them are
approximations. Extra points at the grade stops lie on the mapped line to
within 1 cm.

A grade cannot reach the edge itself. The first 6 m therefore have a ground of
their own (`groundCuts.ts`), which carries on from the first grade stop. It
rises 10 cm per metre westwards and leans up to 6% towards the south, fitted to
the same survey within 15 cm. Without it the asphalt followed the 20 m grid and
leaned by up to 25%. The banks on both sides are approximations. Over its last
36 cm this ground returns to the level of the regional terrain, up to 0.9 m
lower south of the yard. The square stops at local z 50, so the street above
and its kerb keep their ground. The north corner of the yard crosses that line
and stays up to 17 cm above the survey.

The service lane (1587665878) descends from Chemin Gabriel to the east.
The 2021 swissALTI3D 2 m grid (2558-1204, LN02) gives 587.69 m at the
junction and 584.33 m at the end. The grade approximates the intervening
descent at 10 m intervals. A 2.4 m half-width keeps the cut south of
the upper road. At the next loop the 3.2 m half-width on 967355127 leaves
the forest track (334752473) on its own grade. These are inferred grading
widths. Both banks use a 20/21 m grid to resolve the drop between roads.

Next are Rue des Berthoudes (37139675), Rue Matthias-Hipp (47279782,
`--smooth`), Chemin des Mulets (32479115 32479119, `--smooth`) and the
in-grid portion of Route de Neuchâtel (375524289). At the Mulets overpass,
the existing rim plane carries the kerb past the oblique edge of the cut.
The short deck itself retains its original grade.
Further east the railway bank previously covered part of the lower
lane. Within the existing 2.5 m cutting grid, approximate the lane
using the surveyed centre near (2105, −1405) at 460.13 m LN02 and
the 8.4% fall towards (2117, −1401). Stop at the rail-side edge
of the lane. The upper road here is a separate surface.

At the western Tivoli abutment the valley grid drops about 6 m
below the junction. Carry Rue des Battieux (157637741) and Rue
Guillaume-Farel (32795606) over the grid to the existing deck.
Use the survey along both streets. Approximate the last three
Battieux heights, the upper Farel endpoint and the short Tivoli
link (40704990) to meet the 456.40–456.46 m LN02 approach including
the asphalt offset. The low Farel endpoint uses the district surface
at 440.98 m LN02. The fitting script includes these adjustments.
West of the bridge the network draws the junction: the Tivoli link is
extended along the first 19.6 m of Rue du Clos-de-Serrières (157638320),
past both street mouths, in the 7.5 m section of the bridge with 2.05 m
pavements (`westApproach` in `westRoads.ts`). Its three added levels,
456.34 to 456.60 m LN02, continue the approach and are approximations.
Clos carries a grade over its first 30 m, 456.3 to 456.7 m LN02, read from
the ground on either side: it fills a 1.2 m dip that the blend into the
20 m grid left at the edge of the valley inset. The inset sheet leaves the
link to the network.

The low annex of the tower at the corner of Battieux and Clos
(swissBUILDINGS3D 296F5884) is built into the slope, its flat roof level
with the ground behind. The surveyed ground climbed to that roof across
the annex, and the same blend left a pit up to 6 m deep between the annex
and Battieux, so ground showed through both street walls. `annexBed` in
`serrieresGrade.ts` holds the ground at street level under the annex and
on its forecourt: the surveyed outline of the annex, the surveyed street
levels of Battieux (459.86 to 456.33 m LN02 over its last 30 m) and
456.6 m along Clos. The paved forecourt drawn there is an approximation;
the aerial image shows the street itself on that ground, a few metres
from the mapped centreline.

Above that approach fit Rue des Battieux with Rue des Noyers (680511791),
Chemin de la Justice (680511801 680511796) and the top of Rue de la
Perrière (157637740), using `--smooth --max-rise .3`. Fit lower Rue
Guillaume-Farel with its extension (374489773), Rue de la Coquemène
(35535518) and Passage du Temple (40703680) in the same way. The limit on
raised points keeps the ground below the windows of nearby houses. The
script leaves out Battieux south of local z = 772 and Farel west of
x = −1910, where the valley inset and the abutment set the grade.

Three points then needed a lower level to keep a terrain ridge from
showing through the asphalt. At local (−1890, 930) use 446.0 m LN02, at
(−2190, 610) 499.0 and at (−2210, 630) 502.2. These are approximations.
The third Farel height is 26.8 m above the origin, about 0.2 m over the
survey, to meet the edge of the inset without a step.

Rue des Battieux, Chemin de la Papeterie (158080365) and Rue des Troncs
(157637743) meet at local (−2033, 770), on the north edge of the Serrières
inset, where the 20 m grid tilted them by up to 30%. They now use the
street grades described next.

A road in `geography.json` can carry a `grade` with one or more runs. Each
holds the distance along the way where it starts, then heights above the
origin every 10 m (the last one at the end of the run). They are stored in decimetres, the first in full and the
others as steps from the one before, which compresses better. Each height is the median of the 2 m swissALTI3D
surface within 2 m of the centreline, rounded to 10 cm. The 20 m squares
in reach of such a run are refined to a 2.9 m grid (`streetGrades.ts`,
`groundCuts.ts`). The ground is level across for 5.6 m on either side, or
3.4 m along paths and steps, and returns to the coarse grid over 3.4 m, so banks and walls beyond the kerb are
approximations. A road can set a narrower level strip in metres (`shelf`)
where a roof stands right below it. Under 3 m the drop is also shorter, 2 m.
Where part of that grid is flat to within 8 cm
inside a 20 m square, one pair of triangles covers it. Points along its sides
move onto the straight line, which closes the cracks. Around the railway inserts, whose points lie at other
spacings, upright pieces fill the slits (`rimGaps`). Beside a street more than 2 m lower, the drop moves towards
the retaining face of the upper one. On paths and steps the lower stretch of the same run, straight ahead (no
more than 5% farther along the run than in a straight line), is not such a street: a steep stair or path keeps
its own level across its strip, while the lower arm of a hairpin or the leg past a sharp corner still counts.
Roads and tracks keep the plain rule. District insets apply the
the retaining face of the upper one. A `shelf` under 1 m marks the top of a wall
that this grid cannot hold: the ground nearer to that strip than to the lower
street keeps the strip's level, the drop between them takes 0.35 m, and the
20 m squares in reach of the strip are refined to 0.36 m. A way with several
runs can list one shelf for each (`null` keeps the usual width). District insets apply the
same grades over their own survey. Joining streets are graded until they meet
the old ground within about 35 cm.

Rue de la Dîme, Rue des Berthoudes, Rue du Vully, Vy-d'Etra and Rue des
Vignolants were checked against swissALTI3D 2021 (0.5 m tiles 2563-1206 and
2564-1206, © swisstopo) and SWISSIMAGE. Beside the railway Rue de la Dîme
(37210695) carried one raised height at each end, so the asphalt crossed its
dip as a ramp up to 4 m too high. It now has a grade over its whole length and
a height every 10 m. Its upper part (1250273052) and Rue du Vully (40188661)
are graded to their ends, Rue des Berthoudes (37139675) from 533 m, and the
service lanes 48753577 and 1590066074 over their length, to meet the lowered
streets. Rue des
Vignolants (51572427) already had surveyed ground; heights every 10 m on its
first long straight stop the raised profile from lifting the asphalt off it.
Vy-d'Etra (307763123) already had surveyed ground too. Its raised profile rose
in one straight line over the first 55 m and lifted the asphalt by up to 0.9 m.
The second height of that profile is now 95.33 m, below the ground there, so the
street follows its grade. That height is not a measurement. The bank modelled
under the Chaumont funicular ran 6 m past the abutment and lay up to 1.6 m above
the survey on footway 1493034947 around local (2417, −2107). It now ends at the
abutment ([funicular note](places/funicular.md)). The added points are on the mapped
lines to within 1 cm. Footway 1590066071 (©
OpenStreetMap contributors) is mapped straight onto Rue des Berthoudes, across a
wall 3.8 m high. SWISSIMAGE of 2017, 2020 and 2023 shows it turning north-east
along the top of that wall, then two flights of steps with a landing down to
the street, and the survey falls from 70.2 to 66.0 m at the same place. The path
now takes that way, on a raised profile at 70.2 m whose face stands for the
wall. The steps are not in OpenStreetMap: their record has the number of the
footway with a minus sign. The 13 and 8 treads are counted on the 2020 image;
their riser of 0.18 m and the exact outline are approximations. The survey is
level from the street to the foot of the wall, which the 2.9 m grid cannot
show. Two rectangles of finer ground, 40 by 20 m each (`berthoudesWall.ts`,
0.63 m grid), keep the
level of the street up to the wall and rise under the paving of the path and
its steps. The raised profile goes on under the flights, up to 0.4 m below
their treads, so that one wall face reaches their foot. The end of lane 1590066065 is graded from 50 m.

Six service lanes nearby follow swissALTI3D 2021 (2 m grid, tile 2563-1206, ©
swisstopo) along © OpenStreetMap contributors’ lines, where the 20 m grid had
tilted or covered their asphalt. The drive below Rue du Vully (1134524922) is
graded whole. The survey shows a steep bank between it and the street, up to 3.8 m
high; the model draws part of it as a wall under the street. The side road of Rue
de la Dîme (37210694) has a second run from 124 to 164 m, 0.1 to 0.2 m over the
survey, so that its `rim` draws no stone edge there. Its 2.9 m level strip ends
inside the model. At Rue Paul-Bouvier the upper lane (119832823) runs up to 2.1 m
above the lower one (1589598878, then 1589598879), 6 m away. It is graded from 6 to
36 m, with a `rim` that holds its edge above the drop. Its last metres keep the old
ground, because the next square holds the railway bank. The lane above Rue
Frédéric-Carl-de-Marval (119832829) is graded from 18 m on, for the same reason,
and its `rim` is one straight slope to the bend, within 0.25 m of the survey. The
first `rim` heights of both lanes lie below the ground and change nothing. All
level strips (`shelf`) and the stone faces are approximations.

Footway 1093528350, which comes down to the lower lane at Rue Paul-Bouvier, has a
second run from 74 to 84 m, where swissALTI3D 2021 shows a walk about 2 m wide with
a cross slope of 2 to 18%. The 20 m grid had drawn it leaning by up to 46% and up to
0.7 m low at its edge. Its 2.5 m level strip is an approximation. From 86 to 97 m the
mapped line lies on the bank between the two lanes. The survey slopes there by 44 to
78% across the line, and the level ground is the lower lane, 1 to 5 m south-east. The
model keeps the line and the bank, so the walk still leans by up to 82% there. A level bench
would not match the survey and would raise the end of the lower lane by over 0.2 m.

Lanes 1590066077 and 1590066078, south of Rue des Berthoudes, cross the roofs of
two garages. swissALTI3D 2021 is level there at 62.0 and 63.3 m and drops 7 to
9 m to footway 1590066076, 1 to 3 m beyond their ends. SWISSIMAGE and the cadastral
map show the same edge. The 20 m grid let the lanes sink into that bank. Both now
hold the level of the roof on a raised profile, and never go below the ground at the
street. The first also has level ground from 10 m on; the second has none, as finer
squares there would move Rue des Berthoudes. Both roofs are drawn whole, as the survey
and SWISSIMAGE show them, by four records that are not in OpenStreetMap. The paving of
the second, 17.6 by 20.5 m, is -1590066079 at 63.3 m; -1590066078 runs 20 cm lower just
inside its open edges, so that its faces close them. The lane sinks to 63 m at its end,
under that paving, which hides its kerbs. The paving of the first, 15 by 16.5 m, is
-1590066077 at 62.0 m, 4 cm higher over the lane for the same reason, and -1590066076
closes its west side, then passes under the paving to fill the half metre between the
lane's mapped end and the second roof, where the survey is level at 61.2 to 61.7 m. The
rounded south-east corner is the lane's own bend. The kerb that crosses the bend is the
end of the paving, not a surveyed feature. The survey is up to 1.2 m higher in the north-east corner of the first roof, where the images show
a small flat-roofed building; it is not drawn. The paving is plain asphalt: the concrete
slabs, bays, parapets and garage doors are not drawn, and the wall faces are inferred.
East of the second roof a terrace is level at 59.7 m, up to a wall 1 m from footway
1590066079. A finer patch of ground (`groundCuts.ts`, 0.95 m) holds it there, up to
9 m from the roof, then fades out before the next square to the north. Farther up that
side the ground stays 0.5 to 2 m under the survey, whose heights there are interpolated
under a building that is not in the model.
Footway 1590066076 below them is graded over its whole length to the same survey, 54.4
to 54.6 m. The 20 m grid held it up to 4.4 m too high. The bank between it and the
garages is an approximation.

At the edge of the model Rue de la Dîme (375148978) is level across up to 70 m,
11 m from the edge. From 30 m it is lowered step by step, by 1.3 m at 70 m, to
meet the ground of the region, which lies 2 m under the survey there. That
descent and the three points added to Rue des Theyers (1058486290) are
approximations.

A run stops at least 9 m from the edge of the model, the reach of its
level strip and bank, so the edge keeps the heights that the regional
ground meets. The last metres of a track that leaves the model keep the
tilt of the 20 m grid: Chemin des Perrolets-Saint-Jean (47816680) and
Chemin du Coq (121946658) are graded to 11 m from the edge. On way 51898912
the grade now covers the whole length, and its older raised profile, which
held the road up to 0.6 m above that ground between distant vertices, is
removed. East of the Cadolles junction the mapped line of that way runs up
to 4 m into the uphill bank for about 15 m, so the survey under it is not
the road and the grade is an approximation there. The path that leaves it
at local (247, −1323) starts its grade 10 m on, clear of the bend.

At Avenue des Cadolles (local −308, −1147), the 2021 swissALTI3D 2 m
tile 2560-1205 puts the entrance, pavement and fork of service 1239579704
at 597.19, 597.28 and 597.31 m LN02. The last mapped point samples the
bank at 601.54 m. The drive continues at an estimated 597.5 m, from the
last level cells just west of the bank. The return (1239579688) climbs
to 597.95 m at the lower walk. Their level strips reach 2.3 and 3.2 m
respectively. The avenue and adjoining walks use rounded, interpolated
survey heights. The upper bend of 1152408616 (40–60 m) and 1239579691
have a 0.8 m shelf and retain the climb towards the woods.

At the fork a 40 × 60 m insert keeps the ground triangles at 20/21 m
spacing. Merging them had raised the drawn ground through the paving.
The lower bench is estimated at 597.38 m LN02 and climbs at 7% towards
the return walk. The survey rises by about 6 m between adjacent cells
east of the entrance. The battered retaining face, coping, joints and
returns are an interpretation of that step. The survey does not resolve
their shape or material. The walk meeting the drive end-on runs 0.5 m
under the asphalt to close the gap at the outside of the bend.
The two sides of the oblique walk stop 1.2 and 1.3 m short of the drive
centre and the crossing spur stops 1.3 m short of the return centre.

East of the Pierre-à-Bot roundabout, the footway from the crossing up to
the service road (37300810) carries a grade over its 30 m: a steady 15%
over 20 m, then 4% to the top, where the 20 m grid gave a flat start, a
30% hump and a dip. Its level strip
is 1.5 m (`shelf`), so the approach lane beside the crossing (1314965766)
keeps its own grade to within 8 cm at the kerb. The first height is 10 cm
under the survey and the last one 6 cm under it, approximations that meet
the lane and the ungraded service road (39775948) without a step.
A side road with no grade keeps the 20 m grid where it leaves a graded
street, which buries or breaks its mouth. Three junctions outside the
centre therefore carry grades on their side roads as well: the car park
lanes of Rue Denis-de-Rougemont near local (−872, −1208) (374020234,
374020235 and five short links, over their whole length), the service road
off Chemin de la Chênaie (983018536), with the steps (983018535) and two
footpaths (1588074143, 1588050104) that leave its end, where the 20 m grid
stood about 4 m over the survey, and the lane west of local (−2701, 60)
(41993827). At Avenue du Mail near local (2086, −1257) the
side road (181659268) drops about 23% beside a level branch (109141568),
3 to 6 m away. It is graded from the junction with a 2.8 m `shelf`, an
approximation that keeps its level strip clear of the branch.

The grade of Route Pierre-à-Bot (1318465892) stopped at 90 m, and beyond it
the 20 m grid lifted the road up to 1.7 m over the survey beside the car park.
Two more runs carry the heights of the swissALTI3D 2021 0.5 m tile 2559-1205
(© swisstopo) to its end. Their level strips, 3.3 m to 123 m and 2.9 m from
there (`shelf`), are approximations. They hold the mouth of the car park lane
(1151264562) and keep the drop clear of the ends of the parking aisles below.

At Vauseyon the mapped lane 32148379 ran straight across the hollow of the Seyon
beside the viaduct. The survey has no road or deck there: on that line the ground of
swissSURFACE3D 2025 falls from 47 to 38.5 m above the origin and climbs back. In
swissTLM3D (both © swisstopo) the road (48048764) ends in the yard at local
(−1287.2, 104.5), and a paved path (48083724) goes on round the south side, under the
viaduct, to the bank. The lane now ends there, and the footway 40760702 takes the four
points of that path and joins it. The rest of both lines is unchanged
(© OpenStreetMap contributors).

Their grades carry the median heights of the swissALTI3D 2021 0.5 m tile 2559-1204
(© swisstopo), the footway over its whole length and the lane for its first 40 m, where
they lay up to 7 and 5 m under it. They pass under the viaduct (43806808), and the footway
comes within 8 to 10 m of the axes of the footbridges 155021727 and 155021728, closer than
the usual 10 m, by an exception for this junction. No deck changes. The steps 1267465538
below the footway carry a grade over their last 2.6 m. Its first height is 1.1 m above the
survey, an approximation that keeps the footway level across at the top of the steps. The
banks are approximations. The footway 967635170 below those steps carries the heights of
the same tile between 10 and 23 m, on a strip 1 m to each side (`shelf`). They start there
to keep the neighbouring steps clear, so its first 10 m stay up to 0.6 m high. One mapped
point 0.5 m past the foot of the steps is left out, where the paving folded. The outer
edge of the path overhangs the stream bank, which is an approximation.

The walk 1267465533 and the steps 1267465534 were mapped over the water, and the 20 m
grid stood up to 9 m over them. swissTLM3D has the walk (48083727) on a ledge at the foot
of the rock, from the footbridge 155021727 to the bottom of the hollow, and the steps
(48833375) from there up to the footway at local (−1293.2, 88.9). Both lines now follow
it, with fewer points. Their levels come from swissSURFACE3D 2025, 37.6 to 38.3 m above
the origin on the ledge and up to 46.3 m at the top of the steps. The laser does not see
the ledge between local x = −1292 and −1287, under the rock, where its level is
interpolated. `vauseyonHollow.ts` replaces the ground between local (−1300, 70) and
(−1270, 97.5) with the swissALTI3D tile 2559-1204 read every 2.5 m, and carries the ledge
and the steps on it (all © swisstopo). The walk also carries these levels as a grade in the
map, which sets the height of the people on it. The insert fades into the grid over 2 to 3 m at its edges,
leaves 1.4 m on either side of the footway as graded and moves no bridge. The author's own
photographs confirm the width of the walk, about 1 m, the rock beside it and the tall wall
that closes the hollow. The survey gives the slope of the steps but not their number:
35 risers of 20 cm are an approximation, as is the shape of the banks. The railing on the
water side, the arch in the wall and the water are not modelled.

At the top of the town several streets had no grade or a gap in it. Their
heights now come from the 2021 swissALTI3D 0.5 m tiles 2559/2560-1205,
2559/2560-1206 and 2563-1206 (© swisstopo) along © OpenStreetMap
contributors' lines:

- Rue des Acacias (33143317, 35780312, 1341062783), the link across its loop
  (1152401424), the lane 1379253529 and the first 10 m of the lane 1379253530.
  The 20 m grid was up to 2.2 m off. The bank between the street and its lanes
  is an approximation: level strips of 5, 1.5 and 2.5 m (`shelf`).
- The rest of the lane 1379253530, which goes down 11% to an underground garage.
  SWISSIMAGE (© swisstopo) shows the garage door and a retaining wall on each
  side. A 40 × 20 m patch at 2.86 × 0.48 m (`acaciasRamp.ts`) keeps the lane level
  between them, to 1.8 m south and 2.5 m north of the mapped line. The faces of
  the walls, their exact line and the door are approximations. The footway on the
  south wall (1152401419) holds its level with a `rim`. The parking lane
  (374178816) and Rue des Acacias (1379253526) above now have ground at their level.
- The terrace north of the street: 1152410851, 1152410852 and the steps 1152410850,
  which the grid had up to 6 m too high. The steps drop 2.5 m in their first 6 m and
  then run level. On SWISSIMAGE (© swisstopo) the stair opens on to the terrace after
  about 8 m, and a third flight goes on down between walls, 2.3 m in the survey. The map
  has no separate way for it and it is not drawn: the level paving covers it. Their first run starts 4 m
  before the mapped line, on the bank above. The footway 1152410849 at their top holds
  its level with a `rim`, and 1152410846 above it has its level from 12 to 62 m.
- The switchback steps from the street to that terrace (1152410853 to 1152410856, near
  local (−598, −1119)). The 20 m grid was up to 2.4 m off and merged both flights into one slab.
  The survey and SWISSIMAGE (© swisstopo) show two flights 2 m apart, with a wall between
  them, and a landing at the east end. The survey gives the levels: 198.2 m at the foot,
  200.3 m on the landing and 202.2 m on the terrace. The levels are held with a `rim`, over ground at
  the level of the street. The treads (`flights`) are fitted to those levels, 11 in each
  flight, 16 and 17 cm high; their real number is not known. The landing and the end of
  the footway reach up to 1 m past the mapped corners, to the edge of the flights, as on the
  aerial image. The faces of the walls, their caps (`raisedWalks.ts`) and the bank below
  the terrace are approximations.
- The steps and path west of there (1152410840 to 1152410843, near (−650, −1115)), up to
  2.1 m off before, from the street at 196.9 m to the terrace at 207.5 m. The upper steps
  (1152410842) are two flights with a landing (`flights`). The survey shows the slope
  of both, the landing between 3.4 and 4.3 m from the foot at 204.9 m, and the head at
  207.5 m. Trees shade the stair on the aerial image, so the treads are fitted to
  those levels: 10 and 14, 18 cm high. Their real number is not known. The upper flight
  runs on to the mapped end, where the survey is level for the last 0.7 m, so its
  treads are up to 27 cm below the survey there. The `rim` lies below the treads: it keeps
  the paving at the head level with the path beyond. The side walls are an approximation.
- The terrace east of the garage, on a wall 3 to 4 m high: 1152401407, 1152401408 and
  1152401415 at 194.2 m, the steps 1152401416 down from it, and 1152401406 at its
  foot. The survey gives the levels and the line of the wall, not its face. The
  ground under the end of 1152401415 slopes away under its walls, an
  approximation that keeps the footway below clear. The two ways share a landing
  1.6 m long, closed at its outer end (`raisedWalks.ts`). It reaches 0.8 m past the
  mapped corner and the top of the bank. The footway 1152401422 further down has
  its level from 154 to 174 m as well.
- The Puits-Godet roundabout (694341694), now over its whole ring, Avenue des
  Cadolles (59403595) between 204 and 234 m, and Route de Pierre-à-Bot
  (373754459) from 4 m.
- The path west of La Cernia (145774204) from 145 m to its end.
- The path 220892596 up to 218 m and from 246 m. In between it crosses Route de
  Neuchâtel on a 50% slope and keeps the ground of the road, up to 2.2 m off on
  the bank below it. That bank drops within 2 m of the asphalt, closer than the 2.9 m
  ground can follow: each lower profile tried brought the ground through the asphalt
  or within 1 cm of it. The paving is 16 cm above the ground, sampled every metre and
  every 35 cm on both banks of the road. Between them it goes under the asphalt.
- The end of path 108955405 at Route de Chaumont, from 125 m.
- Route de Fenin (144833466) from 1401 m, at least 9 m from the edge of the model.
- Chemin des Prises (307761807) from 83 m to its end. The mapped line runs on the
  bank, so the lane takes the level of the track about 2.5 m downhill of it, an
  approximation. The path that joins it (307761810) comes down to that level and
  runs 0.5 m past the mapped end of the lane, to meet its asphalt.
  The first 83 m, at the edge of the model, keep the grid.

Where the ground crested through the asphalt, points were added on the mapped
lines so that both bend together: Route de Chaumont (55684558) at Chemin
Paul-Etienne, Route de Fenin near local (−1545, −1367) and Chemin des Prises near
(2642, −2483). Three heights are adjusted by hand: the first
road height (`rim`) of Chemin Paul-Etienne is 27 cm lower and no longer leaves
a kerb across the junction, path 56213196 is 20 cm higher at 80 m, and the last
step of 218341066 is left out.

Chemin de la Favarge (37300265) drops a steady 21% from Rue des Berthoudes
to the railway, 72.9 to 48.0 m above the origin over 123 m, where the 20 m
grid held it up to 2.1 m high over the first 35 m and up to 1.6 m low
further down. It is graded over its whole length; the railway insert keeps
its own fit from local x = 2310. Its level strip is 2.9 m (`shelf`) over
the first 40 m and 4.4 m below, an approximation: the pavement of Avenue du
Vignoble stands on a wall 6 to 10 m west of the mapped line and up to 5 m
higher. Seven points were added on the mapped line, at 10.8, 11.8, 12.8, 45.1,
97.6, 98.6 and 99.6 m, so that the asphalt bends with the ground at the seams of
the fine squares. That pavement (1482453365) carries a run of 80 m from the Berthoudes
junction with a 3 m `shelf`, heights taken on the wall top. Between local
z = −1805 and −1795 the two lines are about 6 m apart and 1 to 2 m apart
in height: the two pavements the network draws leave 0.75 m between them,
less than either ground grid can show. One square of the outer grid there
(`favargeWall.ts`, 0.48 m grid) keeps each pavement at the level of its own
line and puts the drop in a wall 0.3 m wide between them, an approximation
of the retaining wall. Higher up, where the drawn pavements overlap, the
avenue's keeps its width. The two squares below, where the service road and
two footpaths meet the street, are as fine: they round the creases between
the grades over 1.2 m, and an 8 cm bed keeps the short footway to the
crossing (1361224771) under the asphalt it lies on. All three are drawn
square by square (`open: false`): merging the nearly flat ones, as the
terrain does elsewhere, moves the drawn ground up to 8 cm off the heights
the asphalt takes, which lies 11.5 cm above them.

The service road at local (2293, −1775) (1150954576) is graded over its
whole length, 65.3 m above the origin at the street, 55.6 m at its lowest
and 57.6 m at its end. Its first 10 m carry a 2 m `shelf`, so that the run
leaves the bank of the avenue alone. Where it loops through the south side
of the railway insert (local z < −1728, 15 m clear of the fitted
approaches), the insert takes the street grades (`groundCuts.ts`). The steps
down from its bend (1150954578) are graded between the surveyed 55.2 and
53.3 m. The footpath beside the street (1150954580) is graded from the
insert to 51.6 m and over its last 10 m, there with a 1.2 m `shelf` that
keeps its lower level clear of the service road, 6.5 m away; the 10 m
between keep the level of the street, as a run there tilts the service road.

The foot tunnel under the avenue (37300264, `favargePath.ts`) drops from
67.2 m at the Sordet end to 65.95 m at its east portal and meets the street
at 65.4 m, close to the federal heights of its two approaches (496.4 and
494.3 m LN02). Its roof and the slab above keep the level of the avenue, so
the bore is 2.45 m high at the west portal and 3.1 m at the east, an
approximation. South of the east portal the mesh rebuilds the bank of the
street point for point from the ground grid.
North of Vauseyon the A5 carriageway towards the Seyon gorge (35431630,
24448226) stands on a wall above the slip road that climbs beside it
(39752834), 7 m away centre to centre and 1 to 4.3 m lower, between local
(−1565, −30) and (−1567, −150). The 2 m survey shows the wall within one
cell, 3.5 to 4 m from the upper centreline. The level strip of the lower
road reached under the upper lanes and tilted them by up to 62%. Both
ways now carry a `rim` taken from their own grade: 5 cm under it along the
wall, and 15 to 25 cm under it between the bridge and local z = −45, where
the two carriageways touch and share one cross slope, so that neither
steps above the other. The ground under the outer lane keeps its slope
(up to 1.3 m under the centre). The retaining face at the lane edge
stands for the wall, about 1 m nearer the slip road, an approximation.
The other carriageway (388287735) carries a `rim` in the same way, 25 cm
under its grade and then the survey at its last two vertices. At the two
bridge ends the rims are the survey, 87.23 and 86.95 m above the origin,
and the decks start from those heights (`vauseyon-place.ts`): the points
of an inset take the survey cell on their south-east side
(`scripts/district.py`), so its ground falls away about 1 m before the
abutment and the lanes used to dip 1.4 m to meet the decks.
West of the bridges the two slip roads run 7 m apart and up to 1.8 m
apart in height. They carry the survey at their vertices as a `rim`
(39752834 over its first six, with 82.1 m at the shared first one, the
level of the lane there; 39752835 over its first two), which holds each
lane level across the same 1 m offset of the wall between them.

Four surveyed roads meet a painted neighbourhood sheet away from any junction:
Rue de Pain-Blanc (35536365), Chemin de Chantemerle (35567627), the unnamed
road east of Bellevaux (35966961) and, twice, Chemin de Bel-Air (33487161).
The network draws them 18 cm above the ground or their survey, the sheet
1.7 cm above its ground, which left a step of 16 to 22 cm. `sheetJoins` in
`network.ts` starts them 3 cm above the drawn ground, 3 m inside the sheet,
and reaches the full height 5 m outside it. The transition is an
approximation, not a surveyed profile. Stored survey heights are unchanged.

The same easing brings Chemin de Bel-Air and Avenue de Bellevaux (39727171)
down together at their junction near local (1313, −924), and the unnamed
service lane (1589223028) near (1601, −833): see `joins` in `network.ts`. The
avenue's other joins keep their step of about 10 cm. The avenue is drawn with
finer rows there, to follow a dip in the ground beside Bel-Air. At Bel-Air south and
Chemin de Chantemerle the road crosses the sheet's edge at a slant, so the
network's kerb ends on one side while the sheet's was still climbing.
`kerbEntry` in `bellevaux.ts` shortens that climb from 3 m to 1.1 m there. Both
lengths are drawing choices, not measurements.

Rue de l'Evole (40705398) and its two pavements run level along the top of
a wall, and the ground beside the lake drops up to 7 m within 2 m of the
edge. The grade of the lake pavement (1541266534) had sampled that drop, so
it sank up to 1.2 m below the street near the bus stop at local (−1055, 402).
Ten of its heights, from 50 to 240 m along the run, now come from the 2021
swissALTI3D 0.5 m tiles 2559-1204, 2560-1204 and 2559-1203 (© swisstopo),
as the median within 0.7 m of the line, or the level of the street side
where the line lies on the wall. The uphill pavement (1541266536) and the
steps above the crossing (1125452024) take the same median. The heights in
the last 20 m before the centre margin are unchanged.
The steps down to the footbridge (740725168) follow the foot of that wall,
16.8 to 24.05 m above the origin. A 0.36 m insert (`evoleSteps.ts`) lowers
the ground beside the wall and under the footbridge, 40 m clear of the
centre grid. The survey
gives the levels of the foot, the middle landing and the top. The aerial
image (© swisstopo) shows two flights with a landing near 6 m. The number of
treads (17 and 25), the wall face with its coping, the ends of the landings
and the landing at the foot are approximate.

The footbridge (740725167) is a way over a flat roof, not a span over a
street. swissSURFACE3D 2025 (tile 2560-1204, © swisstopo) gives its shape, and
SWISSIMAGE (© swisstopo) shows the same outline. A stair goes down the bank
from 16.8 to 11.76 m above the origin and crosses the gap behind the house,
1.5 m wide with its floor at 9.2 m. A walkway 2.1 m wide between two rails
follows the roof to its lake corner, and two steps lead to a landing at
12.07 m. From there five flights, 1.75 m each, go down to the car park, where
the mapped steps 740725166 start. The surveyed roof (swissBUILDINGS3D, 11.62 m)
is unchanged: the paving lies 14 cm above it, at its surveyed level. The mapped
line lies up to 2.4 m beside this walkway and was not followed. The rail
lines come from points up to 1.04 m above the walkway. Along the west side no
point shows a rail for the first 4 m, so none is drawn. The first 3 m of the
stair start at the drawn landing, up to 0.75 m above the survey. Approximate:
the numbers of treads, the rail pattern and its height on the outside stair,
the beams, the slab depths, the colours and the slope of the faces of the bank.
The 20 m ground used to fill the gap and cover the corner of the roof; the
insert now follows the survey there.

The Port-Roulant sheet lies 1.8 cm above its ground, the street network
11.5 or 18 cm. Where the two meet at local (−1213, 504), the asphalt of 40705398
starts 3 cm above the ground and climbs to 18 cm over 8 m (`joins` in
`network.ts`, named streets only). The ground itself is unchanged.
The same holds at the west edge of that sheet for 30573024, 44680234, 44680235
and the drive 1593990708 (over 4 m), at its south edge for 374018698, and on the
Serrières sheet for 157637741, 157637743 and 158080365 at their junction and for
35535518. The heights are a drawing choice, not survey values. So that the
asphalt comes down with them, five `rim` heights beside these joins lie under
the ground and are not survey values: the second last of 44680234, the one of
44680235 at (−1575, 711), those of 157637741 at (−2033, 770) and (−2012, 791),
and the first of 158080365.
Inside the Serrières sheet the street network draws 157637741 again from z 825,
for the bridge over Rue de Tivoli. The sheet follows its ground there, about
20 cm under the survey, and the network followed the surveyed centre heights: a
step of 31 cm. The asphalt now starts near the ground and reaches the surveyed
heights 8 m further south (z 833). Beside the first 5 m of 158080365 the
support for the uphill kerb fades out sooner, so that its downhill edge no longer
stands 26 to 32 cm over the ground at the corner.

Three ways meet the Vauseyon sheet in the same manner, near local
(−1767, 160) and (−1768, 79): the service lanes 86914149 and 43492372, which
both leave the end of Chemin des Ravières (43492370), and Rue du Suchiez
(43967213). Their asphalt now comes down to 3 cm above the ground over 4.8
to 5.7 m, at the centre and both edges (`vauseyonJoins.ts`, these ways only).
The lane 86914149 carries a grade from 4 to 24 m along it, medians within 2 m
of the centreline from the 2021 swissALTI3D 0.5 m tile 2559-1204
(© swisstopo), rounded to 10 cm: the ground lay up to 34 cm below the survey
there. The turning lane starts in the plane of the asphalt it leaves. The
length of the slopes, that plane and the level strip of 2 m on either side are
approximations. On Rue du Suchiez the sheet now levels the ground up to 2 m
from its edge, not 10 m: its south side had sagged by up to 42 cm below the
survey, towards the lower pavement. Between the two lanes the ground lies up to
24 cm below their edges. A plain face closes both sides of that point (`edges` in
`raisedWalks.ts`). It is fitted to the drawn asphalt, not measured.

Place de l'Escargot is a named area in the official street directory (©
swisstopo). Its outline runs from local (−2145, 107) to (−2086, 138) and
covers the first 50 m of Rue de Bourgogne (36288497), which is its road
access, from Chemin des Brandards (35474177) and Rue des Draizes (41993816).
The aerial image (© swisstopo) shows the same connections. Four points on
these two mapped lines (© OpenStreetMap contributors, ODbL) are added or
respaced, all within 1 cm of the lines. On Rue de Bourgogne the mapped point
49 cm before the bend at (−2139.14, 118.6) moved 1.8 m back along the
line, because the inner edge of the asphalt folded over between the two, and
one was added 4 m after the bend, which keeps the kerbs straight from there.
On Chemin des Brandards one point was added on each side of the fork, evenly
spaced about it. The first five heights of this street (`rim`) are not survey
values. They lift it by up to 11 cm, to the level at which the two
streets it joins are drawn, 6.5 cm above other streets. The first height of
Rue de Bourgogne is 9 cm lower, so that its end follows the slope of the
fork. The footway between the two streets (1333517361) is graded over its
first 20 m from the median of the 2021 swissALTI3D 0.5 m tile 2559-1204 within
2 m of the line, with a 2 m `shelf`, an approximation that leaves the corner
of the street alone. The gravel, benches and parking of the place are not
modelled.

The upper bend of Rue de Bourgogne (36288498) near local (−2211, −23) carries
its grade without a gap. Between 140 and 191 m the 20 m grid had held it up to
2.4 m too high and leaning by up to 32%. The heights are medians of the 2021
swissALTI3D 0.5 m tiles 2558-1204 and 2559-1204 within 2 m of the line. The
lane below the bend (1594681917) is graded to its end in the same way.
The parking lane 983015306 (© OpenStreetMap contributors, ODbL) ends about
7 m from the bend and 3 m above it, on a retaining wall that a 2.9 m grid
cannot hold. Its last three points therefore carry the surveyed level as a
`rim` (116.3 m), and its second run stops 3.5 m before the end, to leave the
pavement of the bend clear. The values of 100 before them are placeholders
below the ground and have no effect. The level strips (`shelf`) of 4.2 m at the
bend, 1.7 m on this lane, 2.4 m on 1594681916 and 2.9 m on 1594681917, the wall
face and the banks are approximations.
Rue des Draizes (41993816) is also graded over its first 30 m, west of local
x = −2283, from the median of the 2021 swissALTI3D 0.5 m tile 2558-1204 (©
swisstopo) within 2 m of the line. Before, only the footways on both sides were
levelled, and a ridge of the 20 m grid stood between them, up to 12 cm above
the asphalt.

East of the station, Rue de Fontaine-André (35683186, 32047846, 1067613128),
Rue Georges-Auguste-Matile (35683187, 1067613129), Chemin des Liserons
(32047847, 1067613111) and Rue de l’Orée (1067613137) carry street grades
around their roundabout (© OpenStreetMap contributors, ODbL). The 20 m grid had
held them up to 3.1 m too high and leaning by up to 58%. The heights are medians
of the 2021 swissALTI3D 0.5 m tile 2562-1205 (© swisstopo) within 2 m of the
line. Rue de l’Orée stands on a retaining wall 7 to 10 m from the two lower
streets and up to 7 m above them. Eight points were added on the mapped lines,
within 1 cm of them: four on Rue de l’Orée, three on 32047846 and one on
32047847. Each has its surveyed height (`rim`), since the street dips 1.2 m
between mapped points 150 m apart. The first value on both lower streets, 78.5,
lies below the ground and has no effect. The level strips (`shelf`) are
approximations: 3.7 m on Rue de l’Orée (4.6 m from 110 m on) and 7 m below it
hide the drop under the upper street, so that its wall face stands clear, and 7
to 11 m around the roundabout keep the ring level. The 2.9 m grid still leaves
an uneven bank at the foot of the wall.
Way 35683186 follows the survey for its first 100 m. Refining a 20 m square
redraws all of it, and the row south of z = −1010 reaches the detailed centre, so
the strip stops there. Its last level is 0.4 m high, and the street stays up to
1.3 m above the survey near 115 m, then meets the old ground at 120 m, where that
ground is right. Two points on the mapped line carry it over the join. Their
heights, 78.85 and 78.15, are approximations.

The ring (35683188) has a grade from the survey, up to 0.2 m above it on the
south-east side to meet Rue des Petits-Chênes. Its `rim`, 1.5 m below the survey,
and that of 1067613111 lie below the ground. They only give both streets the
clearance of the streets they join. The first level of the stair 49360541 is that
of the ring. The service road 49360544 follows the survey to about 10 m, then
comes down to the footway at its end. The footway 1067614957 starts from the
survey 5 m from Rue Georges-Auguste-Matile.

The stair 37087372 climbs from the street to Rue Georges-Auguste-Matile along the
top of a wall. SWISSIMAGE shows its treads on the mapped line, and the 2025
swissSURFACE3D point cloud (tile 2562-1205, © swisstopo) gives their levels: four
flights from 78.7 to 82.1, 85.7, 89.1 and 92.4 m above the origin, with landings
near 11, 18, 25 and 32 m. OpenStreetMap counts 77 steps, so a riser is 17 to 18 cm
and the slope of about 60% in the flights is real. Its `flights` carry those
levels, within 20 cm of the points. The paving below them is held by a `rim` at
12 points, eight of them added within 1 cm of the mapped line, and has a stone
face down to the street. The three lowest steps are left out: the street is
drawn 0.5 m above its survey there. The pavement drawn on that side of the
street is a default of the network. OpenStreetMap maps one on the other side only.

The cobbled stair 32736476 has 15 steps in OpenStreetMap. The same points give
93.9 m behind the pavement, 95.4 m at the bend and 97.2 m at the top. Trees hide
the treads, so their even spacing, the 22 cm risers and the cheek walls are
approximations. The land register draws a curved path up to 2 m from the mapped
line, which was kept.

The stair 43795550 is an approximation. It keeps the old ground in its upper
part and comes down evenly over its last 23 m, up to 2.5 m above the survey.

One point each was added on 32047846, 1067613111 and 35683187, within 1 cm of the
line. Their heights lie on the line between their neighbours or below the ground.
They only sample the street again where the ground had covered a kerb or left a
step at the fork.

The footway 1482503773 runs on the south pavement of Rue de l’Orée. Six points
on its line carry surveyed heights less 0.2 m, which keep people on the pavement
and the strip hidden under it. Two points on the footway 1482503771, within 7 cm
of its line, end the stretch that is sampled again beside the graded street. The
rest of it, inside the centre, is drawn as before.

Beside the centre's eastern edge, four more places carry street grades. The
heights are medians within 1.5 m of the line, from the 2021 swissALTI3D 0.5 m
tile 2562-1205, or the 2 m tile 2562-1204 south of z = −500 (© swisstopo). The
lines are from © OpenStreetMap contributors (ODbL).

- Chemin de Belleroche (86127843) lies in the insert of Rue de Gibraltar, which
  had held its lower ramp up to 2.5 m too high and its upper side 1 m too low.
  Between local x = 1120 and the hairpin the insert now takes the grades of the
  street (`groundCuts.ts`), from 0 to 90 m and from 125 to 175 m. The 4.6 m
  `shelf` is an approximation for a 5 m grid. The walls between are unchanged.
  The landing of the footbridge was level at 45.72 m. It now falls by 4 cm a
  metre from z = −945 to the lane on the ledge, and by 9 cm a metre north
  of −940, within 10 cm of the survey. The footway around it follows.
- From there to the lane 386334771, a way climbs through a garden. The insert
  had pulled its footway (386334773) up to 11 m down towards Rue de Gibraltar.
  East of a line 4.5 m clear of the ledge, the insert now takes the grades of the
  footway and of the stairs 386334778. The footway, the short steps 386334776 and
  the steps 386334772 carry heights at their points (`rim`), which hold them over
  the 5 m grid. The garden ends at a wall about 3.6 m high. How the footway comes
  down it is not mapped: the last 4.8 m are drawn as a slope, an approximation.
  The 25 risers of 386334772 are inferred, on an even bed up to 1.2 m below the
  survey, which ends at the drawn level of the lane. Its two points are listed
  from the lower end. The bank above 386334778 is up to 4 m lower than surveyed
  beside the stairs, because the grid cannot hold a wall there.
- Below that wall the survey shows one level yard, 45.1 to 45.5 m, from the lane on
  the ledge to the wall, and the aerial image shows asphalt without a kerb. The
  stub 386334777 is drawn 11 m wide there, without a pavement. The width is an
  approximation: the yard is a little larger to the north and east.
- The lane Pierre à Mazel (43860911) carried heights (`rim`) on one straight slope,
  up to 0.8 m above the ground. Its grade alone holds it now. The grade starts at
  3.5 m, because the mouth is level in the survey.
- Rue de la Pierre-à-Mazel (39265654) and both its footways are flat in the
  survey, within 15 cm of 4.45 m above the origin. The 20 m grid had raised two
  humps, up to 1.1 m on the street and 2.1 m on the north footway. One run at
  4.5 m covers them all, with a `shelf` of 9 m. The lane to the stadium
  (995331940) starts at that level.
- Espace Tilo-Frey (33282257, 33282301) dipped up to 0.75 m where its paths
  meet. Both now keep the level of the square as far as local x = 1037.
- The outline of Espace de l'Europe (233137841) runs along the buildings. The
  square is flat in the survey, but the 20 m grid fell up to 2.5 m towards them.
  Grades hold it level, within 0.3 m, from 118 to 138 m and at 255 to 265 m, then ease to the
  old ground. Under the buildings the survey is interpolated. The landing at
  158 m and the top of the steps 36336285, both 48 m, are approximations, up to
  1.6 m above it on the steps. Their 25 risers of 16 cm are inferred. The footway
  below them (36336286) follows the survey for 50 m.

Refining the 20 m squares that start at x = 1010 would redraw the margin of the
centre, so the grades stop short of them. West of that, Espace Tilo-Frey is
still up to 0.94 m low, and the recess of Espace de l'Europe near (1035, −918) up
to 1.7 m.

The footway 1492210430 climbs beside Chemin des Péreuses along the top of a
wall. Its grade had sampled the ground below, so it sank up to 0.9 m under the
pavement. The last run, from 621.9 to 791.9 m along the way, now takes the
median of tiles 2558-1204 and 2559-1204 within 0.7 m of the line, which stays
on the pavement. Its level strip of 2.9 m (`shelf`) is an approximation that
keeps the paving clear of the bank.

Chemin des Carrels (36285603) draws the mapped footway on its west side
(1133443977) as its own pavement, down to local (−2312.7, 150.2). The footway's
separate strip lay inside the same carriageway, came through the asphalt in
patches and is no longer drawn there. One point was added on the line of the
street at (−2267.31, 0.43), and two on that of the side lane 1588050109. The
five heights of that lane (`rim`) are not survey values. The first three follow
the drawn ground along it, about 5 cm lower, and hold both edges level above
the steep bank. The last two, in the mouth, lie below the ground and only
complete the list: a lane with a height at every point is drawn 6.5 cm higher,
which clears the ground and the corner of the kerb from its mouth. All three
points lie within 1 cm of the mapped lines (© OpenStreetMap contributors, ODbL).
That lift leaves the end of the lane 4 to 7 cm above the asphalt of the street
near (−2279, 53), and up to 18 cm beside the pavement corner. Both are the same
asphalt and no edge shows. Dropping the last heights closes the step, but grass
or the corner of the kerb comes through the asphalt again, or a stone edge
appears along the lane. All five heights therefore stay.

Chemin Gabriel (334752466) and Chemin des Carrels meet on the map at a bend of
12°, at local (−2289.73, −24.76). Two streets that meet at such an angle leave
its outer side open. Chemin Gabriel therefore ends 1.77 m farther along the
same line, at (−2288, −24.39), and turns the bend alone. The grade of Chemin des
Carrels still starts at the mapped junction (−1.77 m), and the last height of
Chemin Gabriel is set to meet it. The change moves the ground by up to 18 cm at
the bend. Three points on Chemin Gabriel, three on Chemin des Carrels and two on
the path 967355125, all within 1 cm of the mapped lines, keep the paving above
the 2.9 m ground mesh. The path passes under the pavement, which now runs on
without the gap that stood there. That continuity is an approximation.

The footway 86922715 runs from the yard at local (−1955, 217) to Chemin des
Péreuses along the top of a retaining wall, 4 to 5 m above a car park. It is a
concrete walkway about 2 m wide that overhangs the wall. The bare-earth
swissALTI3D leaves it out, so its grade had sampled the wall face, and it was
drawn up to 2.9 m too low. Its levels are read from the 2025 swissSURFACE3D point cloud
(tile 2559-1204, © swisstopo), every 2.5 m: 96.9 m above the origin at the
yard, 95.3 m at the bend, 94.0 m at the street. They are held at its six mapped
points by a `rim`, straight between them, within 0.2 m of the points measured.
A footway with a `rim` never sinks below it, and has a stone face down to the
bank on both sides (`raisedWalks.ts`). The 2.9 m grid cannot hold the wall, so
the ground under the walkway is a plain bank, the uphill side is up to 2.5 m too low
and the faces are approximations. The railing is not modelled.
The service lane below it (86922712) has a level strip of 5 m (`shelf`), and
the street above (86914135) follows the median of the 2021 swissALTI3D 0.5 m
tile 2559-1204 within 2 m of the line from 10 m on, with a strip of 3 m. Both
strips are approximations. One point was added on the line of that street at
(−1962.72, 242.36), within 1 cm of it (© OpenStreetMap contributors, ODbL).

Several streets of Peseux floated over the dips between mapped points far apart,
and tilted where the 20 m grid is too coarse. They now follow the median of the 2021
swissALTI3D 0.5 m tiles 2558-1203, 2558-1204 and 2559-1204 (© swisstopo) within 2 m
of the line, or 1 m on footways. Rue des Combes, Rue du Clos, Rue du Château, Rue
de la Chapelle, Rue des Chansons (680511806), Chemin des Péreuses and the Passage de
l’Ancienne-école-normale (41993853) have surveyed heights (`rim`) at points added
within 1 cm of the mapped lines (© OpenStreetMap contributors, ODbL). New grades
cover Rue des Combes from 52 m, Rue de la Chapelle from 54 m, Rue du Châtelard
(35473263) from 2 to 64 m, Rue des Chansons, Rue du Stand (36914255 and 8 m of
736304491), Avenue Fornachon (374364465) from 92 to 142 m and 50 m more of the footway
1133443979, up to 364 m. Two points on the lane 1133432287 only sample the ground again. The level
strips (`shelf`) are approximations: 5 m on Rue du Châtelard, 4.2 and 2.9 m on Rue
des Chansons, clear of the railway bank, 3.4 m on the two lanes at Rue des Combes
(41993832 and 1588772783) and 2 m on the footway 41993835.

Some heights there are fitted, not measured. The drive 41993832 starts 0.4 m below
its survey to meet the street. The footway 41993835 stands 0.1 m above it, and its
first two points are held at the street, 111.3 m above the origin. The
heights of Chemin des Péreuses from 58 to 88 m, that of the pavement beside it
(1492210430) at 632 m and that of Chemin des Prises (374364469) at 10 m were moved by
10 to 20 cm, to keep both sides of each join level. At its lower corner, the two
heights of Chemin des Péreuses at 66 and 76 m (`rim`, 95.3 and 96.5 m above the origin)
are set 10 to 20 cm below the survey of its centre, not measured: the street then
follows the graded ground there and falls towards the footway instead of standing
level above it. Six
points on Chemin de Trembley, near local (−2802, −228), only sample the street again
where a leaf of ground covered the kerb. The Passage de l’Ancienne-école-normale
stands on a wall above the lane 41993854. The footway
41993835 runs along the top of another: 10 m from its start, the survey drops 3 m
within 2 m, down to Rue du Châtelard. The stone faces of both are approximations.

At the upper end of the Passage des Deurres, SWISSIMAGE (© swisstopo) shows a
landing beside the street, a stair of about seven steps up to the platform and a
second ramp the other way. The mapped lines run about 1 m too close to the
platform, on the edge of its wall, so their heights are read beside them, on the
floor: 79.8 to 79.5 m above the origin along the ramp (1218245307), 79.5 to 79.6 m
on the landing (1218245303) and 80.4 m on the second ramp (1218245305), from 20 m
before the landing. The platform at the top of the stair (1218245304) is at
80.65 m. The number, depth and height of its steps, the block at its top, 12 cm
above the platform, and the level strips are approximations. The landing and the
second ramp have a `rim`, up to 0.1 m above the survey, and one added point.

The railway beside Rue des Chansons lies on the 20 m ground. Refining the squares
it shares with the street would let its bank sag by up to 0.8 m between their
corners, so 11 squares keep their two triangles, and the grades at the platform
stop 3.5 m from the axis (`chansonsTrack.ts`). The ground within 1.25 m of the
axis is unchanged along the street. Beside the platform it differs by up to 14 cm
over a few metres, where flat pieces of ground are merged differently.

South of that railway, Rue des Battieux (157637741) stood on two crests of the 20 m
ground. Two grades, from 22 to 42 m and from 79 to 99 m, follow the median of
swissALTI3D (2021, 0.5 m tiles 2558-1203 and 2559-1203, © swisstopo) within 2 m of
the line. So does Rue Jean-de-la-Grange (157637738) from 136 to 216 m, where the
20 m ground tilted it by 15%. Their 3.8 m level strips are approximations. The point
of Rue des Battieux at local (−2133.16, 682.9) has a surveyed height (`rim`). That
point, and one each on Rue des Noyers (157637742), Rue des Pralaz (85262938) and
Chemin des Ravines (44115980), lie on the mapped lines and sample the street again
where ground showed through it. West of the second Battieux grade the 20 m ground at
local (−2190, 650) is now 503.9 m LN02, not 500.65 (surveyed 505.4), an
approximation that keeps the finer ground at the foot of the house there. The yard
lane 44115979 ends 0.1 m lower than before, an approximation that keeps the ground
under its asphalt.

Chemin des Grands-Pins climbs from the footway beside Rue des Sablons to
the carriageway 31741500 between local (263, −633) and (235, −667), over the
steps 993401086 and 31741503 and the footways 993401085 and 31741504 (©
OpenStreetMap contributors, ODbL). The 2021 swissALTI3D 2 m tile 2561-1205
(© swisstopo) gives 51.7 m above the origin at the foot, 53.2 and 54.1 m at
the ends of the short flight, 56.9 m at (253, −653), a level stretch at 58.0 m
near (249, −657), 60.2 m at the bend and 61.8 m at the road. It does not show
the steps. The number of steps, their depth and the cheek walls are
approximations. The steps ways carry `flights` in `geography.json`: the
segment, the distance of the first riser from its lower end, the tread
depth, the number of treads, the foot and the riser height, in metres. A
single flat tread is a landing. A seventh number gives the height of the block
under a landing, an eighth half its width where it is wider than the treads.
The flights stand on the drawn 4 m ground, so
they are up to 0.7 m below the survey at the upper end of the footway and
0.3 m above it at the bend. The network holds the road 1.0 m above its surveyed
61.76 m here, to clear the uphill bank, so the last flight climbs 1.1 m
higher than the survey to reach the drawn pavement. The footways carry an
estimated `width` of 1.6 m, that of the treads, clear of the tree at
(263.75, −635.25).

The service road off Rue des Vignolants at local (2668, −1840) (51572452)
was mapped from the 2006 orthophoto. The newer building's terrace now
stands on its line, behind a wall 7 m from the junction where the survey
steps from 29.1 to 31.0 m above the origin within 2 m. Its grade starts
5 m along, clear of the Vignolants carriageway, at the surveyed 28.6 m,
reaches 30.4 m at 15 m and the surveyed 31.1 m at 25 m, then follows the
survey. The ramp between 5 and 25 m is an approximation, up to 1.8 m below
the terrace at the wall: the 2.9 m ground cannot hold the full rise
within 10 m around the first bend without breaking the asphalt.

The network draws a residential street 5.26 m wide with two 1.12 m
pavements, whatever its real width. A lane between houses is narrower.
`scripts/lane-widths.py` measures, every metre along a mapped residential
way or living street, the distance from the centreline to the nearest wall
of the building survey. Where walls stand inside the standard street for
half the length or more, the way gets a `width` in `geography.json`: twice
the distance that 95% of its length keeps clear, at least 2.5 m and at most
the standard carriageway. Such a way is drawn that wide, with no pavements.
The width is an approximation: it depends on how well the mapped line
follows the middle of the lane, and one value serves the whole way. Chemin
des Jardinets (43860208) and Chemin des Petits-Chênes (65401719) are 2.5 m
wide, and the lower Rue Guillaume-Farel (374489773) also, although most of
it is a little wider. Ways in the centre or within 20 m of it, bridges
and tunnels keep the standard width, as do ways entering Bellevaux.
In the western insets, the sheet and the network both read the same
`width`, so they agree at the tile edge. The ground keeps its level
shoulders to support adjoining paths. Cité-Suchard (374018698) measures
4.3 m by this rule. Rue de la Coquemène (1192754907) keeps the full
carriageway rounded to 5.3 m, without pavements. The upper Rue
Guillaume-Farel (32795606) is a lane for part of its length only: the
network carries its top on a raised approach to the Tivoli abutment,
where its pavements are the retaining edge. Its `width` is therefore a
run, `[[26, 105, 4.2]]`: start and end in metres along the way, from the
first to the last metre with a wall inside the standard street, and the
width measured over that run. Outside the run it keeps the standard
street. The pavements stop where the run starts and the carriageway
narrows over the next 3 m (`laneRuns.ts`), an approximation of where the
kerbs end. A copy of the map with no `width`, or with a single number,
is drawn as before.

West of the centre Chemin de la Caille runs 5 to 12 m from the tracks. The
2 m cutting grid keeps its level for 4 m on either side, then drops to the
railway. Within 2.8 m of a track the railway level wins, so where the two are
5 m apart the ground under the lower edge of the lane is cut over about 30 m.
The road (36136125) therefore carries a `rim` on its first 14 vertices, taken
from the graded ground on its centreline and lowered where a straight line
between two vertices would rise above it. At local (−1122, 282) and
(−1139, 297) it is 7 and 10 cm higher instead, so the lane clears the ground
between them. It holds the lane and footway level over the cut, on a
retaining face that is an approximation of the wall. The grade now starts
15 m from the junction with Rue des Poudrières, where the 20 m grid dipped the
road 4 m beside the tunnel portal. West of local x = −1200 the tracks are 5 to
7 m away and 1 to 2 m lower, with no cutting grid. A grade there raised the
ground under the nearest track by up to 1.1 m, so that stretch keeps the 20 m
grid, up to 1.2 m above the survey.

Chemin des Grands Ras (61294455) is graded from where it enters the model
to 26 m before its north-west junction. West of local x = −2200 the heights
come from the 2021 swissALTI3D 2 m tile 2558-1206 (© swisstopo), sampled like
the others. The last 26 m keep the 20 m grid, up to 1.0 m above the survey:
three tracks fan out from that junction at different levels, and grading the
approach tilted the nearest one. The first 20 m inside the southern edge of
the model also keep the grid.

Between local x = 2003 and 2088 Chemin des Mulets runs below garden walls
that the 20 m grid blended into the lane, up to 2.7 m too high. The 2.5 m
cutting grid follows a straight 8.2% grade there, within 10 cm of the
surveyed centre, level for 5.5 m on either side. It returns to the
existing bank over 1.5 m. The bank is an approximation of the walls.

Around Vauseyon ten streets carry further grades from the 2021 swissALTI3D
0.5 m tiles 2559-1204 and 2560-1204 (© swisstopo), medians within 2 m of
© OpenStreetMap contributors’ centrelines, rounded to 10 cm: Rue du Suchiez
(43967213 and the start of 1333517363), Rue des Draizes (41993816), Rue de
Grise-Pierre (36136021), Rue des Parcs (170086731), Rue des Brévards
(40760697), Chemin des Valangines (36289641), Rue Emer-de-Vattel (43923812),
Chemin du Chanet (886354097), Avenue Fornachon (31799621) and the cycle path
of Rue de Beauregard (39383273). The roads with a `rim` stood up to 1.8 m
above it: the 20 m ground put their uphill kerb too high, and the asphalt had
been raised to it. The ways that meet or run beside them are graded with them:
Chemin de la Caille (36136125) from 561 m, the service lane 36288473, the
footways 1333517361, 1509731622 and 1594701507, and the steps 272466507 and
1593960814. The level strips (`shelf`) are approximations fitted to the
pavements and walls beside each street. The footway 1509731622 keeps its
surveyed level as `rim` over its last 28 m, where the ground came through it;
elsewhere its `rim` lies 0.5 m below the survey and has no effect. On Chemin
de Serroue (334752468) the strip is 7 m, so that the bank of Chemin du Soleil
starts beyond the asphalt.

Next to those streets, from the same tiles: the service lane beside Rue des
Brévards (48922874) from 187 m, the first 50 m of the path below Chemin des
Valangines (1534269955), the path 462386101 above Avenue Fornachon and the
steps 1106327392. The pavement 1333517361 carries a grade beside Rue des
Draizes from 637 m, on a strip 3 m to each side past the foot of those steps. It then turns
back on itself beside Rue du Suchiez, its two legs 1.6 to 2.5 m apart and up to
2.5 m apart in height. The ground follows the lower leg from 690 to 760 m. The
upper leg keeps its surveyed level as `rim` on a wall, whose face is an
approximation; elsewhere its `rim` lies 3 m below the survey, or at 60 m, and
has no effect. Near local x = −1759 both legs come together: two points added
on its line and their `rim` bring the upper leg down by 8% at most, where it
ended 0.8 to 0.9 m above the lower one. A `rim` above the ground is therefore
also drawn inside the finer Vauseyon tile, and Rue du Suchiez no longer raises
the ground there south of local z = 83.

Above the bend of Rue du Suchiez the footway 131624575 and the steps 1594701503
lead down to the street near local (−1857, 57). The footway carries a grade from
22 m to its end, from the 2021 swissALTI3D 0.5 m tile 2559-1204 (© swisstopo) on
its centreline, rounded to 10 cm, within 30 cm of the survey. Its 1.2 m `shelf`
is an approximation that leaves the street's ground alone. Over the last
10 m it keeps the surveyed level as `rim`; the other `rim` values, 60 m, have
no effect. The steps carry `flights`: 16 treads from their landing, at 93.5 m, to
the end of the footway, and a `rim` that keeps the landing just below the pavement. Their top and slope follow the survey, and the 2023
SWISSIMAGE aerial (© swisstopo) shows a stair there. The number and depth of the
treads and the faces below the lower edge, up to 2 m high where the survey shows
a steep bank, are approximations.

The aerial image shows grass up to the asphalt on the uphill side of the street
there, and a paved landing about 5 m long at the foot of the steps. In the survey
the bank starts about 2 m from the centre. The Swiss cadastral web map, consulted
only, draws no pavement either. The one the network adds to every residential
street therefore ends beside the steps (`suchiezSteps.ts`): on 1333517363 it
narrows to its kerbstone between 5.8 and 3.3 m, and it widens again at the
landing. Both lengths are approximations. The rest of that pavement, up the
street and down it, is the network's standard section and not surveyed. At
(−1852.43, 62.53) both halves of the street now take 93.2 m as `rim`, 3 cm under
the survey; they had 93.14 and 93.27 m. Both also share one mitred edge there.

The link 1154055833 above Chemin des Valangines descends by 46% beside a wall in
the survey, parallel to the path 1534269955. It has its own `rim` there, with one
point added on its line, and a width of 1.2 m, an approximation. Rue du Suchiez has a `rim` 10 cm below the survey for the same
dip.

The foot of the steps 272466507, beside that path, and the steps 92149376 and
1106327392 carry `flights`. The survey gives the levels of their feet, landings and tops, to
which 20 cm were added so that the treads clear their bedding. The ground under
them is graded up to 70 cm lower. The number and depth of the treads and the
blocks under the landings are approximations. At Avenue Fornachon the first
flight has five treads and its landing is as deep as two crossing flights allow;
the path 1410930700 at its foot is level, and the path 462386101 at its top
starts at the level of the last tread, on a `rim`.

The grade of Rue des Parcs starts at 87.4 m, so that the ground square across
local x = −1000, the margin of the centre, stays as it was. The last `rim`
height is 57.9 m instead of 59.4 m: straight between its last two mapped points
it lifted the street by up to 0.6 m, and the ground now carries it there.
Up to there the road remains up to 1.7 m above the survey. The first 20 m of
36136021 lie in the Grise-Pierre insert, which ignores street grades. Where
it ends, at local x = −1430, the lane still tilts by up to 17%.
The streets around that lane and at Monruz carry more surveyed 10 m grades,
medians of swissALTI3D 2021 at 0.5 m (© swisstopo): Rue Matthias-Hipp
(47279782) to 96 m and from 234 m, Rue de Monruz (1252325151 whole, 43145600
from 140 m), Route des Falaises (56129657) from its start, the drive at
Nid-du-Crô (344843975) to its end, Rue des Fahys (26211760) from 864 to 904 m, the
footway beside Avenue des Portes-Rouges (1482503775) over its first 90 m, and
Chemin des Mulets (32479115) over its first 190 m. The steps up from Rue des
Fahys (109141993) are graded from 20 m to a level foot 1.3 m before the footway
they meet, where the bank had covered them by up to 17 cm. The level strips (`shelf`,
1.5 to 8.4 m) are approximations that carry the kerbs. A grade redraws every
20 m square within its reach, for the neighbours too. Matthias-Hipp therefore
stops at 96 m, 0.4 m above the survey to ease the way back, so that the ground
under Rue Frédéric-Carl-de-Marval (37300260) stays as it was to 223 m, and starts
again at 234 m, clear of the squares cut open for its passage under the railway
(`hippCut`). Between them it keeps the coarse ground, up to 2.1 m above the
survey. A narrower strip from 106 to 116 m spared Marval as well, but let the
bank through the uphill pavement. Two places on Rue
des Fahys (380 to 406 m and 596 to 601 m) stay as they are for the same reason,
up to 0.4 m off. From 96 to 112 m, where the grade of Matthias-Hipp ends, its
existing `rim` has five more points, up to 1.4 m above the survey. They lift the
downhill edge, so that the street does not lean more than on the coarse ground.

The bridge between Rue des Fahys and the lane (32479120, with its footways
1376454350 and 1482485275) keeps its northern end on the coarse ground. The survey
puts the street at the southern end at 57.0 to 57.4 m, 2 m above that ground, and a
grade there would lie less than 10 m from the deck. The link 49695778 therefore
carries the surveyed level as a `rim`, and `westBridges.ts` ends this one deck at
that level, on an abutment closed 3 m into the span. The arch of the deck stays
approximate. It clears the rails by 7.1 m. Rue des Fahys over its last 13 m and the
paths beside the deck (1314736903 and 1482453365) keep the surveyed level on a
`rim` too. The bank below them keeps the coarse ground. Their last levels are
eased, by up to 0.19 m, to meet the dropped kerbs of the crossings and the deck.
The western path rises to within 11 cm of the pavement of the deck, but does not
reach its inner 0.7 m, where a kerb of 17 cm stays. The eastern one overlaps the
asphalt of the deck by up to 0.9 m, so it stays under it and leaves a kerb of 15 cm. `raisedWalks.ts` sinks the coping of both paths under the
paving where they open on to the street pavement, and widens it to a slab over a
hole behind the rounded corner. The eastern path runs on beside Avenue des
Portes-Rouges, half over its pavement. There the coping between the two is sunk
as far as local x 1750, and the coping of the avenue left out as far as x 1740.
The held level of the path used to end at x 1703, where it fell 0.3 m in 2.3 m, and
ran up to 0.9 m under the survey as far as x 1750. One more level, at x 1778, now
carries it straight on, within 0.1 m of the survey from x 1710. A slab closes the
wedge, up to 0.2 m wide, that opens between the path and the pavement from x 1729,
and the path has a coping above the lower ground on its other side. The survey has no step where the crossing
(1482485271) meets the path. The drawn pavement lies 0.3 m over the survey there,
so two levels of the path are raised by 0.10 m to meet it. Near x 1623
one level is lowered by 0.07 m, closer to the survey. The coping above the railway stays throughout. The shape of this paving is approximate. The
crossing pieces 1443063593 and 1443063594 lie under the deck and the asphalt. The
survey under them reads the railway cutting, not the street. Avenue des Portes-Rouges
(173935171) has no grade over its first 90 m, 6 to 10 m from the ground lowered for
the railway. The graded footway, 5 m to the south and 12 m from that ground,
levels most of the avenue with it, to within 0.3 m of the survey. A `rim` at the
surveyed level holds the avenue from the crossroads to 94 m.

North of the Mulets bridge the lane (32479119) and its side road (109141575)
shared a corner but not a height: the side road floated up to 2.9 m over the
junction. The bridge (32479118) and both its ends were also drawn up to 2.8 m too
low, on a level that `rimHeight` in `rail.ts` shares with the banks of the cutting.
That ground stays. The street now stands above it on retaining faces, at levels
read from swissALTI3D 2021 at 0.5 m, tiles 2562-1205 and 2563-1205 (© swisstopo).
The survey removes the bridge, so the deck is a straight line between its two lips,
46.12 m in the south (`muletsDeck`) and 46.40 m in the north. It clears the rails by
9.9 m under the soffit, whose thickness is approximate. The south approach (32479115)
falls evenly from the lip over its last 25 m, held in `network.ts` because a `rim`
would need a value for all 73 mapped points. The north one (32479119) and the side
road follow their `rim`, within 0.1 m of the survey. The side road returns to its
earlier level at 34 m. No grade was added: every point lies within 10 m of the deck
or the cutting. The footway 1482507490 has surveyed levels at its first four points. Two short paths at
the crossing south of the bridge (1482507487 and 1482507489) have a `rim` just under
the paving, so that walkers stand on the street. The second stops 1 m short under the
pavement, whose face it had pierced by 6 cm. An end wall closes the start of
1482507490 beside it. The faces below the pavements reach the
drawn bank, up to 7.8 m below where they had ended. Within 3.3 m of the track axis they
still end at 43.4 m, because the skew approaches hang over the track there. The north
support spanned the whole skew end and reached 0.79 m into the drawn trains. It now
stops 2.9 m from the track axis and returns along the track to the pavement face, under
a small soffit. Trains sweep 1.49 m to each side and pass it with 1.44 m to spare.
The side road also has no grade from 120 m on. At its bend, from 181 to 197 m,
it stands up to 1.5 m above the survey and leans by up to 21%. It is 10 to 24 m
from the track there, but shares a 20 m square of ground with it. Every
grade tried there moved the bank within 10 m of the track by 2 m or more, so the
bend keeps its level.

The footway up from the foot of Route des Falaises (355125341) crosses the
redrawn ground beside that grade. A `rim` at the level of its uphill edge, up to
0.2 m higher than before, keeps it from leaning.

The footways beside these streets (1482507490, 948721162, 1482453365) have
points added on their mapped lines and a `rim` at the surveyed level, with a
stone face below. Beside Monruz the survey shows a wall there, 3 to 7 m high.
Footway 1482507490 takes the level of the lane instead over its first 75 m, by
the low bridge deck, from 197 to 222 m, where the survey on its line catches the
garden bank, and from 326 to 350 m, at the top of the steps. From 188 to 206 m,
near local (2088, −1405), its `rim` is raised over the drawn bank that had
covered it by up to 23 cm, to at most 0.4 m above the survey. The short footway
to the steps beside Monruz (1549646047) has a `rim` that slopes from this wall
top to the steps. The steps themselves (1549646046) stay on the coarse ground,
up to 3 m above the survey. Rue des Fahys (366 to 416 m) and the footway beside it
(974405033, 120 to 185 m) have points added every 2 m on their mapped lines, so
that the paving no longer shows through the asphalt. The path at the
Falaises roundabout (1042593817) has a low `rim` just over the drawn ground and
stays up to 2.2 m below the survey, which shows a wall beside the street. The
lane (32479115) takes no `rim`: the bridge deck would follow it. The steps from
Monruz to Mulets (1137849926) and the short footway at the roundabout (39727089)
are graded whole.

Route des Falaises (43145602) also carries surveyed heights from 26 to 156 m,
10.1 to 10.5 m, medians of swissALTI3D 2021 at 2 m, tile 2563-1205
(© swisstopo). The 20 m grid had lifted it by up to 2.8 m and leaned it by up to
31%. It runs there on the covered westbound motorway (137361923), whose drawn
ceiling lies at 5.3 m, and stays 10 m clear of the open cutting and its portal.
The 4.9 m level strip (`shelf`) is an approximation that carries the pavements
and keeps the bank beside that portal almost still. The mapped footway
on the lake side (1543969455) has a `rim` from 51 m to its end, which holds
the paving about 8 cm below the drawn pavement beside it, just under the edge of
the asphalt. It is up to 0.2 m above the survey, which shows a wall there. The footway below Rue des Saars (948721162) has one from
1085 to 1209 m, within 0.2 m of the survey. The side road (420579892) crosses
the cover of the portal and has no grade. Its `rim`, 5 to 20 cm below the survey
after the mouth, eases down to the coarse ground from 16 to 38 m. That ground stays
up to 0.9 m below the survey. The stone faces below all three are approximations.

The drive off Rue des Saars (40163238) crosses the A5 in Tunnel Est (36784800) twice.
It now carries surveyed heights to its end, 14.4 to 26.1 m, from swissALTI3D 2021
at 2 m, tile 2562-1205 (© swisstopo), rounded to 10 cm. At the bend above the
curved building they are set up to 0.4 m lower, so that the ground stays off its
roof. The 20 m grid had lifted the drive by up to 3.3 m, leaned it by up to 56% and
covered it by up to 61 cm. At least 8.8 m of ground lies between the drive and the drawn
tunnel lining, before and after. The portals are over 110 m away. The level strip
(`shelf`, 2.9 m at that bend from 60 to 90 m and 3.1 to 3.2 m elsewhere), the stone
face where a `rim` holds the lower edge from 10 to 31 m, and the banks between the
arms of the hairpin are approximations. The footway above the drive (1150911144) has
a `rim` too, 23.5, 28 and 35 m, because the survey shows a steep bank between the
two. The steps below it (1150911143) have one from 21.6 to 23.5 m, which keeps
them level across beside the lowered drive. They stay up to 3.1 m above the survey, as
the 20 m grid drew them: beside the building the survey falls by over 3 m across
their width.

At the eastern roundabout of Route des Gouttes d’Or, near local (2715, −1722),
the 20 m grid stood up to 2.5 m above the survey. The ring, its four arms and
both carriageways west of it carry street grades, as does 40 m of the cycle
path beside them (39360744), which lies inside the same refined squares. The
ring keeps its surveyed rim. The western arm (866753924) no longer needs one.
The banks beside the lanes are approximations.

The Domaine de Champréveyres has two sectors in the official street directory
(© swisstopo). The farm and its mapped drive (375149478), near local
(3038, −2020), lie beyond the model edge at x = 2990. Addresses 1.4 and 1.5,
near (2907, −1967) and (2890, −1961), front Rue de Champréveyres inside it.
No drive or path is mapped between the vineyard and the street there.
The 20 m grid leaned that street by up to 20% near the edge and covered its
asphalt by up to 21 cm around (2970, −1989). Its grade (375149479) now starts
at 64 m, at 20.4 m above the origin. Below it, Route des Gouttes d’Or
(1199722832) carries 6.2 m from 44 to 64 m, and the north footway (1396655350)
6.3 to 6.5 m from 249 to 319 m, where the ground had covered two short
pieces. Its 1.8 m level strip (`shelf`) is an approximation that keeps its
reach inside the model. Heights are from the 2021 swissALTI3D 0.5 m tile
2564-1206 (© swisstopo) along © OpenStreetMap contributors’ lines, rounded to
10 cm. The grades stop 5 to 10 m before the edge, so the ground still meets the
distant terrain there without a step. That last stretch keeps the 20 m grid.
East of local x = 2790 the mapped footway beside the street (1363312386) runs
inside its asphalt and pavement, so the viewer draws only the pavement.

At Nid-du-Crô, near local (2112, −985), the motorway passes under the
roundabout of Route des Falaises. The 2021 swissALTI3D 2 m tile 2563-1205
(© swisstopo) shows a trench 7 m deep with upright walls, its floor at 2.4 to
3.2 m, covered between local z = −970 and −996 under a plateau at 9.5 to
10.3 m. The 20 m grid smeared the trench into ramps on both sides. The ring
(40027608), its arms (40027610, 46698762, 866753932, 866753933, 57691567) and
the lower lanes (1150911147, the first 100 m of 24641564 and 20 m of the link
32520979) now carry street grades. The ring and its arms keep their surveyed
rims. The grades of the lower lanes stop 10 m before the covered section, and
a 60 m square of 0.95 m ground (`falaisesPassage.ts`) holds the floor level up
to a headwall at each end, with walls one cell wide. The floor, the feet of
the walls and the plateau follow the survey. The east feet stand 1.2 m inside
the mapped retaining walls 743713297 and 743713298, and the first of these is
cut at the edge of that square: farther south it would cross the graded bank
of the link at mid-height. The two concrete headwalls, their openings 5.6 m
high and their parapets are interpretations. The covered section is open
from one trench to the other: the ground squares that closed each mouth are
left out, and a lining 5.2 m clear joins the headwalls, with a straight grade
between the two surveyed floors. Its floor carries the mapped motorway
(40388446, 1394048674) at 7 m and the link (40388444) that merges into it from
the east over the first 11 m, so the cover is about 10.5 m wide at the south
and 8.6 m at the north. The lining, its width, its lamps and the merge are
interpretations: no photograph of the inside was used. Under each headwall
slab the roundabout and its arms get no retaining face of their own, since the
slab carries them. OpenStreetMap places the roundabout and its northern arm up to
2.4 m over the motorway at the northern end, so that headwall stands about
3 m north of the surveyed edge and its slab covers the overlap, and the west
wall there follows the mapped lane, up to 3.7 m west of the surveyed one. The
link is 0.4 m above the survey where its grade starts, to meet the old
ground, and samples its crown like the other littoral ways.

Rue Frédéric-Carl-de-Marval (37300260) is graded from 296 m to its end only.
Between 130 and 251 m it runs 5 to 10 m from the main line and stays on the
coarse ground: up to 1.7 m off the survey to 205 m, and up to 1.0 m above it
between 206 and 246 m (5.8 to 9.4 m from the track, median 0.2 m). Every grade
tried on 1589598870 buried or tilted one of the two streets.

Continue with Rue du Vully (40188661 45068025), Rue Frédéric-Carl-de-Marval
(37300260 1589598870), Chemin du Verger au Renard (35433641), Rue des Fahys
(26211760), Rue Martenet (44680235) and Chemin-Vieux (44680234).
The last two share a wall and must be changed together, as described next.

From 236 m to 283 m along it Chemin-Vieux runs on top of a wall, 1.5 m from its
mapped line. swissALTI3D (2021, 0.5 m grid, © swisstopo) gives 22.2 to 22.4 m
above the origin on the lane and 18.5 to 20.6 m on Rue Martenet, 5 m beside it.
The 2.9 m ground cannot hold that drop. It keeps the level of Rue Martenet, with
a strip of 3.2 m (`shelf`), and rises under the lane. The lane keeps its
surveyed height (`rim`) and the network draws the face of the wall below it.
The survey shows an open lane 3 to 4.5 m wide and the asphalt of Rue
Martenet up to the foot of the wall, so the lane is 3.2 m wide from 224 m to
the Port-Roulant sheet, without pavements, and Rue Martenet has no pavement on that side from
222 m. The first five `rim` heights lie under the ground and change nothing.
The last two are up to 0.25 m under the survey, to meet the Port-Roulant sheet.
Above the lane no mapped way carries the level of the gardens. A line 3.6 m
from it (`terrace` in `streetGrades.ts`) holds them at 22.4 m, falling to
21.2 m at the junction. In the survey they stand up to 1.2 m higher
behind a second, low wall, which is not drawn. The finish of the wall is
an approximation. Past the end of the wall the edge of the lane still stands up to
45 cm over Rue Martenet, falling to 8 cm over 5 m. A plain face without a coping
closes it (`edges` in `raisedWalks.ts`). It is fitted to the drawn asphalt, not
measured, and the difference in height stays. The lake-side footway of Rue Martenet (1541238799) carries the
surveyed grade of the street over its first 48 m, with a strip of 2.6 m.

Rue de Tivoli (30573024) carries one surveyed grade from 20 to 240 m, in place
of two shorter runs. The south end of Rue Martenet (992506307), the whole
lower Rue Guillaume-Farel (374489773) and the spur 553052871 from 24 m are
graded from the same survey. The spur's grade starts 14 m from the Quai
Jeanrenaud tunnel. Extra points on the straight legs of 374489773, 374180949 and
1312955107 bring the asphalt closer to the ground. They do not change the mapped line.

On the 4 m terrain use `--core --smooth` for Chemin de Trois-Portes
(1315428528 31775587), Chemin du Petit-Pontarlier (32148543 155022772
352542234), Rue du Crêt-Taconnet (35479273) and Rue de la Côte (27157858,
37884642, 49508397 in separate passes). This fit limits each adjustment to
1.25 m, favours the existing centre height and longitudinal slope, and
penalises abrupt changes along each kerb. The outer ring remains fixed.
It targets the actual road surface only within the grid. Regenerating
the base geography requires reapplying the reviewed fits.

At Petit-Pontarlier the edge of the cutting drops too far for the terrain
alone to carry the kerb. The minimum deck height interpolates the 2 m
swissALTI3D cells under the mapped vertices of way 32148543, relative to
429 m LN02. The retaining face and transitions are approximations. The
fine-grid fit also limits the height difference between the terrain and
the straight line from crown to kerb at the midpoint of each half lane.

Roads with a `rim` array use the same minimum-height convention at each
mapped vertex, in point order. Reproduce the values with the same tiles
and `scripts/fit-road-grades.py TILE_DIRECTORY --rim WAY_ID ...`.
This supports the downhill edges along the station, the railway cutting,
the western terraces and adjoining streets. Way 26211760 uses only the
first 12 samples. The rest of Rue des Fahys follows the existing terrain
to preserve the clearance under the railway at Rue de Gibraltar.
The height of a connected approach must agree at the common vertex.

The profiles continue along the approaches to both Boine passages,
Faubourg de la Gare and Chemin du Pertuis-du-Sault. At the bend on
way 31739211 the 4 m grid blended the lower lane into the bank.
For grid points within 7 m of the centreline and −916 ≤ z ≤ −862,
project to the nearest segment and interpolate the surveyed height.
Lower points more than 2 cm above that level by at most 8 m, rounding
to centimetres. Preserve support for the measured walls on the east
bank with the following final levels in metres LN02. At (262, −878)
use 538.04, at (266, −874) use 538.33 and at (270, −866) use 537.73.
These are local approximations. The street uses ordinary mesh spacing.

Rue Edmond-de-Reynier (39350387) borders a courtyard on a separate
level. At vertices 8 and 9 (counting from one) take the 2 m grid sample
2 m to the right in way order, towards the upper street. This gives
455.09 and 459.39 m LN02. Direct samples on the wall produce a spurious
5.45 m rise in 11 m. The retaining faces at Belleroche and Ravières
represent the difference from the coarse ground, not measured wall heights.

Quai Max-Petitpierre and both connecting ramps use the same survey
at the common vertex near local (−1468, 844). The two distinct roads
named Rue du Château (39383476 and 35473261) use independent profiles.

With way IDs supplied, `scripts/road-coverage.mjs` also reports metres
where opposite asphalt samples 4 m apart differ by more than 0.6 m.
This screens for excessive crossfall. Inspect each flagged location,
since the top hit at a crossing may belong to a different road.
The grade check compares consecutive centre samples 50 cm apart and
flags rises or drops above 22%. Neither threshold is a design standard.

For profiles with footways the downhill edge can still tilt towards the
valley where a coarse terrain triangle crosses the uphill kerb. Away from
joins the renderer raises the minimum height towards 20 cm below that
kerb, by at most 80 cm above the existing centre and 1.5 m above the
survey. Passes from both ends limit the added ramps to 16% where the
survey permits it. Ends and junction cuts keep their original heights.
These are rendering approximations. Near local (742, −1007) on Matile
the centre vertices keep the grade independent of the downhill kerb.

At Vauseyon, stop the southern Rue des Parcs ribbon (865754561) at
its penultimate vertex and use only the first eight survey samples.
The existing shared deck covers the final 10.5 m over the gorge and
the two mapped bridge axes, 462387173 and 1291294360.

On Rue de l’Évole (43141411) the bare-earth survey descends into the
cut. Take the last sample of 1426896587 one metre back on the west
bank (442.21 m LN02). Continue the rendered deck about 7 m onto the
eastern bank to local (−551, 96.76), where the street is level across
its width. Use only this first sample for 43141412 (441.70 m LN02).
Match the painted surface at the join. The extension and parapets are
approximate, not changes to the mapped bridge or street centrelines.

Rue Matthias-Hipp (47279782) stops its surveyed profile two vertices
short of the end, 24 m before Chemin des Mulets. Its graded ground
carries it from there. One more value (24.12 at 290 m) had faded out
over the last 20 m and held the asphalt up to 0.8 m above the survey.
Use a one-vertex taper at the Rue des Usines end of Rue
Erhard-Borel (32795635) and at Chemin des Prises on Chemin des
Rouillères (191433001).
Quai Louis-Perrier (43141409) uses its first ten samples and tapers
at the last join, keeping the original deck clearance.

The short bridge on Chemin du Petit-Catéchisme (561253701) interpolates
the last and first samples of the two adjoining roads (537.71 and 538.65 m
LN02), with the same 115 mm rendering clearance as the other road decks.
Its slab thickness, edge walls and the retaining faces below exposed lanes
are schematic.

Rue Georges-Auguste-Matile (32904659) follows the same construction
between ways 35683187 and 32904657. The 38 m span rises from 522.66 to
525.28 m LN02. Both short and long decks use approximate parapets.
Towards Valangin the last surveyed profile (33163759) uses the first two
vertices and tapers to the original surface at the third. The same transition
applies to the last link of Rue de la Dîme (375148978, first sample only)
and the end of the raised portion of Rue des Fahys.

At Serrières the grid is deliberately lowered for the channel. Supplement
the existing channel grade with surveyed street profiles on the upper
bank at Amandiers, Maillefer and Tivoli. The Tivoli approach follows the
2 m swissALTI3D elevation near local (−1862, 819.8), about 455.31 m LN02,
and joins the east lip at 455.73 m. Both include 180 mm of additional
rendering clearance when drawn. The channel and service bridge stay fixed.

Ruelle Bonhomme (75239985) runs at the foot of the wall of Rue de
Maillefer, 4.5 m from its centreline and 5 m lower. The path, the lower
25 m of the steps above it (75239983) and the end of the service lane
(42043526) carry grades. The path and the steps meet 29.7 m above the
origin, because the survey cell there lies on a wall. Rue de Maillefer
(30571428) holds its edge with a `rim` over its first nine vertices. The
wall face under its pavement is schematic and stands about 1.5 m nearer
the path than the surveyed wall. Its height is the survey difference
between the road edge and the ground below. Faces deeper than 0.6 m
under any pavement are drawn in one even grey, a schematic tone.

Below Rue Caselle a footpath (1593960813) runs at the foot of a wall up to
3.7 m high, 3 to 3.8 m from the mapped pavement above it (1543996331). The
path carries a grade from its start. The first 50 m of the pavement and the
link north of it (1593960797) carry a grade with a 0.6 m `shelf`, the top
of the wall. Their heights are the survey 2 m towards the street, because
the cells on their lines lie on the wall. The wall face is the ground
itself, midway between path and pavement: about 1 m nearer the path than
the surveyed wall, an approximation. The grade of Rue Caselle (1593960798)
starts 10 m from the junction, and the service lane east of it (36288473)
is graded over its first 30 m.
Passage des Deurres (58442143) runs under the railway and the level
ground beside it, near local (−2244, 537). The 2 m swissALTI3D surface
shows the floor on either side: 77.3 m above the origin at the north
portal, 77.1 to 77.2 in the pit south of it, then 79.8 after 10 m of the
ramp (1218245307). The tunnel way, the ramp and the
path north of it (58442146) carry those grades with a `shelf` of 1.5 to
2 m. The floor under the cover is interpolated between the portals, since
the survey there shows the top. The four 20 m squares around the passage
are refined to 0.95 m, a third of the grid around them (`narrow` in
`groundCuts.ts`), because the 2.9 m grid cannot hold a floor 3 m wide, and
so that the two meet point for point at their shared edge. The cover is drawn over 11.5 m, where the
survey is level at the top, with its upper face 80.25 m above the origin,
5 cm under the ballast. Its width of 3.2 m, its thickness, its walls and
its railings are approximations, and so are the earth banks of the cut
and the pit, which stand for walls. The clearance is about 2.2 m. The
rail keeps the level it had within 1 cm, except over 8 m west of the
passage where a dip of up to 18 cm, left by the wider grade of the north
path, is gone. The short path from the pit to Rue des Deurres
(1218245301) follows the bank where the steps are.

The western 45 m of Quai Philippe-Suchard (40703678) carry a grade. So
does the main road beside it (37323411) from 92 to 212 m, where the
20 m grid carried a hump of up to 0.9 m. Its last 35 m keep the old
ground towards the next junction.

Passage du Temple (40703680) carries a grade whose second height, 9.3 m
above the origin, is 0.4 m under the survey. Two gentler changes of slope
keep the 2.9 m grid under the paving, where one sharper change showed
through it.

At its upper end swissALTI3D (2021, 0.5 m grid, © swisstopo) runs from Rue
Guillaume-Farel (32795606) into the passage without a step, at 12.9 to 12.3 m
above the origin along the edge of the street. The first 30 m of that street
therefore carry a grade too, and the last two heights of the passage are 12.1
and 12.4 m. Both start up to 0.2 m above the survey, so that the paving meets
the asphalt, which is drawn 11.5 cm above the ground. The
[SWISSIMAGE photograph © swisstopo](https://wms.geo.admin.ch/?SERVICE=WMS&REQUEST=GetMap&VERSION=1.3.0&LAYERS=ch.swisstopo.swissimage&STYLES=&CRS=EPSG:2056&BBOX=2559325,1203550,2559355,1203575&WIDTH=1200&HEIGHT=1000&FORMAT=image/jpeg)
shows paving and no kerb there, so the kerb of Rue Guillaume-Farel starts 6 m from
the junction. Past the end of the garden wall the drawn paving widens towards
the street. Its outline is an approximation. The garden wall, up to 4 m high in
the survey, is not drawn: a grass bank stands in its place.

Escalier du Suchiez (36289633 36769819) carries grades, and its lower way
lies in the Vauseyon inset. An inset shows its stairs in the aerial image
only, except a stairway with a grade: the 2 m tile is then level for 3.4 m
on either side of it, and the flights and their bedding are fitted there as
elsewhere (`citySteps.ts`). The garden terraces and walls within about 7 m
of the stairs are therefore approximations. The runs stop at the kerbs of
Rue du Suchiez, which the stairs cross: the upper one 3 m before the
shared node and the lower one 5 m after it, so the street keeps its own
level. A second short run covers the top 10 m of the upper way. For the
last 19 m the stairs run along the top of a wall above the car park, and
the survey cells there mix the wall top and the yard 3.5 m below.
East of the station yard (local x ≥ 1185), the Rue de Gibraltar ground
insert takes the street grades first and shapes its own road over the
result (`groundCuts.ts`). A grade carries on there wherever the insert
keeps the ground it is given, and the insert's own road and planes still
decide near them. The Favarge insert takes them only south of local
z = −1728, for its service road. The rest of both inserts and the
Grise-Pierre insert ignore street grades, as they were fitted without them.

The footpath of Chemin de Bel-Air (32890566) is mapped along the foot of a
retaining wall, above the railway bank, so the survey under the line is
partly the wall: up to 5 m above the path. Its grade takes each height
2 m to the right of the line in way order (north, on the path), with the
same median as the others, and stops 5 m before the Gibraltar passage,
where the insert's road sets the level. The level strip is 2.7 m on
either side (`shelf`), so the wall face stands 1 to 3 m further south
than the surveyed one and the bank below starts up to 2 m further north:
both are approximations.
The path is drawn inside the Bellevaux sheet as an `inset` path. The
steps that leave it at local (1257, −1058) run obliquely through that
strip for their first 8 m, where the lower street decides: they lie up
to 3.4 m under the survey of the wall there, then rise in one face.
Their upper leg (37808191, from 10.5 m) carries a grade with a 1.5 m
strip. The lane that continues the side lane (386334771) carries a grade
on its first 20 m.

## Old town streets

The `width` values on pedestrian ways in geography.json are modelled
distances in metres from one side to the other, centred on the OpenStreetMap
centreline. `scripts/lane-widths.py` leaves them alone. For the
old town, perpendicular sections at approximately 1.5 m intervals through
swissBUILDINGS3D walls informed the widths. A single rounded value per way
allows some overlap under façades. Short links and open junctions use
estimates from adjoining streets. These are visual approximations, not
surveyed public boundaries. The paving patterns below use these same widths.
The `inset`, `fine` and `setback` rules in `src/roads/paths.ts` preserve the previous path exceptions
for terrain insets, steep approaches and clearance from the road sheets.

### Hillside returns and the western approaches, 30 December 2026

The same 2021 swissALTI3D survey (© swisstopo, 2 m, tiles 2560-1204,
2560-1205, 2561-1204 and 2561-1205) and OpenStreetMap axes (© OpenStreetMap
contributors, ODbL) constrain 205 more grid heights on Grands-Pins,
Serre, Rousseau, Main and Evole. The fit projects bilinear centre samples
at most 0.5 m apart across the modelled widths, in LV95 and LN02 minus
429 m. At Grands-Pins the lower street limits the fit on the downhill
side. At the Serre bend the shared survey rim extends to the outside
of the turn. The corner radius, path setback and north Sablons apron
width are estimates. On Tertre the two endpoints of way 117527569 stay
fixed. Intermediate positions follow the upper shelf in the survey, with
heights sampled there. The 2.8 m width, lateral alignment and wall
position are approximate. No new survey of the stairs is implied.

### Avenue des Alpes at the western grid edge, 30 December 2026

The axis of way 170086738 (© OpenStreetMap contributors, ODbL) crosses
the core boundary at local x −990, z −295.7. Bilinear samples of
[swissALTI3D](https://www.swisstopo.admin.ch/en/height-model-swissalti3d)
© swisstopo, 2021, tile 2560-1204 at 2 m, give an approximate 7.45% climb
eastwards from 103.56 m above the 429 m LN02 datum at the join. Both
meshes use this local plane with an estimated 7 m half-width and a
3 m taper. Its weight falls to zero 16 m east and west of the seam.

### Rue des Messeillers at the north-west corner of the centre, 30 December 2026

Service way 56214062 (© OpenStreetMap contributors, ODbL) runs for 29 m
inside the 20 m band where the core fades out. Bilinear samples of
[swissALTI3D](https://www.swisstopo.admin.ch/en/height-model-swissalti3d)
© swisstopo, 2021, tile 2560-1205 at 2 m, give 218.10 m above the 429 m
LN02 datum at local (−984, −994.7) and an approximate 5.4% fall
eastwards. The ground takes this plane over an estimated 2.2 m
half-width with a 2.5 m taper, as at Avenue des Alpes. Its weight falls
to zero 16 m east and west of that point.

### Walls beside Evole, Alpes and Rocher, 30 December 2026

On ways 1426896587, 37884638, 153869147 and 34374795 (© OpenStreetMap
contributors, ODbL) the 4 m ground spread a wall onto the carriageway,
and the road rose over it, up to 1.2 m above its surveyed centre heights
(swissALTI3D © swisstopo, 2019 and 2021, at 2 m). 157 centre heights
within about 7 m of those axes are lowered by at most 1.25 m, the
smallest change that keeps the ground at the edge of the carriageway
within 0.28 m of the surveyed road. Heights within 6 m of another mapped
way are unchanged, and so is the lower 55 m of 34374795, where the
surveyed road stands above the straight line between its mapped points. The foot of each wall is therefore approximate, up to
4 m behind its surveyed place. The author's own photographs show no
footway on the hill side of Rue de l'Evole before its bridge.

### Station and hillside streets, 30 December 2026

The local axes are from OpenStreetMap (© OpenStreetMap contributors, ODbL).
The fit uses [swissALTI3D](https://www.swisstopo.admin.ch/en/height-model-swissalti3d)
© swisstopo, 2021, 2 m tiles 2560-1204, 2560-1205, 2561-1204 and 2561-1205.
At intervals of at most 0.5 m, bilinear samples in LV95 (LN02 minus 429 m)
constrain 676 heights on the 4 m grid by least squares. The fit projects the
centre grade across the modelled widths on Sablons, Serre, Pavés, Grands-Pins,
Roc, Arnold-Guyot, Charles-Knapp and Tertre, limiting movement near other roads.
The Sablons footway gets extra weight to keep the railway bank behind its
outer edge. These transverse sections, the station ramp mouth at the kerb
and the Charles-Knapp stair setback are estimates. The rail decks and
underpass levels retain their existing geometry.

On Chemin des Pavés (34373845) the same 2 m tile 2560-1205 puts the east
bank 0.8 to 2.0 m above the carriageway, 4 m from the axis, from 386 to
421 m along the way, near local (−344, −796). SWISSIMAGE 2023 (© swisstopo)
shows no footway on that side under the trees. The east footway is left
out over this length. Both ends are estimates.

On Rue Charles-Knapp (1023642656) the five mapped nodes held the road up to
1.1 m above tile 2561-1205 at the bend near local (159, −922). Three more
heights on the same axis, 66, 96 and 110 m along the way, follow bilinear
samples of the 2 m tile: 117.57, 114.25 and 113.87 m above the 429 m datum.
The carriageway is now at most 0.35 m above the survey there, lift included.

At the Serre and Rousseau corner the surveyed walls of the building
between local x 377 and 397 (swissBUILDINGS3D, © swisstopo) start at
27.11 m, the level of the service lane 1458273908. Seven 4 m grid heights
at x 382 to 394, z −482 and −478, now hold 26.5 to 27.1 m, so the ground
meets the drawn façade level with the lane. The 0.5 m swissALTI3D 2021
tile 2561-1204 shows a terrace near 29.85 m, 2 to 3 m wide, in front of
that wall, above a bank or wall 2.8 to 3.4 m high near z −477. The 4 m
grid cannot hold it without covering the drawn ground floor or the lane:
the flat foot is an approximation.

North of Rue des Sablons (24960004, 113470164, 113470163) the 0.5 m tile
2561-1205 is level with the street out to about 5 m from the axis, then
rises 2 to 5 m to the railway within 1 m. Five grid heights inside the
drawn walk, at (82, −538), (90, −542), (98, −546), (114, −554) and
(190, −594), come down 0.15 to 0.74 m to that level. The wall itself is
not drawn: the grid still spreads the bank over the 4 m behind the walk.

On Rue Arnold-Guyot (41226265) the 0.5 m swissALTI3D 2021 tile 2560-1205
(© swisstopo) and SWISSIMAGE (© swisstopo) show that the mapped axis runs
along the foot of a garden wall on the hill side from local (−271, −559)
to (−252, −568). The carriageway lies 1 to 3 m south of it and climbs
evenly, 13% at most; the 34.8% step drawn until 31 December 2026 was the
end of that wall. Eighteen 4 m grid heights within 4 m of the axis,
between (−278, −554) and (−246, −574), now hold the mean of the survey 1 to
3 m south of the axis at their station: 15 come down 0.14 to 0.73 m and 3
go up 0.15 to 0.42 m. The hill-side footway is left out from 166 to 196 m
along the way, where the wall stands on it. Both ends are estimates, and
so is the foot of the bank, which the 4 m grid draws 3 to 4 m behind the
wall. The wall on the downhill side, 1.0 to 1.5 m high and 3.5 to 4 m from
the axis between (−270, −556) and (−262, −560), is not drawn.

The upper Chemin des Grands-Pins (31739258) runs between two garden walls
from 11 to 47 m along the way: the same survey (tile 2561-1205 at 0.5 m)
leaves 3.75 to 5.75 m between them, 4.75 m at the median. The way carries
a run of 4.5 m there (`width`), so it is drawn that wide and without
pavements; `scripts/lane-widths.py` keeps the run. Two grid heights inside
that lane at the stair foot, (342, −766) and (346, −770), come down 0.40
and 0.43 m to the surveyed lane, 74.55 and 74.85 m above the 429 m datum:
the bank lifted the carriageway 0.45 m there. The walls themselves are not
drawn, and the width is an estimate.
### Escalier du Château, 31 December 2026

The two upper ways (© OpenStreetMap contributors, 27358278 and 498101388) were one even ramp each.
[swissALTI3D](https://www.swisstopo.admin.ch/en/height-model-swissalti3d) © swisstopo, 2021, 2 m, read through
the swisstopo profile service along the axis and 0.5 and 1 m to each side, keeps the street level for 4.6 m,
falls to 31.9 m above the lake datum of the model at the first bend, stays level along the next leg (5.4 m),
falls to 28.95 m at the following bend, and stays near 28.9 m to the end of the way and 2.2 m into the lower
one. The owner's ground photographs (private, October 2026) show the same order: a long flight beside the
castle wall with a sett ramp between steps and wall, a sett landing, a shorter flight and a long sett landing.

`scripts/prepare-hill.py` cuts the flights there and keeps the mapped riser totals (59 = 41 + 18, and 43).
Estimates: the split of the 59 risers, the exact ends of each landing, the 1.8 m ramp width (the gap to the
surveyed wall), all widths and the sett colour. The photographs suggest one more short landing inside the
18-riser flight, which a 2 m survey cannot place; it is left out. The two lowest flights are unchanged.

### Stairs and lanes above the centre, 29 December 2026

Recorbe, Gratte-Semelle, Pierre-qui-Roule, Saint-Jean, Sorcière, Immobilière,
Fornel, Max-Meuron and Donjon use the existing OpenStreetMap axes
(© OpenStreetMap contributors, ODbL) and [swissALTI3D](https://www.swisstopo.admin.ch/en/height-model-swissalti3d)
© swisstopo, 2021, 2 m tiles 2560-1204, 2560-1205, 2561-1204 and 2561-1205.
Samples at most 0.5 m apart in LV95, LN02 minus 429 m, constrain 386 heights
on the 4 m grid by least squares. The fit favours the axis, limits movement
beside adjacent roads and excludes the Immobilière railway bore. The stair
profiles in centreSteps.ts follow surveyed heights at mapped vertices.
The 1.56 m clear width, roughly 16 cm rises and transition to shallow
connecting walks are estimates. Individual treads and landing limits are
below the resolution of this survey.

On Chemin de la Sorcière (214802701), the author’s own photograph shows
a paved stretch beside a stone retaining wall below the upper steps.
The breaks at local z = −436 and −443 m are estimates from the change of
slope in tile 2560-1204. Four grid heights at x = −350 m, z = −446 to −434 m
approximate the lower walk beside the existing raised Comba-Borel road.
The eastern grid column stays fixed to preserve the adjoining path.

Ruelle DuPeyrou (106943613, 30 December 2026) carries a `width` of 4.6 m,
as the old town lanes do. Perpendicular sections every 2 m through the
swissBUILDINGS3D walls give 3.3 to 4.3 m between the façades, with the
mapped line 1.3 to 2.5 m from the eastern wall and 1.8 to 2.1 m from the
western one. The single value hides up to 1 m of asphalt under the eastern
façade and leaves at most 0.2 m open over the last 4 m at Avenue DuPeyrou.
The width across the two yards is not measured.

### Waterfront road joins, 29 December 2026

Quai du Port service ways 37299405 and 113470165 use the project OpenStreetMap
axes (© OpenStreetMap contributors, ODbL) and [swissALTI3D, 2021, 2 m](https://data.geo.admin.ch/ch.swisstopo.swissalti3d/swissalti3d_2021_2561-1204/swissalti3d_2021_2561-1204_2_2056_5728.tif)
© swisstopo, sampled bilinearly in LV95 with 429 m subtracted from LN02
heights. The 4.1 m lane width and the handover to the lower quay are estimates.
The Philippe-Godet join follows the existing sheet over the tram cutting.
Its taper and the Orangerie path limit are visual fits to the model.
Léopold-Robert retains the model’s two-metre walk. These fits leave the
shoreline, quay levels and terrain grid unchanged.

A second pass on 37299405 adjusts seven dry grid points along the inland
edge of the ramp using the same tile and datum. The fit uses the section
from (301, −36.81) to (327, −54.52) and the smoothed core profile from
`fit-road-grades.py`. At x = 322 m the bank moves down 25 cm and the
crest up 20 cm to preserve the interpolated bench height at (320.9, −55.6).
The other bench supports stay fixed. The wall position remains approximate.
The first mapped segment uses at most 1.1 m between sections to follow
the diagonal bank. The water mask and boarding platforms are unchanged.

At the north turn of way 113470165, the author’s photographs and the same
2021 tile show a lower apron at about 1.8–2.0 m above the lake. Six dry
grid points from x = 414 to 426 m at z = −110 and −106 m approximate the
apron and the join to the existing 1.75 m quay. The point at (434, −110)
uses the quay’s 1.30 m clearance level beneath the raised street slab.
It represents the hidden support surface, not the surveyed upper street.

At the Serre and Rousseau corner (30616644 and 27653227), the same tile
shows the lower terrace near 29.8 m at z = −479 m. Two 4 m grid supports
at (382, −482) and (386, −482) interpolate the bank down towards that
terrace where the surveyed upper slope extended through the model façade.
These are estimated support heights. The street profiles stay fixed.

At Rue de l’Hôtel-de-Ville, SWISSIMAGE 2023 shows an open junction with
four zebra crossings. The Terreaux sheet ends at the nearest grid line
north of the junction (z = −182 m). The existing junction supplies the
rest of OSM way 46734952 and the end of footway 1314736917.
The same image, consulted on 30 and 31 December 2026 through the public
swisstopo WMS at 10 cm, gives the junction its present shape. Positions are
local metres, read to about 0.3 m.

- The four crossings, each from kerb to kerb, centre and bars: north
  (174.5, −179.6), 10 bars over 9.2 m; west (170.06, −171.68), 8 bars over
  7.9 m; south (179.65, −166.4), 9 bars over 9.9 m; east (185, −172.8),
  7 bars over 6.6 m. They are rows of `src/roads/crossingData.ts`. The east
  row replaces the one derived from the mapped node, which was 4.9 m long.
  The yellow paint, measured along each road on the same image, is 2.5 m
  deep on the north crossing, 2.4 m on the south and 2.6 m on the east. The
  west one measures 1.9 m where people and shadow leave it visible, and is
  drawn 2.2 m. A seventh column of the row holds this depth; every other
  crossing keeps the usual 3.2 m. The west and south rows moved 0.2 and
  0.1 m to the centre of their paint.
- The footway corners: Terreaux west kerb near x = 169.5, turning into Rue de
  l'Hôpital at (168.3, −176.3); Terreaux east kerb turning along the Faubourg
  front at (182.3, −177.3); a square footway head at (174.9, −167.6); and the
  rounded tip of the footway between the street and the parking aisle, at
  (186.1, −169.3).
- A pale stone strip closes Rue de l'Hôpital from (166.75, −175.6) to
  (169.85, −166.5), west of its crossing.
- Plain asphalt runs from the junction past the eastern crossing. The raised
  carriageway of Faubourg de l'Hôpital starts east of that crossing, at
  (188.6, −174), and no longer at the mapped node in the middle of the
  junction.
- South arm, added on 31 December 2026: two lanes, with dashes between them
  and a solid white line on the parking side, from (183, −161.6) to
  (206.5, −100); a white bar closing the first parking bay at z = −162; and
  three painted words in the northbound lane, at (181.3, −161.3),
  (182.3, −158.3) and (183.2, −155.2). The author's own photographs of 2017
  give the northern word as BUS. The other two are not legible and are not
  drawn. Six lane arrows of the earlier sheet, which the image does not
  show, are removed. No stop line is visible on any arm (Terreaux lies in
  shadow). The two arrows that the image shows are in the parking aisle east
  of the junction, which the model still paves.
- The first third of the raised Faubourg carriageway takes the grey of the
  junction sheet and the next third a grey between the two, so that no edge
  shows where it starts.

Estimates, not measured: the 9 cm face of the corner kerbstones, the 4 cm
lift where the Faubourg carriageway starts and its 17 m rise, the size and
stroke of the BUS letters, and the dropped kerbs at the crossings, which are
not drawn. The author's own photographs
confirm dark asphalt and yellow bars but show no kerb detail.

### Finer ground beside the walls of the centre, 1 January 2027

Where a street of the centre runs beside a retaining wall, the 4 m ground
spreads the wall into a bank. `src/ground/centreInserts.ts` replaces the 4 m
squares along such a wall by triangles cut along the wall (#258). Each insert
is one row of a table: the axis of the street, the level of the street along
it, the distance of the foot of the wall from the axis, and how far the upper
level is kept behind the wall. The ground is level from the street to the
foot of the wall, steps up over 10 cm, and returns to the 4 m ground around
it. A stone face in the shared kerb batch stands in front of the step.
`sampleHeight` and the camera ground give the same heights, and the central
painted sheet takes the same points.

The shape bends only along six lines that follow the street: both edges of
the strip where the street comes level, the foot and the top of the wall, the
end of the level kept behind it and the line where the ground is back. Each
triangle of the 4 m ground is cut along these lines and along cross lines at
most 4 m apart, and nothing finer is drawn: 932 points and 1,694 triangles
for both places, 69,548 bytes of geometry on a phone (about 48,000 for the
ramp and 21,000 for Rue du Roc, by their share of the points). A first version
drew even 0.5 m squares: 6,899 points and 632,656 bytes, too much for the
phone's budget, with the wall lines moved onto a lattice that did not follow
them. The views of both are the same within 0.07% of their pixels. Away from
the six lines the triangles are those of the 4 m ground, which `sampleHeight`
smooths between its points: the two differ by up to 0.33 m on the steepest
squares, as everywhere else on the 4 m ground. In the northern tiles of the
centre, whose indices are 16-bit, an insert is a small tile of its own (two
or three more draw calls in views of Rue du Roc) so that the tile around it
keeps them (120 kB).

Both remedies were compared on the Quai du Port ramp. A drawn wall alone
had been tried on 30 December 2026 and rejected: the 4 m ground still leaned
under the lane. Finer ground alone gives a level lane but a jagged wall.
Together they cost 646 points for 71 squares of ground on the ramp, counted
twice with the copy for the painted sheet, and no draw call there.

Quai du Port, the ramp (OSM 37299405, © OpenStreetMap contributors, ODbL):
[swissALTI3D, 2021, 0.5 m](https://data.geo.admin.ch/ch.swisstopo.swissalti3d/swissalti3d_2021_2561-1204/swissalti3d_2021_2561-1204_0.5_2056_5728.tif)
© swisstopo, sampled bilinearly in LV95 with 429 m subtracted from LN02
heights, on sections every 2 m across the mapped axis. The lane is level
across 4 to 4.5 m. The promenade wall stands 3.1 m inland of the axis (2.65
to 3.5 m on single sections) from the top of the ramp to the bend, and goes
on along the lower quay. The promenade behind it is at 4.67 to 4.78 m; the
insert keeps the level of the 4 m ground 8.1 m from the axis (4.7 to 4.8 m).
A second wall, 2.6 to 3.3 m on the lake side, drops to the lower quay at
1.80 to 1.86 m; it is not drawn, and the ground on that side is unchanged.

Estimates, not measured: the 30 cm thickness and the 10 cm coping of the
stone face, and its plain finish. The lane keeps the straight fall of the
road drawn on it (4.65 m to 1.85 m), up to 0.34 m above the survey near
(322, −51). The author's own photographs show a metal railing on the wall,
which is not drawn, and no detail of its face.

Rue du Roc (OSM 151411831, between its fifth and sixth points), same tile
series ([2561-1205](https://data.geo.admin.ch/ch.swisstopo.swissalti3d/swissalti3d_2021_2561-1205/swissalti3d_2021_2561-1205_0.5_2056_5728.tif)),
sections every 2 m: on the uphill side a wall 3.1 to 5.2 m high holds a
level terrace at 76.7 to 76.95 m. Its foot is 5.15 m from the axis at the
lower end and 3.65 to 3.95 m over the upper 12 m, read to about 0.5 m. The
street keeps its surveyed level (70.8 to 73.9 m on the axis) as far as the
wall, and the wall ends after 21.5 m, where the survey shows it turning
away. The note of 31 December gave 2.0 to 2.6 m for the height: that was
the rise over the first metre. No photograph of the author covers it; the
face, its height and both ends remain to be confirmed on site (#213).

### Bercles and the streets above the old town

Heights along Rue and Escalier des Bercles, Râteau, Neubourg and Fausses-Brayes
use [swissALTI3D, 2021, 2 m](https://data.geo.admin.ch/ch.swisstopo.swissalti3d/swissalti3d_2021_2561-1204/swissalti3d_2021_2561-1204_2_2056_5728.tif)
from swisstopo (LV95, LN02). Samples at most 0.5 m apart along OpenStreetMap
ways 31130852, 539736729, 31129199, 31132515 and 31137261 constrain a
least-squares fit of 229 heights on the 4 m grid. The fit limits changes to
1.25 m and preserves adjoining approaches where the road edges would dip.
At Bercles the median of the axis and two points 1 and 2 m downslope
avoids the bank. The narrower asphalt line, its junction with Oratoire
and the ends of the Râteau and Pommier strips are approximate fits to the
existing paving. The ground survey does not resolve decks or individual steps.
At the Oratoire crossing, the bank paint follows the difference between the
ground and a line fitted to those survey samples on 31130852 from local
x = −24 to 40 m. This changes colour only. The Pommier sett boundary,
channel ends and kerb cut follow the existing stair foot, fountain and last
asphalt section, with an estimated 16 cm overlap. Crossing paint on
1288320595 and 57830177 is trimmed to the modelled asphalt and the adjacent
Numa-Droz markings. These limits are estimates from the existing geometry.

On Rue de l'Oratoire (31128857) the [0.5 m tile of the same survey](https://data.geo.admin.ch/ch.swisstopo.swissalti3d/swissalti3d_2021_2561-1204/swissalti3d_2021_2561-1204_0.5_2056_5728.tif)
shows the lane 6 m wide and the park terrace east of it held by a wall about
3 m high, 3.3 m from the axis between 14 and 36 m along it. The 4 m grid had
spread that wall over the lane, which was drawn up to 1.1 m too high.
Twenty-two grid heights between local x = 10 and 30 m, z = −302 and −278 m
now fit bilinear samples every 0.5 m across the lane, the footway above it
(1149092671), the Bercles carriageway and Rue du Râteau by least squares.
No height rises above the survey at its own grid point. The lane carries four
more surveyed heights between its mapped ends, medians across 2 m. The
terrace edge is drawn as a grass bank up to 4 m east of the real wall: the
grid cannot hold a vertical face. The author's own photographs confirm the
level park with its railing above the lane. The wall itself is not modelled.

### Passage des Corbets

The passage between Rue Fleury and Rue du Trésor is two covered bays with an
open court and alley between them. The
[cadastral plan](https://wms.geo.admin.ch/?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ch.kantone.cadastralwebmap-farbe&STYLES=&CRS=EPSG:2056&BBOX=2561165,1204585,2561221,1204627&WIDTH=1400&HEIGHT=1050&FORMAT=image/png)
names it and shows the court, and OpenStreetMap way
[39664244](https://www.openstreetmap.org/way/39664244) maps it as a public
pedestrian way, drawn about 1.5 m from the bays. The swissBUILDINGS3D
shells already leave both bays open, about 2 m wide, with the underside at
438.14 m LN02. `src/roads/corbetsPass.ts` takes its corners from those wall
ends and adds the missing lids. A
[photograph from the alley](https://commons.wikimedia.org/wiki/File:Passage_des_Corbets_-_Neuch%C3%A2tel_-_panoramio.jpg)
(apollo13, CC BY 3.0) shows the court bay beside the stair turret open,
without a gate, with a round head: the semicircle under the measured
underside is an approximation.

The author's oblique photographs along Rue du Trésor give lower-confidence
evidence for the frontage only. They show separate semicircular shop openings
between broad stone piers. The two arches immediately north of the passage
and their pier widths are estimates fitted to the existing shop spacing.
The views do not resolve the full entrance, interior or Rue Fleury end.
Both street bays keep the surveyed rectangular outline, and whether they
close at night is unknown. The interpreted shop front on Rue du Trésor
previously covered the surveyed bay with a door and now leaves it open.
The backing walls 1.3 m behind the surveyed side walls and the second
ceiling a metre above the lids are not real: they fill the view where the
camera's near plane cuts a side wall or a lid.

### Centre paving and crossing details

Photographs checked on 27 December 2026 are visual references only. The
viewer draws the paving and paint procedurally. No photographs from these
pages are included. Stone sizes, colours, spacing and wear are estimates.

- The [city's Halles photograph](https://www.neuchatelville.ch/medias/actualites/detail/rajeunissement-programme-pour-l-ilot-des-halles-au-coeur-de-la-vieille-ville)
  shows small grey stones in arcs. The model repeats the arcs every 1.8 m
  with roughly 13 × 11 cm stones. The lower [Château climb](https://www.j3l.ch/fr/P48018/a-faire/boire-manger/restaurants/creperie-du-chateau)
  has redder setts and [Coq-d’Inde](https://notrehistoire.ch/documents/01k81cdfe17ja1e4714646cf27)
  has darker grey ones.
- [Seyon](https://www.photos-neuch.net/Neuch/rue_seyon.html),
  [Hôpital](https://notrehistoire.ch/documents/01k81cde1grv4fch13ahwg2882),
  [Moulins](https://www.arcinfo.ch/neuchatel-canton/littoral/neuchatel-commune/neuchatel-ville/la-rue-des-moulins-et-la-collegiale-de-neuchatel-en-fete-pour-ce-jeudi-oui-1375121),
  [Treille](https://www.coop.ch/de/unternehmen/standorte-und-oeffnungszeiten/detail.html/1401/coop-supermarkt-neuchatel-la-treille.html)
  and [Bassin](https://www.photos-neuch.net/Neuch/rue_bassin.html) inform
  the pale transverse bands on a darker walking surface. The 4.8 m repeat
  follows the model axes. Drain offsets and transitions at Croix-du-Marché
  are approximate.
- The lighter [Place Pury bus pad](https://www.bus-bild.de/1600/transn-hess-trolleybus-nr131-211118.jpg)
  and darker longitudinal [Faubourg de l’Hôpital repair](https://martouf.ch/2010/11/avant-maintenant-le-faubourg-de-l-hopital/)
  interpret photographs from 2024 and 2009 respectively. The latter
  does not establish the current patch location. The footway treatment
  uses the contrast between dark asphalt and light kerbs visible on
  [Rue des Parcs](https://www.neuchatelville.ch/fileadmin/sites/ne_ville/images/Actualites_et_communiques/2022/Rue_des_Parcs.jpg).
  Selection by location and uninterrupted kerb length is an estimate.

Crossings use © OpenStreetMap contributors and SWISSIMAGE © swisstopo,
consulted on the same date. The flight dates are unknown. The
[Pury exit](https://wms.geo.admin.ch/?SERVICE=WMS&REQUEST=GetMap&VERSION=1.3.0&LAYERS=ch.swisstopo.swissimage&STYLES=&CRS=EPSG:2056&BBOX=2561120,1204380,2561320,1204500&WIDTH=2000&HEIGHT=1200&FORMAT=image/jpeg)
and station bars fit the modelled asphalt. The Premier-Mars crossing
leaves a 1.16 m painted gap on the single ribbon. The wider physical
refuge remains unmodelled. At [Vaucher](https://www.openstreetmap.org/node/13848602619)
the mapped footway fixes the direction, but the five bars are inferred.
The [Rocher fork](https://wms.geo.admin.ch/?SERVICE=WMS&REQUEST=GetMap&VERSION=1.3.0&LAYERS=ch.swisstopo.swissimage&STYLES=&CRS=EPSG:2056&BBOX=2561810,1205310,2561950,1205430&WIDTH=1400&HEIGHT=1200&FORMAT=image/jpeg)
uses two estimated intermediate points on way 31799297. Its mapped
endpoints and surveyed heights are unchanged.

Two hand-placed trees stood in traffic lanes. The replacement positions
in local metres, (39, 70) in the Pury bed and (929, −444) between two
surveyed crowns west of Desor, are inferred from SWISSIMAGE. Neither is
a measured trunk position. The LiDAR tree inventory is unchanged.
On Chaudronniers, Neubourg, Fleury and Rocher the raised inset surface
keeps the paving above creases in the terrain.

At Rue de l’Écluse the inferred stone aprons extend under the painted kerb.

The downhill road through the Gorges du Seyon follows OpenStreetMap ways
[147233731](https://www.openstreetmap.org/way/147233731),
[1343526344](https://www.openstreetmap.org/way/1343526344),
[1343526343](https://www.openstreetmap.org/way/1343526343) and
[865754600](https://www.openstreetmap.org/way/865754600).
The [north entrance photograph](https://www.blick.ch/fr/suisse/romande/gorges-du-seyon-un-radar-sera-bientot-installe-au-tunnel-id21205090.html)
shows a concrete lintel against rock. The [gallery photograph](https://www.rtn.ch/rtn/Actualite/Region/20260327-Circulation-perturbee-a-la-montee-des-gorges-du-Seyon.html)
and [cantonal report, structure 575](https://www.ne.ch/sites/default/files/migration/autorites/GC/objets/Documents/Rapports/2015/15036_CE.pdf#page=9)
show how the slab projects from the cliff over the carriageway, open to the east.
The [SWISSIMAGE view of the exit](https://wms.geo.admin.ch/?SERVICE=WMS&REQUEST=GetMap&VERSION=1.3.0&LAYERS=ch.swisstopo.swissimage&STYLES=&CRS=EPSG:2056&BBOX=2559540,1204560,2559660,1204680&WIDTH=900&HEIGHT=900&FORMAT=image/jpeg)
shows the flared cover. Its vertical profile could not be verified.

The 2021 swissALTI3D 2 m samples at LV95 2 559 150 / 1 206 482 and
2 559 604 / 1 204 619 give 619.1 and 520.8 m LN02. The model interpolates
along each bore to the inferred gallery levels of 573.0 and 569.6 m
from the uncovered road beside it. The lips snap to the refined terrain
rows within 1.2 m of the mapped ends. The 10.6 m width, 6.15 m crown,
concrete returns, lining, ribs, lights and paint are approximations.

The short A5 underpass at Falaises follows the three points of
[OpenStreetMap way 43145605](https://www.openstreetmap.org/way/43145605).
The [SWISSIMAGE photograph](<https://wms.geo.admin.ch/?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ch.swisstopo.swissimage&STYLES=&CRS=EPSG:2056&BBOX=2563210,1205290,2563300,1205390&WIDTH=900&HEIGHT=1000&FORMAT=image/jpeg>)
shows the southwest edge under the crossing ramp, a curved northeast
rim in plan and two lanes. No ground-level photograph was verified.
The headwalls, 10 m interior, 4.85 m clearance, paint and lights are
approximate. The [2021 swissALTI3D tile](<https://data.geo.admin.ch/ch.swisstopo.swissalti3d/swissalti3d_2021_2563-1205/swissalti3d_2021_2563-1205_0.5_2056_5728.tif>)
gives 429.58 and 430.30 m LN02 at LV95 2 563 234.17 / 1 205 316.70 and
2 563 279.97 / 1 205 371.62. The hidden grade interpolates between them.
The overlying slip road uses its own 436.92–437.47 m samples across the
cutting. Route des Falaises runs farther north.

At Nid-du-Crô the 137.24 m hairpin follows
[OpenStreetMap way 40189316](https://www.openstreetmap.org/way/40189316)
between ways 40189315 and 40189317. The
[SWISSIMAGE photograph of both approaches](https://wms.geo.admin.ch/?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ch.swisstopo.swissimage&STYLES=&CRS=EPSG:2056&BBOX=2563080,1205260,2563260,1205420&WIDTH=1080&HEIGHT=960&FORMAT=image/jpeg)
shows a rounded western rim in plan and the eastern lane under the crossing ramp.
No street-level photo of either face was verified. The concrete sections,
8 m width with margins, 4.8 m clearance, markings and light strip are estimates.

The [2021 swissALTI3D 0.5 m tile](https://data.geo.admin.ch/ch.swisstopo.swissalti3d/swissalti3d_2021_2563-1205/swissalti3d_2021_2563-1205_0.5_2056_5728.tif)
gives 430.29 and 428.43 m LN02 at LV95 2 563 140.34 / 1 205 340.11
and 2 563 207.94 / 1 205 332.45. The hidden grade dips to an inferred
428 m. The upper ramp samples on either side are 437.01 and 437.16 m.
A separate deck at 437.06 m corrects the sag in the viewer's 20 m grid.

At Champ-Coco the covered slip road follows the 79.88 m bend of
[OpenStreetMap way 35431617](https://www.openstreetmap.org/way/35431617).
The [SWISSIMAGE aerial photograph of both approaches](https://wms.geo.admin.ch/?SERVICE=WMS&REQUEST=GetMap&VERSION=1.3.0&LAYERS=ch.swisstopo.swissimage&STYLES=&CRS=EPSG:2056&BBOX=2560470,1204550,2560650,1204670&WIDTH=1800&HEIGHT=1200&FORMAT=image/jpeg)
shows a single lane with edge lines entering under the loop and emerging
obliquely below Rue de l’Écluse. The footbridge crosses the ground above.
The photograph does not show the faces or interior. No street-level
photograph of either entrance could be verified. The concrete lintels,
7 m wide box, 4.75 m clearance, raised margins and lamp strip are inferred.

On the local 4 m swissALTI3D grid the west approach at LV95
2 560 522 / 1 204 590 is 459.96 m LN02. East samples at 2 560 602 /
1 204 618 and 2 560 606 / 1 204 622 are 461.26 and 461.43 m.
The model uses 460.00 and 461.32 m before the 11.5 cm roadway lift.
The cuts follow grid edges 0.49 m and 2.84 m eastward along the road
from the mapped ends, giving a 1.61% rise over 82.24 m. At the rims,
the upper carriageways continue the adjacent crossfall where the survey
grid blends the two levels.

The [SWISSIMAGE photograph of the three A5 approaches © swisstopo](https://wms.geo.admin.ch/?SERVICE=WMS&REQUEST=GetMap&VERSION=1.3.0&LAYERS=ch.swisstopo.swissimage&STYLES=&CRS=EPSG:2056&BBOX=2560310,1204460,2560570,1204700&WIDTH=2080&HEIGHT=1920&FORMAT=image/jpeg)
shows the separate cuts beside the railway and inside the loop. The
underground forks and portal profiles are not visible. The links follow
OpenStreetMap [24468548](https://www.openstreetmap.org/way/24468548),
[35431625](https://www.openstreetmap.org/way/35431625) and
[1187064860](https://www.openstreetmap.org/way/1187064860) with the
openings snapped to 4 m grid columns. Beside the mouths, swissALTI3D
at LV95 2 560 362 / 1 204 514, 2 560 438 / 1 204 614 and
2 560 494 / 1 204 606 reads 456.42, 460.42 and 460.12 m LN02.
The model uses pavement levels of 456.45, 460.55 and 460.22 m.
The concrete returns, 7 m wide boxes, 4.85 m clearance, lighting and
steep short descents to the level merge areas at 453.50, 457.50 and
457.50 m are approximations. No verified street-level views or surveys
of the buried junctions were available.

At Serrières the A5 follows OpenStreetMap ways
[139016170](https://www.openstreetmap.org/way/139016170) and
[139016176](https://www.openstreetmap.org/way/139016176).
The SWISSIMAGE photographs at
[Auvernier](https://wms.geo.admin.ch/?SERVICE=WMS&REQUEST=GetMap&VERSION=1.3.0&LAYERS=ch.swisstopo.swissimage&STYLES=&CRS=EPSG:2056&BBOX=2558260,1203180,2558380,1203300&WIDTH=1000&HEIGHT=1000&FORMAT=image/jpeg)
and [Serrières](https://wms.geo.admin.ch/?SERVICE=WMS&REQUEST=GetMap&VERSION=1.3.0&LAYERS=ch.swisstopo.swissimage&STYLES=&CRS=EPSG:2056&BBOX=2559280,1203420,2559400,1203540&WIDTH=1000&HEIGHT=1000&FORMAT=image/jpeg)
show curved roof edges in plan, a longer northern return at the west
end and the landscaped path crossing both eastern lanes.
[Infra Tunnel's plans](https://www.infratunnel.ch/wp-content/uploads/2024/11/FR-Fiche_de_ref.Portails-tunnel-de-Serrieres.pdf)
show the covered cuts. The
[cantonal booklet](https://web.archive.org/web/20241227215316/https://www.ne.ch/autorites/DDTE/SPCH/routes/projets/Documents/A5_TunnelSerrieres/TUS_Plaquette_140305_Vo_150.pdf)
(archived copy, the canton has removed the file)
describes a high point between two low approaches. The model estimates
430.15 m LN02 at the west lip from the 430.1 m south approach samples
and 431.43 m at the shared east lip. The 31 December 2026
[swissTLM3D audit](#road-and-railway-heights-december-2026) gives
431.447 m north (CFBBF7A7) and 431.417 m south (1145809F), interpolated
at the nearest axis points 4.06 and 3.64 m from the model mouths.
At 3–5 m outside, bilinear samples of swissALTI3D 2021 (0.5 m,
2559-1203, © swisstopo) give 431.24–431.29 m north and 431.66–431.73 m
south. Use the rounded mean axis level for both paved joins, without
adding the asphalt lift again. The first 56 m inside descend at an
estimated 4.25% along local x. Outside, keep the first two grid intervals
level and limit the rise of the bank under the roads to 4.5% until
the existing grid takes over. See [the fit at Serrières](places/serrieres.md#a5-east-portals).
The road dips to
429.05 m under the low eastern cover and rises to about 435.3 m
near mid-bore. The profile, rectangular brows, 9.1 m transverse
openings and 5.05 m clearance are approximations. No face photograph
of either finished entrance was verified. The pale lower walls, darker
vault and lights interpret the inauguration photographs
[inside](https://cdn.unitycms.io/images/0FMRxCIXqvO8200e1nXU3W.jpg)
and [towards daylight](https://cdn.unitycms.io/images/9BZ35x9EqL69-L0X-RCsOi.jpg).

The [Quai Jeanrenaud](https://www.openstreetmap.org/way/317253539)
is the separate 102 m RC5 covered cut in the
[canton's account, p. 18](https://web.archive.org/web/20241227215316/https://www.ne.ch/autorites/DDTE/SPCH/routes/projets/Documents/A5_TunnelSerrieres/TUS_Plaquette_140305_Vo_150.pdf#page=20)
(archived copy).
[SWISSIMAGE © swisstopo](https://wms.geo.admin.ch/?SERVICE=WMS&REQUEST=GetMap&VERSION=1.3.0&LAYERS=ch.swisstopo.swissimage&STYLES=&CRS=EPSG:2056&BBOX=2559200,1203460,2559400,1203540&WIDTH=1400&HEIGHT=560&FORMAT=image/jpeg)
shows both skew ends in plan. Exposed approach heights are
[436.5 m west](https://api3.geo.admin.ch/rest/services/height?easting=2559245&northing=1203497)
and [433.4 m east](https://api3.geo.admin.ch/rest/services/height?easting=2559355&northing=1203496)
LN02. The next samples towards the middle are on the cover.
The west approach grade of 439.10 m samples the cover. At the same
position the separate road is 436.64 m, near the gallery's 436.48 m.
Keep the straight grade across the north A5 bore and both portal joins.
Further east the swissTLM3D gallery (DE1A5C8F, level −2) gives 434.51 m
at x = −1899.76 and a low point near 433.20 m at −1860. Retain the
435.04 m pavement at the bend to preserve the whole A5 overlap.
Interpolate from there through the low point with the 115 mm lift, keeping the
landscaped cover independent. It restores the shoulders where the 20 m
grid mixes levels. The rectangular portals, projecting returns, 4.65 m
clearance, paint and lights are estimates. No frontal photograph was verified.

The way on foot from the Chaussée Isabelle-de-Charrière to the Serrières
harbour is 1125456843, 553052865 and the steps 553052870. SWISSIMAGE shows
the street running into its car park without a kerb, so the drawn kerb opens
there. The photograph also shows a concrete wall between the path and the west
portal. Its face is drawn from the path down to the modelled bank. The path
climbs from 12.82 m above the local origin at the portal to 13.32 m at
x = −1966. This level is an estimate that keeps it on the modelled cover,
0.4 to 1.3 m below the survey ([442.6 m LN02](https://api3.geo.admin.ch/rest/services/height?easting=2559235.4&northing=1203505.4)
at x = −1964.6). The steps are drawn as an even flight. The survey suggests
landings between shorter flights, up to 0.6 m from the drawn line.
Short stretches are raised to clear the ground between their edges:
553052865 by 12 cm near x = −1870, 464078814 to 9.95 m at the steps
above the harbour passage, and the spur 553052871 to Rue Guillaume-Farel by
9 cm near z = 974 and 5 cm near z = 990.
The spur reaches the street over a paved terrace. SWISSIMAGE shows a row of
bollards and no kerb where the terrace opens, so the drawn kerb of Rue de la
Coquemène (35535518) stops 4.6 m before the junction. The end of the spur dips
2 cm to stay under the asphalt. Bollards, walls and the paving of the terrace
are not drawn.
The street grade of 464078814 follows swissALTI3D past those steps
([439.1 m LN02](https://api3.geo.admin.ch/rest/services/height?easting=2559353.0&northing=1203450.7))
to its join with 553052865 and 1125456843, where the survey reads 10.5 m above
the local origin. 1125456843 then climbs with the survey to 11.8 m beside the
Quai Jeanrenaud and 12.8 m at x = −1878. Along 464078814 the level strip is
2.9 m (`shelf`), which keeps the ground behind the retaining wall, and 5 m of
path are raised by 4 cm to clear a crease. Along the first 21 m of 1125456843 it is 5.6 m.
Over the A5 the ground meets the wall on a straight line from 11.65 m at
z = 1010 to 10.5 m at z = 1032.9, within 0.2 m of the survey.
Over the east end of the Quai Jeanrenaud the survey climbs from 11.4 m at the
portal to 11.9 m at x = −1858.6. The 20 m grid ran up to 2 m lower there. The
model follows a straight line between the two (`crest`), within 0.3 m, which also carries the
first metres of 553052871 and the footway 553052867. Beyond the portal the
survey stays at 11.3 to 11.4 m as far as x = −1844. The model carries the
footway there on the uphill return of the portal.
The steps 553052868 lead from there down to Rue Guillaume-Farel. The
[SWISSIMAGE photograph © swisstopo](https://wms.geo.admin.ch/?SERVICE=WMS&REQUEST=GetMap&VERSION=1.3.0&LAYERS=ch.swisstopo.swissimage&STYLES=&CRS=EPSG:2056&BBOX=2559340,1203490,2559380,1203530&WIDTH=1200&HEIGHT=1200&FORMAT=image/jpeg)
shows one straight flight of about 30 treads. The survey falls from 11.3 m to
6.3 m along it, and stays there to the street. The ground carries that grade, and
the flight stands on it (`flights`). Its foot and the footway 1125466661 beyond it
lie on the surveyed level. The 30 equal risers of 16.7 cm, the 1.6 m width and the
cheek walls are estimates. The photograph shows the lowest tread up to 1 m further
out. The author's own photographs confirm one straight flight, down to a level
paved landing, with grass on both sides. The handrails are not drawn. A flat slab
carries the top tread over the seam with the footway.
Between the two east portals the survey reads 4.2 to 4.5 m up to the foot of the
wall. The 2.9 m ground cannot drop there and stood as a pale wedge, up to 11.4 m,
in front of the wall (`serrieresWall`). Its two squares beside the Quai Jeanrenaud
are left out (`jeanrenaudCut`), and level faces close the ground at the foot of the
wall. In the corner by the A5 they rise to 5.9 m, to meet the ground of the A5.
That corner and the colour of the faces are approximations.
On Rue Guillaume-Farel (374489773) one added point on the straight leg by the house
was moved along the line, to (-1834.2, 962.25), so that the asphalt clears the ground.
North-east of the paths the survey falls 7 to 9 m to the road and the tracks. The
[SWISSIMAGE photograph © swisstopo](https://wms.geo.admin.ch/?SERVICE=WMS&REQUEST=GetMap&VERSION=1.3.0&LAYERS=ch.swisstopo.swissimage&STYLES=&CRS=EPSG:2056&BBOX=2559310,1203440,2559370,1203495&WIDTH=1200&HEIGHT=1100&FORMAT=image/jpeg)
shows one concrete retaining wall with a pale coping along that edge, curving
from the steps over both A5 openings to the Quai Jeanrenaud. The wall is drawn
in straight lengths (`serrieresWall`), 5.6 m from 464078814, with level grass
behind it. It stands on the modelled lintels, up to 5 m from the curved edge at the
corners. Its end before the steps, its finish, the depth of the Quai Jeanrenaud
lintel and the banks at its foot are approximations.
Ways 1125456843, 553052865, 464078814 and 553052871 are © OpenStreetMap
contributors.

The Prébarreau tunnel follows the endpoints of OpenStreetMap way 25648491.
The model joins the adjoining swissALTI3D levels (437.1 and 446.4 m LN02
before the road lift) over 118.6 m. This gives a 7.84% grade. The
[engineering report, section 2 and figures 2–5](https://geotechnikschweiz.ch/wp-content/uploads/2017/04/Heft110.pdf#page=12)
describes about 120 m at 7.5%. Its 13.9 m span, 6.95 m crown, three
3.5 m lanes and two 1.7 m footways define the modelled cross-section.

August 2023 Google Street View photographs of the
[south entrance](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=46.99039386,6.92443218&heading=349),
[north entrance](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=46.99193903,6.92398351&heading=169)
and [interior](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=46.990535,6.924389&heading=349)
served as visual references. The projecting hood, concrete supports,
terrace planting, lighting and paint are approximations. Two crown
centres overhang the south opening, so the model places the trunks
beside or behind the hood. No photographic pixels are included.


The `pavingEnd` coordinates on Seyon and Moulins trim only the rendered
approaches. They leave the mapped endpoints in place for routing. The central
street sheet paints vehicle lanes and crossings over pedestrian surfaces.
The staggered 42 × 26 cm blocks and variations in colour and joint width
are an interpretation of the existing Seyon design.

Rue du Seyon follows OpenStreetMap way 758400646. Above the bend, the paving
spans approximately 12–14 m, based on cross sections between swissBUILDINGS3D
walls and interpolated across junctions. Local knowledge confirms the paving
continues uphill. The paired drains extend the lower street design with
estimated offsets. The [street photograph in Tribune de Genève](https://www.tdg.ch/plus-de-trolleybus-dans-la-rue-du-seyon-les-samedis-832477130954)
provides visual context only.

Follow `#puryest`, `#seyonbas`, `#hallesouest` and `#ruechateau` from Place Pury to Rue du Château. The uphill paving follows OpenStreetMap way 26480453. Doorways follow the local slope along swissBUILDINGS3D walls. Decorative finishes, signs and shop trades are illustrative.

## Collégiale, Château and Hochberg model details

Noam Bovet built a Blender model of the Collégiale, the Château and the
Hochberg terraces from the contributors' own photographs, taken on site.
Its numbered milestones (M7 to M33 in the notes of `docs/contributing.md`)
are stages of that one model. The model and the photographs stay outside
the repository. Only selected geometry is included, as positions and
indices without textures, images or Blender metadata:

- `src/buildings/collegiale-blend.mesh.bin`: spires, parapet details,
  turret domes and flashing, quantized to millimetres.
- `src/ground/hochberg-terraces.mesh.json`: terraces, stairs, beds,
  kerbs, fountain and café furniture.
- `src/buildings/milestone33Porch.ts`: the arch of the south porch.
- The folded leaf and spray outlines in `src/ground/foliageGeometry.ts`.

Each part is registered to the swissBUILDINGS3D shell: heights and
alignment follow the surveyed tower centres and façade corner. Shapes,
proportions and finishes are the modeller's interpretation of the
photographs, not a survey. The geometry is original work under the
project's MIT license (see LICENSES.md) and is not derived from map data.

The lower terrace flowers follow the upper faces of the M18 soil beds.
The gravel finish is procedural. The fountain retains the M18 stone trough
and M19 water level. Its coping, spout and ripple pattern are illustrative.
The recessed M18 stair flight uses the recorded direction and width and an
even rise between the imported levels. Its plank door and stone surround
are interpretations fitted to the castle wall at the landing. The adjacent
tourelle's slit and eaves moulding are illustrative details fitted to the
swissBUILDINGS3D shaft and roof. The survey geometry remains in place.
At the lowest terrace, the gravel and stair cheek walls meet the surveyed
castle façade across small fitted returns. The flat survey ledge at the
threshold takes a dressed stone finish. The outer gravel shelf and its
skirt end inside the surveyed edge wall (swissBUILDINGS3D
`ID_57540123-2FE4-4DA8-A3C4-2046D7D47D63`). The terrace mesh and its height
samples share the same fitted edge.

The glazed green, ochre and cream chevrons, metal vane and dressed shaft on
the freestanding tourelle follow contributor photographs. The tile pattern
fits the existing surveyed roof facets. The south gallery glazing bars and
roof finishes, terrace shrub runs, courtyard ironwork, fountain fittings and
weathered masonry use the same visual references. Placement and profiles of
the small details are interpretations. The references are private and remain
outside the site and source download.

The Rue de la Collégiale bend and uphill approach use fan setts within the
existing paving mask for OpenStreetMap way 31695806. The iron drain position
is approximate. The surveyed churchyard retaining wall
(`ID_477FA45B-523D-4649-A58A-E745318B7620`) uses a rubble finish from the
same photographs.

The upper café terrace follows the contributor photographs for the light
chair shells, clipped shrubs, rounded entrance and the arrangement of the
seats on the lawn. The beds and flowering borders are an illustrative garden
planting.
Blossoms follow the imported soil outlines on the lower terraces. The
buried lower window is omitted where the café retaining wall passes in front
of it.

Two garden trees were moved from the imported beds onto the neighbouring
gravel. The four upper shrub islands follow the annotated garden view and
leave the gate, stair and seating approaches clear. The lower south
gallery windows are drawn only where their sills clear the terrace.
Flower counts follow the viewer date.

The upper flight of Escalier du Château (OpenStreetMap way 27358278)
keeps its mapped step count and existing fitted levels. The treads, rounded
iron rails and adjoining terrace wall finish are interpretations of the
contributors' stair and masonry photographs. Both the fitted wall and the
surveyed outer face (swissBUILDINGS3D `ID_92D1257E-3EE9-4239-ADA8-111DAD784CF9`)
share a rubble limestone finish. The café's façade border and
central island retain flowering drifts. Four surrounding pockets are planted
with illustrative evergreen berry shrubs; their species and fruit are decorative.

The café layout is a design interpretation aligned with the surveyed garden
façade. The retained furniture meshes are arranged around the centre bed,
with a continuous flower border, corner berry shrubs and a continuous lawn. Flower counts peak in spring, thin
in summer, dry to warm tones in autumn, and disappear in winter. The flag, glazing, stone reveals and
apertures are illustrative architectural details. Window openings are cut
only in the rendered Château wall; the source survey is retained.

At the western stair return, the render lowers the flat survey cap to meet
the fitted crenellations and adds a short stone seat under the fence. The
stair-side grass shoulder and upper lantern relocation are fitted to the
annotated view. Low mulch sits under the larger berry shrubs, and the four
terrace trees follow the open gravel beside the beds.

Two flights of Escalier du Château retain their mapped tread counts and
fitted end levels. Cross-sections follow the gap between the
swissBUILDINGS3D house walls, eaves and the terrace rampart. The positions
of the stone cheeks and hanging iron lanterns are fitted interpretations.
The four lanterns take their style from the stair photographs and illuminate
the route at dusk. The stair-side verge meets the foot of the west return, with a gravel finish
inside the lower landing. The revised stair edge uses the available gap
below the surveyed eaves. [Upper route](https://www.openstreetmap.org/way/27358278)
· [Lower route](https://www.openstreetmap.org/way/498101388) (© OpenStreetMap contributors)
· [Stair photograph at night](https://www.photos-neuch.net/Neuch/nocturne_7.html).

At the Fontaine du Griffon, the paved junction outline follows the street
edges visible in [SWISSIMAGE](https://map.geo.admin.ch/?lang=en&center=2561119,1204647&z=12&bgLayer=ch.swisstopo.swissimage)
(© swisstopo). The last stair flight follows [OSM 498101389](https://www.openstreetmap.org/way/498101389)
and shares its upper cross section with the preceding flight. The final
[footway 1436510440](https://www.openstreetmap.org/way/1436510440) is rendered as a
slope. Its centre drops from 449.494 to 448.856 m LN02 over 3.72 m, using
samples from the bundled Swiss hill elevation grid. Setts and their joint
spacing are illustrative. The old street ribbon and crossing kerbs stop
short of the fitted landing. The [city walking guide](https://static.mycity.travel/manage/uploads/8/58/91778/1/neuchatel-a-pied.pdf#page=9)
confirms the stair entrance across from the fountain.

At the upper landing of Escalier du Château, the Café de la Collégiale
balcony joins the mapped kerb and stops outside the fitted stair treads.
The contributor’s wide street view sets the relative size of the balcony,
stair entrance, adjoining house and roofline. The perimeter is approximately
51 m², fitted to the swisstopo building shell and local levels. The south
edge stops before the adjoining roof, and the retaining skirt follows the
surveyed ground. The footprint, roof trims, glazing, rail spacing and
furnishings are estimates from the photographs. The two close views inform the pink stucco, zinc
standing seams, scalloped shingles, brass frames and warm glazing. Rounded
cobbles and folded canvas are original procedural materials and geometry.
Two groups of four café guests exchange every five minutes of Live activity,
using the Rue de la Collégiale entrance. Staff pass through an open glazed door on their service rounds and wait
inside the café between rounds. Eight tables and the
remaining open and folded parasols are fitted to the marked locations. The pink sign wall meets the deck on a solid base. A single standing seam
roof spans the café frontage and connecting wing.
Its rear slope replaces the attached low roof faces and one projecting wall
triangle of the swissBUILDINGS3D shell
(`ID_1E977585-5B16-4725-BCD0-63404166CAC8`) and uses the surveyed boundary
vertices at the remaining clay roofs. The original triangles remain visible until
the café loads. The fitted zinc roof continues as one surface across the attached low annex,
with standing seams spaced 0.32 m apart. The generated windows at the buried party walls are omitted.
Nearby surveyed houses use illustrative fired clay, standing seam metal,
varied lime plaster and mineral textures on cut limestone. These finishes are
based on the reference views and fade into the surrounding city materials.
The matching standing seams, zinc flashing, and pink stucco returns are
interpretations of the annotated views. The stair wall follows the Swiss
elevation model. The taller, denser shrubs along it are illustrative. The lower slope
retains its shrub bed, and
the landing verge is grass up to the mapped paving. The upper lawn has ivory parasols, moulded limestone fence piers, a mitred masonry return, and a grass-jointed
landing. The stairhead meets the surveyed sidewalk. The granite café sill is shaded
in the deck surface so it stays flush with the cobbles. The neighbouring
sidewalk bands follow smoothed survey kerb lines with a continuous slab
course through the bend. The bands are shaded directly in the hill surface. The imported sidewalk
and connector contribute grade only, removing coincident paving textures. Setts, slab joints, and the stairhead
transition are illustrative. The Swiss flag takes its cloth, pale metal
pole and close-fitting hoist from the supplied reference photograph. The reference photographs stay outside the site and source
download.

## Pedestrians

Twelve adult pedestrians and two adult swimmers were fitted in Blender 4.4 with MakeHuman MPFB
2.0.18 and the [CC0 system assets](https://static.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html).
The fitted outfits use the casual, sports and formal system collections
and shoes01 through shoes05. The hair includes bob01, bob02, braid01,
long01, short01 through short04, ponytail01 and afro01. The models have
individual face adjustments and a shared colour atlas. The viewer assigns
one of 96 combinations of model, wardrobe, proportions and accessories
by route ID and reuses that look across detail levels and camera changes.
The design of recurring habits draws on Fawzi Itani’s
[NPC Character Design in the AI Era](https://naavik.co/digest/npc-character-design-in-the-ai-era/).
All gestures are authored locally and driven by simulation time.

The swimmers wear full neoprene suits with contrasting panels and caps.
Their movements use the timber deck axes and ladder positions from
`src/places/galets-place.ts`. Swim lanes, dive timing, the water entry and
return to the ladder are animated approximations. They convey no
information about lake depth or suitable diving locations.

The packed models are normalised to 1.72 m before individual scaling.
They retain twelve game rig joints and two influences per vertex.
Meshoptimizer 0.22 generated reduced triangle sets offline. The three
levels share vertex attributes. The twelve walking models target 8,050,
1,950 and 490 triangles respectively. The nearest meshes preserve the
front of the face and the soles during simplification. The shared colour
atlas is 1,536 × 1,728 pixels. Midrange and distant walkers are grouped
by model and detail level in draws of up to four separate poses.
Run `node scripts/check-residents.mjs`
to check the pedestrian clearances and behaviour.

Walking routes use the local OpenStreetMap pedestrian, footway and path
centrelines. Approximate shop entrances, greetings, gathering places,
daily activity and population counts are fictional. The collision checks
use the projected swissBUILDINGS3D walls and selected Seyon fittings.
They cannot account for every temporary object, stair or terrain edge.

## Rue des Terreaux

The lower lane and upper terrace interpolate the local survey heights separately at the retaining wall. Kerbs, contact shading, crossing paint and paving patterns are schematic. The junction at Caves du Palais follows OpenStreetMap road centrelines.

The [Collège des Terreaux](https://eoren.ch/centre-scolaire/centre-des-terreaux/), [Muséum d’histoire naturelle](https://commons.wikimedia.org/wiki/File:MNHN_Neuchatel_001.jpg) and [Caves du Palais](https://grard.ch/projet/reconversion-caves-du-palais/) use the surveyed building volumes. The school footbridge, window layouts, museum banners and cellar façade are visual approximations. Reference photography by Éorén, Chandres ([CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)) and Serge Grard is excluded from the build.

The façade study uses stepped window surrounds, shutter slats and carved stone profiles to suggest depth over intact surveyed walls. The profiles, colours and surface weathering are visual approximations.

### Centre-ville courtyard relief

The 1,200 × 600 m window spans LV95 east 2560900–2562100, north
1204300–1204900. The 1 m index is an estimate from the rendered city
(including OpenStreetMap roads and swissBUILDINGS3D roofs) and the bundled
swisstopo SWISSIMAGE centre crop. To regenerate, render a north-up orthographic
view at 3600 × 1800 with vegetation and activity hidden. Replace only Central
terrain and Outer terrain materials with opaque unlit magenta, retaining
depth tests, road transparency and buildings. Run
`python3 scripts/courtyards.py path-to-render.png` (Pillow, NumPy, SciPy).
Do not publish the intermediate render. Four-neighbour connectivity yields
212 patches of at least 25 m² and 1,057 smaller ones on the December 2026
branch. These are visible surfaces, not cadastral parcels. Overhangs obscure
some ground and canopy colour can suggest lawns on hard surfaces.
Planting edges, flagstones and east-shore gravel are inferred finishes.
References for the character of local spaces include the
[city plan](https://static.mycity.travel/manage/uploads/8/58/641898/1/plan-de-ville.pdf),
[Place Agota Kristof](https://www.neuchatelville.ch/medias/actualites/detail/une-place-centrale-de-la-ville-nommee-en-lhonneur-dagota-kristof)
and [Jardin anglais](https://www.neuchatelville.ch/parcs-et-promenades/jardin-anglais).
No reference photographs are included.

### District ground finishes (December 2026)

`public/data/district-courts.bin` extends the courtyard estimate to six
400 × 280 m windows. Their centres in metres east and south of LV95
2561200, 1204500 are listed in storage order.

| Window | East | South | SWISSIMAGE DOP10 2023 tiles |
| --- | ---: | ---: | --- |
| Serrières | −2040 | 940 | 2558-1203, 2559-1203 |
| Suchiez and Vauseyon | −1630 | 90 | 2559-1204 |
| Le Mail | 1940 | −1220 | 2562-1205, 2563-1205 |
| La Dîme | 2790 | −2030 | 2563-1206 and city image |
| Puits-Godet and Rougemont | −940 | −1110 | 2560-1205 |
| Évole | −870 | 250 | 2560-1204 |

For each window render the city at revision `8e220b17` as above with an
orthographic camera 900 m above lake level, north up, at 1200 × 840 pixels.
Include the unnamed inset terrain meshes sharing the terrain contact material
as well as Central and Outer terrain. Keep the road masks, buildings and water
visible. Store the six unlit magenta passes as `0.png` through `5.png` outside
the checkout. Run `python3 scripts/courtyards.py --districts RENDERS CACHE`
with the dependencies above and those of `scripts/roof_materials.py`.

The latter verifies the [swisstopo SWISSIMAGE](https://data.geo.admin.ch/api/stac/v1/collections/ch.swisstopo.swissimage-dop10)
10 cm tiles by checksum and downsamples to 25 cm before the final 1 m
resampling. The eastern 190 m at La Dîme use the bundled lower-resolution
`orthophoto-4k.jpg` (SWISSIMAGE WMS extent in `scripts/geography.py`).
These two sources may differ in date. In all six windows, supplement the
green-channel test with bright straw colours within 8 m of green, then
smooth the binary estimate with a Gaussian (σ 1.4 m) at half coverage.
Dry soil, tree crowns over paving and deep shadows remain ambiguous.

For Le Mail and La Dîme, compare the imagery with OpenStreetMap building,
parking, garden and pitch ways (Overpass, 29 December 2026), the mapped
paths and the exposure pass. The small corrections in `traces` are estimates
drawn from SWISSIMAGE in metres east and south from each window's northwest
corner. No extra map extract is needed to regenerate them. Where roofs
show through as open ground, estimate the surrounding finish from exposed
neighbours (12 m Gaussian, excluding roofs and a 2 m margin). This fills
gaps in the model without claiming the roofs are paving.

At Le Mail keep the drive, clay tennis courts and pale and red school
sports surfaces on the mineral finish, including beneath overhanging trees.
Keep the planted strip beside the drive green. At La Dîme retain the parking
apron, restore the beds east of the building site and the dry lawns by the
railway. The western mapped garden shows construction in the aerial, so
leave that area to the colour estimate. The two finishes cannot distinguish
clay, gravel and asphalt or separate cultivated soil from grass.

OpenStreetMap vineyard rings from `vegetation.json` retain a green base.
Hidden cells within 3 m inherit the nearest exposed
finish for distant views. Beyond that distance the estimate uses local colour
and the viewer retains mapped parks and woods in gaps. Other surfaces receive
neutral paving, with a 12 m blend back to the surrounding ground at the edges.

Each cell has one grass bit and one exposure bit (at least five of nine samples).
Each byte holds a 2 × 2 block in row order, northwest in the low two bits.
The six blocks of 200 × 140 bytes sit side by side in a 1200 × 140 sheet.
These derived data combine © swisstopo and © OpenStreetMap contributors
(ODbL) and are included in the map source download.

## Croix-du-Marché

Levels of the square and of Rue du Château come from swissALTI3D (2021, 0.5 m)
and the 2025 swissSURFACE3D raster. The wall, basin, terraces and steps are
placed from SWISSIMAGE (2023), and the fronts stand on swissBUILDINGS3D walls.
© swisstopo. The fountain is entry 4077 of the Swiss inventory of cultural
property: column and statue of 1581 by Laurent Perroud.

Free photographs on Wikimedia Commons show the fronts, colours, ornaments and
paving: [square in 2015](https://commons.wikimedia.org/wiki/File:Neuch%C3%A2tel,_Switzerland_-_panoramio_(330).jpg),
[north side](https://commons.wikimedia.org/wiki/File:Neuch%C3%A2tel,_Switzerland_-_panoramio_(328).jpg),
[restaurant front](https://commons.wikimedia.org/wiki/File:Neuch%C3%A2tel,_Switzerland_-_panoramio_(220).jpg),
[from the street above](https://commons.wikimedia.org/wiki/File:Neuch%C3%A2tel,_Switzerland_-_panoramio_(218).jpg),
[south side](https://commons.wikimedia.org/wiki/File:Neuchatel_fontaine_banneret.jpg),
[statue](https://commons.wikimedia.org/wiki/File:Fontaine_du_Banneret_2_Neuch%C3%A2tel.jpg) and
[east side in 2026](https://commons.wikimedia.org/wiki/File:Rue_du_Ch%C3%A2teau_(Neuch%C3%A2tel).jpg).
Window sizes, ornaments, tables, lantern positions and colours are
interpreted. The author's own photographs were also checked for the shutters,
fountain and street approaches. The restaurant and hotel lettering is drawn
in the viewer. No reference photographs are included.
Bench positions and orientations come from the same local transforms as
the rendered seats. The seat surface is 0.522 m above the model origin.
Occupancy, clearance distances and animation timing are illustrative.
The existing SWISSIMAGE centre crop provides the ground classification.
The material uses procedural colour variation at all scales. The [city’s guide to permeable surfaces](https://www.neuchatelville.ch/fileadmin/sites/ne_ville/fichiers/Sortir_et_decouvrir/040500_Neuchatel_Guide_RevetementsPermeab-150704.pdf)
and [Jeunes-Rives nature description](https://www.neuchatelville.ch/sortir-et-decouvrir/nature/parc-des-jeunes-rives/cote-nature)
provide regional references. Slab bevels, seed heads and individual stones
are procedural approximations. No parcel-by-parcel survey was made.

### Central lakefront gardens

Using the OpenStreetMap extract below (© OpenStreetMap contributors, ODbL),
reviewed parks 43317560 and 50838850, six gardens (104032571, 138989535,
138989539, 961702703, 979817184 and 1148450941), four lawns (995411456,
1314241291, 1314241295 and 1314241296), hedge 961883579 and flowerbed
980824363. The hedge is shortened at the ends and the flowerbed follows
a simplified centreline. The circular planting on Quai Ostervald follows
the mapped shape, shifted 4.55 m west and 3 m south to clear the modelled path. Other planting lines, heights and flower colours are
illustrative summer details on the centre crop, including at Collège Latin.
The [Mont-Blanc gardens](https://www.neuchatelville.ch/parcs-et-promenades/esplanade-du-mont-blanc)
have seasonal beds. The [Jeunes-Rives beach](https://www.neuchatelville.ch/sortir-et-decouvrir/nature/parc-des-jeunes-rives/cote-plage)
has open recreation areas. Photos and municipal descriptions inform the
character of the planting only. No images were imported.

The basin at Collège Latin follows [OpenStreetMap way 35434400](https://www.openstreetmap.org/way/35434400)
from that extract (© OpenStreetMap contributors, ODbL). Its long axis is
16.3 m and the width is 8.3 m. Rounded corners follow the illustration in
the [municipal competition brief, figure 1](https://espazium.s3.eu-central-1.amazonaws.com/files/2025-09/Cahier_des_charges_College_latin_phase_1_DEF.pdf#page=1).
For this design the basin is shifted 5.7 m toward the façade along the
short axis to centre it on the forecourt. The compacted sand, four facing
benches, rim profile, flowing sprays and symmetrical beds are illustrative.
Four of nine lawn benches are retained. Twelve illustrative low shrubs
sit within 4 m square grass patches clear of the formal beds.
No image data is included.

### Furniture in uncovered centre patches

© OpenStreetMap contributors, ODbL. The 26 December 2026 [map extract](https://api.openstreetmap.org/api/0.6/map?bbox=6.926,46.989,6.944,46.997)
covers the old town and waterfront. Project node centres with the LV95
conversion in `src/app/location.ts` and select occupied one-metre cells
in the courtyard mask before rounding to decimetres. The derived coordinates
are in `src/ground/courtObjects.ts`. Avoid duplicating existing seats,
including the custom quay rows. The lookup includes benches, bollards,
bins, lamps, fountains, drinking water and bicycle parking. Tree nodes
were omitted because the viewer already has survey vegetation.

Rack angles follow nearby pavement. The rack near Collège Latin is shifted
0.5 m toward the façade to clear the modelled road. The hoop count uses two bicycle
spaces per stand, rounded up. Individual bicycles, fountain profiles,
finishes, seat headings without a recorded direction, drainage slots and
flowers are illustrative. No site-by-site photographic survey is implied.

### Trésor, Bassin, Chavannes and Neubourg paving

Checked 29 December 2026. The author's photographs show transverse slabs and a single stone channel on Trésor, a dark landing below the Chavannes steps and a change from grey blocks to smaller mixed ochre and grey setts with pale joints beside the Neubourg murals.
Compare [Halles and Trésor](https://commons.wikimedia.org/wiki/File:Place_des_Halles_-_Rue_du_Tr%C3%A9sor_-_Neuch%C3%A2tel_-_panoramio.jpg) (apollo13, 2010, CC BY 3.0), [Chavannes](https://www.photos-neuch.net/Neuch/chavannes.html) (2004 mural, © P. Kohler) and [Bassin](https://www.photos-neuch.net/Neuch/rue_bassin.html) (undated, © J.-C. Vuilleumier), and the [city's description of paved Neubourg](https://www.neuchatelville.ch/sortir-et-decouvrir/centre-ville/les-fresques).
Visual references only. The existing local metre axes of ways 26202606, 31131506 and 31132515 (© OpenStreetMap contributors, ODbL) guide the patterns.
The 42 cm Trésor drain, 24 × 16 and 14 × 12 cm Neubourg blocks, colours, bond, Chavannes sill and alignment of the Treille border ends with the Bassin drain are estimates. No heights were inferred from photographs.
### Asphalt footways above the centre, 29 December 2026

© OpenStreetMap contributors ([ODbL](https://www.openstreetmap.org/copyright)).
The sidewalk surface tags on [Rue des Sablons](https://www.openstreetmap.org/way/24960004/history/32)
and [Avenue de la Gare](https://www.openstreetmap.org/way/32017342/history/27)
specify asphalt on both sides, then on the [right towards the station](https://www.openstreetmap.org/way/27179607/history/43).
The model matches these to uninterrupted kerb runs by position, width and direction
in local metres (LV95 east minus 2561200, 1204500 minus north).
The author's photographs and SWISSIMAGE (© swisstopo, consulted 29 December, flight date unknown)
give context only. The grey tone, grain, seal and precise limits are estimates.
The kerb section and heights are unchanged.

### West quay stair, 31 December 2026

Steps [1125608203](https://www.openstreetmap.org/way/1125608203) (© OpenStreetMap contributors, ODbL)
are mapped as one 11.4 m line at the foot of the west quay wall of the port.
A photograph by the author (2015, kept outside the project) shows a straight
granite flight against that wall, its foot at the north-west end beside the
boat hire, a landing level with the promenade and people going down beyond it.
[swissALTI3D](https://www.swisstopo.admin.ch/en/height-model-swissalti3d) 2021
at 2 m (© swisstopo), read along the mapped line, rises from 2.3 to 4.5 m
above the lake over the first 5 m, stays there for 3 m and falls to 2.2 m
by 13 m: two flights that meet on a landing. SWISSIMAGE (© swisstopo,
consulted 31 December 2026) hides the place under a tree.
The stair is drawn so: two flights of eighteen risers of 16.8 cm and 29 cm
treads, from the lower quay at 1.9 m to a 1.9 m landing at 4.93 m, the
levels of the quay and street in `portEast.ts`. Approximations: the line is
moved 0.85 m inland to stand on the modelled wall, the south foot lies 1.4 m
past the mapped end, and the riser count, the landing and the whole south
flight are inferred from the 2 m heights. No railing is drawn. The rule is
in `waterfrontWays.ts`; `citySteps.ts` now builds a measured flight from its
foot where the levels fall in the mapped direction.

### Quai Léopold-Robert walk and Faubourg du Lac footways, 31 December 2026

Walk [373752986](https://www.openstreetmap.org/way/373752986) passes a court
about 2 m lower at local (945, −360). swissALTI3D 2021 at 2 m gives the walk
4.69 m above the lake at 20 m before its ninth point, 4.58, 4.46, 4.22 and
4.12 m at every 4 m after it, 3.90 m at that point and 3.78 m at the next,
read on the inland half, where the drop does not blur the cells. The walk
keeps those heights (`rim`), with a face to the 4 m ground on the court side.
The court's own edge, wall and floor are not drawn.

Footways [1516925351](https://www.openstreetmap.org/way/1516925351) and
[1516181873](https://www.openstreetmap.org/way/1516181873) are mapped 4 to
5 m from the axis of Faubourg du Lac, on both sides, between local x 617 and
754. SWISSIMAGE (© swisstopo, consulted 31 December 2026) shows one pavement
at the kerb on each side as far as (733, −441); trees hide the rest of the
bend. The street draws those pavements itself, so the two ways are left out
and path [1516925347](https://www.openstreetmap.org/way/1516925347) is
continued 6.7 m along the mapped pavement to start on it.
