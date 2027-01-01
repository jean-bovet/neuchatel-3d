# Scheduled transN buses in the detailed city

Neuchâtel 3D processed [opentransportdata.swiss](https://opentransportdata.swiss)
[Swiss GTFS Static 2027](https://data.opentransportdata.swiss/dataset/timetable-2027-gtfs2020),
SBB edition 19 December 2026, retrieved 1 January 2027. Service dates run from
13 December 2026 through 11 December 2027 inclusive. These are planned journeys.
Delays, cancellations and diversions announced separately are absent.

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
meet this obligation. No ongoing refresh job is included here.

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

## Street matching remains open

The ZIP lacks both shapes.txt and trip shape IDs. The operator timetable gives
stop order and schematic information. No redistributable street-level trace was
verified. Stops project from WGS84 to LV95, rounded to 0.01 m in scene coordinates
(x = E − 2561200, z = 1204500 − N). This precision does not imply survey accuracy.
The detailed terrain spans x −990 to 1010 and z −990 to 610 m. Only trips with
an in-bounds call qualify. Pass-throughs without calls cannot be established here.

There are 76 inside stop IDs and 30 exterior timing anchors. Runs split on
leaving the core (106 and 109 re-enter), keeping one adjacent call on either
side where available. The resulting 6,183 segments share 153 timed patterns.
Match directed roads between calls, respecting platforms, one-way streets,
turns and bus-only links. Clip the matched line at the bounds before display.
Some exterior anchors are kilometres away, particularly on 16. Inspect these
approaches separately. In 131 patterns at least one consecutive pair has
zero seconds between departure and arrival. Redistribute time over measured
distances within surrounding timepoints for animation and label that estimate.
Retain actual headsigns even where the terminal lies outside.

## Lookup

Load once when needed. Rebuild the schedule on simulated local date changes.
The lookup reads Swiss wall-clock fields directly. No host time zone or clock
is consulted. A repeated autumn hour maps to the same schedule twice and the
caller controls skipping the spring gap. Calendar exceptions override weekday
flags. Prior service dates cover GTFS hours above 23, including spillover
after the final service date. No extrapolation to other years is applied.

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
