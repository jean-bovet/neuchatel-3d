# Place Pury

Start at [the square](http://127.0.0.1:5173/#pury). Compare [the trolleybus](http://127.0.0.1:5173/#transports) and [platform](http://127.0.0.1:5173/#bordures) with [the south arcade](http://127.0.0.1:5173/#pury13). The [east shops](http://127.0.0.1:5173/#puryest) still open the old town walk. The separate [view into Rue du Seyon](http://127.0.0.1:5173/#puryseyon) looks uphill from the first block. Its position keeps the street’s shops within the six nearest detail groups on phones.

## Survey and interpretation

Coordinates are metres east and south of LV95 E 2,561,200 N 1,204,500. Local heights use LN02 with 429 m subtracted. The [map and survey terms](../LICENSES.md) cover the existing OpenStreetMap and swisstopo data.

- The east terrace follows the four swissBUILDINGS3D wall segments between (66.88, 5.33) and (78.15, 43.35). The display bays share the existing façade spacing. Each shop threshold samples the local terrain separately. Awnings, ironwork, colours, trades and stock are illustrative.
- The south fronts use the measured walls E71657 and 14B2FA. The existing five-bay treatment draws on [SD Construction’s Place Pury 13 project](https://www.sdconstruction.ch/projet/neuchatel-place-pury-13/). The arch surrounds, door fittings, displays and lanterns are original interpretations. No imagery is included.
- The two platforms use the existing modelled street axes from (−22, 18) to (37, 42) and (18, 98) to (87, 94). The bus axes sit 3.57 m from the street centre, the kerb faces 5.24 m and the shelter centres 8.1 m. These offsets, the crossing positions, overhead spans and vehicle dimensions are estimates. Wheel contacts, kerbs, supports and seating sample local terrain. Shelter roofs and wires remain level within each stop.
- The paved approach to Rue du Seyon continues the modelled drainage channels from (48, 0). Paving patterns, bollards and the path through the memorial planting are schematic.

The geometry uses the existing material batches and map source offer. No current transit timetable, new texture or external service is required.

## Performance for #25

The #13 production checks compared the same host at 7e2f91d and with Place Pury enabled. The phone is emulated at 375 × 812. Startup sizes sum the requested files on disk. Geometry counts include the full scene. The limits are unchanged.

| Metric | Phone before → after | Desktop before → after |
| --- | --- | --- |
| Startup bytes | 21,359,377 → 21,374,495 | 44,826,878 → 44,870,372 |
| Lake draw calls | 212 → 212 | 917 → 926 |
| Lake triangles | 4,431,373 → 4,431,633 | 12,050,355 → 12,083,325 |
| Panorama draw calls | 367 → 369 | 1,500 → 1,509 |
| Panorama triangles | 5,240,174 → 5,241,826 | 17,858,915 → 17,891,885 |
| Lake geometry bytes | 214,434,080 → 214,452,932 | 361,416,680 → 361,936,100 |

The compressed ground archive grew by 11,734 bytes and the desktop architecture archive by 40,110 bytes. Startup request counts and texture pixel counts stayed the same.
