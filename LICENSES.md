# Software and data rights

The MIT license in LICENSE covers original Neuchâtel 3D software, shaders and documentation. Map features embedded in software, third-party material, photographs and rendered views retain their applicable terms. Keep these notices with redistributions.

Phone copies under /phone/ include resized WebP versions of the aerial images and frieze. Experimental builds may also include full-resolution, logarithmically encoded WebP copies of the three Poly Haven panoramas. The same source credits and terms apply to each copy.

## Maps

© OpenStreetMap contributors, https://www.openstreetmap.org/copyright

The OpenStreetMap extracts and adapted map databases in this release are available under the Open Database License 1.0 (ODbL).
https://opendatacommons.org/licenses/odbl/1-0/

The viewer's Data credits page offers the map source at /map-source.json without charge. The files object contains JSON records, text sources and binary files as base64. Paths match the source tree. The repository also provides these files directly.

OpenStreetMap contributions include the following features under public/data and src.

- geography.json and terrain-core.json contain mapped water masks. Geography also includes roads, rail, parks and water outlines.
- traffic-network.json contains the directed road and cycle network, access tags and turn restrictions from Swiss Overpass (1 January 2027), and the first metres of driveways, parking aisles and garage entrances with the sizes of car parks (2 January 2027). ODbL 1.0 also covers route geometry derived from this network.
- vegetation.json, historic-surfaces.json, shore-distance.bin and its metadata contain mapped vegetation, surfaces and shoreline distances.
- distant-water-mask.bin and distant-terrain.json include regional lake coverage.
- hill.json, hill-heights.bin and hill-paving.png combine mapped streets, stairs, retaining walls and paving boundaries with interpreted grading and terrain. district.json and landmarks.json use mapped planting constraints and landmark matches.
- Mapped coordinates and tags embedded in TypeScript, including src/places/jardinData.ts, carry the same ODbL terms. Rendering logic remains MIT.

The scripts directory includes the geographic transformations. Extracts were clipped, projected to LV95, and converted to local metres or raster masks. The release includes the actual derived data because live map queries can change. Swiss measurements, textures and original visual approximations in mixed files retain their separate terms.

## Scheduled buses

Bus timetable processed by Neuchâtel 3D · https://opentransportdata.swiss

