# Phone detail workers · #34 and #30

Keep this experiment disabled. Both places lost all their ≥50 ms addition
callbacks, but the route missed the 60% reduction target in every pair.
Peak tracked buffers exceeded the proposed +10 MB allowance in three pairs.
The enabled build fails five unchanged size checks.

## Approach and attribution

The first unmodified 4× touch route had 58 long group additions. Osterwald
accounted for 20 (4,864.1 ms total) and Esplanade for 10 (1,239.8 ms).
Harbour and Rochette each had 10 and Poste had 8. These are entire animation
callbacks that add groups, including live geometry generation and assembly.
Removing only those first 30 would reduce this run by 51.7%.

Build with `VITE_PHONE_DETAIL=1 npm run build` to create two independent
archives. Leave the harbour pilot and shader experiment off. On phones the
existing nearest-six selection starts one worker at a time. The worker fetches
and expands the selected archive and transfers its typed arrays. The next
selection rechecks proximity before scheduling the ordinary mesh attachment.
Eviction cancels work. Failure or a four-second timeout selects live construction
for that place for the rest of the page session. Ground, trees and lamp
registration stay in the original startup path. Desktop keeps the full archive.

## Five alternating pairs

Production a798505 (A) and 037ea96 (B), main scripts Cr8vyP_i and DDegFedF.
The same harness at 2369bf3 ran route touch-4x in AB BA AB BA AB order.
Chromium 160.0.8195.19 with Metal, 375 × 812 at 2×, low quality, scale 1.
Each visit includes five loops. Route totals omit startup and reversal.
Warm timing uses loops 2–5. Values are medians [range], with paired B−A
computed before taking the median. Time in ms, decimal MB.

| Metric | A | B | Paired change |
| --- | ---: | ---: | ---: |
| Group callbacks ≥50 ms | 58 [53–61] | 28 [23–30] | −30 [−33 to −27] |
| Total addition time | 13,661 [13,412–14,264] | 7,692 [7,551–7,953] | −5,969 [−6,311 to −5,858] |
| Long tasks >100 ms | 40 [40–42] | 10 [10–11] | −30 [−32 to −29] |
| Warm tick gaps >50 ms | 37 [34–41] | 22 [21–23] | −15 [−18 to −12] |
| Warm tick gaps >100 ms | 21 [18–25] | 6 [5–6] | −15 [−19 to −13] |
| Warm missed periods | 151 [124–185] | 64 [56–64] | −87 [−121 to −68] |
| Warm moving render p95 | 6.5 [6–6.9] | 6.8 [6.4–7.1] | +0.3 [+0.2 to +0.4] |
| Warm final arrival delay p95 | 439 [357–440] | 415 [397–424] | −22 [−44 to +66] |
| Visible | 5,101 [4,988–5,167] | 5,131 [5,063–5,304] | +86 [+30 to +140] |
| Peak tracked GL MB | 235.44 [235.44–235.44] | 247.48 [235.44–247.59] | +12.05 [0 to +12.16] |
| Buffer submissions MB | 825.52 [822.11–827.76] | 953.34 [951.72–965.66] | +128.87 [+127.25 to +142.74] |
| CPU time submitting buffers | 89 [78–98] | 102 [100–108] | +10.8 [+8.5 to +29.6] |

Long additions by pair were 58→28, 61→30, 58→30, 56→23 and 53→26,
a median reduction of 50.9% [48.3–58.9%]. Median total Osterwald callback
time fell from 4,890.3 to 1.8 ms and Esplanade from 1,251.5 to 1.7 ms.
The largest candidate callbacks at these sites took 1.0 and 0.9 ms.
Harbour and Rochette still contributed 10 long callbacks each per run.
Warm tick p95 stayed at 33.4 ms and median worst gap stayed at 316.7 ms.
Retained buffers at loop five and reversal were always 215,549,712 bytes.
Attachment timing changed which transient groups were built. Esplanade
additions rose from 10–12 to 13–15 and total additions rose by 8–16.

Visit bodies grew by 2,448,457 bytes including one download of each archive
(1,753,322 and 691,832 bytes), worker (2,523) and main script growth (780).
In a separate normal touch close-up check, worker launch through delivery
took 28.0 and 20.7 ms, including local fetch and decode. Message handoff
alone was below cross-clock resolution. Transferred attribute and index bytes
matched uploads at 10,366,944 and 4,780,416, with about 0.3 ms each in GL
calls. The harness cannot measure GPU completion, presentation or process
memory. CPU throttling on a Mac does not reproduce a physical phone.

## Normal-speed sanity checks

One additional AB pair per profile is descriptive only. Normal touch long
additions fell from 30 to 10 and warm gaps over 50 ms from 22 to 4. Both
runs had one warm gap over 100 ms. Peak GL stayed at 248,175,372 bytes,
submissions increased 10,280,854 bytes and CPU upload calls took 38.5 vs
38.2 ms. Visibility changed from 1,506.5 to 1,526.1 ms.

Desktop prepared 79 areas each time, requested neither phone pack and had
zero long additions and zero warm gaps over 50 ms in both builds. Shared
scripts added 952 bytes and visibility changed from 1,529.6 to 1,617.8 ms.
Warm render p95 went from 3.2 to 2.5 ms. A single pair cannot establish
timing equivalence or a regression.

## Checks and risks

The build compared the transferred buffers with live geometry byte for byte.
At 15:00 and 23:00, light and dark respectively, both narrow views matched
pixel for pixel. Desktop normalized mean absolute differences were below
0.0009 with no visible loss of detail. Forced 503s restored live groups.
Reversing during delayed downloads terminated both workers without stale
groups. A phone tap selected the expected school after Osterwald eviction.
An opening flight to Panorama sometimes requested Esplanade briefly before
cancellation. Do not assume all additional transfer occurs after startup.

Default build and tests passed. Enabled size failures were the unbudgeted
packs, worker raw and gzip sizes and total site size. Separate packed-data
and credits checks passed. Before considering rollout, avoid transient
requests and uploads during flight and measure the effect on actual devices.
