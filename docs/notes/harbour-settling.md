# Harbour detail on pause · #31

Keep the experiment disabled. The [first trial](#first-trial) at the end describes the
cluster choice and archive split. The revision reported first tests visibility, reuse and upload
scheduling separately. All measurements are local to Chromium on one Mac with Metal.
Touch emulates a 375 × 812 viewport at 2×. The desktop viewport is 1440 × 900 at 1×.
There are no physical phone, GPU completion, texture memory or process memory results.

## Reproduction

Use separate clean directories for each build, with local dependencies and the same
final scripts directory as HARNESS. Production is d336f64 with no flags. The disabled
P2 changes end at ce3a402. Build 0a2fb00 for A+B, 914130c for C, d4fe9e6 for D
and f1a1e4c for the candidate. Use the final harness from e3046f1 for all.
Give each build its own dist and generated files. Keep the logs outside the checkout.

```sh
npm ci
VITE_PORT_PILOT=1 npm run build
LOCK=/private/tmp/neuchatel-3d-landmark-suite
buildlock --folder "$LOCK" -- node "$HARNESS/benchmark-journey.mjs" all > "$OUT/$variant-$pair.jsonl"
buildlock --folder "$LOCK" -- node "$HARNESS/check-harbour.mjs" dist "$OUT/shots" "$variant"
buildlock --folder "$LOCK" -- node "$HARNESS/check-harbour-motion.mjs" dist
VITE_PORT_PILOT=1 buildlock --folder "$LOCK" -- npm test
```

For production and default builds omit both environment assignments and skip the
pilot motion test. Use baseline as the production gallery mode. The journey uses
ephemeral ports and the two focused checks use 5398 and 5397. Follow the
[P1 protocol](landmark-journey.md). Screen each build once. Then run baseline and
candidate in that order three times. Use separate file sets for screening and pairs.

```sh
node "$HARNESS/summarize-harbour.mjs" "$OUT"/{baseline,rec}-{2,3,4}.jsonl
```

The route and waits are unchanged. The probe records peak explicit WebGL buffer
allocations and the end of the first non-moving render with both main and fitting
submissions after the final moving frame. We checked six main objects and one
fitting object on the route, seven and two for D. P1 first group time alone can
miss a later stage. Full delay starts at the first settled render, including that
render's CPU work. Scheduled delay starts at goTo plus 2200 ms to include stalls
before that frame. Neither measures display presentation. All ten arrivals per
device per screen reached full detail. Times are ms, MB decimal. Loop submissions
include all WebGL buffers, including updates. Response bodies are bytes served,
including partial slow streams. Driver memory and worker scratch space are unknown.

## Screening

A+B uses the same pier axes, inferred berth, mooring sequence and hull positions
for simplified box silhouettes. It swaps out the entire substitute when the first
group attaches. Ground and surveyed buildings stay. A frustum test and projected
span gate the worker. A seven-metre boat at the nearest basin bounds must span
about 2% of view height, with a wider exit band. Scripted flights and the tour
suppress incidental requests. Explicit port views can decode early. A+B waits
150 ms to attach, even on explicit arrival, and disposes on exit. C adds one
detached complete pair for up to eight seconds with a 21 MB backing-buffer limit.
D splits both solids at independent shape boundaries across four city renders.

| Device and build | Warm p95 | All tasks ≥50 / >100 | Warm tasks ≥50 | Warm gaps >100 | Full median [range] | Return median | Peak / final MB |
|---|---:|---:|---:|---:|---:|---:|---:|
| Desktop production | 22.0 | 1 / 0 | 0 | 0 | 2 [2–3] | 2 | 367.61 / 367.61 |
| Desktop A+B | 21.5 | 1 / 0 | 0 | 0 | 157 [140–241] | 160 | 368.53 / 348.65 |
| Desktop C | 23.7 | 1 / 0 | 0 | 0 | 156 [136–162] | 152 | 368.51 / 348.63 |
| Desktop D | 22.3 | 1 / 0 | 0 | 0 | 154 [137–192] | 147 | 368.53 / 348.65 |
| Touch production | 37.0 | 31 / 1 | 24 | 4 | 0.8 [0.6–181] | 0.7 | 236.02 / 216.13 |
| Touch A+B | 37.8 | 22 / 0 | 17 | 2 | 177 [171–309] | 287 | 236.33 / 216.45 |
| Touch C | 38.0 | 20 / 0 | 16 | 1 | 169 [135–309] | 168 | 255.27 / 216.45 |
| Touch D | 38.6 | 20 / 0 | 16 | 1 | 170 [135–370] | 167 | 255.27 / 216.45 |

| Device and build | Submitted MB in loops 1–5 | Gare / Port body MB | Gare / Port visible | Cold Port full |
|---|---|---|---|---:|
| Desktop production | 26.06, 0.014, 0.014, 0.014, 0.014 | 44.933 / 44.933 | 1535 / 1528 | 3 |
| Desktop A+B | 56.11, 39.77, 39.77, 39.77, 39.77 | 43.729 / 44.945 | 1524 / 1539 | 146 |
| Desktop C | 39.09, 19.89, 19.89, 19.89, 19.89 | 43.730 / 44.946 | 1538 / 1551 | 159 |
| Desktop D | 36.09, 19.89, 19.89, 19.89, 19.89 | 43.731 / 44.947 | 1547 / 1552 | 189 |
| Touch production | 205.89, 190.37, 185.51, 190.37, 190.37 | 21.375 / 21.375 | 1493 / 1482 | 0.8 |
| Touch A+B | 200.06, 188.58, 180.31, 178.60, 178.52 | 21.379 / 22.597 | 1489 / 1513 | 176 |
| Touch C | 190.64, 158.81, 165.60, 168.77, 170.88 | 21.379 / 22.598 | 1537 / 1544 | 304 |
| Touch D | 190.53, 170.87, 170.86, 170.79, 160.43 | 21.380 / 22.599 | 1525 / 1543 | 353 |

C and D each hit five times and expired five times per route. The second
attachment's 10.23 MB upload became steps of at most 5.17 MB between settled
renders with D. Touch first arrivals from Pury worsened from 176 to 352 ms
median with no long-task benefit. D also exceeded the default worker size gate.
Drop D. Keep C for this experiment, acknowledging the extra touch peak.

## Motion and recovery

Run a separate pilot build with VITE_PORT_PROBE=1 also set and append `screen`
to the motion command. It deliberately reports any failing delay after running
all six cases. The probe before the tree correction moves the camera every 30 ms
and reverses midway. One observation per setting, from final input to both solid
submissions. Zero delay failed the one-request check on both paths.

| Pause | Desktop requests / delay | Touch requests / delay |
|---|---:|---:|
| 0 | 28 / 92 | 3 / 174 |
| 150 | 1 / 256 | 1 / 355 |
| 250 | 1 / 353 | 1 / 461 |

Use 150 ms for manual motion. The final candidate recognizes the end of an
explicit flight and permits immediate attachment there. C had treated the last
camera change as another move, sometimes retrying a 503 on the same visit.
The final check saw the expected two attempts across cancellation and failure.
After leaving and returning, a response delayed 3.4 seconds woke the viewer
and restored both groups. Failed ground fallback also regained ten missing
trees through the same placement routine.

In the focused idle check each detached pair held 19,879,356 bytes of mesh
arrays and the same number of live WebGL bytes. The timer deleted all 29
buffers at 8004 ms desktop and 8002 ms touch, leaving zero cached bytes.
Expiry can run late on a busy or background tab. Reuse checks the deadline.
The permanent silhouettes remain allocated. Light and dark desktop and narrow
captures showed matching close pier railings, boats and steamer, legible story
controls and simpler offshore boats. Failure leaves visible blocky substitutes.
Picking and the story panel width check passed.

## Three alternating pairs

Chromium 160.0.8195.19. Median [min–max] across three runs. Changes use
candidate minus production within each pair before taking the median.
Warm means loops 2–5. Task counts cover the 40 legs including settlement,
excluding startup and reversal. Gaps cover moving frames. The initial screen
is separate and shows how much baseline touch arrival timing can vary.

| Measure | Production | Candidate | Paired change |
|---|---:|---:|---:|
| Desktop Panorama visible | 1550 [1538–1609] | 1565 [1549–1568] | −2 [−45–30] |
| Desktop warm p95 | 22.1 [21.1–23.6] | 21.2 [19.9–22.0] | −0.1 [−3.7–0.1] |
| Desktop long tasks | 2 [1–2] | 2 [1–2] | 0 |
| Desktop first group from goTo | 2229.5 [2226–2230] | 2231.6 [2230–2232] | +1.9 [0.7–6.5] |
| Desktop full delay | 3.5 [3.3–3.5] | 4 [3.8–5.2] | +0.5 [0.5–1.7] |
| Desktop scheduled delay | 29.5 [25.6–29.7] | 31.6 [30.2–32.1] | +1.9 [0.7–6.5] |
| Desktop warm MB per loop | 0.014 | 19.893 | +19.879 |
| Desktop peak MB | 367.607 [367.43–368.19] | 367.926 [367.93–368.51] | +0.319 [0.32–0.50] |
| Desktop retained MB | 367.607 [367.43–368.19] | 348.047 [348.05–348.63] | −19.56 [−19.56–−19.38] |
| Touch Panorama visible | 1507 [1468–1534] | 1501 [1494–1506] | −13 [−33–39] |
| Touch warm p95 | 37.3 [35–38.2] | 37.8 [37.4–39.3] | +1.1 [0.5–2.4] |
| Touch long tasks | 33 [33–37] | 24 [23–25] | −10 [−12–−9] |
| Touch warm long tasks | 27 [27–30] | 19 | −8 [−11–−8] |
| Touch tasks >100 ms | 1 [0–2] | 0 | −1 [−2–0] |
| Touch warm gaps >100 ms | 6 [2–8] | 2 [1–3] | −5 [−5–0] |
| Touch first group from goTo | 2405 [2404–2411] | 2258 [2253–2263] | −147 [−159–−142] |
| Touch full delay | 159 [157–167] | 3.6 [3.4–3.7] | −155 [−163–−153] |
| Touch scheduled delay | 205 [204–211] | 58 [53–63] | −147 [−159–−142] |
| Touch warm MB per loop | 184.62 [184.59–184.83] | 162.80 [162.37–165.06] | −22.03 [−22.25–−19.53] |
| Touch peak MB | 248.18 [246.37–248.18] | 255.27 | +7.09 [7.09–8.89] |
| Touch retained MB | 216.131 | 216.450 | +0.319 |

Desktop had zero warm long tasks, zero tasks above 100 ms and zero warm
gaps above 100 ms on both builds. Warm touch tasks above 100 ms fell from
0 [0–1] to zero. Each candidate run recorded five hits and five expiries,
stable Panorama bytes after loop one and the same retention after reversal.

All 120 paired arrivals completed. Across individual arrivals desktop full
delay spanned 2.4–5.8 ms in production and 2.3–8.3 ms on the candidate.
Touch spanned 0.6–185.9 and 1.8–7.2 ms respectively. Maximum scheduled
delays were 37.5 → 42.1 desktop and 245.6 → 72.5 touch. The candidate can
attach the first group on the final moving frame, so full delay alone omits
part of the work. Candidate first and return medians were 6.7 and 3.6 desktop,
6.2 and 2.9 touch. Production touch returns varied from 0.7 to 154.3 ms in
run medians. Some production arrivals were faster than cached returns.

| Submitted MB | Loop 1 | Loop 2 | Loop 3 | Loop 4 | Loop 5 |
|---|---:|---:|---:|---:|---:|
| Desktop production | 26.06 [26.06–26.44] | 0.014 | 0.014 | 0.014 | 0.014 |
| Desktop candidate | 35.71 | 19.89 | 19.89 | 19.89 | 19.89 |
| Touch production | 203.87 [198.68–210.53] | 185.91 [178.39–190.44] | 184.12 [183.89–185.82] | 185.51 [183.72–190.54] | 183.80 [178.39–185.67] |
| Touch candidate | 184.06 [178.79–190.71] | 158.40 [158.40–170.79] | 168.69 [163.90–172.65] | 160.11 [158.40–163.91] | 158.50 [158.40–168.78] |

## Direct links

| Device and link | Body MB production → candidate | Production visible | Candidate visible |
|---|---:|---:|---:|
| Desktop Gare cold | 44.933 → 43.730 | 1488 [1481–1524] | 1500 [1494–1505] |
| Desktop Gare warm | 10.248 → 9.041 | 1492 [1483–1517] | 1510 [1504–1513] |
| Desktop Port cold | 44.933 → 44.946 | 1499 [1495–1526] | 1516 [1505–1533] |
| Desktop slow cold | 31.88 [31.05–31.89] → 31.90 [31.90–31.98] | 11612 [11602–11619] | 11503 [10875–11554] |
| Desktop slow warm | 2.94 [2.88–3.98] → 2.94 [2.93–2.96] | 1949 [1946–1967] | 1872 [1867–1877] |
| Desktop 503 Gare | 34.684 → 34.689 | 1922 [1911–1954] | 1860 [1860–1877] |
| Desktop 503 Port | 34.684 → 35.905 | 1951 [1933–1962] | 1875 [1864–1901] |
| Touch Gare cold | 21.375 → 21.379 | 1472 [1460–1486] | 1476 [1468–1504] |
| Touch Gare warm | 0 → 0 | 1485 [1482–1505] | 1492 [1477–1503] |
| Touch Port cold | 21.375 → 22.598 | 1468 [1446–1484] | 1485 [1481–1513] |
| Touch slow cold | 21.375 → 21.38 [19.79–21.38] | 10424 [9806–10455] | 10412 [10404–10445] |
| Touch slow warm | 0 → 0 [0–4.67] | 1468 [1461–1484] | 1525 [1447–1529] |
| Touch 503 Gare | 18.985 → 18.989 | 1709 [1703–1743] | 1670 [1659–1703] |
| Touch 503 Port | 18.985 → 20.207 | 1714 [1710–1735] | 1680 [1671–1697] |

No candidate Gare link requested the pack. Each Port link and entire five-loop
route requested it once. Route bodies equalled local Port cold bodies. Slow
desktop had zero prepared places compared with 79 locally. P1 503 blocks the
base archives only. The separate focused test fails the harbour pack itself.
Cold Port full delay increased from 4.2 [3.8–6] to 6.7 [6.6–8.7] desktop
and 0.8 [0.8–0.9] to 7.1 [6.4–7.2] touch. With base 503, candidate Port
full delay was 7.2 [6.3–8.5] desktop and 6.6 [5.4–6.7] touch.

## Decision

Compared with the [first trial](#first-trial) (P2), warm desktop and touch uploads fell from
39.77 and 220.00 MB to 19.89 and 162.80 MB. P2 had one cold Gare request on
both devices. Its warm p95 was 22.2 and 38.6 ms and long tasks 2 and 23.
Different sessions limit timing comparisons. P2 did not measure full detail.

Keep A+B with C and immediate explicit arrivals only as a local experiment.
Touch gained on long tasks and arrival time but warm p95 regressed in every
pair, peak buffers rose and Port took an extra 1.22 MB. Desktop still exceeds
the provisional 20 ms median target and repeatedly uploads almost 20 MB.
Do not expand. Check physical devices and investigate touch frame pacing first.

Production and default builds passed npm test. The candidate failed the
unchanged size gate. Main JS was 1,305,961 bytes against 1,303,242, the
worker 2,539 against 2,406 and 1,304 compressed against 1,280. The
1,216,013-byte pack has no allowance. With the pilot enabled, the remaining
packed, performance, map, languages, find, parcs and walks scripts passed
individually under the lock. No budget changed. The final manual check made
one request per device and rendered full detail 275 and 380 ms after input.

## First trial

The first version of the experiment compared a6fc732 with production e8b52cf.

### Why the harbour

The [baseline](landmark-journey.md#baseline-on-e8b52cf) found 20.00 MB of named
harbour geometry on desktop at Gare, ahead of Chavannes at 10.87 MB. Touch kept
only 0.12 MB there, but spent 98.4 ms in the harbour callback on a direct visit.
We expected lower distant desktop residency and fewer touch arrival stalls.

### Scope and recovery

Build with `VITE_PORT_PILOT=1 npm run build`. Rebuild with the variable unset
to restore ordinary archives and rendering. Use a separate checkout for each
build or save the entire output between builds. Never mix generated packs.

The desktop base retains paving, trees and lamp locations. Touch uses the
existing ground archive. If those requests fail, the harbour rebuilds its
breakwater paths without generating the marina. Survey shells and local pier
decks remain. The other areas keep their original recovery behavior, including
expensive live generation on total ground failure. The pilot does not fix that.

In this first version, within 520 m on desktop or 215 m on touch, one worker
expands a 1,216,013-byte pack into 19,835,388 bytes of arrays. The transfer limit is 20 MB. This excludes
decoder scratch space, Three.js copies, HTTP cache and driver memory. The main
group and fittings attach in successive animation callbacks. There is no hard
GPU frame-time guarantee. Exit adds 55 m of hysteresis, terminates the worker,
cancels pending frames and releases geometry and private rock resources.
Shared finishes survive. No inactive geometry is cached. An error or 8 s
timeout leaves the decks in place until exit and re-entry.

### Paired comparison

Production e8b52cf and a6fc732, three alternating pairs per command, baseline
first. Run the unmodified P1 `benchmark-journey.mjs` with `links` and `route`
from each build directory containing dist. Use the same project dependencies
and the shared GPU buildlock for each command. Use `summarize-journey.mjs` on
each stdout stream. Keep raw data and captures outside the checkout.
Desktop 1440 × 900 at 1× and touch 375 × 812 at 2× use the same Mac with
Chromium 160.0.8195.19 Metal at moving scale 1. No physical phone measurements. Times are milliseconds,
sizes decimal MB. Columns show median [minimum, maximum] across three runs.
The last column computes pilot minus baseline within each pair first.

| Cold link | Baseline | Pilot | Paired change |
| --- | ---: | ---: | ---: |
| Desktop Gare visible | 1638 [1559,1772] | 1572 [1543,1599] | −67 [−172,−16] |
| Desktop harbour visible | 1812 [1481,2097] | 1505 [1495,1538] | −307 [−560,+13] |
| Desktop harbour detail | 3550 [3307,3735] | 3340 [3336,3341] | −214 [−393,+33] |
| Touch Gare visible | 1519 [1465,1697] | 1493 [1468,1493] | −27 [−204,+3] |
| Touch harbour visible | 1521 [1477,2030] | 1469 [1466,1497] | −55 [−533,−8] |
| Touch harbour detail | 3360 [3346,3729] | 3332 [3309,3350] | −51 [−379,−13] |

Detail is the first non-moving named submission, including the flight. It
does not measure presentation or completion of every fitting. Cold local
Gare and harbour served 44.93 → 44.94 MB on desktop and 21.38 → 22.60 MB
on touch. Even Gare flies through the request radius. Warm local Gare
served 10.25 → 9.04 MB on desktop and zero on touch for both builds.
Desktop prepared 79 areas on local links and zero on slow and failed base
requests. With 503 at Gare, median place construction went from 690 to
612 ms on desktop and 520 to 446 ms on touch. P1 fails the base archives
only. Slow visits can end mid-transfer, so partial bodies are not savings.

#### Five loops per run

Each route had 40 legs and 10 harbour arrivals. Exclude the final reversal.
Warm figures pool moving frame gaps or average submitted bytes per loop
over loops 2–5. Long tasks are at least 50 ms, including settlement.
Retained bytes are live WebGL buffers at Panorama after loop five. They
exclude textures, heap and driver overhead. Single values have no spread
at the precision shown.

| Route | Baseline | Pilot | Paired change |
| --- | ---: | ---: | ---: |
| Desktop Panorama visible | 1563 [1552,1574] | 1536 [1531,1544] | −27 [−31,−21] |
| Desktop harbour detail | 2230 [2229,2232] | 2231 [2228,2231] | +2 [−4,+2] |
| Desktop warm p95 | 23.3 [22.1,23.6] | 22.2 [21.2,23.4] | −1.4 [−2.1,+1.3] |
| Desktop long tasks | 2 [1,2] | 2 [1,2] | 0 |
| Desktop submitted MB per warm loop | 0.014 | 39.773 | +39.759 |
| Desktop retained MB | 367.61 [367.61,368.19] | 348.35 [348.33,348.35] | −19.26 [−19.86,−19.26] |
| Touch Panorama visible | 1479 [1469,1490] | 1468 [1451,1487] | −3 [−28,−1] |
| Touch harbour detail | 2403 [2385,2408] | 2249 [2247,2250] | −156 [−160,−136] |
| Touch warm p95 | 38.7 [35.7,38.8] | 38.6 [35.6,38.8] | −0.2 [−3.1,+3.1] |
| Touch long tasks | 34 [34,35] | 23 [23,24] | −11 [−12,−10] |
| Touch submitted MB per warm loop | 183.40 [179.69,184.35] | 220.00 [219.13,224.37] | +40.30 [+34.78,+40.97] |
| Touch retained MB | 216.131 | 216.148 | +0.017 |

Every return and the reversal retained the same buffer bytes within each run.
Warm long tasks were zero on desktop and 27 [27,28] → 18 [18,19] on touch.
Only one baseline touch route had a task above 100 ms (one). Across all
legs the median touch callback time adding harbour groups fell from 948
to 3 ms in total. That hook excludes the second attachment under an existing
group, worker time and GPU completion. Osterwald still took 1582 → 1563 ms.
Desktop settled harbour submissions remained 8.66 million triangles. Touch
settled frames varied between passes even on baseline, so a lower last-frame
count cannot establish a rendering gain.

The repeat touch arrival improvement and fewer long tasks are useful.
Neither profile has a consistent warm p95 gain. Desktop now reuploads both
groups repeatedly for negligible arrival change. Revise visibility first
if revisiting this cluster. Keep a distant boat silhouette, avoid starting
on incidental fly-throughs and measure a bounded reuse window against these
same uploads. Do not expand this design or ship the experimental build.

### Checks and limitations

Run `node tests/browser/check-harbour.mjs dist` with the pilot build under the same
lock. To capture paired views, append an external gallery directory and
either `baseline` or `pilot`. Preview uses port 5321. Focused Chromium checks
passed for direct entry, return, offshore waypoint, cancellation during a
delayed response, a subsequent detail 503, recovery, picking and story labels.
The failure injection starts at settled Panorama to avoid intercepting an
earlier flight. Close views looked consistent in light and dark captures.
At the offshore tour waypoint desktop loses boats and touch gains bare piers.
This is a visible difference even with the same surveyed city underneath.

The ordinary build passed npm test on repeat. The first run missed the
offshore position in the existing single-frame tour check. Cause unresolved.
The experimental build passed geometry checks but failed four size checks.
The main script exceeds its limit by 771 bytes, the worker by 133 bytes
(24 compressed), and the new pack has no budget. No gates changed.

## Phone navigation follow-up · #51

Keep the pack pilot disabled. The default phone path now applies the existing
destination check to locally generated decorations too. A shadow update during
a flight can only admit places shared by the current and final views. Cancel
queued work on reversal and defer new groups during manual motion. The harbour
keeps its main group while in range and uses the desktop distance thresholds
for small fittings in motion. Settling restores the full group.

One paired screen against ed1b456 with the default production build and
`benchmark-journey.mjs all` in Chromium, five loops per device. Times are
milliseconds. Warm values cover loops two through five. Buffer sizes are
decimal MB recorded through WebGL, excluding driver allocations and textures.

| Phone emulation | Before | After |
|---|---:|---:|
| Warm buffer submissions per loop | 204.0 | 112.2 |
| Peak buffers | 238.2 | 226.0 |
| Retained at each loop end and reversal | 207.0 | 207.0 |
| Route tasks ≥50 / >100 ms | 30 / 2 | 11 / 2 |
| Warm frame p95 / gaps >100 ms | 38.8 / 3 | 38.5 / 3 |
| Median full detail after first settled frame | 136.9 | 134.2 |
| Median full detail after scheduled arrival | 200.1 | 185.0 |
| Route startup | 1863 | 1852 |

The gain is less transient work. Arrival delays shifted between directions.
From Pury the median after the first settled frame rose from 0.9 to 154.4 ms,
while from Serrières it fell from 156.3 to 1.3 ms. All ten arrivals on each
path submitted the full harbour. Direct harbour links also rendered with the
archive blocked. Desktop warm p95 held at 22.9 ms with zero route long tasks
and 357.3 MB retained. Desktop route startup varied from 1995 to 2125 ms
while direct harbour startup went from 1930 to 1818 ms. The desktop loading
path is unchanged. Repeat pairs and physical phones are needed to judge timing.
