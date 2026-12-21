# Terrain startup · #61, #42 and #37

The viewer now fills horizontal position and UV buffers directly and writes
surviving faces into a bounded typed array. It keeps centred Float32 rounding,
the diagonal and triangle order, centroid exclusions, shared normals and tile
bounds. No change to imagery, distances, transfer formats or quality settings.

## Isolated grid cost

The 501 × 401 core grid previously staged 1,607,208 position, normal and UV
numbers and 1,200,000 indices in growable arrays before filtering. That is
about 11.2–22.5 MB of element storage at 4–8 bytes per slot, before spare
capacity, growth copies and the second list of accepted indices. The new
face buffer has a 4.8 MB upper bound for this grid. A trimmed copy replaces
it when there are holes. Final attribute storage is unchanged.

Ten alternating pairs in Node 26.13 compared the grid code from 6fe708e
and this change. Each run used the core dimensions, synthetic sinusoidal
heights and a 100 m square cutout, with garbage collection before timing.
The harness retained normal floats for comparison and skipped material
setup. Median construction fell from 77 to 52.5 ms. V8 cumulative heap
allocation during construction fell from about 189 to 70 MB. This counts
short-lived allocations, excludes external array storage and cannot predict
peak device RAM. Samples of live heap varied with garbage collection.
Positions, UVs, normals, indices and tile bounds matched exactly on both
that grid and a fractional 156 × 170 test with 16-bit indices.

## Viewer measurements

Production Chromium with Metal, 1440 × 900 desktop and 375 × 812 touch
at 2× on the same host. Three local pairs used fresh contexts then a second
navigation, in baseline/change, change/baseline, baseline/change order.
Medians in ms, with the terrain phase including lake, hill and grading work.

| Profile | Terrain before → after | Visible before → after |
| --- | --- | --- |
| Phone fresh | 464 → 469 | 2302 → 2275 |
| Phone warm | 426 → 421 | 2048 → 2043 |
| Desktop fresh | 478 → 472 | 2415 → 2352 |
| Desktop warm | 438 → 455 | 2131 → 2310 |

Two bandwidth-limited runs per build used the loading benchmark with fresh
disk profiles and expired caches. The 4G phone took 11.28–11.30 s fresh
and 2.02–2.19 s returning before, 11.52–14.00 s and 2.18–2.29 s after.
Desktop Wi-Fi took 4.16–4.21 s and 2.02–2.07 s before, 4.20–4.48 s and
2.13–2.46 s after. Initial transfers grew by 339 bytes on both profiles.
Return bodies remained zero. Other workers shared the host and some runs
overlapped browser checks. The local pairs saw one-minute load averages
of 5.1–6.2. No reliable whole-page speedup was established.

After forced collection, Chromium reported approximately 70 MB used heap
and 128 MB backing storage on phone, 72 and 179 MB on desktop, on both
builds. Uncollected warm phone readings actually rose from a median 763
to 862 MB. Collection timing varies. Physical phone peaks remain unverified.
The changed build's lake view counted 209.2 MB of geometry on phone and
359.6 MB on desktop, counting shared attributes once. No texture change.

In three more phone pairs, median uncollected heap at the end of the
terrain phase was 181 → 168 MB on fresh starts. The highest sampled
startup mark per visit had medians of 515 → 626 MB fresh and 808 → 891 MB
warm. A warm visit could still include memory from the previous page.
The optimization reduces grid allocation churn. Check actual devices
under memory pressure before claiming a reduction in peak memory.

Two navigation runs per build sampled 60 rendered frames per route
after 12 warmups. Orbit, zoom and flight held 60 FPS desktop and
29.5–30 FPS phone at scale 1, with 95th percentile frame times of 17
and 33 ms respectively. Matched Château and panorama captures at 15:30
and 21:00 showed no visible regression. Maximum normalized mean absolute
image difference was 0.00082 desktop and 0.000008 phone. Both profiles
returned to idle after animation toggles and restored graphics with Live
activity enabled. Packed and plain data, damaged archives, startup and
render budgets passed. The test host emulates a phone viewport and touch
input with desktop CPU and GPU resources.
