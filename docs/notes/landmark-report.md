# Landmark performance report · issue #34

What a batch of landmarks costs, measured the same way each time. Two scripts do it. Neither changes the site, the build or a limit: the limits stay in `perf-budgets.json` and `npm test` still enforces them.

Written on 1 January 2027 against `main` at `5e63bdb6`. The numbers below are from that day.

## The report of a batch

Build, then run the report on `main` before the batch and on the branch after it. Keep the output outside the project.

```sh
OUT=$(mktemp -d)
npm run build
node scripts/report-landmarks.mjs --out "$OUT/before" --label main
# on the branch, after npm run build
node scripts/report-landmarks.mjs --out "$OUT/after" --label my-batch --views harbour,puryseyon
node scripts/report-landmarks.mjs --compare "$OUT/before/report.json" "$OUT/after/report.json"
```

It needs Chromium and a graphics chip, like `npm test`, and takes about two minutes. It opens the built city as a desktop (1440 × 900) and as a phone (375 × 812, touch) and measures the opening view, `lake`, `panorama` and `pury`, then the views named with `--views`: give the views of the landmarks in the batch. Each run writes `report.md` to read and `report.json` to compare. Post the comparison in the issue of the batch.

**Counts** depend only on the code and the data:

- everything published, in files and bytes, kept apart from what a visitor downloads;
- startup downloads of each device, on disk and as transferred (text compressed, the rest as stored);
- every built file, and what `architecture.pack` and `ground.pack` hold: shapes, placed pieces, and each landmark's triangles by tier (always drawn, near-only, summer, paving);
- each settled frame: draw calls, triangles, geometries, textures, shader programs, buffer bytes and texture pixels, the same way as `check-performance`, and the bytes a further frame sends to the graphics chip again although nothing moved;
- the same frame by part of the city (landmarks, their fittings, their paving, buildings, terrain, roads, trees…) and by landmark, with the meshes drawn and the materials they share;
- every texture with its size.

The report runs the browser twice (`--runs`) and lists every count that differed. A count that differs is a fault to find before trusting a comparison.

**Observations** are in their own section: first frame, city visible, heap, and the time to build each place. They belong to one machine and one run. Compare them only inside one session, in alternating pairs, as [What to measure](../adding-to-the-city.md#which-numbers-to-trust) says. An emulated phone has the phone's screen and code path with the computer's chip.

## What could make landmarks cheaper

```sh
node scripts/landmark-opportunities.mjs --out "$OUT/opportunities" --views harbour,puryseyon
```

Each idea is measured alone, without building it:

- **Archive encodings.** The built archive is rewritten each way, losing nothing, and packed with the build's own compressor. The unchanged rewrite must give the file's exact size, which checks the method.
- **Shared geometry.** From the archive: the bytes saved, and the draw calls added, when the largest runs of one repeated shape are drawn as instances instead of merged copies.
- **Drawing.** In the running city one thing is switched off at a time: all landmark detail, the near-only fittings, the shared street fronts, the paving, the triangles (every call kept, one triangle each), cast shadows, received shadows, the places' own shader. Draw calls, triangles and programs are exact. Frame times are observations: blocks of frames, each timed until the graphics chip has finished it, alternating with the unchanged city in the same page. The row "same city twice" shows the noise.
- **One archive per area** (`--areas FILE.json`, a list of landmarks per area): what each area's archive would weigh, and what cutting the archive costs. `--only encodings|instancing|drawing|areas` runs one part.

About half an hour for all of it, most of it the drawing part.

## Baseline on 1 January 2027

Counts, identical on two runs except the tree triangles noted below.

| | Desktop | Phone |
| --- | ---: | ---: |
| Startup downloads, files | 45 | 48 |
| Startup bytes on disk | 45,374,663 | 23,686,365 |
| Startup bytes as transferred | 43,959,094 | 22,246,065 |
| Opening view, draw calls | 1,108 | 394 |
| Opening view, triangles | 12,518,243 or 12,519,123 | 7,142,374 or 7,142,726 |
| Opening view, buffer bytes | 368,319,260 | 233,059,499 |
| … of which landmarks, buffer bytes | 202,207,890 | 51,718,464 |
| … of which landmarks, draw calls | 511 | 68 |
| Bytes sent again by a still frame, opening view | 346,692 | 11,088 |
| … at the panorama | 513,084 | 310,152 |

Everything published: 203 files, 111,057,603 bytes (87,543,106 as transferred). `architecture.pack` is 9,366,570 bytes packed and 47,019,032 unpacked, for 96 prepared landmarks; 32,308,400 of the unpacked bytes are the 25 numbers stored for each of 161,542 placed pieces.

Between two runs of the same build the trees drew 880 triangles more or fewer on the desktop and 352 on the phone, in every view. Nothing else moved.

What the opportunities measured, largest first:

| Idea | Measured alone | Note |
| --- | --- | --- |
| Stop sending the shared street fronts again on every frame | 39,396 to 513,084 bytes on every desktop frame, up to 310,152 on a phone, with the camera still; none when the fronts are hidden | each pass rewrites the index list the previous pass wrote |
| Draw repeated shapes as instances | 58.7 MB fewer buffer bytes for the 25 largest runs, 92.9 MB for 100 (of 368 MB on desktop) | one more draw call per run and pass; computed, not built |
| Prepare the 15 landmarks built on the device | they hold 45.4 MB on a phone, 19 % of its buffers, at every distance | the eight slowest places to build are among them |
| Do not store the normal matrix of each piece | 1,240,636 bytes off `architecture.pack` (13 %), 11.6 MB off its unpacked size | lossless; the worker recomputes it |
| Move the 34 draw-only landmarks to the nearby file | 11,121 compressed bytes off the startup script | measured on a build; phone arrival to check |
| One draw call per shared material | up to 318 of 1,010 draw calls at the lake, 600 of 1,494 at the panorama; paving alone 87 and 180 | frame time gain not resolved |
| One archive per area | outer areas are 3.22 MB of the archive and 55.6 MB of buffers; the cut costs 76,464 bytes | desktop only |
| 16-bit shape indices | `architecture.pack` grows by 98,769 bytes | 828,472 bytes off the unpacked size: not worth it |
| Shadows, the places' shader, near-only fittings | no frame change above the noise | counts in the full output |

All landmark detail together cost a desktop frame 5 to 9 ms in this session, on a computer busy with other work (load average near 60), where the same city measured twice differed by up to 18 ms in one pair. Treat every millisecond here as unresolved and measure again on a quiet computer before acting on a timing.

## Keeping it useful

- **Each landmark batch:** run the report before and after, and post the comparison. Report the batch's own views; the limits only see `lake`, `panorama` and `pury`.
- **When a count differs between runs:** find why first. It hides real changes of the same size.
- **Every month with new landmarks, and before a release:** run the movement test (Settings → Performance → Run test) on a real iPhone and on a light laptop, and note the late frames in the issue. Nothing here measures a real phone.
- **Limits:** when the report shows growth, follow [When a limit must move](../adding-to-the-city.md#when-a-limit-must-move). The report never records a limit.
