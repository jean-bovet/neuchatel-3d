# Repeat journeys · issue #30

Build the production checkout under test with `npm ci && npm run build`. Install Chromium with
`npx playwright install chromium` if missing. Keep the benchmark checkout with its own
dependencies installed. Run from the **tested** directory. Point HARNESS at the same
scripts directory for both builds, even when testing another worktree. No merge needed.

```sh
HARNESS=./scripts
OUT=$(mktemp -d /private/tmp/landmark-journey.XXXXXX)
buildlock --folder /private/tmp/neuchatel-3d-landmark-suite -- node "$HARNESS/benchmark-journey.mjs" route > "$OUT/route.jsonl"
buildlock --folder /private/tmp/neuchatel-3d-landmark-suite -- node "$HARNESS/benchmark-journey.mjs" links > "$OUT/links.jsonl"
node "$HARNESS/summarize-journey.mjs" < "$OUT/route.jsonl"
node "$HARNESS/summarize-journey.mjs" < "$OUT/links.jsonl"
```

Each command starts Chromium with Metal and GPU enabled, serves dist on an ephemeral
loopback port, runs desktop then touch sequentially and writes one JSON record per visit.
Keep stdout private. Progress goes to stderr. Run npm test separately under the same lock.
Match browser version, power, temperature, display refresh, default quality, view,
moving scale and archive success across comparisons. Alternate baseline and candidate
for at least five pairs for decisions. Compare paired medians and show the range.
Do not combine successful worker and live construction runs.

## Calibration and comparison · #30 and #34

Build both checkouts separately with the pilot off. Use one absolute HARNESS
directory throughout, including its Playwright installation. Run from each
checkout so the harness reads its local dist. Use private temporary storage.

```sh
HARNESS="$PWD/scripts"  # set once in the harness checkout
OUT=$(mktemp -d /private/tmp/journey.XXXXXX)
node --test "$HARNESS/journey-metrics.test.mjs"
journey_run() {
  buildlock --folder /private/tmp/neuchatel-3d-landmark-suite -- \
    node "$HARNESS/benchmark-journey.mjs" "$1" "$2" > "$OUT/$3.jsonl"
}
journey_run route both control1
journey_run route both control2
node "$HARNESS/report-journey.mjs" "$OUT/control1.jsonl"
node "$HARNESS/report-journey.mjs" "$OUT/control1.jsonl" "$OUT/control2.jsonl"
journey_run links touch startup
journey_run route touch-4x diagnostic
node "$HARNESS/report-journey.mjs" "$OUT/diagnostic.jsonl"
```

1. Repeat controls on the identical dist. A single A/A pair checks the method
   and gives one observed difference. Repeat over the testing window to measure
   drift. Keep CPU diagnostics separate. `touch-4x` applies Chromium's 4× CPU
   slowdown to the page before navigation. GPU, memory, thermals and worker
   execution can differ from a phone. `touch` and `desktop` select one unthrottled
   profile. Omission selects both.
2. Choose one change and preselect the metric and practically useful difference.
   Run fresh processes in AB, BA, AB, BA, AB order or longer. Record order,
   build hashes and conditions. Cool between runs. Retain failures and repeat
   affected pairs together. Supply files in **variant order** A1 B1 A2 B2 …
   even when B ran first. Never pool different profiles, cache states or routes.
3. The reporter prints JSON lines. For each metric inspect all B−A deltas,
   complete pair count, median and min–max. For independent identically distributed
   continuous differences, the extremes bracket the population median with
   probability 1 − 2^(1−n), or 93.75% for five pairs. This is descriptive with
   drift or correlated runs. Frames within a run do not increase n. Treat effects
   within control variation, inconsistent signs or sensitivity to order as
   unresolved. No performance budget changes follow from these observations.

### Reading one run

Times are ms. Distributions give sample count, median, nearest-rank p95/p99,
maximum and strict >50 and >100 counts before rounding. Inspect denominators.
Historical JSONL retains render-start gaps and existing summaries. Missing
timing tracks cannot be reconstructed.

- Startup ends at initial settlement. Visibility is the viewer mark.
  `visitBodyBytes` covers the entire visit including workers and late requests.
  Use links for isolated startup and benchmark-loading for network revalidation.
  These totals cannot establish bytes at the exact visibility mark.
