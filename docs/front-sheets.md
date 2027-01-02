# Fronts from a sheet

Most fronts repeat the same things: windows in rows, shutters, stone bands, corner stones, a shop, dormers. Such a front is written as a list of what is on it. `src/places/shared/sheet.ts` draws it, and decides what shows from afar and what only from near. On computers a flat version of the same front takes over beyond 430 m, except at the highest quality. Read [Rue Jehanne-de-Hochberg 19](../src/places/hochberg19-place.ts) for one wall and [Rue du Seyon 22](../src/places/seyon22-place.ts) for a corner house with shops.

Draw a front by hand only when it is unusual: an arcade, a tower, a balcony that matters, a curved wall. When three fronts need the same missing piece, add it to the sheet.

## Filling one in

1. Create `src/places/<id>-place.ts`. It exports `sheet` and `place = sheetPlace(sheet)`. It needs no import anywhere else.
2. `survey` is the first eight characters of the survey identifier, as in [`buildings.json`](notes/buildings.json).
3. Give each wall its `left` and `right` end **as you face it from outside**, in local metres east and south, from the survey's wall corners.
4. Measure along the wall from its left end. Heights are metres above the model lake. Take the foot and the eaves from the survey, and read the rest off a photograph by proportion.
5. Run `node --experimental-strip-types --test tests/unit/front-sheets.test.mjs`. It checks every sheet and says what is wrong in words: openings with their frames and shutters stay on their wall and never overlap, bands miss the windows, walls stand on the surveyed walls and face out, and the front stays light enough to show from afar. It cannot tell whether the front looks like the building.
6. A plain house needs no view: give the sheet `target: [x, y, z]`, the middle of its front in local metres. It then has no `#id` link and no entry in the menu. For a house people will look for, leave `target` out and add a view and its names as for any [landmark](adding-to-the-city.md#landmarks). Both need the source note. Compare the result with the photograph from the same spot.

## The entries of a wall

| Entry | What it draws |
| --- | --- |
| `wall`, `colour` | The painted wall, from and to. `colour` when it differs from the sheet's |
| `ground`, `foot` | The stone ground floor, and the darker strip at the pavement |
| `bands` | Stone bands across the wall, by height |
| `eaves` | The moulding under the roof. `out` is its depth, `brackets` the distance between brackets |
| `corners` | Dressed stones at the `left` or `right` end. `step` is the distance between them, `strip` a continuous carved strip |
| `bays` | The middle of each window column. Always together with `rows` |
| `rows` | One line per floor: the middle `y`, glass width and height, and below |
| `shut` | Windows with closed shutters, as `[bay, row]` counted from 0 |
| `shops` | Shop windows and doors, one by one. `sign` is the colour of the board above |
| `dormers` | One size for all, then the position of each. `blind` for a closed blind. Optional `colours` for the `body`, `front` (including cap) and `blind` |
| `stacks`, `pipes`, `awning` | Chimneys, downpipes, and the case of a shop awning |

A row also takes `rise` for an arched head, `crown` for the ornament above (`gable`, `curve` or `crest`), `guard` for a low railing, `bars` for the glazing bars across (2 when left out), and `leaf` for the width of a shutter (0.48 when left out, **0 for a window without shutters**).

For French windows, set `french` on the row with the zero-based `bays` and the floor height `from`. The glass and shutters extend down together.

`extra` draws the rare piece that no entry covers, in the same wall coordinates. Its third argument, `near`, is for small pieces: whatever is drawn through it shows only from near. Everything else shows from everywhere.

## Before calling it finished

Four fronts built this way in January 2027 needed the same few corrections. Check them first:

- **The street slopes.** Carry walls, foot and steps below the lowest ground along the front, not just to the pavement at the door.
- **Something may already stand there.** Look for an older hand-drawn front on the same wall, and for the generic 3D windows that `src/ground/district.ts` gives 14 old town houses. Both show through the new one. Add the wall to `modelledWalls` there; a test names the ones that are missing.
- **The roof cuts the corners.** Under a gable, keep the painted wall and the attic windows inside the surveyed slopes. Set a chimney where its foot shows in the photograph, often near the ridge.
- **Judge colours in the view's own light**, next to the photograph. Evening light makes every red too strong.

## Evidence

Say in the source note what is measured and what is estimated. Besides the author's private photographs, [Wikimedia Commons](https://commons.wikimedia.org/) has freely licensed ones with their position: name the file, its author, year and licence. Check its age, since shutters and shops change. Use photographs to read from, and do not copy one into the project.
