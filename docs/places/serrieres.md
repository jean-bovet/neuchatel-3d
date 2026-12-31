# Serrières

Start at [Suchard](http://127.0.0.1:5173/#suchard) on the high road, descend into the [vallon](http://127.0.0.1:5173/#vallon) and look upstream at the [rail viaduct](http://127.0.0.1:5173/#viaduc). The [minaret](http://127.0.0.1:5173/#minaret) overlooks the same group of buildings. All four original links and stage numbers are preserved.

## What the measurements establish

Coordinates are local metres east and south of LV95 E 2,561,200 N 1,204,500. Add 429 m to local heights for elevations in LN02. See [data rights](../../LICENSES.md) for © swisstopo and © OpenStreetMap contributors.

- The swissBUILDINGS3D walls and roof triangles of C0A015B5 give the west eave a rise of 0.50 m from (−1935.74, 809.38) to (−1921.52, 827.21). The ridge reaches roughly 467.6 m LN02 and the tower apex 470.7 m. The upstream wing 3E62E68A has a river-facing eave at 465.75 m. Bay spacing, segmental heads, steel casements, loading doors, rainwater pipes and roof trims are interpretations. SWISSIMAGE was used to check the relative positions of roof breaks, water and decks.
- The four centreline points follow [La Serrière, way 40703471](https://www.openstreetmap.org/way/40703471) between covered ways 114187554 and 40703478. The 17 December 2026 OSM extract was aligned locally to the upstream service bridge node on 1150178131 using a tangent-plane approximation with LV95 grid convergence. The other bridge endpoint and the high road agree with the bundled projected lines within a few centimetres. Underground reaches are omitted. Water levels, ripples, channel width, retaining walls, coping and the two dark portals are illustrative.
- The lane follows 158080366. The crossing follows 1150178131. The elevated road and south footway follow 40704995 and 1541264841. [Federal terrain samples](https://api3.geo.admin.ch/rest/services/height?easting=2559242&northing=1203689) put the western service approach near 445.6 m and the two high road approaches near 455.7 and 456.4 m. Deck thicknesses, supports and transitions are estimated.
- Rue des Usines crosses the valley on slabs of its own, not on the street network: one from the bend to (−1985, 773), the lane beside the channel, and one from (−1950, 819.5) under the high road. Their levels are estimated separately and left a lip where they met: 6 cm at the first join and 10 cm at the second, up to 13 cm on the pavement. The upstream slab now ends 6 cm lower. The downstream one starts at the level of the lane beside the channel and returns to its estimated levels over 8 m of road, 7% there against 5.7% before. That puts it about 0.3 m above swissALTI3D at the join, as the lane beside the channel already is. The upstream pavement ends in the open and comes down to the asphalt over its last 1.2 m. Parapets, channel, decks and ground are unchanged. `tests/unit/usinesJoins.test.mjs` checks both joins.
- Between that lane and the houses the street runs on to the walls, from (−1988, 775) to (−1957, 816). [SWISSIMAGE](https://wms.geo.admin.ch/?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ch.swisstopo.swissimage-product&STYLES=&CRS=EPSG:2056&BBOX=2559190,1203660,2559270,1203740&WIDTH=1200&HEIGHT=1200&FORMAT=image/jpeg) shows it paved there, and swissALTI3D (2021) keeps street level up to the façades, about 0.1 m above the lane. The wall lines come from swissBUILDINGS3D. The two yards between the houses are paved as far as the ground meets the street, an approximation. The street hides the lower part of the interpreted industrial windows, whose bays start at the base of the surveyed walls: 0.8 to 1.6 m of the lowest row stays above it. At the south corner of the upper house, near (−1974, 797), seven swissALTI3D samples take in the building and rose up to 1 m through the paving. `serrieresGrade.ts` seats them just under the street, at 17.6 to 17.95 m, between its level and that of the yard. This is an approximation: four of them lie under the house, whose walls reach down to 15.5 m.
- The two pavements at the top of Rue Guillaume-Farel start in the open near (−1944, 879), where the lane between the houses ends. A plain wall closes the start of each. Its finish and thickness are approximate.
- The walk beside the railway follows 169825402, with west access along 1104427597 and 169825395. Its north alignment and approximate clear width follow the [City’s 2021 proposal, sections 3.3–3.7](https://www.neuchatelville.ch/fileadmin/sites/ne_ville/fichiers/votre_commune/CG_NEO/CG_NEO_rapports_objets/21-025_Rapport_concernant_une_demande_de_credit_pour_le_remplacement_de_la_passerelle_attenante_au_viaduc_ferroviaire_de_Serrieres.pdf). Brackets, stair flights and landings are schematic. The proposal does not establish the current as-built layout.

## A5 east portals

At x = −1858.57, z = 1014.91 and 1025.44, the [road axis and terrain samples](../sources.md#road-and-railway-heights-december-2026)
support a common 431.43 m LN02 pavement. This averages the two swissTLM3D
2026-02 axes (431.447 and 431.417 m) and lies between the exposed
swissALTI3D 2021 samples 3–5 m outside (431.24–431.29 and 431.66–431.73 m).
The 5 m asphalt joins stay level. The camera blends out the 115 mm paving
lift over those joins. The first two ground intervals (5.71 m) sit just
under the asphalt. Within 6.5 m of the projected approaches the following
grid rows are trimmed to a 4.5% rise for up to 39 m from the lip, leaving
the bank beside the Quai Jeanrenaud in place. These are estimates.

The east lintels rise with the pavement. The wall overlaps them by 6 cm
while its crest and the paths stay put. A straight 4.25% descent along x
reaches the existing 429.05 m low section 56 m inside, with one extra
point per OpenStreetMap alignment. The profile is inferred. The two check
points 4.22 and 7.02 m inside are outside the upper roadway. Their new
levels are 431.25 and 431.13 m. The actual crossing still requires over
0.65 m between the A5 vault and the Quai Jeanrenaud pavement. The western
approach, summit and west portals retain their earlier profiles.

## Local grading and checks

The 20 m terrain grid spans both banks. Sixteen support elevations in the valley are adjusted in memory before blending the Serrières tile. The 2 m inset is trimmed within 10 m of the open channel. This affects terrain, camera floor and ground-following details in the same cells. The source grids remain unchanged.

Run `node scripts/check-serrieres.mjs` after `npm ci`. It samples the generated water triangles every quarter metre along five lines, compares the rendered terrain and casts rays toward the service bridge. It also checks the lower lane beneath the high road for terrain intrusions. The sampled minima are 0.30 m between the terrain and water surface and 3.20 m from the water to the underside of the crossing. These results describe the model only. Photographs, raw extracts and inspection renders stay outside the project. The mapped coordinates in the TypeScript modules are included in the map source download under ODbL.