- First loop and warm loops 2–5 exclude reversal. Movement intervals never
  bridge legs. `startGap` preserves the historical measurement. `tickGap`
  uses advancing animation timestamps on adjacent moving renders.
  `submissionGap` uses pipeline return times. Both approximate presentation.
  Only display traces can confirm which frames reached the screen.
- Estimate refresh from the median positive interval over 30 idle animation
  intervals after startup. Inspect raw intervals for unstable refresh.
  Low quality targets ceil(31 ms / interval) ticks, otherwise one. Round a
  moving tick gap to the nearest refresh. Count gaps exceeding target as late,
  sum excess refresh ticks and separately count whole extra target periods
  missed per gap. At 60 Hz a 50 ms touch gap is one tick late and a 66.7 ms
  gap misses a whole 2-tick period. Timestamp rounding can affect strict stalls.
- `render` is pipeline wall time. `callback` spans the enclosing animation
  callback including updates and instrumentation, assigned once to its first
  render. Both proxy main-thread work, including possible driver waits.
  Idle time between callbacks is excluded. GPU completion and CPU utilization
  are unknown. Avoid subtracting CPU estimates from gaps to infer GPU time.
- Arrival work covers nonmoving renders after motion. `fromLast` measures
  last moving to first settled submission, `afterDue` measures the latter
  relative to command + 2200 ms. `finalAfterDue` uses the final observed
  nonmoving submission instead, including subsequent detail redraws. It cannot
  guarantee completeness. Inspect harbour full delays separately with
  summarize-harbour. Long tasks and group-adding callbacks span whole legs
  including settlement. The ≥50 ms addition count excludes startup and reversal.
  Buffer counts and bytes track explicit GL allocations only.

### Local calibration on a798505

One A/A pair used the same production dist (index-Cr8vyP_i.js), pilot off,
Chromium 160.0.8195.19 with Metal and a measured 16.7 ms refresh interval.
Desktop prepared 79 places, touch zero. The last row is a separate single
**4× CPU diagnostic on the Mac**. Times in ms. Warm motion only except visibility.

| Run | Visible | Tick gaps | Late | Missed periods | >50 / >100 | Tick p95 / p99 | Start p95 | Render p95 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Desktop A1 | 1554 | 4223 | 5 | 5 | 0 / 0 | 16.8 / 16.8 | 22.2 | 3.6 |
| Desktop A2 | 1554 | 4228 | 1 | 1 | 0 / 0 | 16.7 / 16.8 | 22.1 | 3.4 |
| Touch A1 | 1510 | 2055 | 31 | 30 | 23 / 3 | 33.4 / 50.1 | 38.7 | 4.5 |
| Touch A2 | 1482 | 2051 | 29 | 34 | 22 / 2 | 33.4 / 66.6 | 36.9 | 4.5 |
| Touch 4× diagnostic | 5026 | 1951 | 47 | 162 | 41 / 23 | 33.4 / 233.3 | 38.7 | 6.1 |

Warm touch p95 delay beyond scheduled arrival was 80.8 ms both times for
the first nonmoving frame and 237.6 / 219.4 for the last. At 4× these reached
263.9 and 398.1. Across 40 legs, 33 / 36 group-adding callbacks took ≥50 ms.
At 4× there were 53, including 20 Osterwald, 10 Esplanade, 10 Harbour,
10 Rochette and 3 Poste by first group name. These durations include other
callback work. A single pair gives no reliable uncertainty interval.
Desktop retained GL buffers varied by 581,256 bytes at loop five despite
identical builds. Touch retained 216,130,968 bytes both times.

## Protocol

- English desktop 1440 × 900 at 1×, then Chromium touch emulation 375 × 812 at 2×.
  No CPU throttling. The short coarse-pointer screen selects the phone renderer.
- Fresh context at /#panorama. Use the public goTo method to visit **gare → pury →
  harbour → serrieres → harbour → pury → gare → panorama** five times in one page.
  Harbour is Port de Neuchâtel. Allow the 2.2 s animation, ready flag, distant layer,
  At rest and 500 ms since the last frame start. Then start Gare, reverse to Panorama
  after 350 ms and settle separately. Exclude this reversal from ordinary legs.
