# Cars and bicycles

This module draws illustrative activity on the [directed traffic graph](traffic-network.md). It owns no clock, loader, event listener or animation loop. Create it once after the network arrives and supply the viewer's accumulated street time in seconds. A fixed time holds wheel, pedal and route positions. Moving the camera can still change detail or populate newly visible streets.

```ts
const {roadUsers} = await import('./roadUsers');
const update = roadUsers(group, geography, streetNight, network, phone);
update(streetTime, camera.position, busCentres);
```

The owner supplies bus centres in local metres and decides when to load, advance, pause and hide this layer. Remove the older promenade bicycle and university traffic calls when connecting it. The old exports remain available. The traffic layer has no influence on Live defaults or history.

## Distribution and motion

A 90 m grid indexes directed sections at most 32 m apart. The neighbourhood reaches 490 m on desktop and 310 m on phone. Route starts are weighted by length, road class, cycling provision and horizontal distance from the camera. Every eligible direction has a positive weight. The snapshot has 3,335 car and 3,811 bicycle directions available for starts, including bridge sections. The maximum populations are 140 and 64 respectively. A camera jump builds at most 24 or 15 candidate routes per update until the new neighbourhood fills. Over time actors retire at route ends, after 18 seconds stuck, or outside the local area. Their replacements normally start outside 34 m. A sample can have empty streets and disconnected short trips.

The generator uses legal turns, a seeded random sequence and no immediate reversal. It aims for 700 m by car and 350 m by bicycle. Each traveller keeps right in the estimated lane. Shared junctions blend the two offsets. Quadratic arcs round corners, and the axle positions determine heading and slope. Class speeds, including slower cycling on footways, and individual speed variation are estimates. Position and wheel travel use the same path distance.

Simulation steps are at most 80 ms. At most 400 ms of a long interruption is advanced. Approaches compete by arrival time with preference for circulating traffic and waiting time. Signals alternate in an illustrative nine-second phase. Controls on a node can affect more approaches than signed in reality. A forward gap check slows followers. A final test on both vehicles' oriented footprints rejects overlapping moves within a layer. A 20 m grid limits the pairs checked. Buses supply points without headings, lengths or levels. Followers leave an estimated half-length, and an actor overtaken through its centre retires. There is no physical guarantee against a moving bus, pedestrians, parked objects, mismatched layers or inaccurate map geometry.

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

The geometry checks cover every eligible edge, quay offsets and a bridge fixture. Simulations cover paused time, camera changes, bus following, permitted travel and oriented footprints over 300 updates at each of four sites. Flat test ground isolates motion. Check the integrated viewer for real heights, bus alignment, close detail and smoothness on hardware.
