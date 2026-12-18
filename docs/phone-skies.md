# Phone sky experiment · #34 and #30

Keep disabled pending checks of transient decode memory, colour and
responsiveness on real phones. All measurements here use a Mac. The initial
experiment reduced traffic but increased the longest cold startup task.
The follow-up below schedules shader requests earlier.

## Reproduce

Run `npm ci`, then `VITE_PHONE_SKIES=1 npm run build`,
`VITE_PHONE_SKIES=1 npm test` and `node scripts/check-phone-skies.mjs`.
Restore the default with `npm run build` and verify with `npm test`.
Only production phones use the compact panoramas. Keep the port pilot and
landmark shader experiment off. The build converts the three CC0 Poly Haven
panoramas to 2048 × 1024 WebP, encoding linear radiance as log₂(1 + 8L) / 12.
The viewer inverts that mapping into half floats before blending and generating
the lighting environment. A missing or undecodable image retries the original
HDR, then falls back to the procedural sky. The second format adds temporary
canvas and pixel buffers. It does not reduce final texture resolution.

## First experiment · compact skies

Baseline a798505 (index-Cr8vyP_i.js), candidate e4eb06b (index-CNEGNYzV.js).
Run the same benchmark-journey.mjs from 2369bf3 with `links touch` in each
build directory. Five pairs ran AB, BA, AB, BA, AB under a shared lock, with
other studies between visits in separate processes. Compare in A/B order
using report-journey.mjs. Chromium 160.0.8195.19, Metal, 375 × 812, DPR 2,
low quality, no CPU throttle. Slow uses shared 12 Mbit/s and 80 ms per request.
Numbers are medians [minimum–maximum] in ms, paired differences B minus A.

| Visibility | A | B | Paired difference |
| --- | ---: | ---: | ---: |
| Slow Gare | 10486 [10462–10564] | 7037 [7015–7084] | −3462 [−3480 to −3425] |
| Slow return | 1491 [1460–1501] | 1417 [1374–1438] | −79 [−86 to −53] |
| Local Gare | 1551 [1488–1582] | 1433 [1419–1549] | −66 [−149 to −2] |
| Local return | 1490 [1475–1499] | 1391 [1374–1431] | −97 [−103 to −63] |
| Local Harbour | 1485 [1475–1505] | 1399 [1396–1474] | −84 [−86 to −13] |
| Ground unavailable, Gare | 1722 [1698–1766] | 1657 [1624–1693] | −72 [−98 to −57] |
| Ground unavailable, Harbour | 1729 [1707–1766] | 1657 [1616–1695] | −78 [−108 to −51] |

Slow Gare detail arrived at 12405 [12392–12466] vs 8933 [8899–9008].
Visibility measures a viewer mark. Detail measures a render submission.
Neither proves presentation or completion. Slow cold long tasks over 50 ms
fell from 9 [9–10] to 8 [7–8]. Both had 4 [4–5] over 100 ms. The longest
grew from 297 [283–313] to 312 [299–321], paired +15 [+1 to +21].
The longest animation callback also grew 15 ms. Ground failures still led
to tasks up to 743 ms. There was no navigation or device memory test.

## Where the traffic goes

Full cold responses totalled 21,375,619 → 12,580,509 bytes. The shared script
grew by 818 bytes. Day and sunset skies dropped from 4,434,394 + 4,563,204
to 120,858 + 80,812. Night remains on demand at 156,498 vs 5,461,210.
All local returns and all candidate slow returns served zero body bytes.
Slow A4 and A5 closed after 180,000 bytes of Bellevaux, leaving cold totals
of 20,340,799. Each return served 1,214,820 bytes for Bellevaux, roofs,
frieze and regional imagery. The first three slow A returns served zero.
The harness can settle between requests. Retain these runs for visibility
and distinguish truncated traffic from the complete local totals.

One additional slow pair timestamped server body writes against the browser's
navigation time origin and waited for all twelve phone photos plus 1.2 s.
This estimates bytes handed to the server by visibility, including partial
responses and workers. It excludes headers and does not measure receipt.

| Trace | A | B |
| --- | ---: | ---: |
| Bytes by visibility | 12,930,975 | 8,369,817 |
| Bytes after visibility | 8,444,644 | 4,210,692 |
| Building archive complete (ms) | 9279 | 5836 |
| Ground archive complete (ms) | 9856 | 6185 |
| Both skies complete (ms) | 15948 | 3005 |
| Visible (ms) | 10549 | 7144 |
| Last aerial complete (ms) | 17719 | 11164 |

The map loader awaits building data and the phone ground archive. The skies
compete for bandwidth without blocking directly. A sent 5,281,500 sky bytes
before visibility. B finished both before construction. Traffic to visibility
fell 35.3%. Both trace returns served zero bytes.

## Checks

The default build passed npm test. At e4eb06b the enabled test stopped at
six missing size and pixel budgets. The separate performance check reported
two new phone startup paths. The focused check passed
including missing WebP, missing night HDR and daylight recovery. Total absolute
RGB radiance error divided by source energy was 2.38–2.76% across the skies.

Lake views in light and dark at noon, 20:12, 21:36 and midnight retained the
sky, water reflections, lighting transitions and credits. Mean absolute phone
RGB differences were 0.23–0.35 on a 255 scale. Desktop requested original HDRs
and matched default draw calls and triangles on Lake and Panorama. These
checks do not rule out banding, browser colour differences or device stalls.

## Follow-up · first reflection

Chromium timeline and CPU samples put the worst cold task in the first
animation callback, inside the lake reflection. In a second diagnostic,
wrappers timed WebGL calls. Both versions queried 39 standard material
programs on that frame. The original skies were still downloading, so
the initial programs lacked environment maps. With the compact skies,
the environment was already ready near 3 s, well before first draw.
The programs included environment lighting. The WebGL program status
queries can wait for the driver. These wall times do not measure GPU time.

