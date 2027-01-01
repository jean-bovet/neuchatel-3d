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

Repeated simulation updates above 3 ms trim distant population in steps of 15 percentage points down to 45% of the local target. At most one distant actor retires per update and those within 100 m are protected from this adjustment. After 90 consecutive updates under 1.6 ms the target recovers by five percentage points. This uses measured simulation cost, independent of the Live frame cadence. Tests can pass a controlled clock or leave timing disabled. Actors also retire at route ends, after standing 75 seconds, or outside the local area. Their replacements normally start outside 34 m. A sample can have empty streets and disconnected short trips.

The generator uses legal turns, a seeded random sequence and no immediate reversal. It aims for 700 m by car and 350 m by bicycle. Each traveller keeps right in the estimated lane. Shared junctions blend the two offsets. Quadratic arcs round corners, and the axle positions determine heading and slope. Class speeds, including slower cycling on footways, and individual speed variation are estimates. Position and wheel travel use the same path distance.

Simulation steps are at most 80 ms. At most 400 ms of a long interruption is advanced. [The seeding](../src/moving/roadUsers/simulation.ts) decides which vehicles are on the road. [The flow](../src/moving/roadUsers/flow.ts) moves them, and [the junction rules](../src/moving/roadUsers/junctions.ts) say who goes first. Every rule and value below is an estimate. No signal plan, lane connection or traffic count was surveyed.

### Following

Each vehicle follows the first one ahead on its own route, on its section or past the next nodes, when it lies within 50 m. Speed comes from the Intelligent Driver Model of Treiber, Hennecke and Helbing (2000). A car accelerates at 2.1 m/s², brakes comfortably at 3 m/s², keeps 1.1 seconds and stands 1.6 m behind. A cyclist uses 1.3 m/s², 2.5 m/s², 0.8 seconds and 0.8 m. The model's braking never exceeds 8 m/s². A waiting line, the vehicle ahead on the same section and a refused move stop a vehicle at once, whatever its speed. Drivers slow in time for a turn, a sign, a mini-roundabout and a slower street. A car passes a cyclist, and a rider filters past a queue, only where their lanes lie more than 1.38 m apart and neither turns off at or before the next junction, or within 15 m. Elsewhere the one behind follows. Two cars meeting on a street narrower than two lanes slow to 2.5 m/s and their bodies may overlap as they pass.

### Junctions and lights

Only a node where three or more streets meet is a junction. A bend or a mapped sign is not. The waiting line lies up to 6.5 m before the node, less on a short approach. Two movements conflict when they join the same section or when their lines through the node come within a metre. Vehicles from the same approach never conflict.

A vehicle enters when nothing conflicting is on the junction and no conflicting vehicle of higher rank arrives within its crossing time. Rank puts circulating roundabout traffic first, then the larger road class, then the approach without a sign, then any movement other than a left turn. Equal ranks go in order of arrival. Priority to the right is not modelled. A vehicle also waits until the way out has room for it, except on a roundabout. A ring of up to 12 vehicles each waiting for room behind the next moves off together. A vehicle past the point of a comfortable stop keeps its right to enter. It loses it as soon as it could stop again, behind a bus or a queue. A vehicle standing in a queue makes no claim on the junction ahead.

A give-way or stop sign is mapped up to 30 m before its junction and governs the section entering it. A stop sign requires 0.8 seconds at rest. Signal heads within 30 m of each other form one light. A head mapped on the street governs the direction that reaches the nearest junction within 40 m, or both directions when none is that near. A head mapped on the junction governs every approach. Where a light stands just before a junction, the two waiting lines keep their order along the route. Opposite approaches share 17 seconds of green in a 40-second cycle, then the cross street. A light with a single axis is a pedestrian crossing, red 8 seconds in 48. Phases are invented. Buses follow their timetable and ignore lights and right of way.

### Last resorts

A driver refused 12 seconds as first at a line, with no red light, forces the way and keeps going until the vehicle is on the junction. The count starts again at a red light, behind a standing vehicle and at the next line. A final test on both vehicles' oriented footprints refuses a move into a vehicle in front, within a layer. A vehicle never blocks the one it follows. An 8 m search on a 20 m grid limits the pairs checked. Refusals are remembered for a quarter of a second. A vehicle refused for 3 seconds in all is let through when those refusals lead round a ring back to it, through up to 12 younger vehicles. It passes through the other's corner and keeps going until the two are apart. A vehicle refused by one that is only held, by a light, a bus or a queue, waits. Bodies can therefore overlap where sharp approaches meet. Each ten-minute replay counts 9 to 24 such moments among 50 to 80 vehicles, 6 to 15 seconds in all, none longer than 3 seconds at 12 or 60 updates a second. Two streets that join at a sharp angle can have waiting lines closer than a car is wide, and at 5 updates a second one rider and car stood overlapping there for 13 seconds. Refusing every touch locked the tight junctions of the centre. A trip can still end on a junction, where the vehicle arrives without asking for the way. Where lights stand a few metres apart, a queue can miss a green and wait close to a minute.

Ten minutes replayed at Place Pury, the station and Rue du Régional, without buses and on flat ground, gave these figures for cars.

| | Before | After |
| --- | --- | --- |
| Time standing | 33 to 60% | 4 to 10% |
| Removed after standing too long | 25 to 37% of cars | none |
| Median trip | 213 to 302 m | 389 to 499 m |
| Simulation update, median, on one desktop under other load | 0.09 to 0.16 ms | 0.06 to 0.24 ms |

The timings vary between runs by as much as they differ, so they show no measurable change. No phone was measured.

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
FEATURE_BRANCH=1 node --experimental-strip-types --test tests/unit/road-users.test.mjs tests/unit/traffic-network.test.mjs tests/unit/traffic-flow.test.mjs tests/unit/traffic-junctions.test.mjs
```

The junction tests cover conflicts, rank, signs and lights on small invented networks, and every light and sign of the city. The flow tests put single vehicles on those networks: following, a red light, the side street, a left turn, a stop sign, a full way out, a roundabout, a narrow street and a merge. A ten-minute replay at three busy places fails if a vehicle stands 60 seconds or traffic stands a fifth of the time.

The geometry checks cover every eligible edge, quay offsets and a bridge fixture. The raised quay keeps its fitted lane endpoint where it meets a side road. Rounding the turn after fitting the endpoint prevents an offset at one end from moving the whole straight off the strip. Simulations cover paused time, adaptive population, camera changes, following, bus turns, crossing and layer separation, permitted travel and oriented footprints over 300 updates at each of four sites. Flat test ground isolates motion. Check the integrated viewer for real heights, bus alignment, close detail and smoothness on hardware.
