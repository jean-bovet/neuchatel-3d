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

A 90 m grid indexes directed sections at most 32 m apart. The neighbourhood reaches 490 m on desktop and 310 m on phone. The number of vehicles follows the streets around the camera, weighted by length, road class, cycling provision and horizontal distance. The maximum populations are 140 and 64 respectively. After a camera jump, the streets are filled where they stand, as if the traffic had been there all along: the first three attempts favour starts within 55 m. Each update tries at most nine routes on desktop or six on phone. In the viewer, the loop yields between attempts after 1.5 ms of CPU wall time since the update began. A single route can take longer. A paused view does not request additional frames.

Repeated simulation updates above 3 ms trim distant population in steps of 15 percentage points down to 45% of the local target. At most one distant actor retires per update and those within 100 m are protected from this adjustment. After 90 consecutive updates under 1.6 ms the target recovers by five percentage points. This uses measured simulation cost, independent of the Live frame cadence. Tests can pass a controlled clock or leave timing disabled. Actors also retire at the end of their trip, after standing 75 seconds, or outside the local area.

### The hour of the day

The number of vehicles follows the clock of the viewer. [One table per kind of day](../src/moving/roadUsers/demand.ts) gives, for each hour, the share of the busiest hour on the road: two peaks and a fuller midday on a working day, one broad afternoon at the weekend, a few cars and almost no cyclists at night. Between two hours the share moves evenly. These shares are estimates in the usual shape of a town's counts, not measurements of Neuchâtel.

The share multiplies every weight, so the population, the starts at the edge and the starts at gates all follow it. As the hour passes, fewer vehicles set off and those on the road finish their trips: none is taken off. When the time is set more than ten minutes away, the scene is another moment. The surplus leaves at once and the streets are filled where they stand, as after a camera jump. Public holidays count as working days.

### Seen from afar

The vehicles that drive by the rules live around the point under the camera. From high above, the camera looks at streets far from that point, and most of them would be empty. [A second fleet](../src/moving/roadUsers/afar.ts) of cars fills the rest of the city. It comes into view between 100 and 160 m above the ground, each car growing with the height, and shrinks towards the point under the camera, where most of the others are: from full size 230 m away to nothing 150 m away. Beyond 230 m both fleets are on the streets, and since they do not know of each other, a car of one can drive through a car of the other. From that height it is not seen.

