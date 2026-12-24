# Combined phone experiments · #34 and #30

Both flags default to off. Use the same environment for build, budget
checks and tests. For example, after `npm ci`, run the following in a
subshell with the harbour pilot and landmark shaders disabled.

```sh
(
  export VITE_PHONE_DETAIL=1 VITE_PHONE_SKIES=1
  npm run build && npm test &&
    node tests/browser/check-phone-skies.mjs &&
    node tests/browser/check-phone-detail-recovery.mjs
)
```

## Build results

All four production builds passed the file budgets. The main script limits
remain 1,303,242 bytes raw and 441,593 bytes gzip. Sizes below use the
budget checker's compression settings.

| Flags | Main bytes | Gzip bytes | Raw spare | Gzip spare |
| --- | ---: | ---: | ---: | ---: |
| Neither | 1,300,690 | 433,513 | 2,552 | 8,080 |
| Detail | 1,301,527 | 433,939 | 1,715 | 7,654 |
| Skies | 1,301,739 | 433,943 | 1,503 | 7,650 |
| Both | 1,302,576 | 434,369 | 666 | 7,224 |

The first combined build exceeded the raw limit by five bytes. Applying
the existing production shader compactor to the static water fragment
preserved its tokens and lighting substitution point across all four builds.
The two detail builds emitted the same worker. Its optional limits equal
its measured sizes of 165,961 bytes raw and 47,857 gzip. Tests reject even
one extra byte independently, missing or duplicate workers, a worker with
the flag off, unrelated assets and budget updates with the worker enabled
or left in the build. No existing allowance changed.

The default, detail and combined builds passed the full suite. The
recovery check held the worker script until WebGL context loss. With
detail alone and with both flags, Osterwald transferred 10,366,944 bytes
during loss and submitted those bytes once on restoration. Reversing away
from Esplanade before restoration discarded 4,780,416 transferred bytes
without submitting any. Eviction and revisits restored a single group.
Separate combined checks covered delayed loads (1.5 seconds), a five-second
delay exceeding the timeout, HTTP 503, reversal and desktop bypass.

## Why the sixth place at Pury changes

At the overview eye (65, 75, 138), target (47, 6, 56) and 54° field of
view, the pavilion is 130.38 m away and the east shops 135.84 m away.
Both fit the distance limit. The 18 m preference for an already active
group can move the shops ahead of a cold pavilion in the six available
slots. Rivage, Pury 13, Pury, Utopie and Esplanade occupy the other five.

In Chromium at 375 × 812 with touch and DPR 2, the default, detail and
combined builds all reached that same camera from Gare and Harbour with
the pavilion selected. Starting instead at (163, 60, 114) retained the
shops on both a flight and an immediate move to the overview. This is
visible at 15:00 and 23:00, particularly in the pavilion windows at night.
Matched approaches showed no new loss of detail. Leave hysteresis unchanged.

Direct visits to Pury Est, Pury Seyon and the pavilion agreed on camera
and group membership in all three builds. Ground clearance raised the
first two eye heights from nominal 7.7 and 8.1 to 7.744 and 8.107 m in
each. Tapping the shopfront at (187, 406) opened Place Pury by day and
night. All six direct screenshots were pixel-identical between default
and detail. With compact skies the largest normalized mean absolute
difference from default among those six was 0.000945.

## Five paired routes

Production builds from the combined source, default A (index-U4a4ggah)
and both B (index-vb643xs1), ran in AB BA AB BA AB order with the
[calibrated harness](landmark-journey.md) at 2369bf3. Chromium 160.0.8195.19
on a Mac used low quality, touch and 4× page CPU slowdown. Each process
ran under the shared browser lock. The last column gives the median of
paired differences with their minimum and maximum. Times are milliseconds.