| Single instrumented slow visit | First frame task (ms) | All program log queries (ms) | Standard materials only (ms) | Texture subimage calls (ms) |
| --- | ---: | ---: | ---: | ---: |
| Original | 322 | 205 | 187 | 20 |
| Compact | 362 | 240 | 224 | 34 |
| Compact, terrain requested early | 375 | 237 | 221 | 36 |
| Compact, water, terrain and streets requested early | 339 | 208 | 194 | 35 |

The largest observed difference was program setup. Texture uploads also
varied. Tracing adds overhead and single samples cannot partition the
regression precisely. Sky decoding finished outside the stall. Moving it
later would put the first frame's lighting at risk. Instead the phone
requests nine programs after assembling roads, before building construction.
It uses the linear render target, restores the previous target, retains
shader diagnostics and skips the work when the environment is unavailable.

### Five fresh pairs

The same harness and alternating order compared a798505 with 4228e8f
(index-Bbfys_s2.js). Each side used its own fixed production copy.
Only the harness's usual probes ran during comparisons. Traces were collected
separately. Other studies used the lock between runs. The earlier compact
series ran at a different time, so comparisons with it are descriptive.

| Slow Gare, ms except counts | Original | Follow-up | Median paired change [range] |
| --- | ---: | ---: | ---: |
| Visible | 10491 [10408–10514] | 7046 [7006–7056] | −3435 [−3492 to −3362] |
| Gare detail | 12409 [12315–12428] | 8963 [8933–8989] | −3420 [−3495 to −3352] |
| Last observed submission | 17744 [17719–17803] | 11333 [11259–11363] | −6470 [−6504 to −6380] |
| Longest task | 289 [284–302] | 283 [266–287] | −16 [−18 to 0] |
| Tasks over 50 ms | 11 [9–11] | 8 [7–8] | −3 [−4 to −1] |
| Tasks over 100 ms | 4 [4–5] | 5 [4–5] | +1 [0 to +1] |
| Warm visibility | 1498 [1472–1558] | 1385 [1356–1399] | −116 [−161 to −93] |

The five worst-task differences were −16, −16, −6, 0 and −18 ms. Street
setup crossed 100 ms in four candidate runs and one original run. The
candidate reduced stalls over 50 ms but shifted work into this earlier
stage. Local cold visibility improved by 68 ms at the paired median, while
the longest task changed by +5 [−2 to +7] ms. Ground failures still produced
tasks up to 754 ms. The five slow visits missed seven seconds by 6–56 ms.

Every slow cold visit served 21,375,619 → 12,580,683 bytes (−41.14%).
All warm visits served zero. An extra complete slow trace of the follow-up
served 8,142,491 bytes by visibility and 4,438,192 later. It reached visibility
at 7152 ms and finished serving the final aerial at 11334 ms. The full
transfer improvement holds. The effect on the longest task is modest and
does not establish a reduction in stalls on a physical phone.

### Verification

Default and enabled builds passed their full suites. The opt-in limits
cover three named images at 2048 × 1024 with 2% byte headroom and require
the two daytime substitutions within a 12,700,000-byte phone startup.
Default, desktop, total site and render limits remain intact. Negative tests
reject the original HDRs, a missing replacement, eager night and unrelated
downloads. The default size check also rejects the three optional images
without opt-in. Updating default limits requires a default build.

Eight phone Lake captures in light and dark matched the earlier compact
build pixel for pixel across the four times. The recovery test passed.
Desktop retained original skies and draw counts. Phone Lake used 51
programs against a limit of 52, up from 49. The enabled script at 4228e8f was
1,303,240 bytes against 1,303,242. Both margins are small.

## Combined build with context recovery

The local merge of 627890a and 3b53e45 keeps compact skies off by default.
Run the commands above for each build, plus `node scripts/check-restoration.mjs`
for both and `node --test scripts/*.test.mjs` for deterministic checks.
The compact sky check also holds a panorama request across WebGL loss.
It finishes the request during loss and after restoration in separate visits.
Both must recover lighting and redraw without refetching either panorama.

The initial enabled script exceeded its limit by 788 bytes. The production
build now compacts three static building shader literals, preserving their
tokens. The main script and the same two workers remain. No limit changed.

| Script size in bytes | Default | Enabled | Limit |
| --- | ---: | ---: | ---: |
| Built | 1,301,219 | 1,302,268 | 1,303,242 |
| Gzip | 433,775 | 434,205 | 441,593 |

One descriptive `links touch` pair used 3b53e45 (index-Ki1v3zn9.js) and the
enabled combined build (index-C9XPuzYg.js). At 12 Mbit/s, Gare visibility
moved from 10,493 to 7,044 ms and first detail from 12,422 to 8,988 ms.
Complete cold transfers fell from 21,376,409 to 12,579,711 bytes (41.15%).
Both warm visits served zero body bytes. The longest task changed from
288 to 272 ms. Counts over 50 ms went from 11 to 8 and over 100 ms from
4 to 5. The street task took 100 and 112 ms respectively. This pair checks
the combination and cannot isolate the effect of shader scheduling.

Keep early compilation **inside the disabled experiment only**. In the
five follow-up pairs above, the sum of time beyond 100 ms in each long task
fell by a paired median of 20 ms (range −56 to +11), despite one more task
crossing that threshold at the median. This exploratory measure and the
shorter peak support retaining the trial, but the extra work in street
setup and two additional Lake programs matter on slower devices. The
previous experiments were separate comparisons against the original build.
Neither isolates scheduling on its own or establishes device responsiveness.