Each car follows one of 48 fixed ways, 24 on a phone, between two real places: the border of the map, a tunnel, the end of a main street or a large car park. The places are drawn by the square root of their weight, since by weight alone nearly every way would run through the motorway tunnel, out of sight. The way is the cheapest one, as nearby, and counts for at most 9 km. A car's place is read off the viewer's clock: it sets off every so many seconds and drives at three quarters of the street speed, 15% more or less. Setting the time therefore moves these cars as it moves the buses, and a trip under way at midnight goes on into the next day. A car comes out of its gate small, is not shown in a tunnel and ends at the other gate. A whole trip is made or not, by [the hour](#the-hour-of-the-day) and the day on which it sets off: about 360 cars on a desktop and 110 on a phone at the busiest hour, a few more or less as they are shared among the ways, about three quarters of them in sight at once and the others in tunnels or between two trips.

These cars follow no rule. They do not stop at lights, do not queue and drive through each other and through the buses, which is not seen from that height. They are cars only. The ways are found two per update when the camera first goes up, 0.07 s of work in all on a desktop, and looking up every car's place takes about 0.02 ms an update. Those two timings were taken under other load and are unresolved.

### Where trips begin and end

Away from a camera jump, a vehicle comes onto the road and leaves it only at a real place, or at the edge of the neighbourhood. [The gates](../src/moving/roadUsers/gates.ts) are these places. The snapshot has 830 for cars to start from and 825 to end at, and 694 and 698 for bicycles.

| Gate | For cars to start from | What is seen |
| --- | ---: | --- |
| A street cut by the edge of the map | 24 | The vehicle grows or shrinks over 3 m |
| A street that stops, a yard or a lane | 267 | The same |
| Halfway along a tunnel | 36 | Nothing, tunnels are hidden |
| A driveway | 325 | It drives the first metres of the mapped driveway at walking pace |
| A parking aisle | 160 | The same |
| A garage entrance | 18 | The same |

A driveway or an aisle on a street open both ways counts once for each direction. A one-way aisle is only a way in or a way out, and one closed to cars or to bicycles is no gate for them.

A street counts for a trip only when it hangs together with the rest: from it one can reach the larger streets without turning on the spot, or be reached from them. A turn that is allowed only to those who come from a certain street is not counted on. A gate on a dead end therefore sends vehicles out one way and takes them in the other. Weights are estimates: road class for street ends and tunnels, the size of a car park to the power 0.75, one for a driveway. Cyclists use driveways and not car parks.

A new trip starts at a gate inside the neighbourhood, or in the outer 80 m of it on a street heading in, already at speed. Ground that a moving camera has just reached takes vehicles in both directions, for two seconds. The streets to start from are listed again every 35 m of camera travel, and each start is checked against where the camera is now. After a camera jump the streets are filled where they stand for three seconds at most. A device too slow to finish by then gets the rest at the gates and at the edge. A trip ends at a gate 150 to 1,600 m away by car, or 150 to 900 m by bicycle, drawn by weight. Gates inside the neighbourhood count three times. A trip arriving from the edge ends ahead of it, at least four fifths of the way to the camera. [The way](traffic-network.md) is the cheapest one, where side streets count 1.2 times their length, service streets 2.75 times and turning back on oneself 250 m. A way longer than 3 km is dropped, and the search for it stops at what 4.5 km count for. Most trips leave the neighbourhood before they end.

A vehicle coming out of a driveway waits with its front at the side of the street while anyone is in the lane there or three seconds from it. It does not start at all in front of someone. On a driveway a vehicle is in nobody's lane and is kept apart by its body alone. After 25 seconds without a way out, the driver gives up and the vehicle is removed where it waits. A vehicle turning into a driveway brakes to 2.5 m/s on the street. A driveway on the left is reached across the other direction. Coming out, the vehicle waits for both lanes. Turning in, it waits in its own lane, 4 m before the turn, while anyone is within three seconds in the other. A lane that is only crossed is free once a tail is past. Two vehicles that turn across each other leave the way into the other's driveway free where they still can, and the older goes first. With driveways 8 to 12 m apart the two can still graze for a second. The side of the street, where a vehicle waits to come out, is measured from the axis of the street, however the driveway meets it. Where the line joins and leaves the street is read from the rounded line itself, so every vehicle counts its place in a lane from the same point.

The way uses legal turns, a seeded random sequence and no immediate reversal. Each traveller keeps right in the estimated lane. Shared junctions blend the two offsets. Quadratic arcs round corners, and the axle positions determine heading and slope. Class speeds, including slower cycling on footways, and individual speed variation are estimates. Position and wheel travel use the same path distance.

Simulation steps are at most 80 ms. At most 400 ms of a long interruption is advanced. [The seeding](../src/moving/roadUsers/simulation.ts) decides which vehicles are on the road. [The flow](../src/moving/roadUsers/flow.ts) moves them, and [the junction rules](../src/moving/roadUsers/junctions.ts) say who goes first. Every rule and value below is an estimate. No signal plan, lane connection or traffic count was surveyed.

### Following

Each vehicle follows the first one ahead on its own route, on its section or past the next nodes, when it lies within 50 m. Speed comes from the Intelligent Driver Model of Treiber, Hennecke and Helbing (2000). A car accelerates at 2.1 m/s², brakes comfortably at 3 m/s², keeps 1.1 seconds and stands 1.6 m behind. A cyclist uses 1.3 m/s², 2.5 m/s², 0.8 seconds and 0.8 m. The model's braking never exceeds 8 m/s². A waiting line, the vehicle ahead on the same section and a refused move stop a vehicle at once, whatever its speed. Drivers slow in time for a turn, a sign, a mini-roundabout and a slower street. A car passes a cyclist, and a rider filters past a queue, only where their lanes lie more than 1.38 m apart and neither turns off at or before the next junction, or within 15 m. Elsewhere the one behind follows. Two cars meeting on a street narrower than two lanes slow to 2.5 m/s and their bodies may overlap as they pass.

### Junctions and lights

Only a node where three or more streets meet is a junction. A bend or a mapped sign is not. The waiting line lies up to 6.5 m before the node, less on a short approach. Two movements conflict when they join the same section or when their lines through the node come within a metre. Vehicles from the same approach never conflict.

A vehicle enters when nothing conflicting is on the junction and no conflicting vehicle of higher rank arrives within its crossing time. Rank puts circulating roundabout traffic first, then the larger road class, then the approach without a sign, then any movement other than a left turn. Equal ranks go in order of arrival. Priority to the right is not modelled. A vehicle also waits until the way out has room for it, except on a roundabout. A ring of up to 12 vehicles each waiting for room behind the next moves off together. A vehicle past the point of a comfortable stop keeps its right to enter. It loses it as soon as it could stop again, behind a bus or a queue. A vehicle standing in a queue makes no claim on the junction ahead.

A give-way or stop sign is mapped up to 30 m before its junction and governs the section entering it. A stop sign requires 0.8 seconds at rest. Signal heads within 30 m of each other form one light. A head mapped on the street governs the direction that reaches the nearest junction within 40 m, or both directions when none is that near. A head mapped on the junction governs every approach. Where a light stands just before a junction, the two waiting lines keep their order along the route. Opposite approaches share 17 seconds of green in a 40-second cycle, then the cross street. A light with a single axis is a pedestrian crossing, red 8 seconds in 48. Phases are invented. Buses follow their timetable and ignore lights and right of way.

### Last resorts

A driver refused 12 seconds as first at a line, with no red light, forces the way and keeps going until the vehicle is on the junction. The count starts again at a red light, behind a standing vehicle and at the next line. A final test on both vehicles' oriented footprints refuses a move into a vehicle in front, within a layer. A vehicle never blocks the one it follows. An 8 m search on a 20 m grid limits the pairs checked. Refusals are remembered for a quarter of a second. A vehicle refused for 3 seconds in all is let through when those refusals lead round a ring back to it, through up to 12 younger vehicles. It passes through the other's corner and keeps going until the two are apart. A vehicle refused by one that is only held, by a light, a bus or a queue, waits. Bodies can therefore overlap where sharp approaches meet. Each ten-minute replay counts up to 10 such moments among 70 to 105 vehicles, at 5, 12, 20, 30 and 60 updates a second. As a rule they last under 3 seconds each and under 10 seconds in all. About one replay in ten has a long one, 6 to 24 seconds, at the group of lights west of Place Pury, which two of the three places can see: a driver who forced the way after 12 seconds, or a vehicle let through, meets the queue of the next light 13 m further and stands inside the other until it moves. Which replay it is depends on the random draws, as 54 replays with eight different sequences showed. An earlier version of this page gave 3 seconds as the longest, from one sequence alone. Two streets that join at a sharp angle can also have waiting lines closer than a car is wide. Refusing every touch locked the tight junctions of the centre. A trip can still end on a junction, where the vehicle arrives without asking for the way. Where lights stand a few metres apart, a queue can miss a green and wait close to a minute.

Ten minutes replayed at Place Pury, the station and Rue du Régional, without buses and on flat ground, gave these figures for cars.

| | Before | After |
| --- | --- | --- |
| Time standing | 33 to 60% | 4 to 10% |
| Removed after standing too long | 25 to 37% of cars | none |
| Median trip | 213 to 302 m | 389 to 499 m |
| Simulation update, median, on one desktop under other load | 0.09 to 0.16 ms | 0.06 to 0.24 ms |

The timings vary between runs by as much as they differ, so they show no measurable change. No phone was measured.

With trips between real places, the same replays gave these figures. "Before" is the column "After" above, measured again.

| | Placed around the camera | Between real places |
| --- | --- | --- |
| Appearing or vanishing in the middle of a street, after the first filling | most vehicles | none |
| Cars within 150 m of the camera, on average | 11 to 16 | 5 to 10 |
| Cars and bicycles in all | 78 to 111 | 74 to 105 |
| Time standing, all vehicles | 3 to 9% | 3 to 16% |
| Longest stand | 37 s | 42 s |
| Median trip by car, while in the neighbourhood | 344 to 482 m | 846 to 1,000 m |
| Trips ending at a gate in view, per ten minutes | none | 69 to 110 |
| Simulation update, mean, on one desktop under other load | 0.08 to 0.13 ms | 0.12 to 0.19 ms |

Traffic is thinner close to the camera, since nothing is placed there any more: vehicles are spread along their ways, and most of those ways are the main streets. Sizing the population on a wider area brings the nearby traffic back to 10 to 13 cars at two of the three places, with up to 140 vehicles in all. The junctions do not carry that: at the group of lights west of Place Pury, queues then stood for over a minute in some replays and two bodies overlapped for up to 20 seconds. The population therefore stays as it was. The timings are unresolved, for the same reason as above.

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
FEATURE_BRANCH=1 node --experimental-strip-types --test tests/unit/road-users.test.mjs tests/unit/traffic-network.test.mjs tests/unit/traffic-flow.test.mjs tests/unit/traffic-junctions.test.mjs tests/unit/traffic-gates.test.mjs tests/unit/traffic-demand.test.mjs tests/unit/traffic-afar.test.mjs
```

[The tests of the cars seen from afar](../tests/unit/traffic-afar.test.mjs) cover the height at which they come into view, the ground left to the others, the hour, midnight, a still picture while the ways are being found, and that a car appears and vanishes only at a gate or at the mouth of a tunnel. The junction tests cover conflicts, rank, signs and lights on small invented networks, and every light and sign of the city. The flow tests put single vehicles on those networks: following, a red light, the side street, a left turn, a stop sign, a full way out, a roundabout, a narrow street and a merge. They also cover a driveway: waiting at the side of the street, pulling out, turning in, the same across the other direction, a trip that starts exactly at a junction, and the size of a vehicle at a gate. A ten-minute replay at three busy places fails if a vehicle stands 60 seconds or traffic stands a fifth of the time. Another fails if a vehicle appears or vanishes anywhere but at a gate or at the edge of the neighbourhood. [The gate tests](../tests/unit/traffic-gates.test.mjs) cover each kind of gate on an invented town, and that trips between the gates of the city find their way.

The geometry checks cover every eligible edge, quay offsets and a bridge fixture. The raised quay keeps its fitted lane endpoint where it meets a side road. Rounding the turn after fitting the endpoint prevents an offset at one end from moving the whole straight off the strip. Simulations cover paused time, adaptive population, camera changes, following, bus turns, crossing and layer separation, permitted travel and oriented footprints over 300 updates at each of four sites. Flat test ground isolates motion. Check the integrated viewer for real heights, bus alignment, close detail and smoothness on hardware.