public/data/transn.json contains planned transN services from [Swiss GTFS Static 2027](https://data.opentransportdata.swiss/dataset/timetable-2027-gtfs2020). The feed supplies stops and times. Street paths between stops are estimates. Timetable data retain the [platform terms](https://opentransportdata.swiss/de/terms-of-use/) separately from ODbL and MIT, including when matched to roads. Credit the source, identify the processor and refresh at the source frequency (§5).

## Swiss buildings, terrain, vegetation and imagery

Covered road profiles, crossing checks and the lane, walks and steps at Vauseyon use swissTLM3D 2026-02 (© swisstopo), under the free geodata terms below. See docs/sources.md.

Source: FOEN / BAFU, Forest mix rate NFI. The inferred conifer flags in vegetation.json use the [31 October 2023 forest mixture grid](https://data.geo.admin.ch/api/stac/v1/collections/ch.bafu.landesforstinventar-waldmischungsgrad). [Free use with source attribution](https://opendata.swiss/en/terms-of-use/#terms_by).

The green channel of shore-distance.bin uses lake-bed heights from [swissBATHY3D](https://www.swisstopo.admin.ch/en/height-model-swissbathy3d), Lake Neuchâtel 2020, © swisstopo, under the free geodata terms below. The lake mask and distance channel use OpenStreetMap under the ODbL above.

City trees in vegetation.json use 22 swissSURFACE3D 2025 tiles (© swisstopo) and mapped trunks (ODbL). See scripts/city-trees.py. The rail heights in src/moving/funicularLine.ts use swissSURFACE3D 2025, and the hill in distant-terrain.json swissALTI3D 2021 (© swisstopo). See scripts/funicular-line.py. The plan of the Écluse–Plan funicular in src/moving/ecluseLine.ts is from OpenStreetMap (ODbL), and its rail and bank heights use swissALTI3D 2021 (© swisstopo). See scripts/ecluse-plan-line.py.

Street names, house numbers and entrance points in public/data/addresses.json are from the [Official directory of building addresses](https://www.swisstopo.admin.ch/en/official-directory-of-building-addresses), © swisstopo, 17 December 2026. The local extract uses the same free geodata terms below, and so does public/data/building-status.json, which joins these addresses to the surveyed buildings. The construction years and periods in that file are from the [Federal Register of Buildings and Dwellings](https://www.housing-stat.ch/fr/data/supply/public.html), Federal Statistical Office, 29 December 2026, corrected by the documented dates in docs/notes/building-dates.json. Neighbourhood shortcuts are editorial viewpoints, not administrative boundaries.

© swisstopo. Buildings and heights use swissBUILDINGS3D and swissALTI3D. SWISSIMAGE supplies aerials and inferred roof colours (2023). Regional heights use swissALTIRegio. Retain the full provider statement in public/data/REGIONAL_CREDITS.txt. See public/data/REGIONAL_IMAGERY.md for the regional mosaic.
https://www.swisstopo.admin.ch/en/terms-of-use-free-geodata-and-geoservices

## Historical views

The reconstruction draws on Swiss National Library prints (GS-GRAF-ANSI-NE and Gugelmann, public domain), photographs from the Archives de l’État de Neuchâtel (public domain or [CC BY-SA 2.0 France](https://creativecommons.org/licenses/by-sa/2.0/fr/) by file) and Walter Mittelholzer’s aerials (1919 and 1925, ETH-Bibliothek Zürich, Bildarchiv, Public Domain Mark) via Wikimedia Commons. It also uses facts from [J. Amossé et al., Mille ans d’extension urbaine à Neuchâtel](https://doi.org/10.5169/seals-515562) (2014). No photographs, prints or figures from these sources are distributed. See [individual records and terms](docs/sources.md#further-historical-sources).

[Place Pury](docs/history-lost.md) · V. Callet-Molin, Ville de Neuchâtel (2017) and INSA Neuchâtel, p. 255, fig. 203–204. Original models. No images reproduced.

The [early illustrations](docs/history-early-views.md) are original schematics based on published descriptions and scholarship, including SHAN, MahN H 840, the Galeries de l’histoire guide, Isère 1G11, the Lausanne charter copy, DHS and J. Bujard. No facsimile, museum model or scaled geometry is reproduced. The [route evidence notes](docs/history-road-evidence.md) distinguish dated openings from map observations and inferred alignments.

SWISSIMAGE HIST 1946 © swisstopo supplies the comparison via the [federal tile service](https://www.geo.admin.ch/en/general-terms-of-use-fsdi/) on demand. No historical photographs are bundled. The port plan in src/history/waterfront/trace.ts is an interpretation of this imagery under the [swisstopo terms](https://www.swisstopo.admin.ch/en/terms-of-use-free-geodata-and-geoservices). Heights and appearance are illustrative.

The 1850 shoreline uses the [Ostervald survey of 1838–45](https://sitn.ne.ch/geoshop2_api/metadata/carte_ostervald/html/), © 2026 SITN – http://www.ne.ch/sitn. The viewer includes a static excerpt under [SITN general conditions §3.1](https://sitn.ne.ch/web/conditions_utilisation/Conditions_Generales.pdf#page=3). The underlying cantonal dataset is excluded from the source offer. The 1860 Dufour detail © swisstopo is used under the [free geodata terms](https://www.swisstopo.admin.ch/en/terms-of-use-free-geodata-and-geoservices).

The pre-1946 port and street chronology draws on the City of Neuchâtel's report 25-013 and 2018 minutes, Jean-Pierre Jelmini's city history, SHAN's Images du patrimoine and Claire Piguet's INSA Neuchâtel (2000). See [waterfront](docs/time-shore.md) and [transport](docs/time-streets.md) for individual references and estimates.

Dates for 1826–1872 draw on [three town plans](docs/history-plans-1826-1872.md) by Renard and Colin (1826, MahN), L. Mayor-Déglon (1861) and R. Offenhäuser (1869–72), as published in P. Allanfranchini, *Neuchâtel 1642–1942*, pp. 8, 10–11. Facts only. No images reproduced.

The [Seyon reconstruction](docs/history-seyon.md) draws on the City’s Galeries de l’histoire guide, SHAN’s catalogue entry for F.-W. Moritz’s Le pont-neuf and Le passé capricieux du Seyon.

The [western bay and early lakefront](docs/history-1776-shore.md) use INSA Neuchâtel pp. 141–142 and 174–178, the City’s report 25-013 p. 2, and SHAN’s account of the dried harbour. The shoreline between observations is estimated.

The 1776 reconstruction uses three published reproductions of David Colin’s plan (Archives de la Ville de Neuchâtel): the [town centre in Jacques Bujard, fig. 1](https://books.ub.uni-heidelberg.de/propylaeum/catalog/view/1281/2203/106912), from the copy reduced by the Bureau des travaux publics in 1922, the [Place des Halles in Philippe de Reynier](https://www.montmollin.ch/pub/genealogie/Reynier.pdf#page=32) and the [DuPeyrou promenade in Claire Piguet, INSA, fig. 46](https://www.montmollin.ch/pub/histoire/INSA-Neuchatel.pdf#page=42). The [1776 shore](docs/history-1776-shore.md) uses positions read from the first. No scans are distributed. See [buildings](docs/history-1776-buildings.md) and [streets](docs/history-1776-streets.md) for sources and interpretation.

The [1769 scene](docs/history-1769.md) uses facts from J.-J. Berthoud's bird's-eye plan (1769, MahN H 1151, and its lithograph) and from Patrice Allanfranchini, *Neuchâtel 1642–1942, Trois siècles d'iconographie*, entries 19, 21 and 22. No image of either is distributed.

Ostervald (© 2026 SITN – http://www.ne.ch/sitn) informs the estimated early shore and eastern approaches. The Siegfried atlas, SWISSIMAGE HIST 1946, [LUBIS aerials from 1935 and 1946](https://www.swisstopo.admin.ch/en/application-lubis-viewer) and swissBUILDINGS3D (© swisstopo), the Wagner & Debes plan and municipal accounts inform [lost buildings](docs/history-lost.md), streets, station approaches and the Maladière harbour. Modern road alignments © OpenStreetMap contributors. The source and licence terms below and above also apply to these interpretations.

The [station and stadium reconstruction](docs/history-venues.md) uses reports from L’Impartial and L’Express and visual references by Claude Rapp, Tribune Nord and Tribune Sud, 24 April 2004 ([CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)). No photographs or articles are distributed.

The Maps viewer includes cropped, compressed extracts with separate trace overlays. The [Siegfried atlas](https://www.swisstopo.admin.ch/en/siegfried-map), sheet 309 (1885, 1901 and 1918) © swisstopo, is used under [Opendata BY](https://www.swisstopo.admin.ch/en/terms-of-use-free-geodata-and-geoservices). The [1905 Neuchâtel plan](https://archive.org/stream/02491087.5441.emory.edu/02491087_5441#page/n370/mode/1up) by Wagner & Debes in Karl Baedeker is a public-domain print from Emory University via Internet Archive Book Images. See [town plan and registration](docs/time-blocks.md) for scan provenance. Modern street selections use © OpenStreetMap contributors under ODbL.

Construction periods and years in public/data/history-ages.json, public/data/time-blocks.json and src/history/blocks/periods.ts use the [Federal Statistical Office, Federal Register of Buildings and Dwellings](https://www.housing-stat.ch/fr/data/supply/public.html), Neuchâtel, 29 December 2026. Commercial and non-commercial reuse requires attribution with author, title and link. Roof outlines use swissBUILDINGS3D © swisstopo. The lake outline and mapped streets use OpenStreetMap contributors under ODbL. The animated shore and port interpret SWISSIMAGE HIST 1946 and trees use swissSURFACE3D © swisstopo. Intermediate dates and growth are illustrative. The map source includes the derived data and processing code.

## Images

Gabd, Château de Neuchâtel blasons, 1 May 2008. The photograph (public/assets/hochberg-gabd.jpg) and adapted frieze (crop, perspective correction and contrast adjustment) are licensed under CC BY-SA 3.0.
https://commons.wikimedia.org/wiki/File:Ch%C3%A2teau_de_Neuch%C3%A2tel_blasons.JPG
https://creativecommons.org/licenses/by-sa/3.0/

Pedestrians use CC0 MakeHuman system assets fitted with MPFB 2.0.18. See https://static.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html.

Poly Haven distributes the three sky panoramas under CC0 1.0. See public/assets/README.md for authors, original files and hashes.
https://polyhaven.com/license

The README preview depicts © swisstopo and © OpenStreetMap contributors, with lighting from Poly Haven. Preserve visible data credits and any applicable image notices when sharing renders.

The link preview (public/share.jpg), the larger pictures of the place pages under public/places/large, which are also their link previews, the pictures of places under docs/ and videos recorded with scripts/record-flight.mjs are renders of this viewer using the same survey, map and lighting sources. They carry the data credits in the picture. The closing card of a video adds the frieze credit and the regional source statement.

The small WebP thumbnails directly under public/places are renders of this viewer using the same survey, map and lighting sources. The Places dialog and the list of places display the credits alongside them.

## Original models

Noam Bovet modelled the Collégiale, Château and Hochberg terrace details in Blender from the contributors' own photographs. The selected geometry (src/buildings/collegiale-blend.mesh.bin, src/ground/hochberg-terraces.mesh.json, src/buildings/milestone33Porch.ts and the leaf shapes in src/ground/foliageGeometry.ts) is original work covered by the MIT license in LICENSE. It contains positions and indices only: no textures, photographs or image data. It is fitted to the surveyed buildings and is not derived from OpenStreetMap, so it is not part of the map source download. See docs/sources.md.

## Libraries

Three.js (MIT) and SunCalc (BSD-2-Clause) are bundled in the viewer. The build includes their full installed license texts in NOTICES.txt alongside this document and the regional provider credits.