| Measure | A median | B median | B − A median [range] |
| --- | ---: | ---: | ---: |
| Visit body bytes | 21,374,061 | 12,745,980 | −8,628,081 [constant] |
| Visible | 5,008.2 | 4,664.3 | −378.3 [−536.8, −309.5] |
| Longest startup task | 1,781 | 1,796 | 0 [−69, +59] |
| Route additions ≥50 ms | 56 | 20 | −36 [−38, −33] |
| Route long tasks | 61 | 24 | −37 [−38, −33] |
| Route buffer bytes submitted | 839,372,424 | 472,674,054 | −366,698,370 [−387,042,942, −353,161,830] |
| Time in upload calls | 84.9 | 49.9 | −35 [−55.1, −23.7] |
| Warm moving gaps >50 ms | 38 | 12 | −26 [−29, −24] |
| Warm moving gaps >100 ms | 22 | 4 | −18 [−21, −15] |
| Warm missed periods | 159 | 38 | −122 [−124, −109] |
| Warm moving gap p99 | 233.3 | 33.4 | −199.8 [−216.6, −50] |
| Warm first settled delay p95 | 277.3 | 264.2 | +2.8 [−16.6, +27.2] |
| Warm final settled delay p95 | 415.9 | 416.4 | −9 [−19.5, +20.4] |

Warm metrics cover loops 2–5 (1,945–1,961 moving intervals in A and
2,069–2,073 in B). Route totals exclude startup and reversal. Every B visit
fetched the worker script once. Peak tracked buffers held at 230,882,760
bytes and retained buffers at 210,995,808 after the route and reversal.
Submitted bytes include repeated uploads. These measures omit texture
and decoder peaks, worker heaps, actual GPU completion and presentation.

Long additions fell 62.3–65.5% per pair. The route no longer generated
20 transient Osterwald groups, and all ten Esplanade additions stayed
below 1 ms each on the main thread. Ten Harbour and ten Rochette additions
still exceeded 50 ms. Worst warm gaps remained near 300 ms. Separately,
the harness counted four motion animation callbacks over 50 ms in the
first loop and zero warm in both builds. Startup had zero or one more
such callback with both flags. The savings concern additions and stalls.

Across the five pairs, matched stops had the same tracked area sizes and
no lost detail draws. Each run recorded ten draws per site. Comparing
per-run median draw delays relative to the scheduled 2,200 ms arrival,
Esplanade at Pury improved by 85.5 ms (75.5–110.3), Gare slipped by
3.8 ms (2.8–7.8) and Harbour varied from 25.5 ms earlier to 139 ms later
(median 5.3 ms later). Overall arrival results remain mixed.

## Unthrottled checks

Each comparison below is one pair. Normal touch went from 34 to 10 long
additions, 20 to 2 warm gaps above 50 ms, 948,300,528 to 470,489,046
submitted bytes and 241,817,712 to 231,464,016 peak buffer bytes. Warm
p95 first settled delay fell from 95.6 to 78 ms while final settled delay
rose from 219.3 to 228.1 ms. A manual pinch loaded one group per site.
A tap on the Promenade after eviction opened the expected place.

Two of ten unthrottled Pury arrivals differed at the same camera. On legs
22 and 30 from Harbour, A added the east shops before Rivage and retained
them. B skipped that intermediate selection and showed the nearer pavilion,
as A did on the other eight visits. This changes which facade is detailed
in those two views. The controlled approaches reproduced both states with
either build. No direct target, camera or picking regression was found.

Touch link visits fetched neither the worker nor the desktop archive.
Cold local traffic fell from 21,374,061 to 12,580,019 bytes. Warm local
and slow revisits transferred zero in both. The visibility mark came
earlier in all seven cases, with some longer individual tasks.

| Touch link | Visible A → B (ms) | Longest startup task A → B (ms) |
| --- | ---: | ---: |
| Local cold | 1,501 → 1,399 | 456 → 448 |
| Local warm | 1,474 → 1,351 | 456 → 455 |
| Local Harbour | 1,430 → 1,376 | 447 → 473 |
| Slow cold | 10,434 → 6,987 | 280 → 285 |
| Slow warm | 1,466 → 1,353 | 455 → 458 |
| Failure cold | 1,691 → 1,625 | 709 → 732 |
| Failure Harbour | 1,713 → 1,575 | 713 → 706 |

Desktop prepared 79 groups from the same archive, with identical tracked
area sizes, no phone worker, no long additions and no warm gaps above
50 ms. Traffic rose by 1,886 bytes from the main script. Visibility took
6.8 ms longer, peak buffers rose 23,328 bytes to 363,657,416 and warm
missed periods rose from 3 to 12. One pair cannot establish a trend.

Keep both experiments off for release. The combined savings justify
testing on physical phones, especially memory during sky decoding,
lighting, slow arrivals and responsiveness. Repeat desktop checks before
enabling. The paired results estimate the joint change only.