- Links use fresh contexts for Gare and Harbour, plus a second page at Gare in the same
  context for warm HTTP cache and storage. Slow Gare shares 12 Mbit/s across responses
  with 80 ms delay per request including worker traffic. Repeat cold links with HTTP
  503 for architecture and both ground forms. Inspect failed request counts, city-places
  and prepared count. The desktop timeout can suppress a warm retry for an hour.
- Compare the same close views (#pontons, #portplace and #gare) at rest with identical
  date, hour, viewport and quality. Check signs, railings, roofs, shadows and missing
  or duplicate geometry on arrival, after eviction and on reload. Keep screenshots local.

## What the numbers mean

- Times are ms. Startup is city-visible from navigation. Detail is time to the first
  non-moving render submission containing a mesh under the exact named group in the
  main render list, from navigation or goTo. It excludes paving and distant substitutes.
  A missing sample means no matching submission, including overviews without such a group.
  It does not prove every decoration arrived or measure screen presentation.
- The original summaries use consecutive moving pipeline starts inside each leg. Pool the gaps
  for nearest-rank p50 and p95. Calls and triangles are per-leg frame means averaged
  across legs, including extra passes. Settled values use the last frame. Long tasks
  are browser reports ≥50 ms, attributed by start time, with a separate >100 ms count.
- Per-place User Timing includes assembly and, on a cache miss, local generation.
  Phone additions time entire animation callbacks that append building groups.
  Inspect their names before attributing them. Background worker duration includes I/O.
  Area bytes count distinct backing buffers of named mesh attributes and indices,
  including fittings and paving, deduplicated in traversal order. Custom unnamed objects
  can be missed. They are separate from the WebGL totals.
- WebGL bytes track bufferData allocations less replacements and explicit deletes.
  Submitted bytes include bufferSubData. Upload time measures CPU calls into WebGL.
  Driver recycling, texture bytes, GPU completion, physical VRAM, process memory and
  garbage collection are unavailable here. Instrumentation itself adds overhead.
- Body bytes count payload handed to the HTTP server for delivery, including partial
  slow streams. They exclude headers and transport overhead and can overcount bytes
  received on cancellation. Disk sums the unique requested files at full size, even on
  failure. A warm cache hit adds zero to both. This local one-hour fresh cache differs
  from benchmark:loading, which expires and revalidates immediately.

## Physical protocol

Use a real iPhone in Safari, a midrange Android phone in Chrome and desktop Chrome.
Serve the same production build over a trusted test origin on a private network.
Record OS/browser major, device class, refresh rate, viewport, DPR, power mode and
quality, omitting serial numbers and personal identifiers. Start cool, disable power
saving, keep the tab foreground and avoid other GPU work. Use Safari Web Inspector
or Chrome remote debugging with caching enabled. Clear site data before cold runs.
Repeat the links above using a test proxy for shared throttling and selective 503s.
Save network body totals separately from filesystem estimates.

Start at /#panorama in English. Record a performance timeline with frame and memory
tracks, then run the following in the attached console. Check the timeline against
the leg marks, inspect detail visually, and sample memory after each return. Repeat
for at least five alternating pairs after cooling. Repeat without recording to
check profiler overhead. Report reloads, context loss, longest task, late frames,
stalls over 50 and 100 ms and process footprint after each loop and eviction.
Check display cadence against the actual quality limiter on each device.

```js
(async () => {
  const wait = ms => new Promise(resolve => setTimeout(resolve, ms))
  async function rest() {
    while (!window.neuchatel?.ready || !neuchatel.layers.distant ||
           !document.querySelector('#status').textContent.includes('At rest')) await wait(50)
    await wait(500)
  }
  await rest()
  for (let i = 1; i <= 5; i++) {
    for (const id of 'gare pury harbour serrieres harbour pury gare panorama'.split(' ')) {
      performance.mark(i + '-' + id)
      neuchatel.goTo(id)
      await wait(2200)
      await rest()
    }
  }
  performance.mark('reverse')
  neuchatel.goTo('gare')
  await wait(350)
  neuchatel.goTo('panorama')
})()
```

Report unsupported tracks as unavailable. Keep physical and emulated results separate.
