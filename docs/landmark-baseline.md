# Landmark baseline · e8b52cf

Production build, Chromium 160.0.8195.19 on macOS with Metal, [protocol and physical
checklist](landmark-journey.md) from 9551e9b. Reuse that script from either checkout.
Measurements are local, in decimal MB and milliseconds. Touch uses the same Mac CPU
and GPU as desktop. No physical iPhone Safari or midrange Android was available.
Desktop here is automated Chromium on the host. A separate interactive desktop trace
and real phone runs remain open.

## Direct links

One observation per case. Gare unless marked Port. Body is actual response payload
served through the settled sample. Disk is the full size of requested paths.
The slow desktop page closed with regional imagery still in flight and only 2.11 MB
of the 10.25 MB worker archive served on cold start. Warm desktop local requested that
archive again. Check request logs before assuming a warm page transferred nothing.

| Path | Visit | Body / disk MB | Visible | Detail | Places CPU | Tasks >100 ms | CPU upload | Live GL buffers MB |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Desktop | Cold | 44.93 / 44.93 | 1606 | 3351 | 238 | 6 | 29 | 329.4 |
| Desktop | Warm | 10.25 / 10.25 | 1548 | 3360 | 241 | 6 | 28 | 329.4 |
| Desktop | Slow cold | 31.91 / 44.93 | 12003 | 13488 | 700 | 7 | 36 | 328.3 |
| Desktop | Slow warm | 2.91 / 5.49 | 1987 | 3803 | 694 | 4 | 31 | 329.4 |
| Desktop | 503 | 34.68 / 44.93 | 2009 | 3815 | 706 | 5 | 32 | 329.5 |
| Desktop | Port cold | 44.93 / 44.93 | 1545 | 3338 | 239 | 6 | 30 | 323.7 |
| Desktop | Port 503 | 34.68 / 44.93 | 2025 | 3828 | 697 | 5 | 29 | 323.7 |
| Touch | Cold | 21.38 / 21.38 | 1564 | 3407 | 239 | 4 | 23 | 204.3 |
| Touch | Warm | 0 / 0 | 1509 | 3360 | 231 | 4 | 20 | 204.3 |
| Touch | Slow cold | 21.38 / 21.38 | 10471 | 12371 | 232 | 5 | 27 | 203.6 |
| Touch | Slow warm | 0 / 0 | 1593 | 3407 | 239 | 4 | 20 | 204.3 |
| Touch | 503 | 18.98 / 25.65 | 1825 | 3640 | 516 | 4 | 23 | 204.3 |
| Touch | Port cold | 21.38 / 21.38 | 1542 | 3393 | 236 | 4 | 24 | 206.7 |
| Touch | Port 503 | 18.98 / 25.65 | 1777 | 3655 | 512 | 4 | 20 | 206.7 |

**Harbour is the pilot.** At Gare the desktop worker prepared 79 areas in 199 ms
including I/O. Harbour alone retained 20.00 MB of named geometry even there, ahead
of Chavannes (10.87), Osterwald (10.37) and Seyon (10.17). Port assembly took 2 ms
with the archive and 76.5 ms live. The desktop 503 failed one request. Slow and 503
both prepared zero areas and spent about three times as long building places.

Touch kept only 0.12 MB of Harbour at Gare and 20.01 MB at Port. At Port the deferred
Harbour callback took 98.4 ms and Osterwald 70.7 ms. Even the cold Gare flight built
Harbour transiently (78.5 ms), while the warm one skipped it. Failing both ground
requests forced local generation, including 57 ms of Harbour startup work at Port.
Treat transient CPU work and desktop residency as separate costs. Always-built
Chavannes, Jardin and DuPeyrou together used 29.33 MB and took 128 / 126 ms
(desktop / touch cold Gare). The separate city-landmarks stage took 177 / 191 ms.

## Five out-and-back loops

One uninterrupted route per profile at moving scale 1. Panorama startup was
1597 / 1528 ms (desktop / touch), with 44.93 / 21.38 MB served, 79 / 0 prepared
areas and 6 / 4 tasks above 100 ms before the first leg. The 40 ordinary legs
yielded 5,277 / 2,570 moving intervals. Each destination aggregates both directions
when visited twice per loop. Detail is median first named submission including
the flight. Panorama and Serrières have no exact matching group in these views.
Triangles are millions per frame. Tasks include work through settlement.

