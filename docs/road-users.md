# Cars and bicycles

This module draws illustrative activity on the [directed traffic graph](traffic-network.md). It owns no clock, loader, event listener or animation loop. Create it once after the network arrives and supply the viewer's accumulated street time in seconds. A fixed time holds wheel, pedal and route positions. Moving the camera can still change detail or populate newly visible streets.

```ts
const drive = roadUsers(group, geography, streetNight, network, phone);
drive(streetTime, camera.position, buses?.(date, seconds, camera.position) ?? []);
```

[Street traffic](../src/moving/traffic.ts) connects the network to [scheduled buses](transn.md) and supplies their local footprints. Cars and bicycles can start while the timetable loads. Activity passes the selected date and Swiss time separately from accumulated movement time. Changing the hour while paused can reposition buses. A conflicting stationary actor is hidden on that frame without advancing its route. The old promenade and university loops are disconnected. Live defaults and history remain under viewer control.

## Distribution and motion

More than 250 m above ground, both fleets refresh together at intervals of
at least 80 ms. A clock edit or a camera move of 20 m triggers a fresh pose.
At street level they follow every Live frame.

A 90 m grid indexes directed sections at most 32 m apart. The neighbourhood reaches 490 m on desktop and 310 m on phone. Route starts are weighted by length, road class, cycling provision and horizontal distance from the camera. Every eligible direction has a positive weight. The snapshot has 3,335 car and 3,811 bicycle directions available for starts, including bridge sections. The maximum populations are 140 and 64 respectively. After a camera jump, the first three attempts favour starts within 75 m. Each update tries at most nine routes on desktop or six on phone. In the viewer, the loop yields between attempts after 1.5 ms of CPU wall time since the update began. A single route can take longer. A paused view does not request additional frames.

Repeated simulation updates above 3 ms trim distant population in steps of 15 percentage points down to 45% of the local target. At most one distant actor retires per update and those within 100 m are protected from this adjustment. After 90 consecutive updates under 1.6 ms the target recovers by five percentage points. This uses measured simulation cost, independent of the Live frame cadence. Tests can pass a controlled clock or leave timing disabled. Actors also retire at route ends, after 18 seconds stuck, or outside the local area. Their replacements normally start outside 34 m. A sample can have empty streets and disconnected short trips.

The generator uses legal turns, a seeded random sequence and no immediate reversal. It aims for 700 m by car and 350 m by bicycle. Each traveller keeps right in the estimated lane. Shared junctions blend the two offsets. Quadratic arcs round corners, and the axle positions determine heading and slope. Class speeds, including slower cycling on footways, and individual speed variation are estimates. Position and wheel travel use the same path distance.

Simulation steps are at most 80 ms. At most 400 ms of a long interruption is advanced. Approaches compete by arrival time with preference for circulating traffic and waiting time. Signals alternate in an illustrative nine-second phase. Controls on a node can affect more approaches than signed in reality. A forward gap check slows followers. A final test on both vehicles' oriented footprints rejects overlapping moves within a layer. A 20 m grid limits the pairs checked.

The bus footprint uses the rendered axle midpoint, heading and mapped layer. The estimated rectangle measures 11.2 by 2.8 m, widening to 3.24 m when doors open. Cars and cyclists check their own curved route against that body and up to six scheduled poses at half-second intervals. They brake for turns and crossings and reject a final step that would intersect the bus. Scheduled buses keep their timetable. A bus can still enter a stationary queue or catch a slower rider from behind. An actor left inside a bus then retires. The sampled check cannot guarantee continuous clearance between updates or account for pedestrians, parked objects, mismatched layers and inaccurate map geometry.

## Placement and detail

The [existing car](../src/moving/motorcar.ts) keeps its animated axles. The [promenade models](../src/moving/promenade.ts) share wheel, leg and pedal batches. Four cyclists vary in clothing, skin, frames and bags. The nearest eight cars and four riders within 84 m on desktop or 72 m on phone can use full detail. Five instanced batches handle distant vehicles and contacts. An actor can change paint or clothing when taking a free model slot.

The surface follows rendered terrain, fitted road rims, known passage lids, raised paths and the Osterwald cycling strip. The quay fit follows the existing raised model at 5.012 m, 14.94 m inland in its local frame. Bridge heights interpolate between section ends. Tunnels remain in the route but are hidden. A rise above 32.5% over the wheelbase suppresses the actor. Custom bridges, portal transitions, painted sheets and kerbs can still have visible height or lane errors. These are synthetic routes, with no new survey or observed traffic counts.

The six IDs added since the rendered street snapshot were compared in local LV95 metres against the modelled polylines. The alignment uses © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL 1.0, as described in the network source note.

| New way | Model handling |
| --- | --- |
| 1485281221 | Exact split of 1485281220 |
| 1594725108 | Both sections lie on 39752833 |
| 1594817129 | Reclassified segment of 967635175 within 0.38 m at the graph vertices |
| 1594817131 | Only part matches 32148379. Suppress starts and hide traversal |
| 1594817132 | Follow the new axis and use 385037284 for the width reference, within 1.15 m at graph vertices |
| 1597627861 | Use the existing Rue du Vauseyon bend on 39753035 and 865754559 to meet 334751232 |

## Focused checks

```sh
FEATURE_BRANCH=1 node --experimental-strip-types --test tests/unit/road-users.test.mjs tests/unit/traffic-network.test.mjs
```

The geometry checks cover every eligible edge, quay offsets and a bridge fixture. The raised quay keeps its fitted lane endpoint where it meets a side road. Rounding the turn after fitting the endpoint prevents an offset at one end from moving the whole straight off the strip. Simulations cover paused time, adaptive population, camera changes, following, bus turns, crossing and layer separation, permitted travel and oriented footprints over 300 updates at each of four sites. Flat test ground isolates motion. Check the integrated viewer for real heights, bus alignment, close detail and smoothness on hardware.
