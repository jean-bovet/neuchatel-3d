# Moving traffic network

This is a static model for ambient traffic. It does not establish legal routes or current conditions. The viewer loads it on the first active Live frame.

```ts
import {cityJson} from './data/cityData';
import {createNetwork, type NetworkData, permits} from './moving/network';

const network = createNetwork(await cityJson<NetworkData>('/data/traffic-network.json'));
const crossing = network.route('car', 1517, 932); // 4,802 m west to east
const lane = network.edges.find(e => e.way === 26699695 && !e.forward)!;
const ride = network.generate('bicycle', lane, 800);
const busCandidates = network.edges.filter(e => permits(e, 'bus'));
const exits = network.next('bus', busCandidates[0]);
```

- Routes contain `mode`, horizontal `length` in metres, `points` as local `{x,z}` in travel order and `steps` as directed edges. Each step has its own points including both endpoints. Joined routes omit the repeated endpoint. Treat these shared objects as read-only.
- Use `way` (OSM ID), `kind` (highway class), `forward` (along the mapped way), `section` (common to both directions), `from` and `to` (junction indices). Indices are specific to this snapshot. Junctions expose position, incoming and outgoing edges and a control hint where mapped. A stop or yield can apply to just one approach.
- `lanes` is a directional count, estimated by halving undirected two-way totals and rounding down with minimum one, or zero if unknown. `busLanes` marks designated bus or PSV lanes in travel order, bit zero on the left. `cycle` distinguishes lane, track, shared bus lane, shared lane and contraflow without lane evidence. These are hints for placement. No lane widths, turn-lane geometry or lateral offsets are measured here.
- `bridge`, `tunnel`, `layer` and `roundabout` carry structure and circulation information. Only shared OSM node IDs connect, never a geometric crossing. Resolve deck heights and occlusion separately. Avoid drawing on an unverified or hidden span.
- `next(mode, edge, previous)` needs the immediately preceding edge if there is one. `route` finds a shortest horizontal path with A* on directed arrivals. Missing, identical or unreachable endpoints give `undefined`. `generate` walks legal turns without repeating a section until the target distance or a dead end. It accepts an optional seeded random function returning values in [0,1). Reject short trips when spawning. Bus permission alone does not predict scheduled lines or vehicle clearances.

## Coverage

[OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/), retrieved 1 January 2027 via [Swiss Overpass](https://overpass.osm.ch/api/interpreter), response base 119613. The source download includes the derived graph and compiler. The model uses 1,493 of 4,925 highway ways, 2,057 nodes, 2,400 sections and 4,059 directed edges. There are 34 ways with bridges, 62 with tunnel tags and 24 roundabout ways. The cycling network includes 28 cycleway, 80 footway, 51 path and 7 track ways.

| Mode | Ways | Sections | km counted once per section | Directed edges | Reachable from node 1517 | No onward turn without reversal |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Car | 1,269 | 2,075 | 157.3 | 3,401 | 2,794 | 358 |
| Bicycle | 1,328 | 2,211 | 157.2 | 3,853 | 3,255 | 398 |
| Bus | 1,284 | 2,103 | 158.8 | 3,439 | 2,855 | 347 |

The viewer's earlier street extract shares 1,487 way IDs and 10,753 of 10,959 unique graph vertices exactly. Editing, split ways and different source dates can affect placement. Six new IDs are 1485281221, 1594725108, 1594817129, 1594817131, 1594817132 and 1597627861. Rendered coverage and local street corrections still need visual checks. An edge can be isolated or accessible only from outside the terrain.

Exclusions are sequential. Other classes and areas remove 563 ways, driveway, parking, drive-through and emergency service types remove 439, access and missing path permission remove 2,313, and boundary or node access removes 117. Keep only consecutive nodes inside the 5,980 by 4,980 m terrain. A barrier removes adjacent sections for affected modes. Roads allow ordinary traffic by default. More specific access wins, including directional, bicycle, motorcar and bus or PSV overrides. Destination, permit, delivery, private and dismount tags do not grant through travel. Off-road paths require explicit permission except bicycles on cycleways. An unsigned left-side lane alone does not override one-way travel. No time-dependent rules or temporary closures are modelled.

Of 116 turn relations, 94 yield 95 rules including two for the single via-way turn (11818265). Fourteen same-way U-turn bans are covered by excluding immediate reversal. Six relations fall outside the retained graph and two incomplete relations (13364448 and 18436850) lack a from or to way. Bus exceptions are preserved.

## Driveways and car parks

`network.accesses` lists 381 places where vehicles leave and join the streets: 225 driveways, 140 parking aisles and 16 garage entrances. Each has a `kind`, a `weight`, its `points` from the street inwards and its `sides`, the directed edges of the street at that point with the distance along each. `mask` holds the modes it is open to, and `out` and `in` say whether it is driven onto the street and from it. In the file the three are one number: 1 for cars, 2 for bicycles, 4 for the way out and 8 for the way in. [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL 1.0, retrieved 2 January 2027 via Swiss Overpass, response base 119620.

- A mapped `service=driveway` or `service=parking_aisle` way counts when one of its nodes lies on a street that the graph kept. 126 others join a way outside the graph, and 8 are closed: `access=no`, no vehicle allowed, or fewer than two points. Each access left out counts once. Only the first 12 m of the path are stored, from the street inwards. A path shorter than 4 m is left out: none in this snapshot.
- `motorcar`, `motor_vehicle` and `vehicle` set to `no` close an access to cars, `bicycle` and `vehicle` to bicycles. Private accesses stay open, to those who live there. `oneway` makes an access a way in or a way out, in the spellings the street compiler reads: 24 are ways out only and 21 ways in only.
- A way that crosses the street has an arm on each side, and each arm of 4 m or more is an access. [The compiler's tests](../tests/test_traffic_accesses.py) cover the tags, the arms and the counts of what is left out.
- The weight of a car park is its mapped capacity, or its mapped area divided by 25 m² and at least 4, shared between its aisles and at most 200. A parking aisle outside any mapped car park weighs 8. A way with a `parking_entrance` node or through a building is a garage and weighs 30. A driveway weighs 1. These are estimates of size, not counts of traffic.
- `between(mode, start, goal, cost)` finds the way from one directed edge to another, both included. `cost(edge, previous)` gives what an edge counts for in metres, at least its length. Without it the shortest way is returned. An edge that cannot be reached gives `undefined`, and so does a way that counts for more than the optional `limit`.

## Rebuild

Use the project Python environment with pyproj 3.8.0. Save this query's JSON outside any checkout. Live responses change. Recheck tags, rule shapes, bounds, counts, examples and tests for a new edition.

```overpass
[out:json][timeout:80];
way[highway](46.975,6.89,47.02,6.97)->.w;
(.w;node(w.w);rel(bw.w)[type=restriction];);
out body qt;
```

The driveways and car parks come from a second query, with shapely 2.2.0 as well. The first script writes the file anew, so the second always runs after it.

```overpass
[out:json][timeout:120];
(
  way[highway=service][service~"^(driveway|parking_aisle)$"](46.975,6.89,47.02,6.97);
  way[amenity=parking](46.975,6.89,47.02,6.97);
  node[amenity=parking_entrance](46.975,6.89,47.02,6.97);
)->.a;
(.a; node(w.a);)->.b;
.b out body qt;
way(bn.b)[highway];
out body qt;
```

```sh
python scripts/traffic-network.py "$NEUCHATEL_CACHE/traffic-osm.json"
python scripts/traffic-accesses.py "$NEUCHATEL_CACHE/traffic-access-osm.json"
node --experimental-strip-types --test tests/unit/traffic-network.test.mjs tests/unit/traffic-gates.test.mjs
```

An access row holds the way of the street, the kind (0 driveway, 1 parking, 2 garage), the weight, who may use it and which way (1 cars, 2 bicycles, 4 the way out, 8 the way in, added up), the point on the street in centimetres and the deltas of its path.

The compiler projects WGS84 to LV95, subtracts 2,561,200 from easting and subtracts northing from 1,204,500. Nodes store absolute centimetres and sections store intermediate centimetre deltas from the preceding point. The last point is the destination node. Mode bits are car 1, bicycle 2 and bus 4. See the tuple declarations in [the decoder](../src/moving/network/index.ts).
