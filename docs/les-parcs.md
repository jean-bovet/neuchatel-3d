# Les Parcs and Valangines

Open [the hillside](http://127.0.0.1:5173/#lesparcs), [the lower yard](http://127.0.0.1:5173/#parcs) or [the temple](http://127.0.0.1:5173/#valangines). After a production build, run `node scripts/check-parcs.mjs` with an optional external directory for screenshots.

## Survey and interpretation

Coordinates below are east and south in metres from LV95 E 2,561,200 N 1,204,500. Elevations include the 429 m offset and are in LN02. See [data rights](../LICENSES.md) for swisstopo and OpenStreetMap terms.

- The swissBUILDINGS3D school (C7349254) faces downhill from (−460.75, −343.92) to (−400.45, −375.64). The original model had generic windows and tiles. The two projecting bays, east hip at 526.35 m, canopy (2B4999) and curved wall (609279) are measured. The painted clock, paired doors and window surrounds follow the east projection in the [City renovation record](https://www.neuchatelville.ch/college-des-parcs). The dial is an original drawing with fixed hands. Solar courses approximate the integrated slate.
- The lower yard slopes from about 498.5 to 497.5 m. Mapped steps 217793210 reach its east side. The west path meets 183201948 and the stair 217795546. The upper yard at about 504.2 m connects Rue de la Côte via 217795545 to Rue de Comba-Borel. Rear portals are inferred at the two projecting stair bays near (−457, −370) and (−428, −385). Paths, gravel, posts, trees, rails and treads interpolate the terrain. The survey does not establish current door thresholds or the completed layout above the underground gyms. The north extension and gyms have no new interior or structural model.
- The temple (16E933C6) has a measured tower tip at 539.10 m and a nave eave at 516.68 m. The west arch near (−1217, −104), oculus, louvres and dial follow the [parish record](https://www.eren.ch/neuchatel/culture/patrimoine-architectural/centre-paroissial-valangines/). The solar field approximates 105 m². Glass colours are illustrative. The walk follows 235892041 with an inferred spur, wall and steps on coarse regional terrain.

City photography by Marc Renaud and David Marchon and parish imagery served as visual references only. No photograph or artwork is bundled or relicensed. Original drawing and rendering code are MIT licensed. Embedded mapped features remain under ODbL and are included in the map source offer.

## Verification for #21

Compared with the unchanged local main build (ae7c4e7) using the #13 performance checks on the same host. Each column shows one cold run. Time and heap vary with other activity.

| Metric | Desktop before → after | Emulated phone before → after |
| --- | --- | --- |
| Startup files | 41 → 41 | 40 → 40 |
| Download (MB) | 44.8 → 44.8 | 21.3 → 21.4 |
| Visible (ms) | 1700 → 2080 | 1562 → 1588 |
| Heap (MB) | 475 → 472 | 511 → 534 |
| Lake geometry (bytes) | 360,164,166 → 361,417,928 | 214,264,316 → 214,435,328 |
| Lake draw calls | 901 → 917 | 210 → 212 |

The existing budgets passed without changes. Desktop and 320 px phone renders were inspected in light and dark modes. The school clock stayed in frame, the school detail retired on arrival at the temple and the distant school returned. Both yards and the east stair were inspected from pedestrian height. English, French, German and Italian search labels fit. Review the combined Places directory, detail transitions and startup costs again after integration with #22 and #23.
