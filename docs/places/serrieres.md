# Serrières

Start at [Suchard](http://127.0.0.1:5173/#suchard) on the high road, descend into the [vallon](http://127.0.0.1:5173/#vallon) and look upstream at the [rail viaduct](http://127.0.0.1:5173/#viaduc). The [minaret](http://127.0.0.1:5173/#minaret) overlooks the same group of buildings. All four original links and stage numbers are preserved.

## What the measurements establish

Coordinates are local metres east and south of LV95 E 2,561,200 N 1,204,500. Add 429 m to local heights for elevations in LN02. See [data rights](../../LICENSES.md) for © swisstopo and © OpenStreetMap contributors.

- The swissBUILDINGS3D walls and roof triangles of C0A015B5 give the west eave a rise of 0.50 m from (−1935.74, 809.38) to (−1921.52, 827.21). The ridge reaches roughly 467.6 m LN02 and the tower apex 470.7 m. The upstream wing 3E62E68A has a river-facing eave at 465.75 m. Bay spacing, segmental heads, steel casements, loading doors, rainwater pipes and roof trims are interpretations. SWISSIMAGE was used to check the relative positions of roof breaks, water and decks.
- The four centreline points follow [La Serrière, way 40703471](https://www.openstreetmap.org/way/40703471) between covered ways 114187554 and 40703478. The 17 December 2026 OSM extract was aligned locally to the upstream service bridge node on 1150178131 using a tangent-plane approximation with LV95 grid convergence. The other bridge endpoint and the high road agree with the bundled projected lines within a few centimetres. Underground reaches are omitted. Water levels, ripples, channel width, retaining walls, coping and the two dark portals are illustrative.
- The lane follows 158080366. The crossing follows 1150178131. The elevated road and south footway follow 40704995 and 1541264841. [Federal terrain samples](https://api3.geo.admin.ch/rest/services/height?easting=2559242&northing=1203689) put the western service approach near 445.6 m and the two high road approaches near 455.7 and 456.4 m. Deck thicknesses, supports and transitions are estimated.
- The walk beside the railway follows 169825402, with west access along 1104427597 and 169825395. Its north alignment and approximate clear width follow the [City’s 2021 proposal, sections 3.3–3.7](https://www.neuchatelville.ch/fileadmin/sites/ne_ville/fichiers/votre_commune/CG_NEO/CG_NEO_rapports_objets/21-025_Rapport_concernant_une_demande_de_credit_pour_le_remplacement_de_la_passerelle_attenante_au_viaduc_ferroviaire_de_Serrieres.pdf). Brackets, stair flights and landings are schematic. The proposal does not establish the current as-built layout.

## Local grading and checks

The 20 m terrain grid spans both banks. Sixteen support elevations in the valley are adjusted in memory before blending the Serrières tile. The 2 m inset is trimmed within 10 m of the open channel. This affects terrain, camera floor and ground-following details in the same cells. The source grids remain unchanged.

Run `node scripts/check-serrieres.mjs` after `npm ci`. It samples the generated water triangles every quarter metre along five lines, compares the rendered terrain and casts rays toward the service bridge. It also checks the lower lane beneath the high road for terrain intrusions. The sampled minima are 0.30 m between the terrain and water surface and 3.20 m from the water to the underside of the crossing. These results describe the model only. Photographs, raw extracts and inspection renders stay outside the project. The mapped coordinates in the TypeScript modules are included in the map source download under ODbL.
