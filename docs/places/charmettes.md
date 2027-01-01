# Terrains des Charmettes

The football pitch between Chemin des Charmettes and the path above it, west of Vauseyon: one fenced field of artificial turf ([issue #271](https://github.com/jean-bovet/neuchatel-3d/issues/271)). The view is `#charmettes`.

## Before

Nothing stood there: the plain ground of the model, coloured by the aerial image.

## Sources

- **Place.** The [OpenStreetMap pitch](https://www.openstreetmap.org/way/32018398) (data of 31 December 2026, © OpenStreetMap contributors, ODbL) is centred within 3 m of the turf measured below.
- **Plan.** [SWISSIMAGE](https://wms.geo.admin.ch/?SERVICE=WMS&REQUEST=GetMap&VERSION=1.3.0&LAYERS=ch.swisstopo.swissimage&STYLES=&CRS=EPSG:2056&BBOX=2559034,1204122,2559274,1204362&WIDTH=2400&HEIGHT=2400&FORMAT=image/jpeg) (© swisstopo, latest mosaic viewed 31 December 2026, flight date unknown), 10 cm to the pixel. A pixel (column, row) of that picture is at model x = column / 10 − 2166 and z = row / 10 + 138. Everything in the plan was read off it by eye, to about two pixels (0.2 m) for the white lines and about 1 m for the faint ones.
- **Level.** The [swisstopo height service](https://api3.geo.admin.ch/rest/services/height?easting=2559152.8&northing=1204242.1) (LN02), read at fifteen points on the turf and ten around it on 31 December 2026.
- **Photographs.** None. The author's own photographs do not cover the place: his index holds no picture within 150 m.

## What was measured

Positions are given along the pitch, from the north-west corner of its dashed outline at model (−2086, 226.2) towards the east-south-east (13.2° clockwise from east), and across it towards the south-south-west.

| What | Along, m | Across, m | Size |
| --- | --- | --- | --- |
| Turf inside the fence | −2.5 to 93.3 | −2.2 to 46.5 | 95.8 × 48.7 m |
| Pitch in white | 0.9 to 58.0 | 3.0 to 44.0 | 57.1 × 41.0 m |
| Its penalty areas | 12 m deep | 9.0 to 38.0 | 12 × 29 m |
| Its penalty marks | 7.5 m from each goal line | 23.5 | |
| Dashed white outline, north and east sides | 0 to 90.3 | 0 to 44.2 | 1.8 m dashes every 3.8 m |
| Small pitch in yellow, across the east end | 62.3 to 87.4 | 3.0 to 44.0 | 25.1 × 41.0 m |
| Red court inside it | 65.0 to 84.4 | 16.1 to 30.8 | 19.4 × 14.7 m |
| Strip of turf on the north bank | 29.8 to 44.7 | −5.5 to −2.4 | 14.9 × 3.1 m |
| Goals | 0.9, 58.0 and 74.85 | 23.5, 3.0 and 44.0 | 5 m wide |
| Floodlight masts | 16.6 to 17.2 and 72.7 to 73.1 | 1.2 m outside the fence | four |

**The level of the turf.** The height service gives, 2 m, 24 m, 45 m, 66 m and 88 m along the turf, 105.2, 105.0, 104.7, 104.5 and 104.2 m above the lake (429 m), the same within 0.1 m on three lines across it. The turf is therefore a plane that falls 1.0 m from west to east and is level across. The place file holds it as 105.25 m falling 1.14 cm per metre, which fits the five means within 3 cm.

**The model's ground under it.** Outside the centre the model's ground is a 20 m grid. Under the middle of the turf it follows that plane within 0.1 m. At the west end it is up to 0.3 m higher. Under the north-east edge it sags 0.9 m and under the south-east edge up to 1.5 m, because the real ground drops there: the survey reads 101.1 m on the path 5 m north of the north-east corner and 103.3 m on the road south of the east end. The real pitch is a terrace on those two sides.

## What the model draws

- The turf on the surveyed plane, or on the model's ground where that is higher (the west end), 10 cm above it, in mown bands 3 m wide across the pitch as the image shows them. Where the model's ground sags, a plain grey edge closes the side of the terrace down into the ground.
- The white pitch with its halfway line and two penalty areas, always drawn. From near: the two penalty marks, the dashed outline on its north and east sides, the yellow pitch with its two lines across, and the red court. Paint is 4 cm above the turf and 15 cm wide.
- Four goals 5 m wide: posts and bar always, the back frame from near.
- Four floodlight masts with three lamps each, which glow at dusk.
- From near, the fence: a post about every 3 m and a top rail.
- The strip of turf on the bank north of the fence, on the model's ground.

About 2,200 triangles are always drawn and 2,750 more from near. The place is listed in `src/places/near.json`: its drawing code loads on approach.

## Interpreted

- **Every height above the turf.** Goals 2 m, the usual height of a 5 m junior goal. Masts 15 m, from the 21.7 m shadow of the north-east mast and the sun's height given by the 3 m shadow of a goal bar. The fence 4 m behind the goals, from shadows 5.6 m and 6.4 m long at the west and east ends, and 2 m along the two sides, where the shadows fall along the fence and say nothing.
- **The fence itself** is drawn as posts and a rail. Its mesh and any ball net are left out, and so are its gates.
- **The faint lines.** The two yellow lines across the small pitch are drawn over its whole width, 10 m from each end; the image shows the southern one clearly over 17 m only. The south side of the dashed outline is not visible and is not drawn. The red court is faint in the image.
- **Line width and colours.** The image shows lines one to two pixels wide.
- **The mast positions** across the pitch: the image shows their heads, displaced by the camera's angle. They are set 1.2 m outside the fence.

Not drawn: the goal nets, the small quarter circles where the penalty areas meet the goal lines, the two or three small goals lying on the strip of turf and its own low fence, the club building's details (the surveyed volumes east of the pitch are unchanged), the playground west of the pitch and the red games court of the school 100 m to the south-east, which are other places.

## Walking

Nothing here stops a walker: no goal, mast or fence is an obstacle. `src/roads/charmettesPass.ts` tells the camera where to stand: on the turf inside the fence, 1.8 m above it, and for 4 m around it on a slope that falls one metre per metre, so the eye comes off the terrace without a jump. That file holds the frame, the turf rectangle and the plane, and is part of the viewer's startup; the drawing is not.

The model's ground itself is unchanged, so trees, paths and the banks around the pitch stay as they were. Levelling it to the surveyed plane would make the grey edge unnecessary; it would also move the banks of the path and the road, and is left for a later change.

## What would settle it

Photographs from the road on the south side and from the path on the north side: the fence and its height on each side, the masts, the goals and the edge of the terrace.
