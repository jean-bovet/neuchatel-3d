# La Case à Chocs

The concert hall in the former Müller brewery, between Quai Philippe-Godet and Rue de l’Évole, beside the mouth of the Seyon ([issue #244](https://github.com/jean-bovet/neuchatel-3d/issues/244)). The complex also houses the Théâtre de la Poudrière.

## Before

The whole complex was drawn as ordinary sandstone houses, with painted house windows, balconies and clay roofs on every volume. Only the covered drive, its steps and the boards under its soffit were specific to the place: they belong to [the brewery drive](perrierPass.md) and are unchanged.

## Sources

- **Volumes.** swissBUILDINGS3D building `ID_700EBF3C-D8BB-4DD1-BB81-B6007A31EF47`, unchanged. It holds the whole complex as one building, 82 m by 65 m:
  - the hall on the quay, a flat roof at 16.2 m above the lake behind a front 43.4 m long, from (−509.1, 135.3) to (−472.9, 111.4);
  - the theatre wing beside the Seyon: a flat strip at 11.9 m along the quay, a hipped roof from 10.9 m to 14.0 m behind it, and a terrace at 7.8 m above the channel wall, 21 m long;
  - the tall block on Évole: flat roofs at 26.2 m and 29.3 m, a pitched roof from 21.2 m to 25.7 m towards the channel, and a lower part at 18.0 m;
  - a house on Évole with a pitched roof from 15.6 m to 19.9 m;
  - low flat roofs at 9.9 m and 10.2 m around the yard.
- **Ground.** The model’s swissALTI3D terrain: 4.2 m to 4.4 m along the quay front and 12.4 m to 12.9 m on Rue de l’Évole in front of the tall block.
- **Roofs from above.** The swisstopo SWISSIMAGE orthophoto, read through the federal WMS on 31 December 2026: grey gravel on the hall and the low roofs, a framed rooflight at the west end of the hall, six roof domes on the low roofs, a round brick chimney near (−510, 116), dark roofs on the tall block, tiles on the house and a round parasol on the terrace near (−518, 98).
- **Channel side.** The author’s own photographs, taken from the two bridges over the Seyon between 2019 and 2024. They show the pink render of the tall block above a pale lower part, a steel stair on its wall at the Évole end, the anthracite tower at the quay corner with one window and a vent, a dark red wall under the slate roof, a terrace with a fence and a railing, yellow panels behind a timber gallery, glazed doors and the brick chimney. The photographs are private and are not reproduced.
- **Entrance.** The [first photograph](https://torpille.ch/wp-content/uploads/2022/12/case-chocs-1.jpg) of a [page on the venue, 28 December 2022](https://torpille.ch/listing/la-case-a-chocs/), already the reference for the drive. All rights are reserved on it; it was read for facts only. It shows, above the drive, a white band and a storey of pale green profiled glass with small white-framed windows, the name in white capitals on the blue board, a blue and red blade sign on the pier beside the dark theatre, a bollard in the drive and a shop window with pale stone piers to the east.
- **Addresses.** The official address list places Quai Philippe-Godet 18, 18a and 22 on the complex. The venue gives its own address as number 20, the drive.

## What the model changes

- **Colours of the surveyed shell.** One block in `src/buildings/buildings.ts` paints each volume and switches off the painted house windows: white for the hall, anthracite for the theatre wing with a dark red wall on its terrace and pale stone for the channel wall, pink for the tall block, pale render for the house and the yard wings, grey gravel, slate, dark roofing and tiles above. No vertex moves.
- **Quay front.** The profiled glass storey with its ribs and windows, the white sill and parapet edge, the blade sign, a bollard, shop windows, and the name `CASE À CHOCS` on the blue board that the drive already had. The lettering is plain: dots three wide and five high, drawn as small boxes. No logo, typeface or artwork is copied.
- **Theatre wing.** The cap of the tower, its window and vent, the fence, the timber gallery with its roof and yellow panels, the glazed doors and the railing of the terrace.
- **Tall block.** Windows, the pale lower part on the channel side and the steel stair with three landings.
- **Roofs.** The framed rooflight, six domes, the brick chimney and, in summer, the parasol.

The detail adds no ground: the pavement of the quay in front of the drive is the forecourt, and it stays as the street draws it.

## Interpreted

- The quay front east of the first bay. The photograph shows 12 m of it. The glass storey, its windows every 3.6 m and the shop windows are continued along all 43 m; the orthophoto shows one unbroken roof edge and nothing of the wall.
- The Évole side of the tall block and of the house: the pink render is assumed to go round the block, and the number, size and spacing of the windows are estimates. The photographs show Évole only at dusk.
- The quay front of the theatre wing: three windows and a door, placed by eye.
- Every window size, the storey heights, the height of the glass storey (11.9 m to 15.9 m) and the size of the blade sign.
- The chimney is not in the survey. Its place and width come from the orthophoto, its top at 17.4 m from a photograph in which it stands a little above the dark block beside it.
- The steel stair: its place at the Évole end of the channel wall is from the photograph, its three landings and its width are estimates.
- Positions read from the orthophoto on the roofs are within about 1.5 m, since the image leans away from tall roofs.

Not drawn: the posters and painted walls, the inside of the hall, the yard with its smoking area and scaffold stair, the awning bracket above the shop window, and the sign of the theatre.

## What would settle it

A photograph of the whole quay front from across the road, and one of the tall block from Rue de l’Évole by day.
