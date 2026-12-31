# The Évole chimney

The tall white chimney between Rue de l’Évole and Quai Louis-Perrier, which the issue lists under Rue de la Main ([issue #259](https://github.com/jean-bovet/neuchatel-3d/issues/259)). The view is `#evolechimney`.

## Before

The surveyed volume was drawn like a house: sandstone, with painted windows up its 42 m.

## Sources

- **Position and height.** swissBUILDINGS3D building `ID_D1686C5A-2723-42D5-A0A0-250B2A687BF8`, unchanged: a round shaft of forty faces, 2.94 m across, centred on (−919.2, 357.3), from 0.8 m to 42.8 m above the lake. It is the [mapped chimney](https://www.openstreetmap.org/way/43181882).
- **Ground.** The model's swissALTI3D terrain: about 4 m above the lake on the yard side, 9 m against the bank below the street.
- **Look.** The author's own photographs of 2023 and 2024, taken from the street above, north-east and north-west of it. They show a pale, almost white round shaft with level joints, a rust-brown head a little wider than the shaft, a cable run down one side and mobile telephone aerials under the head. The photographs are private and are not reproduced.
- **Foot.** [SWISSIMAGE](https://wms.geo.admin.ch/?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ch.swisstopo.swissimage&STYLES=&CRS=EPSG:2056&BBOX=2560261,1204122,2560301,1204162&WIDTH=1200&HEIGHT=1200&FORMAT=image/jpeg) (© swisstopo, viewed 31 December 2026) shows the shaft leaning away from the camera, wider at its foot than under its brown head.

## What the model changes

- **The surveyed shell.** One block in `src/buildings/buildings.ts` (the lines that begin `if (building.id.startsWith('ID_D1686C5A'))`) paints it white and switches off the painted house windows. No vertex moves. A phone far from the chimney draws this shell alone.
- **The shaft.** A round shaft of sixteen faces around the shell, on the same axis, from 3.5 m to 41.4 m: 1.52 m in radius under the head, just outside the survey, and 2.1 m at the foot.
- **The head.** A rust-brown ring from 41.4 m to 42.8 m, the surveyed top.
- **From near.** Eleven joints, the cable run, three aerials and the dark mouth of the flue.

## Interpreted

- The taper. The survey gives one width, measured at the top. The 4.2 m foot is read off the aerial image, in which the shaft leans, and is within about half a metre.
- The height of the head (1.4 m), the spacing of the joints (3.1 m), and the number, size and place of the aerials.

Not drawn: the pedestal the photographs hide behind the sheds, the ladder hoops and the cabinets at the foot.

## What would settle it

A photograph of the foot from the yard, and one of the whole chimney from the quay with a car for scale.
