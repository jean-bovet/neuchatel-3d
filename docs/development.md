# Development notes

Follow [the shared workflow](adding-to-the-city.md#the-path-of-a-change) and use [combined verification](adding-to-the-city.md#combined-verification) before landing. For parallel work, see [Coordinating agent sessions](orchestration.md).

## Run locally

The viewer and credits use the first supported browser language (English, French, German or Italian), falling back to English. Change your browser’s language order and reload to switch. Place names and the regional provider statement retain their original spelling.

Use Node.js 22.12+ or a current LTS release, npm and a browser with WebGL 2 and hardware acceleration. The processed city, imagery and skies are included.

```sh
npm ci
npm run dev
```

Open [the city](http://127.0.0.1:5173/) or jump to [the Château](http://127.0.0.1:5173/#chateau). Drag to move the map. Use the compass to face north and 2D or 3D to switch between overhead and tilted views. Press H to toggle the controls or select Hide. A single tap or click brings them back. Dragging and zooming keep them hidden.

- Mouse and keyboard — Scroll to zoom toward the pointer or double-click to zoom in. Hold Option (Alt) and drag sideways to rotate or vertically to tilt. Right-drag works too. Move with the arrow keys, hold Shift with the arrows to rotate or tilt, and zoom with + and −. Option with the left and right arrows rotates too. Click the compass to face north, or drag it to rotate and tilt.
- Trackpad — Swipe with two fingers to pan, pinch to zoom, or hold Shift while scrolling to tilt. Two-finger rotation depends on browser support. Some browsers report swipes as mouse wheel events.
- Touch — Pinch to zoom, twist to rotate or slide two fingers together vertically to tilt. Double-tap to zoom in or tap with two fingers to zoom out. For one-handed zoom, double-tap and drag down or up on the second tap.

For Free flight, change Navigation in Settings. On touchscreens, drag to look around, spread two fingers to fly forward or pinch to go back. Drag two fingers together to move sideways or change altitude.

Open Places and tap one of fourteen pictures, or search for any view, neighbourhood such as [Les Parcs](http://127.0.0.1:5173/#lesparcs), or street and number, for example `Parcs 49`. Set the date and sunlight, then tap the camera and choose Copy link or Share view where supported. The link includes the exact viewpoint, date, local time and atmosphere. It leaves out your search text, but the location itself is visible to the recipient.

## Build and test

After building, `npm run benchmark:loading` compares first and return visits on a local origin. It simulates a phone on 4G (12 Mbps, 80 ms request delay) and desktop Wi-Fi (80 Mbps, 20 ms). It expires cache entries immediately, supports ETag revalidation and checks that unchanged archives avoid repeat requests. Times are milliseconds until the viewer reports visibility. Bytes count response bodies served, including partial transfers. These are comparative local measurements.

The build stores elevation differences in centimetres and building coordinates in millimetres, with references for repeated vertices and one colour per building surface. It decodes the archives and checks every grid and building byte against the original data. Vite hashes the compressed files so the viewer can reuse cached copies until their contents change. The plain files remain available for recovery. When a desktop architecture download times out, the viewer remembers the archive path and a one-hour retry deadline in local storage and generates the same geometry locally. Storage is optional.

After building, run `npm run benchmark:navigation` on a GPU to compare orbit, zoom and forward flight on desktop and an emulated phone. Each route warms up for 12 rendered frames and samples 60 more. Compare repeated runs on the same machine at the same render scale. The output includes FPS, 95th percentile frame time in milliseconds, mean triangles and draw calls per frame, and distinct scene materials. Phone navigation is capped at 30 FPS.

```sh
npm run build
npx playwright install chromium
npm test
npm run preview
```

`npm test` runs up to three groups at a time, then isolates map gestures, performance and movement. It prints a summary and continues after a failure. A named selection such as `npm test -- check-find check-walks` is a focused run.

Every browser test starts its own server through `tests/browser/server.mjs`, on a free port chosen by the system. Several checkouts can therefore run `npm test`, `npm run verify` and `npm run test:options` on one computer at the same time. To choose the port while debugging, set `TEST_PORT`: `TEST_PORT=4300 node tests/browser/check-find.mjs`. With `npm test` it is the first of a range, and each test takes the next number. A test fails when its chosen port is busy. It never uses a server that another run left behind.

The tests load the production viewer with compressed and fallback data and check the downloadable source and credits. Serve `dist/` at the root of a domain. Paths such as `/data/` assume a root deployment.

`npm test` also guards performance against the limits in `perf-budgets.json`. It checks the size of every built file and image, the files a desktop and a phone download at startup, and the draw calls, triangles, geometry and texture counts of a settled frame on two fixed views. It prints startup times and memory for information only, because they vary by machine. The browser checks need a GPU, so run `npm test` locally before merging to `main`. The Pages workflow repeats the size check alone.

The size check also limits the landmark triangles drawn at every distance, the part outside `k.fine(...)`. It reads them from the prepared shapes in `architecture.pack`, so it needs no browser and `npm run check` applies it to every pull request. Two limits are recorded under `build.landmarks`, with 2 % of room: `(all)`, the city-wide total, and `(heaviest)`, the largest single landmark. For a front with a `light` version, which replaces its body beyond 430 m on computers, the light version is what counts as drawn at every distance. Paving and the landmarks built live on the device are not counted. The `counts` beside the limits are each landmark's triangles when the limits were last recorded. They change only together with a limit, and a failure compares with them to name the landmarks that grew the most. `node scripts/check-budgets.mjs --landmarks` lists the always-drawn and near-only triangles of every landmark.

A check fails above its limit. Fix the regression, or record a new limit with `node scripts/check-budgets.mjs --update` or `node tests/browser/check-performance.mjs --update` and give the reason in the commit. Tighten the limits the same way in the commit that makes something smaller. Always record a limit with `--update`, which adds up to 2 % of room to sizes and 5 % to frame counts, rounded down to a round number, and none to image pixels. It rewrites only the limits that fail or have become loose, by 6 % for a size and 10 % for a frame count. It never passes the approved `caps` at the top of the file: only Jean raises those. A limit raised by hand to just above one measurement fails again on the next change.

The build packs the data with its own compressor, `scripts/gzip.mjs`, and the size check measures compressed scripts with the same one. It is plain JavaScript, so every computer and Pages write the same bytes. Do not call the zlib of Node.js to pack or measure a file: the Node.js from nodejs.org and one that uses the system zlib, such as Homebrew's, pack the same data to sizes up to 3.4 % apart.

The build prepares static architectural details and verifies their geometry against the live generators. A worker expands the compressed shapes during startup. The viewer falls back to live construction if the worker is unavailable or late. Add `?performance=1` to open the report and check **Prebuilt areas**. In development this also enables the archive generated at server startup. Restart the development server after changing geometry to refresh that archive. Ordinary development views use live construction.

The build generates notices and a separate map-source download from the included data, TypeScript and Python sources. Review these inputs before distributing a modified build. Python preprocessing scripts document the data pipeline. Some steps require external downloads and local source caches. They are optional for viewing the city.

Production keeps only the inactive Three.js WebXR manager. The renderer still registers session listeners, reads the blend mode and disposes the manager. Keep the three camera allocations because their identifiers advance the random sequence before ambient occlusion generates its noise texture. Before updating Three or enabling XR, repeat the #195 method trace on desktop and touch, then review the manager and its callers before updating the version and module digest in Vite.

Vite stores the main translation table by language in production. Keep each English key with its three translations in the source. The build rejects the column separator (`|`) in those strings and the unit test compares every decoded entry.

## Progress page

`npm run progress` rewrites [the progress page](progress.md) from the street checklist, the GitHub issues, What's new and the performance budgets. Run it at the end of a session that changed one of them, and commit the result. It reads the issues with the GitHub command line tool (`gh`), so sign in first. Never edit the page by hand.

## Formatting

[Biome](https://biomejs.dev/) formats the TypeScript and the scripts. `npm run format` rewrites your files, and `npm run check` fails when one is not formatted. The rules are in `biome.json`. After running a Python script that writes a source file, such as `scripts/crossings.py`, format again.

The whole code was reformatted once, in commit `20f11736ed`. A branch from before that date needs these steps, in this order, with all its work committed:

```sh
git fetch origin
git merge 48faaebb7e
npm ci
npm run format
git commit -am "Format my changes"
git merge -X ours 20f11736ed
git merge origin/main
```

The first merge brings the folders and may show a few conflicts, mostly in import lines. `-X ours` is safe for the second one alone, because that commit changes only the layout. A file you added yourself may need its imports corrected; `npx tsc` lists them.

`.git-blame-ignore-revs` names the reformatting commit, so GitHub skips it when showing who changed a line. For the same on your computer: `git config blame.ignoreRevsFile .git-blame-ignore-revs`.

## Record a fly-through

After building, `scripts/record-flight.mjs` records a fixed flight: along the quays from the Esplanade du Mont-Blanc, around the harbour, then over the old town to the Château, from late afternoon into dusk. It draws every frame on its own clock, so the video is smooth on any machine and the same flight can be recorded again as the city changes. Video needs [ffmpeg](https://ffmpeg.org/) on the PATH. Write videos outside the project.

```sh
node scripts/record-flight.mjs --watch
node scripts/record-flight.mjs --out ~/Movies/neuchatel.mp4
node scripts/record-flight.mjs --out ~/Movies/neuchatel-tall.mp4 --size 1080x1920
node scripts/record-flight.mjs --still public/share.jpg --size 1200x630 --eye 300,188,442 --target -15,5,-75 --fov 40 --hour 15.5 --date 2026-06-21
```

`--watch` plays the flight in a browser window at its real speed, to judge the route before recording. The last command renders the link preview image, and `--place chateau` renders one of the viewer's own places instead, at the hour the viewer gives that place or at `--hour`. Each frame carries the data credits, and the video ends on a card with the full source statement.

A longer landscape film and a tall Short each show one flight through the four seasons. `scripts/film-shots.mjs` describes both. The film follows `src/app/birdRoute.ts`, the route visitors can also fly in the viewer, and `src/app/birdFlight.ts` turns its timed waypoints into a smooth path that leans into its turns. The Short flies the same route at twice the speed, with a wider lens. The scripts need Node.js 22.18 or later to read them. Record each season as its own clip, then dissolve the clips into one video. They share the clock of the flight, so the picture lines up. Several clips can be recorded at once: each run serves the site on a free port. `--port` chooses one, and the run stops if it is busy. `--reel` keeps the text of a tall clip clear of the controls that video apps draw over it.

```sh
node scripts/record-flight.mjs --film bird-spring --sheet /tmp/spring --size 640x360
node scripts/record-flight.mjs --film bird-spring --size 3840x2160 --crf 14 --out ~/Movies/clips/bird-spring.mp4
node scripts/join-film.mjs ~/Movies/clips ~/Movies/neuchatel-film.mp4
node scripts/record-flight.mjs --film short-spring --reel --size 1080x1920 --out ~/Movies/clips/short-spring.mp4
node scripts/join-film.mjs --short ~/Movies/clips ~/Movies/neuchatel-short.mp4
```

An earlier landscape film is made of seven shots, from the lake to street level to the Château. The same file describes them under `landscape`, each with its own route, hours and place name. Record each shot as its own clip, then dissolve them into one video of 88.8 seconds.

```sh
node scripts/record-flight.mjs --film lake --sheet /tmp/lake --size 640x360
node scripts/record-flight.mjs --film lake --size 3840x2160 --crf 14 --out ~/Movies/clips/lake.mp4
node scripts/join-film.mjs --landscape ~/Movies/clips ~/Movies/neuchatel-landscape.mp4
```