| Path | Destination | p50 / p95 ms | Moving calls / M tris | Settled calls / M tris | Detail ms | Long tasks | Live GL MB |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Desktop | All | 16.7 / 19.9 | 344 / 4.54 | 585 / 8.43 | — | 1 | 367.0 |
| Desktop | Gare | 16.6 / 19.7 | 417 / 5.10 | 258 / 3.88 | 2229 | 0 | 365.9 |
| Desktop | Pury | 16.7 / 19.8 | 276 / 4.01 | 691 / 10.82 | 2231 | 1 | 367.3 |
| Desktop | Port | 16.7 / 20.1 | 270 / 3.96 | 575 / 8.66 | 2231 | 0 | 367.3 |
| Desktop | Serrières | 16.7 / 20.0 | 226 / 3.28 | 117 / 2.67 | — | 0 | 367.4 |
| Desktop | Panorama | 16.7 / 19.6 | 600 / 6.92 | 1518 / 18.01 | — | 0 | 367.4 |
| Touch | All | 33.4 / 38.3 | 131 / 2.69 | 174 / 4.17 | — | 30 | 227.0 |
| Touch | Gare | 33.4 / 37.9 | 163 / 2.98 | 75 / 1.96 | 2245 | 0 | 227.4 |
| Touch | Pury | 33.4 / 38.2 | 119 / 2.91 | 262 / 5.97 | 2261 | 5 | 229.0 |
| Touch | Port | 33.5 / 38.7 | 92 / 2.20 | 156 / 5.41 | 2382 | 20 | 235.5 |
| Touch | Serrières | 33.5 / 39.6 | 77 / 2.00 | 36 / 1.40 | — | 5 | 216.1 |
| Touch | Panorama | 33.3 / 37.9 | 223 / 3.30 | 369 / 5.24 | — | 0 | 216.1 |

The separate reversal recorded 16.5 / 20.0 ms desktop and 34.0 / 38.5 ms touch,
with no long tasks. The longest ordinary tasks were 96 / 98 ms. Across all legs
318 touch callbacks appended groups. Osterwald ran 20 times (1471 ms total),
Harbour 10 (839 ms) and Esplanade 15 (551 ms). Count by group as well as destination.
Work can occur before arrival or on the way elsewhere.

| Loop | Desktop p95 | Touch p95 | Submitted MB desktop / touch | Upload CPU ms desktop / touch |
| --- | ---: | ---: | ---: | ---: |
| 1 | 21.1 | 36.2 | 26.061 / 198.78 | 12.4 / 10.9 |
| 2 | 18.4 | 37.7 | 0.014 / 178.30 | 0.0 / 6.3 |
| 3 | 18.8 | 39.5 | 0.014 / 185.62 | 0.2 / 6.4 |
| 4 | 20.2 | 39.7 | 0.014 / 190.37 | 0.0 / 10.6 |
| 5 | 19.9 | 38.2 | 0.014 / 178.16 | 0.0 / 6.7 |

Every return to Panorama matched loop one exactly. Desktop held 367,430,264 bytes
in 2,610 buffers, 666 geometries and 92 textures. Touch held 216,130,968 bytes in
1,533 buffers, 391 geometries and 56 textures. The initial overviews used 341.38 /
195.97 MB before visiting the rest of the scene. The plateau after warming coexists
with substantial repeated touch uploads. Driver and whole-process memory remain unknown.

## Comparison decision

For P2 compare Harbour, Osterwald and Esplanade construction counts and time,
Port arrival delay, warm submitted bytes and identical-view residency first.
The touch measurements implicate repeated main-thread construction. GPU execution
time is unavailable, so these data cannot exclude GPU limits. Desktop has a large
upfront geometry cost and little subsequent buffer traffic. Compare startup, failed
archive recovery and settled close-ups before accepting a trade-off.

Treat 20 ms desktop and 40 ms phone p95, no additional >100 ms stalls, ≤5% startup
regression, stable five-loop retention and unchanged close-up quality as hypotheses.
Two desktop loops already exceeded 20 ms. Near-threshold changes need paired runs.
Loop spread measures within-session variation only. Recheck startup across independent
launches and validate on physical devices before setting limits. Keep the existing
size, startup file and settled-render gates unchanged.
