# Rue du Musée 1, the former Grand Hôtel Bellevue

The square stone block on the west quay of the port ([issue #290](https://github.com/jean-bovet/neuchatel-3d/issues/290)). It was built in 1859–61 as the Grand Hôtel Bellevue and later became offices ([dates and sources](../time-blocks.md)). The bird's flight passes over it on its summer leg. The view is `#bellevue`.

## Before

The surveyed volume was drawn like any house: plaster, painted windows with shutters and the hipped roof of the 2023 survey.

## Sources

- **Position and height.** swissBUILDINGS3D building `ID_80CD4140-917B-40DA-B7B0-580717903F97`: a block of about 24 m by 24 m, turned 34° from the grid, from 2.1 m to a wall top at 26.7 m above the lake. The survey of 2023 has a hipped roof with its ridge at 29.1 m.
- **Look.** One of the author's own photographs, taken in February 2026 across the harbour, about 150 m away. It shows the lake side in the sun and the port side in shade: pale yellow stone above a grey stone ground floor, seven bays a side, four rows of windows without shutters, a band under the third row, a bracketed cornice with an urn on each corner, and a glazed floor set back on the roof under a wide, low, dark roof. The photograph is private and is not reproduced.
- **The crane** in that photograph stands on the neighbouring Collège latin site, as the author's street photographs of November 2025 show. The building is drawn finished.

## What the model changes

- **The surveyed shell.** One block in `src/buildings/buildings.ts` (the lines that begin `if (building.id.startsWith('ID_80CD4140'))`) switches off the painted house windows and lowers every roof vertex to the wall top, 26.7 m, which leaves a flat terrace. No wall vertex moves.
- **The stone.** Four dressed sides stand 0.3 m outside the surveyed walls, whose sides are not quite flat: grey coursed ground floor to 9.1 m, yellow limestone above, corner stones, three bands and the cornice.
- **The openings.** Seven bays on each side and five rows: tall ground-floor openings, then windows 2.7 m, 2.5 m, 2.1 m and 1.45 m high. One balcony over the three middle bays.
- **The top floor.** A glazed box 3.1 m high, set back 1.8 m behind the wall, under a dark roof that reaches 1.3 m beyond it.
- **From far.** A phone far from the building draws the same sides without glazing bars, joints and brackets.

## Interpreted

- Every height above the ground floor is scaled from one photograph, between the surveyed ground and wall top, and is within about half a metre. The height of the top floor and the reach of its roof are within about a metre.
- The street side and the garden side are not in the photographs. They repeat the port side.
- The ground-floor openings are hidden by trees and boats in the photograph. Their shape, and the doors in the middle of the lake side, are estimates. So is the balcony: the photograph shows railings at the first floor but not their extent.
- The colour is matched by eye to the sunlit side.

Not drawn: blinds, downpipes, the entrance, signs and anything on the roof.

## What would settle it

A ground photograph of each of the four sides from the pavement, and the next edition of swissBUILDINGS3D, which should carry the new top floor.
