# Phone detail workers · #34 and #30

## Destination filtering and worker generation

Keep the revision for device testing. It cut long additions and uploads
in all five pairs without raising peak tracked buffers. Leave it disabled
for release pending review of the new asset and the arrival tradeoffs.

The revised experiment is off by default. Build with
`VITE_PHONE_DETAIL=1 npm run build`, leaving the harbour pilot and shaders
off. The default build excludes the extra worker. Run
`node --test tests/unit/phone-detail.test.mjs` for lifecycle checks.

Phone shadow redraws can request full detail during a flight. The original
route built Osterwald 20 times even though none of its stops needed that
group. During scripted navigation the revised selection admits places
within the six nearest both now and at the destination. The usual ranking,
distance thresholds and eviction policy still apply. Transient stretches
can show fewer decorative overlays. Measured shells, paving, trees and
lamp registration remain available. The scene checks the destination again
before attaching a queued group.

Manual exploration has no predicted endpoint. While the camera moves,
the viewer keeps a pending job only if its site is still nearby. It resumes
selection on a stationary frame, which can occur between input events.
An earlier version cancelled even a relevant job during damping. With a
1.5 s server delay, two small pans triggered eight starts and a timeout.
That version was excluded from the comparisons below.

Both generators use fixed elevations. The worker runs the same builders
with no terrain data, transfers only merged attributes and indices, and
skips the 16 MiB page light map. The build checks transferred buffers
against the live builders byte for byte. A future dependency on terrain
would fail that check. Construction failure, worker error or a four-second
timeout selects live generation for both sites for the rest of that page.
The shared worker script replaces the two duplicate archives of the first
version (037ea96). That version removed the long additions at both places but
missed the route target and raised peak buffers, so it was dropped.

### Five alternating pairs with generation

Compare a798505 (A, main Cr8vyP_i) and b5d4f6c (B, main DpyIZRcq)
using harness 2369bf3, Chromium 160.0.8195.19 on Metal, 375 × 812 at 2×,
low quality and moving scale 1. Route touch-4x ran AB BA AB BA AB,
one fresh process at a time with the shared lock released between runs.
The harness simulated 4× CPU slowdown on a Mac. Worker scheduling, GPU
completion, memory pressure and thermal behaviour on phones remain unknown.

Medians [range] below cover five runs per variant and five paired B−A
differences. Time is in ms and MB is decimal. Route totals exclude startup
and reversal. Warm metrics cover loops 2–5.

| Metric | A | B | Paired change |
| --- | ---: | ---: | ---: |
| Group callbacks ≥50 ms | 58 [54–59] | 20 [20–20] | −38 [−39 to −34] |
| Long tasks >100 ms | 41 [40–41] | 10 [10–10] | −31 [−31 to −30] |
| Warm tick gaps >50 ms | 37 [33–38] | 12 [10–12] | −25 [−27 to −21] |
| Warm tick gaps >100 ms | 19 [17–22] | 4 [2–4] | −16 [−19 to −13] |
| Warm missed periods | 142 [122–151] | 38 [23–40] | −105 [−122 to −84] |
| Warm moving render p95 | 6.5 [6.3–6.8] | 4.0 [3.8–4.5] | −2.3 [−3 to −2] |
| Warm first arrival delay p95 | 228.7 [84.9–296.5] | 261.7 [237.4–280] | +31.8 [−42.7 to +195.1] |
| Warm final arrival delay p95 | 420.7 [416.8–441.4] | 420.2 [404.7–422.3] | −12.1 [−19.1 to +2.8] |
| Visible | 5,164 [5,053–5,218] | 5,112 [5,049–5,226] | −52 [−150 to +97] |
| Buffer submissions MB | 828.12 [823.41–833.27] | 472.58 [472.58–472.58] | −355.54 [−360.69 to −350.83] |
| CPU time submitting buffers | 87.4 [85.5–96] | 55.6 [53.1–58.7] | −34.3 [−40.4 to −26.8] |

Long additions fell 65.5% [63.0–66.1%] from 59, 59, 58, 54 and 56
to 20 every time. Harbour and Rochette still contributed ten each.
Warm tick p95 stayed at 33.4 ms and the largest candidate gap reached
316.7 ms. The route skipped all 20 Osterwald and ten Poste additions.
Esplanade still appeared on all ten Pury visits without a long addition.
This combined experiment cannot isolate the contribution of each change.

Each candidate visit downloaded 166,940 additional bytes (979 more main
script bytes and one 165,961-byte worker). Phones fetched no desktop
archive. Peak tracked GL buffers stayed at 235,436,664 bytes and retained
buffers at loop five and after reversal stayed at 215,549,712 bytes.
All 200 paired legs matched on settled named-area bytes and no previously
drawn named detail was missing. The median Esplanade submission delay
past scheduled arrival at Pury fell by 78 ms [46.4–84.9] across pairs.
Harbour median detail changes ranged from −75.1 to +44 ms and Gare from
−1.1 to +2 ms. First and final nonmoving submissions across all stops
showed mixed changes. Neither proves when a frame reached the screen.

### One normal-speed pair

Touch long additions went from 30 to 10, warm gaps over 50 ms from 19
to 2, and gaps over 100 ms from 1 to 0. Peak tracked buffers fell by
12.16 MB, submissions by 465.66 MB and CPU upload calls by 14.8 ms.
Warm first and final arrival p95 changed by +0.9 and −20.8 ms.
Median Esplanade submission delay at Pury increased by 6.2 ms.

At two of ten Pury arrivals, the baseline kept Pury Est shopfronts and
the revision kept the pavilion. The pavilion ranked sixth at 130.4 m
and the shopfronts seventh at 135.8 m. The 18 m preference for active
places allows a previously built group to change that ranking. The other
eight arrivals matched. Direct Pury Est, Seyon and pavilion visits all
showed their intended details exactly once in separate narrow checks.

Desktop still prepared 79 areas, never requested the new worker and had
zero long additions or warm gaps over 50 ms in both runs. Visit size
grew 979 bytes, peak increased by 23,328 bytes, visibility changed by
−2.2 ms and warm final arrival p95 changed by −3.7 ms. Single pairs
cannot establish performance equivalence or reliable timing effects.

### Verification

- No detail worker started on the opening flight to Panorama. Neither
  desktop nor a flight reversed while loading uploaded obsolete worker data.
  Manual pinches into range produced one job and one group per site.
  With each worker script delayed 1.5 s, pans left one job per site and
  the group was present 230 and 2 ms after release respectively. These
  timings include work started before release. HTTP 503 and a five-second
  script delay both exercised live recovery. A narrow touch tap selected
  the expected school after Osterwald eviction.
- Light at 15:00 and dark at 23:00 showed no visible loss in either
  close-up. Mean absolute channel differences normalized to 0–1 were at
  most 0.000012 on touch and 0.00083 on desktop. On a separate normal
  touch visit, launch through delivery took 70.5 ms at Osterwald and
  52.1 ms at Esplanade. Message handoff alone measured around 0–0.1 ms.
  The 10,366,944 and 4,780,416 transferred bytes matched GL submissions
  with 0.3 and 0.2 ms in GL calls.
- Default install, build and full tests passed. The enabled build passed
  the separate packed-data, fallback and credits checks. Its full suite
  stopped at two unchanged gates. The new worker has no budget for
  165,961 raw or 47,857 compressed bytes. The main script is 1,303,227
  bytes, 15 below its limit.
