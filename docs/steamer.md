# Paddle steamer excursion

At the [passenger berth](https://neuchatel-3d.ch/#portwater) turn on Live activity.
The bridge and lines disappear five seconds into the cycle. A second later the
boat departs. Turning off Live activity or the Activity layer pauses the trip.
The initial view still shows the original vessel alongside. Reloading starts a
new cycle, including after graphics recovery.

## Reference and estimates

The [city photograph](https://www.neuchatelville.ch/fileadmin/sites/ne_ville/images/Sortir_et_decouvrir/Le_lac/port_de_neuchatel_web.jpg)
shows the angled passenger berths, open water between the pontoons and the
two harbour arms. The existing [model and sources](le-port.md) supply the
dimensions and livery. The steamer now moves independently of the decks.
The adjacent launch stays moored. Mapped shoreline and pier axes are
© OpenStreetMap contributors, with local coordinates in metres as described
in [the data credits](../LICENSES.md).

The route is illustrative. It starts on the third pier's axis offset 8.1 m
toward the fourth. After 60 m straight ahead it curves into the channel at
east 445 m. Speed rises from 2 m/s in the harbour to 5 m/s offshore. Three
60 m radius arcs bring it back on the reciprocal heading. It stops at south
146 m, swings in place over 54 seconds and backs in at up to 1.5 m/s.
The turn assumes ideal heading control. No current, wind, propulsive forces,
timetable or actual navigational track are modelled. The full trip takes
about 482 seconds of viewer simulation time.

## Checks and cost

Run `node --experimental-strip-types --test scripts/steamer.test.mjs`.
The test samples every 50 ms against shoreline segments and projected
triangles from both detailed and simplified harbour batches, including the
launch and generated moorings. The padded rectangle extends 24.3 m forward,
22.1 m aft and 5.95 m either side. It also checks the entire 35 m orbit of
each moving yacht with a 5 m allowance for its hull. The placement sequence
mirrors the viewer and must follow future changes to the fleet. The test
excludes foam, instanced decorative rocks and underwater depth.

A single model is independent of packed or generated harbour detail.
The shadow map is static, so the moving vessel receives shadows but casts
none. The wake is allocated on first movement. Its one double-sided pass
uses 40 triangles, 504 bytes of position updates per moving frame and one
128 × 256 RGBA texture (about 171 KiB including mipmaps). It follows up
to nine seconds of wheel positions. The foam pattern and paddle blades
are fixed. There is no separate timer or rendering loop.
