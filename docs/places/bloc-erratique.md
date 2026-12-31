# Bloc erratique de Pierre-à-Bot

The erratic boulder in the forest west of the Pierre-à-Bot farm, a granite slab carried here by the Rhône glacier ([issue #259](https://github.com/jean-bovet/neuchatel-3d/issues/259)). The view is `#blocerratique`.

## Before

Nothing stood there: forest floor and measured trees. The model's ground outside the centre is a 20 m grid, far too coarse to hold a boulder.

## Sources

- **Place.** The [OpenStreetMap node](https://www.openstreetmap.org/node/476861087) (data of 31 December 2026, © OpenStreetMap contributors, ODbL) is 2 m from the centre measured below.
- **Size and shape.** swissALTI3D, 0.5 m grid, tile `swissalti3d_2021_2559-1205` (© swisstopo), read on 31 December 2026 from the [federal download service](https://data.geo.admin.ch/ch.swisstopo.swissalti3d/swissalti3d_2021_2559-1205/swissalti3d_2021_2559-1205_0.5_2056_5728.tif). The ground model keeps the boulder: a bump 9 m to 13 m across whose top is 714.1 m above sea level, 285.1 m above the lake, on a slope that falls from 279.8 m on its north side to 277.0 m on its south side. Its top dips to the east and its south-west end falls 6 m within 1.5 m.
- **Look.** The author's own photograph of 2024, taken from the clearing on the south side with people standing at the foot. It shows a tilted slab about four times as high as they are, moss on its upper face, bare warm-grey granite below, and its west end hanging well clear of the ground. The photograph is private and is not reproduced.

## The table in the place file

`survey` in `src/places/blocerratique-place.ts` is derived from the tile above. From the centre (−1366.2, −1468.4), in fourteen directions 25.7° apart, clockwise from east:

1. a plane is fitted to the ground 8.5 m to 12 m from the centre;
2. the edge is the last point, in steps of 0.1 m, that stands more than 0.8 m above that plane;
3. the heights are read, with bilinear interpolation, at 0.45 and 0.8 of the distance to the edge and 0.6 m inside it.

Each direction stores the distance to the edge and the three heights, in decimetres, the heights above 699 m. The summit entry is the height at the centre. The tile itself stays outside the project.

## What the model draws

One shape of 98 triangles: the top from the table, mossy, and the faces down to the model's ground in bare granite. Positions and heights of the top are the surveyed ones; the foot follows the model's ground, which differs from the surveyed slope by about a metre around the boulder.

## Interpreted

- The undercut of the west and south-west end, set back up to 3 m under the edge. A ground model cannot hold an overhang; the photograph shows it and gives no measure.
- The colours, and the line between moss and bare rock, which is simply the surveyed edge of the top.

Not drawn: the two plaques on the south face, the fireplace and the clearing. One measured tree stands at the south-east foot of the boulder and another 3 m south of it; both are left as the tree survey has them.

## What would settle it

Photographs from the west and the north, and the size of the undercut paced on site.
