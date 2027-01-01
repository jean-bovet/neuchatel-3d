# Shared finishes of the historical city

The historical city draws its buildings with one wall material and one roof material. A **finish** names what a surface is made of, so the same few patterns serve every building and every year. [Issue #250](https://github.com/jean-bovet/neuchatel-3d/issues/250) coordinates the rollout. The code is in [finishes.ts](../src/history/blocks/finishes.ts).

## The set

| Finish | Pattern, in metres | Meant for |
| --- | --- | --- |
| `plain` | None. The default for every surface. | Anything whose material is unknown |
| `plaster` | Broad uneven washes | Rendered walls |
| `limestone` | Courses 0.38 high, blocks 0.95 long, staggered joints | Dressed stone |
| `timber` | Upright boards 0.16 wide | Boarded walls and sheds |
| `tile` | Courses 0.33 up the slope, tiles 0.2 wide | Clay roofs |
| `slate` | Courses 0.24 up the slope, slates 0.3 wide | Slate roofs |
| `copper` | Scales 0.3 wide with rounded lower edges | Domes and turrets |
| `iron` | Smooth | Painted frames, brackets and crests |
| `glass` | Lighter at a glancing angle | Glazing and glass canopies |

The sizes are typical values chosen for legibility, not measurements of any building.

## Rules

- **A finish shades, it never colours.** It multiplies the colour the surface already has. A finish cannot introduce a hue, so the dated colour evidence stays where it is recorded. Copper keeps the colour its building gives it in every year. No patina is assumed.
- **Name a material only when a source supports it.** A construction date does not date paint, windows, signs or repairs. Leave the surface `plain` otherwise and say in the code when a finish is an estimate.
- **The evidence legend wins.** With the legend on, every finish is switched off and the evidence colours show flat, as before.
- **No images.** The patterns are computed in the shader. Preparation downloads nothing more and moving the slider requests nothing. `tests/browser/check-history-cost.mjs` fails if it does.
- **Distance.** A pattern fades to its mean brightness when its smallest element shrinks to about two pixels, so distant roofs do not shimmer and the far view keeps its tone.
- **Phones** keep joints, courses, scales and glass. They skip the grain inside plaster and boards.

## Choosing a finish for a surface

Each vertex already carries one byte for the evidence level. The finish shares it: `surface(level, finish)` packs both and the survey costs no extra memory.

- A surveyed building is listed in [surveyFinishes.ts](../src/history/blocks/surveyFinishes.ts) in two steps: first a short list of named buildings, by the eight characters after `ID_` of the survey id, then the rule of a district. A finish covers the whole record: one front cannot differ yet. It may change with the year: a named building lists a finish, then a year and the finish from that year on, as in `['plaster', 1905, 'plain', 1991, 'plaster']`. The change is a switch at that year, not a fade. Each changing finish takes one of four slots, and the viewer tells the shader what each slot is in the current year: no vertex data is added or written again ([#281](https://github.com/jean-bovet/neuchatel-3d/issues/281)).
- A lost building in [lost.ts](../src/history/blocks/lost.ts) sets `finish` before drawing the faces it applies to.
- A model shared with the present city, such as [the Place Pury pavilion](../src/buildings/puryPavilion.ts), passes a finish with each panel. The present city ignores it.

A site that needs a material outside this set asks the integration owner in its issue. Shader, batching and budget changes stay with that owner.

## In use

| Site | Years | Finishes | Basis |
| --- | --- | --- | --- |
| Second tram pavilion, Place Pury | from 1912 | `copper` dome, `glass` canopy and bays, `iron` frame, brackets and crest | [INSA figure 204 and the present building](history-lost.md#tram-pavilions-at-place-pury) |
| First waiting room, Place Pury | 1902–1912 | `timber` walls, `glass` lights and openings, roofs `plain` | Estimate. Figure 203 gives the form, not the materials |
| Old town, roofs of buildings standing before 1850 | every year they stand | `tile` where the survey colour is tile | After the fire of 1450 the town ordered tiles in place of shingles and tile became general (Jelmini, *Neuchâtel 1011–2011*, 2010, pp. 270 and 299; ISOS Neuchâtel, 2008, p. 49). Which roof is tile follows the 2023 aerial image ([roof colours](sources.md#roof-colours)) |
| The same roofs | every year they stand | `slate` where the survey colour is slate | Estimate. No source found for slate in the old town |
| Old town, walls of houses standing before 1850 | every year they stand | `plaster` | The rule is sourced, each house is an estimate. The canton's account of the [Pierre jaune](https://www.ne.ch/themes/culture-et-patrimoine/patrimoine-bati/pierre-jaune): the stone was mostly covered with render before the 18th and 19th centuries. ISOS 2008, p. 57: yellow stone against pale render. Records wider than 35 m, ramparts and towers stay `plain` |
| Faubourg de l'Hôpital, walls of houses standing before 1850, from the Place de l'Hôtel-de-Ville to just short of the Rue de l'Orangerie | every year they stand | `limestone`, roofs `plain` | The rule is sourced for the street, each house is an estimate. "Nulle part ailleurs dans la ville la pierre jaune locale est plus présente que dans ces magnifiques façades" (ISOS 2008, p. 60). Dressed stone fronts at Faubourg du Lac 1–3, 7, 9 and 11 (INSA 7, 2000, p. 239). The author's own photographs show the fronts today. Number 22, rebuilt in 1898, stays `plain`. No source names a roof covering ([issue #282](https://github.com/jean-bovet/neuchatel-3d/issues/282)) |
| Beaux-Arts quarter, Évole, station area | – | `plain` | Read and left plain: the lake row of the Beaux-Arts quarter mixes stone, brick and metal, most houses have no recorded material and no roof covering is named (INSA 7, pp. 213–214; [issue #283](https://github.com/jean-bovet/neuchatel-3d/issues/283)) |
| Hôtel du Banneret, Croix-du-Marché | from 1609 | `plaster` walls, by the rule | Built 1609 (Reutter, *Fragments d'architecture neuchâteloise*, 1879; Jelmini 2010, entry 615). Its front shows rubble masonry about 2010, not dressed blocks, so it takes no `limestone`. When the stone was exposed is not found ([issue #270](https://github.com/jean-bovet/neuchatel-3d/issues/270)) |
| Maison des Halles | every year it stands | `limestone` walls, `tile` roofs | "Construites en pierre jaune, ses deux façades" (Reutter 1879) |
| Collégiale | every year it stands | `limestone` walls, `tile` roofs | Hauterive, Jaumont and Urgonian stone (city report 14-005, 2014, p. 6). The roofs carry glazed tiles laid in the restoration of 1867–1870 (the same report, p. 8). Before 1870 `tile` is an estimate, from the town's tile rule and a coloured print of 1831. The finish shows no glazed colours, and the stone spires of 1870 take it too, since a finish covers every roof of a record ([#273](https://github.com/jean-bovet/neuchatel-3d/issues/273)) |
| Collège latin | from 1835 | `limestone` walls, roofs `plain` | "façades et encadrements en pierre d'Hauterive" (city report 12-013, 2012). Small tiles in 2012 (the same report, pp. 6–7); nothing dated before, so the roof stays plain ([#274](https://github.com/jean-bovet/neuchatel-3d/issues/274)) |
| Station | from 1936 | `limestone` walls, `tile` roofs | "revêtement en pierre jaune" (ISOS 2008). Flat tiles in a photograph of 1936 (L. Wehrli, ETH-Bibliothek, Dia 247-10107) and again in 1998 (SBB Historic, F_122_00720_007); the architects' article names them (*Schweizerische Bauzeitung*, 1942, pp. 301–305, seen in a search excerpt only). The earlier stations are not surveyed volumes ([#276](https://github.com/jean-bovet/neuchatel-3d/issues/276)) |
| Hôtel de Ville | from 1790 | `limestone` walls, roofs `plain` | Hauterive stone on a Jura limestone base (city reports 14-018 and 16-002). The roof was redone in 1969 and no source names its covering ([#277](https://github.com/jean-bovet/neuchatel-3d/issues/277)) |
| Hôtel des Postes | from 1896 | `limestone` walls, `slate` roofs | Fronts in yellow Hauterive stone on a base of grey Neuchâtel rock, roof in Valais slate (the architects Béguin, Rychner and Prince, *Schweizerische Bauzeitung* XXX, 1897, pp. 118–120; ISOS 2008, p. 34). The dome of 1922 and the iron turret before it belong to the same record and take the slate too; no source names the dome's metal ([#286](https://github.com/jean-bovet/neuchatel-3d/issues/286)) |
| Château | to 1905, and from 1991 | `plaster` walls, roofs `plain` | Rubble walls "recouverts d'un crépi depuis des siècles"; the outer south and east fronts were rendered again between 1987 and 1991 ([canton leaflet on the façades](https://www.ne.ch/sites/default/files/2026-03/20250813_Facades_VFinale.pdf), 2025). The finish covers the whole record, courtyard included, which is an approximation |
| Château | 1905–1991 | `plain` | The restoration of 1905 to 1934 is said to have stripped the render and left the stone bare. That is not yet read at a source, and the set has no rubble, so these years name nothing ([#275](https://github.com/jean-bovet/neuchatel-3d/issues/275)) |
| Tour de Diesse | – | `plain` | The belfry of 1715 is dressed yellow stone on a shaft of bare rubble, in one record, and no source names a roof ([#285](https://github.com/jean-bovet/neuchatel-3d/issues/285)) |

## Cost on surveyed buildings

The surveyed city is about five million triangles in one program. [Issue #268](https://github.com/jean-bovet/neuchatel-3d/issues/268) measured what it costs to give that program the finishes. Quiet frames, one Mac, baseline 2.6 to 3.2 ms on a desktop and 1.8 to 2.0 ms on touch emulation, at Place Pury, in Croix-du-Marché and over the old town roofs:

| Surveyed city | Desktop | Touch emulation |
| --- | --- | --- |
| Finishes compiled in, every surface `plain` | +0.2 ms, 6 to 8% | +0.1 to 0.2 ms, 5 to 10% |
| Every wall `limestone` and every roof `tile` | +0.2 to 0.3 ms, 7 to 9% | +0.2 ms, 10% |
| The same, with the surface position rebuilt in the pixel | +0.1 ms, 3 to 4% | +0.1 ms, 5% |
| Finish chosen for a whole batch, no value per vertex | no change | no change |

These rows are the first design, kept for the record. Draw calls, triangles, memory and downloads were the same in every row. The browser's clock steps by 0.1 ms. The benchmark now compares the mean of each burst, which resolves less.

- **The patterns are not the cost.** A street filled with limestone costs the same as one left plain.
- **The cost is what each vertex hands to the pixels.** The finishes add four numbers per vertex: three for the place on the surface and one for the finish. Across the whole survey that is the 7 to 10%. Dropping to one number halves it.
- **What the finishes do now.** Walls carry the finish in the value that already names their kind of windows, roofs send one number, and each pixel works out its place on the surface from the camera. Against the build before: no measurable change with the old town named, and about 2 to 3% with every wall `limestone` and every roof `tile`, on a desktop and on touch emulation, where a build compared with itself varies by about 2%. So any surveyed building may name a finish. The first trial copied its named buildings into another batch to avoid the cost; that copy is gone.
- **Still owed.** The under 5% target is a phone target, and emulation is not a phone. The physical iPhone of [issue #207](https://github.com/jean-bovet/neuchatel-3d/issues/207) decides.

To repeat it, save two builds and run `node scripts/benchmark-history.mjs BASELINE_DIST CANDIDATE_DIST`. It alternates them in one browser. `HISTORY_VIEWS=Croix,roofs` keeps the views whose names contain one of the words.

## Measuring

Build, then run `node tests/browser/check-history-cost.mjs`. It prints the median and slow frame times, draw calls and triangles for a near and a far view of Place Pury, on a desktop and on touch emulation, across 1901, 1902, 1912 and 1946 and with the legend on. `HISTORY_DIST=PATH` measures a saved build, for a before and after comparison on the same machine. Timings vary between runs, so alternate the two builds several times. Touch emulation shows the phone renderer, not the speed of a phone. [Issue #207](https://github.com/jean-bovet/neuchatel-3d/issues/207) covers the physical iPhone.
