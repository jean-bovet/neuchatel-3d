# Roof geometry audit

Run from the repository root with Python 3.12 or newer. Only the standard library and packaged survey are needed.

```sh
python3 -m unittest discover -s tests -p test_roof_audit.py
report=$(mktemp)
python3 scripts/validate-buildings.py --packaged-only > "$report"
head -3 "$report"
grep 'ID_D58A6DDD' "$report"
grep '"kind":"possible_hole"' "$report" | grep '"wall_edges":0'
```

The first three lines summarize the audit. Each line starting with `{` is a JSON finding with the full building ID. `ENH` locates its first vertex in LV95 east, north and LN02 height (metres). `xyz_mm` gives local east, up and south in millimetres, relative to 2561200, 1204500, 429 m. Face indices start at zero within the building's roof range. For a seam the four points describe two segments. For a branched boundary they list connected vertices in traversal order, without implying a closed polygon.

The existing buffer checks still run. Omit `--packaged-only` to also compare the original 144 sample vertices when the CityGML archive is available. Roof findings never change the exit code or rewrite geometry. The fixtures and audit run separately from the site checks.

## Reading the results

The source is the packaged swissBUILDINGS3D survey (© swisstopo, see [rights](../LICENSES.md)). The packaged mesh on 28 December 2026 has 92,458 roof triangles in 3,863 buildings including 54 without walls. The 20 post records contain no roofs. The SHA-256 of `public/data/buildings.bin` is `77716c98bc8d757c19598c79fff2a7f3b1fef0b54b15d87a16a423ea17a0a0d9`.

The audit restores the integer millimetres used in preprocessing by rounding each float to the nearest millimetre. This absorbs float32 storage noise. It never welds distinct millimetre positions or joins buildings. Tests use 3D coordinates except for containment in plan.

**Confirmed geometric defects.** There are no zero-area triangles (zero cross product) and 13 redundant triangles in seven buildings. A duplicate has exactly the same three points and cyclic winding. Counts of extra copies by ID prefix are D58A6DDD (2), 73AFA351 (1), D723C544 (3), 1185E12D (3), CA50C56B (2), C38913CF (1) and E57F5DF0 (1). At E 2559752.459, N 1203959.563, H 476.384, D58A6DDD face 39 repeats face 8. Face 41 repeats face 9. These observations establish redundancy in the packaged mesh. They do not establish its source or a visible rendering fault.

**Review candidates.** There are 1,921 findings in 733 buildings. Categories can overlap. Zero-area faces and all but the first coincident face are excluded from subsequent tests so they cannot multiply edge findings.

| Finding | Count | Interpretation |
| --- | ---: | --- |
| Opposite copy | 6 | Same vertices with reversed winding. A sheet may have an underside. |
| Tiny | 29 | Positive area under 100 mm² (1 cm²), measured as half the cross product length. Inspect for slivers. |
| Downward | 1,331 | Unit normal y below −0.05. Vertical returns and near-vertical slopes with absolute y ≤ 0.05 (within about 2.9° of vertical, 306 faces) are exempt from this sign test. |
| Same direction | 54 | Both incident faces traverse the shared edge the same way. |
| Shared by many | 73 | More than two faces incident to one edge. Check for intersecting roof parts. |
| Near seam | 114 | Two boundary segments each at least 100 mm long with corresponding endpoints within 10 mm in either order. This looks for centimetre-scale gaps without treating very short tips as seams. |
| Branched or open | 80 | A connected boundary has a vertex with degree other than two. Touching outlines can do this. |
| Possible hole | 234 | An inner rim has incomplete wall support. 184 have some matching edges and 50 have none. |

Within each building, 95,475 edges have two opposite uses. The 86,025 edges used once are grouped into boundaries within each sheet connected by shared edges. This keeps a separate dormer above a roof from looking like a hole. A simple ring is internal when every vertex lies inside another ring of that sheet by eastward ray crossing in plan. Outer outlines count as eaves (9,436) or open shelter rims (59), even with an overhang. An inner ring sharing every edge with wall triangles counts as a courtyard or other walled opening (84). These are geometric interpretations. A single building may have many rims.

## Examples checked against the mesh

- 59285175 consists of two roof triangles with one shared diagonal and four exposed edges. It has no walls. Its open perimeter is expected.
- 7869927C has five exterior outlines and one inner ring with matching walls all around. In contrast A6268BFB has nine wall matches on eleven edges at E 2562349.287, N 1204960.360. The viewer explicitly models an opening here (see `src/buildings/buildings.ts`). Keep it in review as a likely intentional opening without an ID exemption.
- 54E38C22 faces 6 and 29 coincide with opposite winding. B780834D face 40 has area 5 mm² but is nonzero. At 02354E57 two edges share one endpoint and differ by 10 mm south at the other. None proves a missing triangle.

For visual review start with the 50 unsupported rings and check adjoining roofs, skylights and wall segmentation before proposing a repair. Containment can misread folded or overlapping surfaces. A missing face at the perimeter can look like an eave. Split segments, larger gaps and intersections need separate investigation. The audit cannot certify watertightness. Keep it advisory until the cases have been compared with source geometry and imagery.
