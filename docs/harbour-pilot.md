# Harbour pilot · issue #31

**Keep disabled.** This local experiment trades CPU time and distant desktop
residency for uploads, network traffic and a visible offshore difference.

## Why the harbour

P1 (9551e9b harness, d336f64 report) found 20.00 MB of named harbour geometry
on desktop at Gare, ahead of Chavannes at 10.87 MB. The desktop archive worker
expands all static areas. Assembly took 2 ms with the archive and 76.5 ms on
live fallback. Touch loads ground and builds nearby groups on the main thread.
It kept only 0.12 MB of harbour geometry at Gare, but spent 98.4 ms in the
harbour callback on a direct visit. Osterwald cost another 70.7 ms.
We expected lower distant desktop residency and fewer touch arrival stalls.

## Scope and recovery

Build with `VITE_PORT_PILOT=1 npm run build`. Rebuild with the variable unset
to restore ordinary archives and rendering. Use a separate checkout for each
build or save the entire output between builds. Never mix generated packs.

The desktop base retains paving, trees and lamp locations. Touch uses the
existing ground archive. If those requests fail, the harbour rebuilds its
breakwater paths without generating the marina. Survey shells and local pier
decks remain. The other areas keep their original recovery behavior, including
expensive live generation on total ground failure. The pilot does not fix that.

Within 520 m on desktop or 215 m on touch, one worker expands a 1,216,013-byte
pack into 19,835,388 bytes of arrays. The transfer limit is 20 MB. This excludes
decoder scratch space, Three.js copies, HTTP cache and driver memory. The main
group and fittings attach in successive animation callbacks. There is no hard
GPU frame-time guarantee. Exit adds 55 m of hysteresis, terminates the worker,
cancels pending frames and releases geometry and private rock resources.
Shared finishes survive. No inactive geometry is cached. An error or 8 s
timeout leaves the decks in place until exit and re-entry.

## Paired comparison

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

### Five loops per run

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

## Checks and limitations

Run `node scripts/check-harbour.mjs dist` with the pilot build under the same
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
