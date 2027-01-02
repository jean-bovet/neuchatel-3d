# Scheduled transN buses in the detailed city

Neuchâtel 3D processed [opentransportdata.swiss](https://opentransportdata.swiss)
[Swiss GTFS Static 2027](https://data.opentransportdata.swiss/dataset/timetable-2027-gtfs2020),
SBB edition 19 December 2026, retrieved 1 January 2027. Service dates run from
13 December 2026 through 11 December 2027 inclusive. These are planned journeys.
Delays, cancellations and diversions announced separately are absent.

The viewer starts at the selected Swiss date and hour. Live advances the
bus clock and pausing freezes it. Outside the timetable year it illustrates
the same weekday by shifting the date in 52-week steps into the feed.
Holiday and school calendars may differ on those illustrative dates.

## Rights and refresh before release

The [binding German terms](https://opentransportdata.swiss/de/terms-of-use/)
and [English translation](https://opentransportdata.swiss/en/terms-of-use/)
§§1–2 and 5 permit processing and publication of file data without registration.
Publish under the data user's name and credit the source URL. Use
“Bus timetable processed by Neuchâtel 3D · https://opentransportdata.swiss”
with this extract, including the source download. Carry the credit into
LICENSES.md, the four-language credits, attribution script, viewer and image exports.
The source download automatically includes the JSON, Python script and TypeScript lookup.
Separate data terms apply alongside the project's software licence.

**Release prerequisite** — §5.2 requires refreshing at the underlying source cadence.
Arrange regular checks and regeneration on every new edition before distribution.
The [publication schedule](https://opentransportdata.swiss/en/cookbook/timetable-cookbook/gtfs/)
normally follows twice-weekly HRDF updates. The pinned local build alone cannot
meet this obligation. The read-only **Check transN timetable** workflow runs
daily at 09:17 UTC. On a new edition it tests regeneration on the runner
and stays red until the repository is current. Inspect failures promptly.
The runner discards the stage. Follow the local steps below to review and
publish the pair with approval.

## Local release check

Use Node 22.12+, curl and the Python environment below. From the repository
root run `node --experimental-strip-types scripts/transn-refresh.mjs`.
It checks the dated redirect of the [official 2027 permalink](https://data.opentransportdata.swiss/dataset/timetable-2027-gtfs2020/permalink)
without downloading the archive. The public CKAN API returned HTTP 403 in
the 1 January 2027 check. The permalink worked and still pointed at the
19 December edition. The [catalogue](https://data.opentransportdata.swiss/dataset/timetable-2027-gtfs2020)
announced a holiday break until 4 January. Check daily after 10:00 Swiss
time to catch the usual twice-weekly releases, including shifted dates.
An edition more than seven days old prompts a source-delay warning even
when local data match. Check notices and investigate unexplained delays.

| Exit | Meaning |
| --- | --- |
| 0 | The local edition matches and passes validation. |
| 1 | Freshness or validation failed. Hold the release and inspect the error. |
| 2 | The local copy is stale. A verified stage still leaves the checkout stale. |

To prepare a newer edition use a new external stage and the reviewed
Overpass response from Street matching below. If the cached response is
missing, repeat the query. Only matching relation IDs, line references and
ordered street members are pinned. A changed pin requires network review.

```sh
cache=$(mktemp -d)
curl -fsSG 'https://overpass.osm.ch/api/interpreter' \
  --data-urlencode 'data=[out:json][timeout:60];rel["route"~"^(bus|trolleybus)$"](46.975,6.89,47.02,6.97);out body;' \
  -o "$cache/routes.json"
node --experimental-strip-types scripts/transn-refresh.mjs \
  --stage "$cache/candidate" --relations "$cache/routes.json" --python .venv/bin/python
```

Add `--rebuild` to exercise a current edition. It must reproduce both
checked-in files byte for byte and match the archive digest. A newer
edition uses the official HTTPS download and records its computed SHA-256
for review. The tool leaves raw inputs in a separate external working
directory and only renames the verified candidate into the requested stage.
No files in the checkout are replaced. Verification covers edition and
service dates, current line and direction coverage, journey loss above 10%,
calendars, timing, stop projections, permitted turns and feasible motion.
An annual rollover requires explicit review before the current feed expires.

Before replacement, compare `manifest.json` and `legs.txt` with the previous
edition, recheck any changed paths, verify the recorded hashes and confirm
the network still matches. In a release branch replace **only** the staged
`public/data/transn.json` and `public/data/transn-routes.json` together.
Update the source pin, dated links, coverage counts and test fixtures.
Rerun the release check, transN tests and combined project verification,
including credits, budgets and source downloads. Publish the pair in one
approved deployment and verify both deployed hashes. The tool checks local
files only. It neither schedules updates nor deploys them.

## Reproduce

Use Python 3.11+ and pyproj 3.8.0 from scripts/requirements.txt. Keep the ZIP outside
the checkout. The script checks SHA-256 before reading any data. Omit `--check`
to write public/data/transn.json. For refreshes, download the latest dated resource
from the catalogue, pass its reviewed digest with `--sha256`, then update the pin,
source link, counts and regression examples together. Recheck operator IDs and
new GTFS fields, especially shapes and frequency service, at timetable changes.

```sh
cache=$(mktemp -d)
curl -fL 'https://data.opentransportdata.swiss/dataset/10155d9d-5625-43a4-988c-88a69b3874ac/resource/2804b0d3-76d4-4533-bee9-5d8259c5cafd/download/gtfs_fp2027_20261219.zip' -o "$cache/feed.zip"
.venv/bin/python scripts/transn.py "$cache/feed.zip" --check
node --experimental-strip-types --test tests/unit/transn.test.mjs
```

## Coverage

A separate scan of all operators' stop times found 5,660 distinct transN bus trip IDs
calling within terrain-core.json. Operators are 792 (16), 153 (101–122 and 421),
796 (TRN night services 151–155) and 156 (422, 425 and 450). All use route type 700.
The other core buses were PostAuto 380 and SBB replacement EV1–3. Rail, funicular
and boat services are outside this extract. As a cross-check, [transN line 101](https://www.transn.ch/101/)
lists both Cormondrèche and Marin-Epagnier, the Place Pury interchange and the
Croix-du-Marché and Terreaux Muséum alternatives. See also [120](https://www.transn.ch/120/)
and [121](https://www.transn.ch/121/).

Counts are trip records across all service calendars, not daily departures.
Directions follow the feed, with no inferred reverse for 152–155. Paths count
distinct ordered stop-ID sequences per line after clipping, including exterior anchors.
Stops count distinct in-core IDs per line, so platforms can count separately.

| Line | Direction 0 | Direction 1 | Paths | Stops |
| --- | ---: | ---: | ---: | ---: |
| 16 | 2 | 2 | 2 | 3 |
| 101 | 828 | 826 | 7 | 25 |
| 102 | 239 | 238 | 3 | 9 |
| 106 | 67 | 67 | 3 | 14 |
| 107 | 240 | 253 | 3 | 13 |
| 108 | 199 | 198 | 2 | 14 |
| 109 | 649 | 577 | 15 | 28 |
| 120 | 119 | 99 | 2 | 9 |
| 121 | 112 | 112 | 2 | 7 |
| 122 | 224 | 193 | 2 | 9 |
| 151 | 3 | 1 | 4 | 6 |
| 152 | 3 | 0 | 2 | 1 |
| 153 | 1 | 0 | 1 | 5 |
| 154 | 1 | 0 | 1 | 1 |
| 155 | 1 | 0 | 1 | 1 |
| 421 | 43 | 43 | 2 | 18 |
| 422 | 171 | 138 | 3 | 2 |
| 425 | 2 | 2 | 2 | 5 |
| 450 | 4 | 3 | 2 | 3 |

## Street matching

The ZIP lacks both shapes.txt and trip shape IDs. The operator timetable gives
stop order and schematic information. No redistributable street-level trace was
verified. Stops project from WGS84 to LV95, rounded to 0.01 m in scene coordinates
(x = E − 2561200, z = 1204500 − N). This precision does not imply survey accuracy.
The detailed terrain spans x −990 to 1010 and z −990 to 610 m. Only trips with
an in-bounds call qualify. Pass-throughs without calls cannot be established here.

There are 76 inside stop IDs and 30 exterior timing anchors. Runs split on
leaving the core (106 and 109 re-enter), keeping one adjacent call on either
side where available. The resulting 6,183 segments share 153 timed patterns.

The [traffic network](traffic-network.md) supplies directed edges and legal-turn
hints. Route relations from [Swiss Overpass](https://overpass.osm.ch/api/interpreter)
are supplementary evidence. Both inputs and the resulting transn-routes.json
use © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright),
[ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Include the derived
paths in the map source offer and retain these notices. The JSON records relation
IDs and graph edge indices, with call distances in centimetres along each path.
Keep the network, timetable and path indices together. Recompile and verify
on every change of either input, including any change to edge or pattern ordering.

Query on 1 January 2027, response base 119614, SHA-256
`d5eb5db7ebcf344193fa8b2f0559d4b432df95e055c40f5c253d4215f27de8ed`.
Save the JSON outside the project. A live query can change.

```overpass
[out:json][timeout:60];rel["route"~"^(bus|trolleybus)$"](46.975,6.89,47.02,6.97);out body;
```

```sh
node --experimental-strip-types scripts/transn-routes.mjs "$cache/routes.json" > "$cache/legs.txt"
node --experimental-strip-types --test tests/unit/transn*.test.mjs
```

The compiler considers up to 18 nearby directed projections per stop. It penalizes
left-side platforms, lateral distance and ways outside the line's relations.
It carries competing arrivals through successive stops and follows the network's
bus permissions and turn rules. All 59 distinct line and stop sequences have
continuous paths. Every in-core call projects within 25 m of its feed position,
or of its reviewed platform.

The feed places some stops well away from their platform. At Bas-de-la-Main
both directions share one spot, while the platforms stand about 40 m apart.
`scripts/transn-platforms.mjs` lists the 18 stops where the bus calls at the
OpenStreetMap node instead. Five were checked against SWISSIMAGE for a shelter,
a raised kerb or a standing bus: Bas-de-la-Main in both directions, Poste,
St-Nicolas MEN towards Place Pury and Rue de la Côte. The maintainer confirmed
thirteen more on the aerial image: Boine and Oriette in both directions, Plan,
Rochettes, Régional, Liserons, Croix-du-Marché and Place Pury bays C, F, G and H.
At Croix-du-Marché and one side of Boine only a point on the lane is mapped.
Towards Place Pury at Bas-de-la-Main the node marks the far end of the painted
bay, so the front of the bus stops level with it.

The feed still decides the streets. The node only moves the call along them,
by 11 to 42 m. A trip that starts at Place Pury bay G or H begins one street
section earlier to reach its bay. A few rare trips reach Place Pury by another
street and keep the feed's point. Node positions were read on 2 January 2027
and converted with swisstopo's approximate formulas, good to about a metre.
Add a stop only after the same check.
The audit prints path index, line, direction, stop pair, metres, ratio to direct
distance, metres without same-line way evidence and structure IDs. Legs recur
across variants. Counts below include external anchors. A full match means
way membership in the line's combined relations, without proving the exact
direction, sequence, date or lane used by a particular trip.

| Lines | All ways supported | Partially supported | Inferred |
| --- | ---: | ---: | ---: |
| 101, 106, 108, 120, 121, 122, 421, 425 | 140 | 0 | 0 |
| 102 | 10 | 2 | 0 |
| 107 | 19 | 1 | 0 |
| 109 | 90 | 3 | 0 |
| 422 | 1 | 3 | 1 |
| 450 | 1 | 3 | 0 |
| 16, 151–155 | 0 | 0 | 23 |
| Total | 261 | 12 | 24 |

Inspect Place Pury to Oriette on 102, St-Honoré to Pury on 107, Esplanade du
Mail on 109, the Vauseyon, Université and Riveraine links on 422 and the
station and mountain approaches on 450. No line-specific relation was found
for 16 or 151–155. Line 16 uses 450 as a hint around Case à Chocs.
For distant anchors on the mountainside, at Auvernier or Marin, the compiler
substitutes an exterior point near Vauseyon, Port-Roulant or Maladière for
routing only. Animation clips the outer legs at the first exit or last entry
around the calls, avoiding a second appearance under town on the motorway.
The original headsign and timetable remain unchanged.

## Playback and integration

Call once after Live is requested, with an existing traffic network. Parent
visibility and frame scheduling belong to the caller. Scheduled vehicles
replace the earlier University loop and the fixed buses at Place Pury.
The returned list of nearby bus footprints and forecasts is reused on
the next call. [Cars and cyclists](road-users.md) use it to yield.

```ts
import {scheduledBuses} from './transn';

const updateBuses = await scheduledBuses(parent, geography, night, network, phone);
const obstacles = updateBuses('2027-06-07', 8 * 3600 + 60, camera.position);
```

In 131 timed patterns a consecutive pair has zero seconds between departure
and arrival. The animation estimates stop times within the schedule using a
minimum six-second intermediate dwell, 1.2 m/s² acceleration, 1.5 m/s²
braking, curvature-dependent speeds and a 13.5 m/s ceiling on path distance.
It stretches each feasible driving profile to the time available. Distant
anchors absorb excess time off scene. Nine patterns on 109 and 422 require
extending the scheduled visibility interval by up to 152 seconds. This is a
simulation. Simultaneous overlapping stands can suppress a vehicle and no
dispatch, traffic signals or vehicle-to-vehicle following are simulated here.

The model uses a smoothed right-lane offset, two axle heights, estimated
bridge interpolation, prepared railway underpass terrain and the Prébarreau
and Champ-Coco floor profiles. Lanes, wheel contact, clearance and the
shared two-axle fleet are approximations. The author's Place Pury reference
photos informed the stop review. Near buses reuse opening doors, moving wheels
and front and side destination displays. Beyond 185 m (110 m on phones) or
six detailed buses (three on phones), a shared instanced model represents
traffic out to 950 m (520 m on phones).

## Lookup

Load once when needed. Rebuild the schedule on simulated local date changes.
The lookup reads Swiss wall-clock fields directly. No host time zone or clock
is consulted. A repeated autumn hour maps to the same schedule twice and the
caller controls skipping the spring gap. Calendar exceptions override weekday
flags. Prior service dates cover GTFS hours above 23, including spillover
after the final service date. The raw lookup does not extrapolate. The
viewer applies the representative weekday rule above before calling it.

```ts
import {cityJson} from '../data/cityData';
import {scheduleFor, type Timetable} from './transn/timetable';

const data = await cityJson<Timetable>('/data/transn.json');
const day = scheduleFor(data, '2027-01-04');
for (const {pattern, start, tripId, serviceDate} of day.activeAt(8 * 3600 + 60)) {
 const stops = pattern.calls.map(([id, arrival, departure]) => ({
  ...data.stops[id], arrival: start + arrival, departure: start + departure
 }));
 console.log(serviceDate, tripId, pattern.line, pattern.direction, pattern.destination, stops);
}
```

`day.runs` holds sorted candidates intersecting the local day, including anchors.
`activeAt` accepts fractional local seconds in [0, 86400) and uses half-open
intervals. Times are relative to the queried midnight. The same service date
and trip ID can identify multiple successive segments. Each raw pattern's runs
contain service-day start seconds, calendar key and GTFS trip ID. The calendar
strings use one flag per day from the first date. Call offsets are seconds
from the segment's first arrival. Stop names, platforms and display destinations
retain feed spelling. The lookup does no loading, drawing or scheduling itself.
