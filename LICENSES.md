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
- vegetation.json, historic-surfaces.json, shore-distance.bin and its metadata contain mapped vegetation, surfaces and shoreline distances.
- distant-water-mask.bin and distant-terrain.json include regional lake coverage.
- hill.json, hill-heights.bin and hill-paving.png combine mapped streets, stairs, retaining walls and paving boundaries with interpreted grading and terrain. district.json and landmarks.json use mapped planting constraints and landmark matches.
- Mapped coordinates and tags embedded in TypeScript, including src/places/jardinData.ts, carry the same ODbL terms. Rendering logic remains MIT.

The scripts directory includes the geographic transformations. Extracts were clipped, projected to LV95, and converted to local metres or raster masks. The release includes the actual derived data because live map queries can change. Swiss measurements, textures and original visual approximations in mixed files retain their separate terms.

## Swiss buildings, terrain, vegetation and imagery

Covered road profiles, crossing checks and the lane, walks and steps at Vauseyon use swissTLM3D 2026-02 (© swisstopo), under the free geodata terms below. See docs/sources.md.

Source: FOEN / BAFU, Forest mix rate NFI. The inferred conifer flags in vegetation.json use the [31 October 2023 forest mixture grid](https://data.geo.admin.ch/api/stac/v1/collections/ch.bafu.landesforstinventar-waldmischungsgrad). [Free use with source attribution](https://opendata.swiss/en/terms-of-use/#terms_by).

The green channel of shore-distance.bin uses lake-bed heights from [swissBATHY3D](https://www.swisstopo.admin.ch/en/height-model-swissbathy3d), Lake Neuchâtel 2020, © swisstopo, under the free geodata terms below. The lake mask and distance channel use OpenStreetMap under the ODbL above.

City trees in vegetation.json use 22 swissSURFACE3D 2025 tiles (© swisstopo) and mapped trunks (ODbL). See scripts/city-trees.py. The rail heights in src/moving/funicularLine.ts use swissSURFACE3D 2025, and the hill in distant-terrain.json swissALTI3D 2021 (© swisstopo). See scripts/funicular-line.py.

Street names, house numbers and entrance points in public/data/addresses.json are from the [Official directory of building addresses](https://www.swisstopo.admin.ch/en/official-directory-of-building-addresses), © swisstopo, 17 December 2026. The local extract uses the same free geodata terms below. Neighbourhood shortcuts are editorial viewpoints, not administrative boundaries.

© swisstopo. Buildings and heights use swissBUILDINGS3D and swissALTI3D. SWISSIMAGE supplies aerials and inferred roof colours (2023). Regional heights use swissALTIRegio. Retain the full provider statement in public/data/REGIONAL_CREDITS.txt. See public/data/REGIONAL_IMAGERY.md for the regional mosaic.
https://www.swisstopo.admin.ch/en/terms-of-use-free-geodata-and-geoservices

## Images

Gabd, Château de Neuchâtel blasons, 1 May 2008. The photograph (public/assets/hochberg-gabd.jpg) and adapted frieze (crop, perspective correction and contrast adjustment) are licensed under CC BY-SA 3.0.
https://commons.wikimedia.org/wiki/File:Ch%C3%A2teau_de_Neuch%C3%A2tel_blasons.JPG
https://creativecommons.org/licenses/by-sa/3.0/

Pedestrians use CC0 MakeHuman system assets fitted with MPFB 2.0.18. See https://static.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html.

Poly Haven distributes the three sky panoramas under CC0 1.0. See public/assets/README.md for authors, original files and hashes.
https://polyhaven.com/license

The README preview depicts © swisstopo and © OpenStreetMap contributors, with lighting from Poly Haven. Preserve visible data credits and any applicable image notices when sharing renders.

The link preview (public/share.jpg), the pictures of places under docs/ and videos recorded with scripts/record-flight.mjs are renders of this viewer using the same survey, map and lighting sources. They carry the data credits in the picture. The closing card of a video adds the frieze credit and the regional source statement.

The WebP thumbnails under public/places are renders of this viewer using the same survey, map and lighting sources. The Places dialog displays the credits alongside them.

## Original models

Noam Bovet modelled the Collégiale, Château and Hochberg terrace details in Blender from the contributors' own photographs. The selected geometry (src/buildings/collegiale-blend.mesh.bin, src/ground/hochberg-terraces.mesh.json, src/buildings/milestone33Porch.ts and the leaf shapes in src/ground/foliageGeometry.ts) is original work covered by the MIT license in LICENSE. It contains positions and indices only: no textures, photographs or image data. It is fitted to the surveyed buildings and is not derived from OpenStreetMap, so it is not part of the map source download. See docs/sources.md.

## Libraries

Three.js (MIT) and SunCalc (BSD-2-Clause) are bundled in the viewer. The build includes their full installed license texts in NOTICES.txt alongside this document and the regional provider credits.
