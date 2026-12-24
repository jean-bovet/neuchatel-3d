# Nid-du-Crô pools and port

Sources checked 22 December 2026. The model shows the summer layout of the Piscines du Nid-du-Crô and the neighbouring Port du Nid-du-Crô. The code is in `src/places/nidDuCro.ts`.

## What the sources show

- © swisstopo. [SWISSIMAGE 10 cm](https://map.geo.admin.ch/#/map?center=2563417,1205384&z=12&bgLayer=ch.swisstopo.swissimage), 2023 flight, gives every plan position: the basins, deck, hall, round pools, walk, groynes, pontoons, mole and breakwater.
- The [operator’s description](https://www.lessports.ch/infrastructures/sportives/piscines/nid-du-cro) lists an Olympic pool, a leisure pool, a paddling pool and a 10 m diving tower outdoors. It lists no water slide. The earlier yellow spiral slide had no counterpart on site and is removed.
- The operator’s 2024 photographs show the fittings: [the whole site from the lake](https://www.lessports.ch/fileadmin/Les_Sports/user_upload/PNC2024__6_.png), [the diving tower](https://www.lessports.ch/fileadmin/Les_Sports/user_upload/PNC2024__3_.png), [the Olympic pool and terraces](https://www.lessports.ch/fileadmin/Les_Sports/user_upload/PNC2024__4_.png), [the leisure pool](https://www.lessports.ch/fileadmin/Les_Sports/user_upload/PNC2024__1_.png) and [the splash pad](https://www.lessports.ch/fileadmin/Les_Sports/user_upload/PNC2024__2_.png). Their reuse terms are not stated, so they are linked and not copied.
- [View of Hôtel Palafitte and Nid-du-Crô](https://commons.wikimedia.org/wiki/File:View_Hotel_Palafitte_and_Nid-du-Cro_February_2025.jpg) by 1904.CC, 21 February 2025, CC BY 4.0, shows the site from the east shore at dusk.

The splash pad replaced the white paddling basin visible in the 2023 imagery. The model follows the 2024 photograph.

## Measured

Local coordinates use LV95 east minus 2561200 and 1204500 minus north. Positions were read from the 10 cm imagery to about half a metre.

- Olympic pool: 50 m by 21 m, centred on E2563417 N1205384, long axis 18° west of north. Eight 2.5 m lanes.
- Diving pool: 20.4 m by 15.4 m. The tower stands on its south edge.
- Hall roof: 30 m by 42 m, with a 4 m band of sloping glass towards the terraces. Older block to the west: 20 m by 47 m under six frames 8.35 m apart.
- Leisure pool: water 35.4 m across in a 43 m deck. Splash pad: 20 m across. Round terrace to the north: 28 m across.
- Port: five pontoons of 98 to 121 m, the east mole, the breakwater and its north-east arm. Berths are 2.9 m apart on the pontoons, 3.2 m on the mole and 3.6 m on the breakwater.

## Inferred

- Every height. The terrain grid is 20 m here and slopes through the deck, so the pool deck stays at the earlier 5.19 m, about 1.2 m above the terrain reading. The terraces rise 1.4 m to the hall floor.
- Diving platforms use the standard 10, 7.5, 5 and 3 m levels, with 1 m and 3 m springboards. Column heights, the spiral stair with its outer handrail, the straight flight to the 3 m platform and the railings are read from the photograph.
- Hall height (10 m), glazing divisions, roof grid, colours, hedges, foot baths, the play frame and its small slide, tables and the shade canopy.
- Boats are illustrative: one hull shape in random lengths of 5.6 to 9 m, some with covers or masts. About nine berths in ten are occupied.

## Limits

- The restaurant terrace, lighting masts, lifeguard chairs, the small police harbour, port buildings and pontoon piles are not modelled.
- The ground image is the coarse regional one, so lawns and beaches stay blurred around the new detail.
- The port is its own place, `portnid` (Port du Nid-du-Crô). Its destination target sits in the south of the basin, so phones load it both from the lake and from the north quay.
- No bathers or moving boats. Live activity is unchanged and off by default.
