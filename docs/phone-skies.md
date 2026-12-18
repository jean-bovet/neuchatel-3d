# Phone sky experiment · #34 and #30

Keep disabled. The experiment saves 41.15% of a complete cold visit and makes
Gare visible about 3.46 seconds earlier. It misses seven seconds on all five
slow runs, and the longest startup task increased in every slow cold pair.
Check transient decode memory, colour and responsiveness on real phones before
considering rollout. The measurements below use a Mac, with no device results.

## Reproduce

Run `npm ci`, then `VITE_PHONE_SKIES=1 npm run build` and
`node scripts/check-phone-skies.mjs`. Restore the default with `npm run build`.
Only production phones use the compact panoramas. Keep the port pilot and
landmark shader experiment off. The build converts the three CC0 Poly Haven
panoramas to 2048 × 1024 WebP, encoding linear radiance as log₂(1 + 8L) / 12.
The viewer inverts that mapping into half floats before blending and generating
the lighting environment. A missing or undecodable image retries the original
HDR, then falls back to the procedural sky. The second format adds temporary
canvas and pixel buffers. It does not reduce final texture resolution.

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

The default build passed npm test. With the flag enabled npm test stops at
six missing size and pixel budgets. The separate performance check reports
two new phone startup paths. No gates changed. The focused check passed
including missing WebP, missing night HDR and daylight recovery. Total absolute
RGB radiance error divided by source energy was 2.38–2.76% across the skies.

Lake views in light and dark at noon, 20:12, 21:36 and midnight retained the
sky, water reflections, lighting transitions and credits. Mean absolute phone
RGB differences were 0.23–0.35 on a 255 scale. Desktop requested original HDRs
and matched default draw calls and triangles on Lake and Panorama. These
checks do not rule out banding, browser colour differences or device stalls.
