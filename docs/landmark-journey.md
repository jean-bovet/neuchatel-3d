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
at least three times for decisions. Compare paired medians and show the range.
Do not combine successful worker and live construction runs.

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
- Frame gaps use consecutive moving pipeline starts inside each leg. Pool the gaps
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
three times after cooling. Repeat without recording to check profiler overhead.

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
