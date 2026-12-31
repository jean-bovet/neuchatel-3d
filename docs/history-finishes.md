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

- A surveyed building is listed in [surveyFinishes.ts](../src/history/blocks/surveyFinishes.ts) by the start of its survey id, with one finish for its walls and one for its roofs. It is then copied into the batch of lost buildings and its surveyed copy is hidden. [Cost on surveyed buildings](#cost-on-surveyed-buildings) explains why. A finish covers the whole record and every year it stands: one front or one period cannot differ yet.
- A lost building in [lost.ts](../src/history/blocks/lost.ts) sets `finish` before drawing the faces it applies to.
- A model shared with the present city, such as [the Place Pury pavilion](../src/buildings/puryPavilion.ts), passes a finish with each panel. The present city ignores it.

A site that needs a material outside this set asks the integration owner in its issue. Shader, batching and budget changes stay with that owner.

## In use

| Site | Years | Finishes | Basis |
| --- | --- | --- | --- |
| Second tram pavilion, Place Pury | from 1912 | `copper` dome, `glass` canopy and bays, `iron` frame, brackets and crest | [INSA figure 204 and the present building](history-lost.md#tram-pavilions-at-place-pury) |
| First waiting room, Place Pury | 1902–1912 | `timber` walls, `glass` lights and openings, roofs `plain` | Estimate. Figure 203 gives the form, not the materials |
| Hôtel du Banneret, Croix-du-Marché | every year it stands | `limestone` walls | Estimate, from its dressed front as it stands today. No dated source yet ([issue #270](https://github.com/jean-bovet/neuchatel-3d/issues/270)) |
| Seven houses around Croix-du-Marché | every year they stand | `plaster` walls | Estimate. The canton's account of the [Pierre jaune](https://www.ne.ch/autorites/DESC/SCNE/patrimoine/pierre-jaune) says the stone was mostly rendered before the 18th and 19th centuries. No source for each house |
| The same eight buildings | every year they stand | `tile` roofs, `slate` on two | Estimate. Follows the covering the survey colour infers from the 2023 aerial image ([roof colours](sources.md#roof-colours)) |

## Cost on surveyed buildings

The surveyed city is about five million triangles in one program. [Issue #268](https://github.com/jean-bovet/neuchatel-3d/issues/268) measured what it costs to give that program the finishes. Quiet frames, one Mac, baseline 2.6 to 3.2 ms on a desktop and 1.8 to 2.0 ms on touch emulation, at Place Pury, in Croix-du-Marché and over the old town roofs:

| Surveyed city | Desktop | Touch emulation |
| --- | --- | --- |
| Finishes compiled in, every surface `plain` | +0.2 ms, 6 to 8% | +0.1 to 0.2 ms, 5 to 10% |
| Every wall `limestone` and every roof `tile` | +0.2 to 0.3 ms, 7 to 9% | +0.2 ms, 10% |
| The same, with the surface position rebuilt in the pixel | +0.1 ms, 3 to 4% | +0.1 ms, 5% |
| Finish chosen for a whole batch, no value per vertex | no change | no change |

Draw calls, triangles, memory and downloads were the same in every row. The clock steps by 0.1 ms, so smaller changes do not show.

- **The patterns are not the cost.** A street filled with limestone costs the same as one left plain.
- **The cost is what each vertex hands to the pixels.** The finishes add four numbers per vertex: three for the place on the surface and one for the finish. Across the whole survey that is the 7 to 10%. Dropping to one number halves it.
- **A small block: lift it.** Copy the surveyed buildings that name a finish into the batch of lost buildings, which already has the finishes, and hide the originals. The city program stays as it is, so nothing else pays. This suits a block or a district, not the whole city, since every lifted building is stored twice.
- **The whole city: decide later, with these numbers.** Either rebuild the position in the pixel and carry the finish in a value the walls already send, or sort the survey by finish when the data is built and choose the finish per batch. Both need the physical phone of [issue #207](https://github.com/jean-bovet/neuchatel-3d/issues/207) before a choice.

To repeat it, save two builds and run `node scripts/benchmark-history.mjs BASELINE_DIST CANDIDATE_DIST`. It alternates them in one browser. `HISTORY_VIEWS=Croix,roofs` keeps the views whose names contain one of the words.

## Measuring

Build, then run `node tests/browser/check-history-cost.mjs`. It prints the median and slow frame times, draw calls and triangles for a near and a far view of Place Pury, on a desktop and on touch emulation, across 1901, 1902, 1912 and 1946 and with the legend on. `HISTORY_DIST=PATH` measures a saved build, for a before and after comparison on the same machine. Timings vary between runs, so alternate the two builds several times. Touch emulation shows the phone renderer, not the speed of a phone. [Issue #207](https://github.com/jean-bovet/neuchatel-3d/issues/207) covers the physical iPhone.
