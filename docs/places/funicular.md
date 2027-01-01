# La Coudre – Chaumont

The [line history and technical table](https://fr.wikipedia.org/wiki/Funiculaire_de_Chaumont) give one surviving car (452), 988 mm gauge, 4 m/s service speed and an **ancienne voie d’évitement**. The 2007 conversion removed the second car. The [2024 ride](https://www.youtube.com/watch?v=uHU6agL422Q) also describes single-car operation. A [photograph from the 1920s](https://notrehistoire.ch/documents/01k81bm8q4rx0bsdmnmqj2q6fb) shows the passing place beside a rock cutting, and the laser survey still finds the wider bench near mid-line. There is no working turnout or opposing car.

The [La Coudre photograph](https://commons.wikimedia.org/wiki/File:Funi_Chaumont_01.jpg) informed the red frames, dark panoramic ends, blue skirt and coloured side panels. The approximately 10 × 2.5 m envelope, wheelbase, platforms and simplified paint are visual estimates. No photograph is bundled.

## Route

The plan is the mapped track, from the lower portal to the upper one (© OpenStreetMap contributors, ODbL, read 2026-12-28): ways 1187017140, 32311035, 32736140, 32736141, 32315225, 32315226, 32315228, 32315229, 965563351, 965563350 and 1187017137. The heights are medians of the 2025 swissSURFACE3D points between the rails (© swisstopo, tiles 2563-1205 to 2563-1208), plus 0.2 m for the rail head. On the viaducts only bridge points count, because the laser also reaches the ground between the open sleepers. Under a footbridge and over an underpass the heights are interpolated. `scripts/funicular-line.py` writes the route, the viaducts and the hill.

| | Model | Published |
| --- | ---: | ---: |
| Length along the rail | 2,079 m between the portals | 2,091 m operating length |
| Rise | 567 m | 570 m |
| Gradient | 14 to 46 %, flatter in the first 7 m | 14.5 to 46 % |
| Viaducts | four, 589 m | four, 570 m |

The track used to be a straight line, up to 95 m too far east and 17 m too low in the city.

## Viaducts

They start and end where the map and the laser bridge points do, about 5 m either way: 88 to 291, 601 to 742, 1,121 to 1,308 and 1,728 to 1,786 m from the lower portal, in plan. The survey shows the track on the right edge of a deck 2.9 m wide, and SWISSIMAGE (© swisstopo) a pale grating beside it. No photograph of the undersides was found. The depth of the deck, 0.75 m, its concrete, the abutments and the piers about 14 m apart are approximate. The first viaduct is drawn lighter, because the Mater-Haut trail passes under it where the survey leaves only 2.8 m from the gravel to the rail head: a beam 0.55 m deep under the rail head and a thin walkway tray beside it. Both depths are estimates, chosen to leave standing room: 2.0 to 2.5 m along the middle of the trail and 1.9 m at its uphill edge. The piers keep clear of the roads and paths below.

| Under the deck | Room in the model |
| --- | ---: |
| Vy-d'Etra | 5.3 m |
| Rue du Vully | 8.1 m |
| Mater-Haut trail | 2.4 m |
| Chemin de la Châtelainie | 3.9 m |
| Chemin de la Grande Côte | 8.1 m |

The Mater-Haut path also crosses above the cutting, 362 m from the lower portal, on a surveyed deck 6 m long at 173.6 m above the origin. It is carried on over the drawn banks, which are wider than the real ones, and slopes to the path in the east.

## Ground

In the city the 20 m grid stood up to 7 m above the track. The track now carries street grades (`trackGrade`), which open the cutting. At the first viaduct the bank ends at the abutment, 88 m from the portal, and falls to the level of Vy-d'Etra over the next 5 m, clear of the footway under the deck. The 2021 swissALTI3D surface (© swisstopo) keeps the bank about 4 m longer beside the footway, behind a steep edge that the 2.9 m ground grid cannot hold. Beyond the city's edge the regional grid has one point every 320 m. A strip 300 m wide, from local z −2490 to −4130, replaces it with 165 rows of the 2021 swissALTI3D 0.5 m grid (© swisstopo). Its columns follow the track. It meets the city over 40 m and the regional ground over 400 m.

That regional grid was also misplaced. Its overview keeps one 10 m sample of each 320 m cell, and the samples near Neuchâtel lie 129 m west and 119 m north of the middle, where they were drawn. The slope above the city stood up to 85 m too high. The whole grid is moved by that much, which matches the full raster exactly near the city. The offset varies by up to 75 m between the blocks of the raster, so farther away a smaller error remains.

## Stations and trees

La Coudre station is turned 34° to its mapped place, and an interpreted house that stood on the track is gone. The Chaumont station came down by 24 m and the lookout by 28 m, to surveyed ground. Their footbridge now climbs 6 m to the station, an approximation. The upper station floor stands 3.3 m above the rail so that its street side meets the slope.

Six measured crowns come within 2 m of the track. Their centres are moved aside in the viewer only, by 1.8 m at most. The 21 trees moved for the old line are back in place.

The cabin stops 9 m from each portal to clear the solid station shells. Acceleration and dwell are illustrative. Live activity pauses the simulation when disabled.
