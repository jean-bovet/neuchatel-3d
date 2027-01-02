# Adding to the city

This page says what you can add to Neuchâtel 3D, which files to touch, and what to measure so the city stays fast. Read the first half once. Then read only the section for the kind of change you are making.

[AGENTS.md](../AGENTS.md) holds authority and privacy rules. [The path of a change](#the-path-of-a-change) is the shared workflow for every agent and contributor. [Development notes](development.md) cover tooling. [What is measured](sources.md) records the evidence for each place.

## What you can add

| Kind | Examples | Section |
| --- | --- | --- |
| Landmarks | a new building's details, a richer façade, a phone version | [Landmarks](#landmarks) |
| Roads | a street, a crossing, a roundabout, a bridge deck | [Roads](#roads) |
| Ground | paths, stairs, retaining walls, rail beds, vineyards, fields, park colour | [Ground surfaces](#ground-surfaces) |
| Trees | measured trees, trees of one place, a garden | [Trees and planting](#trees-and-planting) |
| Water | a quay, a jetty, a boat, anything seen in the lake | [Water and shore](#water-and-shore) |
| Views | a new view, a walk stop, a translated word | [Views, walks and words](#views-walks-and-words) |
| Data | a new map extract, image or height grid | [Source data](#source-data) |

Three things stay as they are.

- **Measured positions and heights.** Building volumes and terrain come from the Swiss survey, and road centrelines from OpenStreetMap. Add detail on them, never move them to look better.
- **No bundled photographs.** Reference photographs stay outside the project. Link them in the source note.
- **Original rendering.** Write your own geometry and shaders. See the inspiration credits in the README.

## Where things are

| Folder | Holds |
| --- | --- |
| `src/main.ts` | The startup, the navigation and the frame loop |
| `src/stages.json` | The named views of the places |
| `src/app/` | The page, settings, search, walks, words and performance panel |
| `src/data/` | Loading the map data |
| `src/ground/` | Terrain, hills, trees and what covers the ground |
| `src/roads/` | Roads, paths, crossings, bridges and rail beds |
| `src/buildings/` | The surveyed buildings, their walls and roofs |
| `src/places/` | One file per landmark; the helpers they share are in `shared/` |
| `src/moving/` | Trains, trams, buses, boats and people |
| `src/rendering/` | Light, sky, water, reflection and drawing |
| `scripts/` | Build steps, data preparation and `npm run check` |
| `docs/` | Guides; notes on places in `places/`, logs of experiments and the street checklist in `notes/` |
| `tests/unit/` | Tests that need no browser |
| `tests/browser/` | Tests that open the built city; they need a graphics chip |

## The path of a change

1. **Agree on the job.** Find or open the issue, check overlapping work and define the observable result, exclusions and checks. Leave deferred issues alone. Agents agree a short plan with Jean before substantial work unless already directed step by step. A read-only audit ends with findings.
2. **Establish evidence and a baseline.** Record the exact starting commit on main, device, settings and affected views. Branch from that commit. Reproduce the problem and save the before measurements before editing. For code or data, build and run the normal suite on the baseline. Share a baseline across workers only when revision, inputs and setup match. Use the [source guide below](#choosing-evidence) during research.
3. **Make a focused change.** Use the relevant technical section. Add a regression case when feasible. Record editions, dates, IDs, links, rights, transforms, uncertainty and decisions as you go in [sources.md](sources.md) or the [place notes](places). Label estimates in code. Run focused checks and review failures before local milestone commits. For [parallel work](orchestration.md) assign one owner per shared file and one integrator.
4. **Compare and decide.** Inspect the most vulnerable view and its neighbours. Keep, revise, accept an explicit approximation, reject the trial or defer for better evidence. Return to research when the evidence conflicts. Combine accepted work locally, resolve overlaps and [verify the combined candidate](#combined-verification). Repeat the affected comparisons if the base or inputs change.

   **Showing Jean.** When a change alters what the viewer shows and the `review-board` command is available, post matched before and after views to Jean's private review board from the change's worktree, instead of leaving them in the conversation: `review-board post --title "…" --issue N --note "…" --shot "Desktop, light" BEFORE.png AFTER.png`, one `--shot` per view (`--new LABEL AFTER.png` for a screen with no before). Keep the pictures outside the checkout. Jean answers each view on its own (Good, Refine or Bad, with a note), and the answers come back to your session together once he has done them all. Good approves a picture, never a landing. For each view marked Refine or Bad, make the change and post it again on the same card under the same label with `--item ID`. The views marked Good stay approved. `review-board list` shows the cards still open.
5. **Record and hand off.** Post the [measurements](#what-to-measure) for city changes in the issue. Add each visible improvement to [What's new](#whats-new) in all four languages. Use the handoff below. Follow [permission rules](../AGENTS.md) for each action. Prefer a checked pull request when pushing and landing are authorized. Verify the landed tree, reconcile checkboxes and distinguish local merge, GitHub merge and deployment. Use `Refs #N` while work remains and `Closes #N` on its own line in both commit and PR body when complete.

### Choosing evidence

Start with the object, date and surface. For street details first check the owner's private photo index, where available, with `near X Z RADIUS --sheet OUT.png` outside the checkout. Check date and camera direction. Keep private paths, images, metadata and sheets out of public notes. Use dated public photographs and operator plans for additional evidence. Verify layer-specific reuse terms before importing new sources.

| Question | Evidence and limits |
| --- | --- |
| Buildings and appearance | swissBUILDINGS3D for volumes, official addresses for identity, SWISSIMAGE for layout and inferred finishes. Check entrance and façade details from ground views. |
| Terrain and crossings | swissALTI3D for bare ground, swissALTIRegio for regional context. Use OpenStreetMap for connectivity, swissTLM3D for matched road and rail axes, swissSURFACE3D points or as-built sections for decks. |
| Planting | swissSURFACE3D and mapped trunks for position. FOEN forest mix describes stands. Check individual trees near roads separately. |
| Shore and depth | Mapped shoreline for the mask, terrain and dated images for edges, swissBATHY3D for the bed relative to the model's 429 m lake. |
| Historical changes | Compare dated federal aerials, local archives and municipal plans. Distinguish construction, capture and publication dates. |

Check identity, epoch, units and alignment in LV95 and LN02, preserving regional exceptions. Prefer direct measurements of the right surface within their uncertainty. Distinguish measured, mapped, inferred and illustrative details. If identity or level is uncertain, preserve existing geometry and record what evidence would settle it.

### Checks by change

Apply every relevant row. Workers can run focused checks during development. The integrator owns the full combined review.

| Changed area | Required evidence |
| --- | --- |
| Prepared buildings, ground, roads, water or trees | Run the [city diagnostic](city-diagnostic.md) before and after in separate external directories. Compare added and removed flags by location and ID. Inspect them in the viewer before correcting anything. Runtime planting and grading can differ. |
| Surveyed roofs | Run the [packaged audit and fixtures](roof-audit.md) and compare source samples where available. Confirm openings visually. |
| Planting | Use [stable identities](#trees-and-planting), run `node --test tests/unit/planting.test.mjs` and compare neighbouring crowns, colours and radii. |
| Crossings and covered roads | Follow the [swissTLM3D audit](sources.md#road-and-railway-heights-december-2026) before fitting. Confirm mode, direction, level, structure and both ends. Use `--covered` only on reviewed matches. Check slopes, deck thickness and clearance through both approaches. For streets also follow the [street handoff](street-review.md). |
| Visible city or UI | Compare on the same machine, desktop and touch phone, light and dark. Inspect seams, nearby views, motion, narrow widths, clipping and applicable languages. Label emulation. Real phone speed needs real hardware. |
| Loading, options or packaging | Check requests, warm and cold loads, broken packs, fallback, credits and exports. Run `npm run test:options` for affected options. Inspect clean build outputs and downloads against [the bundling rules](../scripts/attribution.mjs), which can include untracked local files. |
| Only prose outside shipped files | Check accuracy, links, commands, privacy and diff. No build required. Changes to bundled notices, generated inputs or executable instructions that affect builds follow full verification. |

### Combined verification

In a clean isolated worktree with the final local commits, normal build flags and project-local dependencies, run the following on a GPU machine. Use a separate environment per worktree. Do not run other builds there concurrently.

```sh
npm ci
python3 -m venv .venv
.venv/bin/python -m pip install -r scripts/requirements.txt
npx playwright install chromium
npm run verify
```

The last command runs `npm run check` in strict CI mode including the build, then the full normal `npm test`. It rejects a dirty checkout, missing Python setup and revision drift. Keep its temporary Markdown report private. If a check fails or cannot run, record the failure, any retry, skips and who will finish verification. Hand browser work to a GPU owner before landing. Investigate new costs before changing any budget.

For visible city changes serve the frozen baseline separately. Run `npm run compare -- --with BASE_URL` and repeat with `--phone`. Each run prints its own temporary gallery. The default comparison is against production. Review missing views on each side separately and inspect small changes directly. The comparison hides controls, so check the UI separately.

**Handoff.** Record the issue, decision, baseline and worker commits, combined commit and tree, sources and assumptions, replay settings, measurements, checks and limitations, next owner and remaining work. Share only a sanitized summary. After landing compare `git rev-parse HEAD^{tree}` with the recorded tree. Investigate differences and verify changed content again before claiming a match.

**Seeing the phone version.** Narrowing a desktop window does not switch to the phone renderer. The viewer decides at load, from a touch pointer and a screen whose short side is at most 600 px. Use the browser's device emulation with touch, then reload, or use a real phone.

## How contributions are checked

Every pull request runs `npm run check` on GitHub. It needs neither a browser nor a graphics chip. Local merges and direct pushes do not trigger this workflow. A passing PR check covers only part of combined verification.

- It runs the linter, the type check and build, the unit tests, the size budgets, the licence check, the road coverage report, the Serrières valley check and three data checks.
- The data checks need Python 3.12 or newer. Without it they are listed as NOT RUN, and GitHub runs them for you. To install it: `python3 -m venv .venv`, then `.venv/bin/python -m pip install -r scripts/requirements.txt`.
- It builds the site, so it replaces your `dist/` folder.
- It does not open the city. A green check does not replace `npm test` and a look at the result. Say in the pull request what you ran.

The linter only reports likely mistakes, not style. Warnings do not fail the check, but do not add new ones. The layout of the code is checked too: run `npm run format` before you commit, and every file gets the same style.

## Rules that keep it fast

- **Reuse the shared finishes.** A place draws with six shared finishes (solid, pane, glass, lamp, leaves, asphalt). Each becomes one merged mesh, and materials are shared across the whole city. A new material or texture adds a draw call, and often a shader, for everyone.
- **Colour by vertex.** Use a colour value, not a new image. Reuse the shared colours in `src/places/shared/kit.ts` where they fit.
- **Repeat shapes.** The build stores each distinct shape once. Many boxes of one shape cost little. Many slightly different shapes cost a lot.
- **Keep small parts near-only.** Glazing bars, shutter slats, railings and fittings belong inside `k.fine(...)`. On desktop they are drawn only when the camera is close, except at the highest quality, which shows everything.
- **Keep code small.** Put eligible draw-only landmarks in the [nearby detail file](#landmarks). Road rules and the other landmarks still ship in the main script. Prefer a table of numbers and one loop to many hand-written lines.
- **Draw each thing once.** Count shared buffers once. Instance repeated objects, as the kerbs and the trees do.
- **Think of the phone.** A phone downloads less, builds landmark detail only near the camera, and uses half-size road masks. Check that your change still reads there.
- **Remember the lake.** Anything visible in the reflection is drawn twice.

## What to measure

Post this table in the issue, with the numbers from before and after your change. `npm test` prints the frame counts exactly, and the site, compressed script and startup sizes rounded. For exact file sizes, read the files in `dist/`. Add the rows named in your section.

| Measure | Printed by | Before | After |
| --- | --- | --- | --- |
| Main script, bytes and compressed | `dist/assets/`, `check-budgets` | | |
| Each data or pack file you changed, bytes | `dist/` | | |
| Site total, bytes | `check-budgets` | | |
| Startup files and bytes, desktop and phone | `check-performance` | | |
| Settled frame at lake and panorama, desktop and phone: draw calls, triangles, geometry bytes, textures, texture pixels | `check-performance` | | |
| Rows for your kind of change | see your section | | |
| Movement test on a real device, when the change draws more | Settings → Performance → Run test | | |

### Which numbers to trust

- **Counts first.** Draw calls, triangles and bytes barely change between runs of one build. Timings differ by several milliseconds from run to run.
- **Timings need pairs.** To claim a speed gain or loss, alternate before and after in the same session, at least five pairs, and show the range as well as the middle value.
- **A scripted browser cannot see the graphics chip.** The time between frames in a hidden browser hides what drawing costs. A share of "slow frames" from such a run is not what a person sees.
- **Use the movement test for drawing cost.** It keeps the graphics chip busy and measures frames back to back at three places, then drags the view and counts late frames. Run it in a visible window on the device you care about.
- **A fast computer hides the cost.** On a strong desktop, landmark detail can cost well under a millisecond per frame. On a light laptop or a phone the same detail is a real share of the frame. Never write "no impact" from a fast machine alone.
- **Totals are upper bounds.** Scene-wide triangle counts include what is off screen.
- **Buffer bytes are a floor.** Real memory is higher than the sum of the buffers.
- **The emulated phone is your computer.** It has the phone's screen size and code path, with your computer's chip. Only a real phone shows phone speed.

### What the checks do not catch

Know these gaps. Passing `npm test` does not prove a change is cheap.

- **A buried or missing surface fails nothing.** Ground that moves can cover paving, steps or plants nearby. `npm run compare` shows it in the named views, with `--phone` as a phone. It never fails by itself, and it sees only those views.
- **No close-up is measured.** The frame limits cover two wide views, lake and panorama. A heavy landmark can pass them. Report the numbers of its own view yourself.
- **Always-drawn landmark detail is limited only in total.** `npm run check` fails when the landmarks together, or the heaviest one, draw more triangles at every distance than the recorded limit, and names the landmarks that grew the most. A small landmark can still grow unnoticed inside that room, and paving and landmarks marked `live` are not counted.
- **A missing translation usually fails nothing.** The viewer shows the English text. The tests check only a handful of fixed strings.
- **A new view name is not checked for length**, unless a test opens it.
- **Some checks are not part of `npm test`**: `npm run test:options` builds each optional version (harbour pack, phone skies, phone detail) and runs its tests, in about four minutes. Run it when you touch those parts. `npm run check` runs `road-coverage`, `check-serrieres` and three of the `validate-*` scripts. The other Python `validate-*` scripts need raw survey files.

## When a limit must move

A check fails above its limit or when a built file has no limit yet. On feature branches run `FEATURE_BRANCH=1 npm run check` and `FEATURE_BRANCH=1 npm test`. Return every “to record at integration” line with the reason for growth. Never commit `perf-budgets.json` on a feature branch.

Only the raw startup script, raw and compressed startup CSS and built What's new JSON may wait, up to one normal rounded headroom step (at most 2% rounded up). These files grow with ordinary additions. Larger jumps, new files, the compressed startup script ceiling (an approved cap in `perf-budgets.json`), startup transfer, frame counts and all other limits still fail. CI and plain commands are strict.

First try to make the change smaller. For justified growth the integration owner runs `node scripts/check-budgets.mjs --update` once on the combined normal build, without experiment switches or `FEATURE_BRANCH`. For justified browser changes see [Development notes](development.md) and `node tests/browser/check-performance.mjs --update`. Review the whole diff, including tightening, before committing and rerun strict checks. Never edit numbers by hand.

Say why in the commit, in one line that names what grew and what stayed the same, for example "Allow measured paving and bridge download sizes within unchanged frame limits". When your change makes something smaller, tighten the limit the same way in the same commit.

## Landmarks

A landmark is one file that draws detail on top of a surveyed building. The viewer and the build register it automatically by name. A separate list controls which generators the build can leave out of startup.

Which buildings are done, partly done or waiting for photographs is recorded in one list, shown as a map. [Buildings](buildings.md) explains how to choose the next one and how to record it.

**Add a landmark**

1. Create `src/places/<id>-place.ts`. The file name gives the id. [`ofs-place.ts`](../src/places/ofs-place.ts) is a short and complete example.

   ```ts
   import type {Place} from './shared/kit';

   export const place: Place = {
    draw(k) {
     k.box([0, 60, 0], [4, 3, 4], 0xc9ab79);
    }
   };
   ```

2. Give it a view: one row in `src/stages.json` with the same `id`, and `name`, `eye`, `target`, `fov` and `hour`. The row creates the `#id` link and the menu entry. Add `"area"` to the row so it appears on that area's page: `castle`, `old`, `water`, `town` or `wide`, as listed in `src/app/destinations.ts`. A landmark without a view of its own needs no row. Give it a `target:[x,y,z]` in its file instead, which tells phones where it stands.
3. Build. The build stops with a message when `place` is missing, when there is neither a view nor a `target`, or when there are both.
4. Record the reference link and what is interpreted in `docs/sources.md`.

**Nearby detail.** For a new place with only `draw` and a view of its own, add its id in alphabetical order to [near.json](../src/places/near.json) unless it is close to the opening phone view. Close means a view target within 200 m of the line from the opening phone camera to the point it looks at (`phoneOpening` in `src/app/views.ts`), so that neither opening the viewer nor a pinch straight in waits for the nearby file. A unit test measures both groups. Keep its drawing helpers in the same file or in modules used only by nearby places. Importing the drawing code elsewhere at startup defeats the saving. The build checks that listed places have no other options. The view, translated labels and id still cost a few bytes in the main script.

For a static `facade: true` with a view, `draw`, `far` and optionally `limestone`, leave it out of `near.json`. The build keeps fronts within 185 m of the opening phone camera, such as Pury quay, in the startup script so opening the viewer does not trigger a nearby download. It moves the other fronts' generators into the nearby script automatically. Phones get their distant batches in both ground files and keep them visible until the detailed version is ready. Draw only ordinary kit batches in `far`.

Build shapes inside `draw`. Creating geometry at module scope can change the order in which Three uses random numbers for object ids and shading noise. Deferring Palafitte and Nid-du-Crô changed pixels even away from those places.

The desktop archive already contains these shapes. The phone ground pack supplies paving, trees and furniture. A phone requests one shared script on first approach within 185 m of a target, including the destination of a flight. A guided flight uses its existing look-ahead list. The nearest six still build one at a time. If the archive or both phone ground files fail, the viewer requests the script once to rebuild locally. If that request fails or stalls for four seconds, the surveyed city remains. Check `npm test -- check-near-places check-performance check-packed` and compare the packed desktop, archive recovery and phone views before and after.

`place` takes these options. Leave out what you do not need.

| Option | Use it for |
| --- | --- |
| `signs: (k, night) => …` | Clocks, flags and lettering. Returns one three.js object, or a group. `night` is the dusk value for a material of your own. |
| `sheet: k => …` | A painted ground sheet of your own, such as the markings of a roundabout. Returns one three.js object. Every device draws it at startup. |
| `far(k) {…}` | A simple version that phones show from afar. |
| `grade(g) {…}` | Levelling the ground before anything stands on it. |
| `limestone: true` | The limestone finish on the solid parts. |
| `facade: true` | For static fronts on surveyed shells. Use the kit's solid, pane and glass finishes so desktop fronts and phone far versions share draws. Keep near trim in `k.fine`. Phone arrivals retain separate lifetimes. |
| `live: true` | A landmark whose `draw` attaches its own objects. It is built at startup on every device, so avoid it. It cannot have a `far` version. |

Two things still live in shared files: a new translated word in `src/app/locale.ts`, and recolouring or simplifying the surveyed shell under your detail in `src/buildings/buildings.ts`.

**The older landmarks** were moved to this form without redrawing them, which left two shapes of file:

- A file that draws one landmark was renamed after its id and exports `place` beside its function: [`numa-place.ts`](../src/places/numa-place.ts), or [`halles-place.ts`](../src/places/halles-place.ts) with signs, a far version and limestone.
- A file that draws several landmarks kept its name (`schools.ts`, `historic.ts`, `gare.ts`, `terreaux.ts` and others). Each of its landmarks has a short `<id>-place.ts` that imports its function and sets its options: [`denis-place.ts`](../src/places/denis-place.ts). Draw a new landmark in its own file instead.

`distantFacades.ts` holds four hand-drawn far versions, each named as the `far` option of its landmark.

The files are read sorted by name. That order decides the position of each landmark in `architecture.pack`, so adding or renaming a file changes the bytes of the pack but not the shapes of the other landmarks. It is also the order in which the `grade` options run.

**Helpers to reuse**, in `src/places/shared/`

- `front(k, a, b, L => …)` in `craft.ts` sets a frame along one wall. Local x runs along the wall, +z faces the viewer, units are metres. The order of the two corners sets which side is outside.
- `sash` and the other window helpers in `craft.ts`.
- `strip` and `walk` in `ground.ts` for paving. `k.trees.push([x, z, size])` for trees. `k.lamp` for lamps.
- `k.height(x, z)` for the ground height.
- `k.fine(local => …)` for near-only parts.
- `k.summer(local => …)` for café tables, parasols and flowers that are put away in winter. For near-only parts of them, use `k.fine(near => near.summer(…))`.

**Traps**

- A prepared landmark may only contain kit geometry. A custom object fails the build. Attach clocks, flags, signs and textures with the `signs` option.
- Use `k.random()`, never `Math.random`. The prepared shapes must equal what a device builds live when the download is late, and the build cannot detect a difference between two runs.
- Do not create a canvas or touch the page at the top of a file. Do it inside a function.
- If the landmark regrades the ground, use the `grade` option. The build and the viewer both call it.
- Two landmarks that level the same ground cells give a result that depends on the order. Let one of them level both, as `esplanade-place.ts` does for Quai Osterwald.
- On a phone, detail is built for at most six places within about 185 m of the camera, nearest first, one place per frame. A heavy landmark makes the arrival stall.
- On a phone, near-only parts are built together with the rest. `k.fine` saves nothing there, so keep the total small.
- Ordinary development views build landmarks live. With `?performance=1` they use the prepared shapes, which are refreshed only when the development server restarts.

**What to measure**

- Main script and `architecture.pack` sizes.
- Draw calls and triangles of the landmark's own view, on desktop and as a phone. Open the view with `?performance=1` and copy the report.
- How many triangles are near-only and how many are always drawn: after a build, `node scripts/check-budgets.mjs --landmarks` lists both for every landmark, heaviest first. Always-drawn detail is the part that costs at every distance, and `npm run check` limits its city-wide total and the heaviest landmark.
- As a phone, the arrival: fly to the view from elsewhere and check that the detail appears without a visible stall.
- For a large landmark, the movement test before and after on a light laptop or a real phone.

## Roads

For a tunnel or covered passage, add `src/roads/<name>Pass.ts` and export `const passage: Passage` as in `puryPass.ts`.
The viewer collects these files automatically. Include only the parts you need. Each tuple starts with a unique
order number for that part, so a floor can have different priority from its drawing or path skip. Check both
mouths and the inside from street level. The camera uses the first floor that answers.

Roads are drawn in three ways. Know which one covers your street before changing it.

1. **Graded sheets with a mask.** A neighbourhood's ground is graded from the centreline heights, and one mask stores asphalt, gutter and paint. This is the most detailed way. The code is `src/places/bellevaux.ts`, and [Bellevaux roads](places/bellevaux.md) records the first one.
2. **The city-wide network.** Every other mapped street is a ribbon with kerbs, drawn by `src/roads/network.ts` with no mask.
3. **Older painted sheets** in the centre: `streets.ts` with `lanes.json`, and `giratoires-place.ts` for roundabouts.

**Files to touch**

- A street in a graded sheet: one `district(...)` line in `bellevaux.ts`, with the name, the OpenStreetMap way ids and the bounds.
- A street in a western inset: nothing, `westRoads.ts` picks its ways. Exceptions go in `customWest` and `protectedWest`.
- For a single street, add its OpenStreetMap way ID to one table in `src/roads/`. Use `oldTownWays.ts`, `waterfrontWays.ts`, `stairsWays.ts`, `stationWays.ts` or `centreWays.ts` for the rest of the centre. Outside it use `eastWays.ts`, `westWays.ts` or `northWays.ts`. Keep all corrections for a way together. [street.ts](../src/roads/street.ts) documents the short keys and combines the tables. The network supplies the usual width and footway for unlisted ways.
- A lane between houses: nothing. After a change to the buildings or to the mapped roads, run `python scripts/lane-widths.py`, which gives each such way its `width` in `geography.json` ([source notes](sources.md)). The network then draws it that wide, with no pavements. A way that is a lane for part of its length gets runs instead, `[[start, end, width]]` in metres along it, and keeps the standard street outside them; list its id in `RAISED` in that script.
- A street that tilts or misses its surveyed level on the 20 m grid: add a `grade` to its ways in `geography.json` ([source notes](sources.md)), and to joining streets until they meet the old ground. No code is needed. Keep grades at least 10 m away from the centre grid, decks and railway cuttings.
- A path at the foot of a wall, under 4 m from the pavement above: grade both, and give the upper one a `shelf` under 1 m ([source notes](sources.md)). Each 20 m square in its reach then holds 3,249 ground points instead of 64, so use it only along the wall.
- A footway on top of a wall or on a deck beside it, where the ground must drop at once: give it a `rim`, one height for each mapped point ([source notes](sources.md)). It is held there, with a face down to the bank on both sides. Keep the ground below it.
- A new graded sheet: also add its name and mask size to `sizes` in `tests/browser/check-performance.mjs`.
- A new inset tile: `python scripts/district.py NAME x z w h` (x and z must be 10 more than a multiple of 20, w and h multiples of 20; the western road selection expects 380 × 280 m), the name in `districtNames` in `src/data/geography.ts`, an aerial image `public/data/NAME.webp`, and an entry in `origins` in `westRoads.ts`.
- Crossings: `scripts/crossings.py` prints `src/roads/crossingData.ts` from a map extract kept outside the project. Its `surveyed` table holds the rows measured on the orthophoto, where the centreline gave the wrong angle or place. A footway mapped as a crossing is not proof of paint: check the bars on the orthophoto before drawing any.
- Bridges: the network and the automatic western selection skip bridge and tunnel ways, but a `district(...)` line draws every id you list, so leave them out. Decks are in `westBridges.ts`, `vauseyon-place.ts` and `serrieresWater.ts`. Add a new deck to `decks` in `scripts/road-coverage.mjs`.

**Helpers to reuse**

- `roadOffsets` and `streetMesh` in `src/ground/terrain.ts`. Pack normals and colours as that file does.
- The `Pavements` class in `pavements.ts`: one kerb profile, instanced along the edges, in one draw call.
- `roadCanvas` in `src/app/phone.ts`, which halves a mask on phones.
- `crossingRamp`, `crossingUniform` and `crossingPaint` in `crossings.ts`.
- `mappedSheet` and `sheetMaterial` in `streets.ts`; `strip`, `walk` and `sidewalk` in `ground.ts`.

**Rules for a graded sheet**

- Grade the ground from the original centreline heights, then reuse the terrain's vertices and triangle diagonals.
- Merge the road footprints before smoothing the junctions.
- Use one cropped, single-channel mask per neighbourhood. The values are 0 outside, 96 gutter, 128 asphalt and higher for paint. The shared shader rebuilds the colours.
- Draw precise markings such as yellow crossings in world metres, and limit the work to their local area.
- Raise pavements about 12 cm and lower them at crossings and driveways.
- Preserve bridges, custom surfaces and connections beyond the tile.

**Traps**

- The order in `src/main.ts` decides which system owns a way: grading first, then the sheets, then the network, then bridges. Changing the order moves streets from one system to another.
- Many seam fixes are tied to a way id or an exact coordinate. Regenerating `geography.json` with changed ids silently drops them. Compare the seams after any data refresh.
- At a tile edge, heights blend into the city grid over the last 20 m. Check every street that leaves the tile.
- A crossing changes the kerb as well as the paint, because the kerb drops there.
- A crossing outside the street grid stops the viewer with an error. A crossing more than 1.5 m from a road node stops `crossings.py`.
- Surfaces sit at fixed small heights above the ground so they do not flicker. Keep their order when adding a layer.
- The network is drawn in 250 m strips from west to east, so each view leaves out the strips beside it. `stripOrder` in `terrainRange.ts` sorts the finished triangles and keeps overlapping ribbons in the order they were built. Give each new ribbon its own vertices, as the others do.
- Phone masks are half size, with wider paint strokes. Look at the paint as a phone.
- `check-performance` checks each named sheet's mask format, size and mipmaps, that it shares the terrain's positions, and that its pavements are instanced.

**What to measure**

- Main script size, and the map source size, which grows with every source change.
- Textures and texture pixels of the settled frame. A new mask adds both. Include the mipmaps when you estimate memory.
- Geometry bytes. A kerb segment should cost its instance data only.
- `node scripts/road-coverage.mjs` after any road change. It fails on a mapped motor road that nothing accounts for, and on a gap of more than 5 cm where a sheet meets the network.
- Pass an output CSV path outside the project to screen terrain profiles. Samples are at most 2 m apart, with a 4 m cross-section. Sort named streets by `review_m` for lengths with more than 22% longitudinal grade or 15% crossfall. These are review thresholds, not failures. Inspect the rendered road at `peak_x`, `peak_z` before changing it. A bridge or an independently graded road can be level above a steep bank.
- Append space-separated OSM way IDs after the CSV path to check asphalt against the ground. Each `Surface` row reports the ID, buried samples, samples with a road hit, misses, maximum depth in metres and its rounded coordinates. Rays sample a 4 m strip every 0.5 m. Use this for ribbons at least 4 m wide. Separate decks, tunnels, narrower lanes, overlapping roads and custom surfaces need visual checks.
- For roads with surveyed rim heights, `Junction` flags shared vertices whose profile heights differ by more than 15 cm before the surface lift. Check the joining road and adjust the approach where supported by the survey.
- A `Raised` line identifies a road centre more than 1 m above the terrain. Inspect the edges from below and check that a retaining face supports any exposed lane.
- `node tests/browser/check-crossings.mjs` after a build, when crossings change.
- Matched before and after views on desktop and phone, with a look at seams and crossings.

## Ground surfaces

**Files to touch**

- Paths: any mapped footway, path or cycleway that nothing else owns is drawn automatically. To change how one looks, add its id in `src/roads/paths.ts`.
- Stairs: `citySteps.ts` fits them to the slope from the mapped axes. A stair on top of a wall takes a `rim` like a footway, and measured `flights` ([source notes](sources.md)). With a `rim`, every point counts as a segment end and the flights run in the mapped direction.
- Retaining walls: the table in `retaining.ts` comes from `python scripts/retaining.py`, fed a map extract kept outside the project.
- The Chaumont funicular: its route, viaducts and hill come from `scripts/funicular-line.py`, fed survey files kept outside the project ([its note](places/funicular.md)).
- The Écluse–Plan funicular: its route and the banks of its cuttings come from `scripts/ecluse-plan-line.py`, in the same way ([its note](places/ecluse-plan.md)). The cuttings replace squares of the 4 m ground (`ecluseCut` in `src/moving/ecluseRoute.ts`).
- Rail beds: `src/roads/rail.ts`, from the railways in `geography.json`.
- Vineyards and fields: vineyard outlines come from `vegetation.json`. `vines.ts` draws three detailed parcels. `fieldRows.ts` draws rows on selected outlines and on blocks traced by hand; add a row direction or a traced block there.
- Park, wood and field colour: one coarse mask in `src/ground/greenMask.ts`, coloured by `src/ground/green.ts`.
- Squares: `public/data/historic-surfaces.json`, written by `scripts/historic-surfaces.py`.
- The castle hill: `src/ground/hillGround.ts` with its own paving mask, written by `scripts/prepare-hill.py`.

**Helpers to reuse**

- Two existing batches, so that nothing adds a draw call: paths and rail beds go into the street mesh the roads use, stairs and walls into `Pavements` (`Pavements.add`, `breakPath`).
- `roadOffsets` and `ground.height`.
- `groundCover` in `green.ts`, and `walk` and `strip` in `ground.ts`.

**Traps**

- Some parcels are recognised by the exact coordinates of their first corner. A data refresh that moves that corner silently loses the detail.
- Paths inside an inset tile are skipped unless marked `inset`.
- Stairs inside an inset tile are skipped unless they carry a `grade`, which levels the tile under them.
- Stairs keep a plain landing where there is not enough clear ground.
- The green mask must not clear land above tunnels.
- Rail beds treat a few ways as covered and keep the station bed clear. `tests/unit/rail.test.mjs` guards the joins, the street cuts and the gaps.

**What to measure**

- Main script and map source sizes.
- Geometry bytes and triangles of the settled frame. Draw calls should not change.
- `tests/unit/rail.test.mjs` runs inside `npm test`. No check covers paths, stairs, walls or field rows, so compare matched before and after views of each area you touched.
- After regenerating a data file, the matching `scripts/validate-*.py`.

## Trees and planting

Trees come from three places.

1. **Measured city trees** in `public/data/vegetation.json`, from swisstopo LiDAR. `scripts/city-trees.py` writes them from tiles kept outside the project. They are drawn by `src/ground/vegetation.ts` as instanced crowns and trunks.
2. **Trees of one place.** A landmark adds `k.trees.push([x, z, radius])`. They are drawn with the district's trees.
3. **Hill and district trees** in `public/data/district.json`, from the hand-traced list in `scripts/prepare-district.py`.

Gardens are ordinary places. `jardin-place.ts` reads the mapped lawn, rows, beds and paths in `jardinData.ts`. `southGarden.ts` is drawn by hand.

**Files to touch**

- To correct measured trees in the centre: the `omit` list in `scripts/pury-trees.py`, then run `city-trees.py` again.
- To add hand-placed trees: the place file. If the place is built while the viewer runs, also add them to the `custom` lists in `city-trees.py` and `pury-trees.py`, or measured trees appear on top of them.
- To keep measured trees out of an area with its own planting: the rectangles in `managedPlanting` in `src/ground/vegetation.ts`.

**Helpers to reuse**

- `createCanopyGeometry`, `createLeafTexture` and `leafLight` in `src/ground/foliageGeometry.ts`.
- `k.trees`, rather than new tree geometry in a place.
- `src/ground/season.ts` shares calendar uniforms with terrain, streets and roofs; the season selector sets a representative date. Deciduous crowns disappear in winter, conifers retain their needle sprays; procedural grass flowers, leaf litter and camera-local snowfall need no downloaded textures. Tree species and snow coverage are illustrative, not survey data. Spring shrubs and flower stems are instanced within mapped parks; meadow flowers are shaded across the grass. A geographically batched GPU leaf emitter is registered for every deciduous tree, with per-tree shedding density and speed; the far tier draws at least three leaves per tree and nearby tiers draw more. Evergreens do not emit. Broadleaf spray outlines and the south vestibule arch triangles in `milestone33Porch.ts` come from the supplied Neuchatel Milestone 33 Blender model; the glaze and castle plaster palette is adapted from its materials; the Collégiale retains its golden Hauterive stone. Terrace coping, worn risers and gravel transition finishes reinterpret M15–M18 on the surveyed walls and step flights. The earlier Collegiale scene supplies the folded five-vertex broadleaf shape and its material variation. Close views also instance actual five-vertex folded leaf meshes adapted from the earlier Blender file; further trees keep alpha-spray LODs. Autumn drifts use instanced leaves beneath selected deciduous crowns, with golden-green turf across vegetation masks. The measured city structure is retained. Curved tapering winter boughs and near-camera twig meshes, cupped plant petals with separate pollen centres and foliage, and small illustrative spring fruit trees reuse indexed geometry. Apple/citrus species and exact placement are illustrative rather than identified by survey; ripe oranges in spring are a requested visual interpretation, not typical local outdoor phenology. Autumn yellowing is applied across vegetation hues, not to neutral stone or roads. The Collégiale limestone retains softer joints and scattered rose/red iron-oxide discoloration based on the supplied description; the individual fire-mark locations are interpreted, not surveyed. The exact M7/M9/M18/M20 terrace, upper MERGE lawn, stair, bed, curbing and fountain mesh vertices and indices are extracted from the supplied milestone (without textures, reference images or raw Blender metadata) and registered to the measured M23 facade corner; a footprint mask removes underlying hill relief. Perimeter planting is newly fitted to the surfaces, with smaller herbs within their original soil beds. M28/M29 octagonal spires, parapet details, turret domes and flashing are imported as millimetre-quantized indexed geometry; their height and alignment are matched to the surveyed tower centres, and overlapping cap triangles removed. Main roof courses remain on measured shells using consistent church axes. These are local interpretations, not new survey. The M23 corbel profile is scaled to the measured gallery, and the credited photo of the escutcheons is projected onto the stone shader rather than an overlaid plane.

**Traps**

- `city-trees.py` needs `laspy[lazrs]`, `scipy` and `Pillow`, which `scripts/requirements.txt` does not list. It also needs `node scripts/prepare-details.mjs` to have run first.
- `city-trees.py` reads the existing `vegetation.json` and prints the new one. Write the output to a file outside the project, check it, then replace the original. Redirecting straight onto `vegetation.json` empties the file it is reading.
- After `city-trees.py`, or a change to `roads`, run `python3 scripts/clear-trunks.py`. It moves trunks off the drawn roads, tracks and paths outside the centre.
- Outside the centre, trees stand on `ground.height`, the drawn triangles. `sampleHeight` can differ by metres on steep slopes and beside levelled streets.
- The LiDAR tiles are pinned by checksum. Another vintage needs the list updated and the result reviewed.
- Measured trees use position alone. District and place trees use the full planting record. For coincident trees with the same radius and form, give each a permanent variant number: `[x, z, radius, form, variant]` (0 for ordinary form, 1 for broad). Identical records describe the same crown. Never use list position as a variant.
- For variable radii use `k.tree(x, z, minimum, variation, form)` (form is optional). Keep spacing independent of the trees you omit. Using `k.random()` for sizes or spacing makes later trees depend on earlier edits.
- `check-packed` requires more than 57,000 trees in the vegetation layer, counting measured, mapped and filler trees together, and checks that crown detail returns at rest.
- Phones draw fewer leaf sprays on far crowns and use larger patches. Check the look as a phone.

**What to measure**

- `vegetation.json` and its pack, the map source and the site total. The pack is downloaded at startup on both devices.
- Triangles, draw calls and geometry bytes of the settled frame, on both devices.
- The tree count before and after.

## Water and shore

The lake is one mirror surface just above 429 m, which is height zero in the scene. The reflection is a second drawing of the city into a texture.

**Files to touch**

- The surface and its shader: `src/rendering/water.ts`.
- Shore places are ordinary landmarks: `palafitte-place.ts`, `nidDuCro.ts`, `lakeside.ts`, `littoral.ts`, `galets-place.ts`, `portQuay.ts`, `breakwater.ts`, `landing.ts`, `serrieresWater.ts`. Follow the [Landmarks](#landmarks) list for them.
- The harbour: `harbour-place.ts`. Rocks: `portRocks.ts`, one instanced rock. The moored steamer: `portSteamer.ts`. The sailing steamer: `src/moving/steamer.ts`, shown only with Live activity on. Sailing boats: `src/moving/sailing.ts`.
- Shallows and foam: `public/data/shore-distance.json` and `.bin`, written by `scripts/build-shore-distance.py` and checked by `scripts/validate-shore-distance.py`. Rebuild both when the shoreline changes.
- What the moving reflection leaves out: the list of names in `src/main.ts` near `reflectionExtras`.

**Helpers to reuse**

- `lakeShape` in `breakwater.ts`, the outline of the lake as drawn.
- The kit and its finishes, as for any landmark.

**Traps**

- Everything in the reflection is drawn twice. A new place is in the reflection automatically. While the view moves, roads and a few named detail groups are left out, and on desktop so are places far from the camera. The highest quality mirrors everything on every frame. Add a new always-drawn detail group to that list when it does not need to be mirrored in motion.
- The reflection is redrawn less often while moving and when frames are late. Check a new shore object in motion and at rest.
- The reflection texture is 512, 1024 or 1536 pixels depending on quality, and larger for an exported image. Phones start on the smallest.
- Terrain points under the water are held at least 0.7 m below the surface. Keep quays, rocks and bridge piers consistent with that.
- A shore-distance file of the wrong size prints a console warning in the viewer and leaves the shallows flat. It also stops `check-packed`.

**What to measure**

- All counts of the settled frame at lake and panorama, on both devices. Remember that mirrored geometry counts twice.
- Main script, `architecture.pack` and the shore-distance pack.
- `node scripts/check-serrieres.mjs` when you touch the Serrières stream or its bridges. It checks the bed margin and the bridge clearance.
- The movement test, when you add much to the waterfront. The harbour is one of its three places.

## Views, walks and words

**Files to touch**

- A view: one row in `src/stages.json`. Choose `eye`, `target` and `fov` by hand: frame the view in the viewer, use the share link to read the numbers, then round them. `hour` sets the light. Nothing checks a row, so open `#id` and look. A view may sit under a roof or inside a building: views, walks and the tour go where they are told. Only moves made by hand stop at walls and rest on roofs, from the roof map in `src/ground/roofMap.ts`. That map holds the surveyed buildings that have walls, not the places built by hand, and `check-buildings` tests it.
- Places: search finds every view. `"area"` in the view's row of `src/stages.json`, with one of the keys listed in `src/app/destinations.ts` (`castle`, `old`, `water`, `town`, `wide`), is shown under its name and can be searched too. A wrong key fails `npm run check`. Places opens on fourteen pictures, chosen by Jean: `landmarks` in the same file, each with `public/places/<id>.webp`, 480 by 360 pixels. The first two, the waterfront and the old town, are wide tiles: 960 by 360 pixels. To change one, replace the entry and its picture. Each of the fourteen also has a picture twice that size for its place page and link preview, `public/places/large/<id>.webp`, rendered after `npm run build` with `node scripts/record-flight.mjs --still public/places/large/<id>.webp --size 960x720 --place <id> --date 2026-06-21 --quality 0.78` (`1920x720` for the two wide ones; add `--hour 15.5` for `lake`, `roofs` and `port`, which have no hour of their own). It carries the data credits, because a link preview is shown away from the page.
- A walk stop: an entry in `src/app/stories.ts` whose key equals a view id, with a name, a source link and text in English, French, German and Italian. The title shown is the part of the view name before ` · `, and the source link must use https. Add the stop to the route there and to the same list in `tests/browser/check-walks.mjs`.
- A word: `src/app/locale.ts` maps an English key to French, German and Italian. View names are split on ` · ` and each part is translated if it has a key. Official place names stay as they are, on purpose.
- Other text: `src/app/findLocale.ts` for search, `index.html` for startup, `public/credits.html` for credits.

**Traps**

- A missing translation shows English and usually fails no test. Check all four languages yourself.
- A label that is too long fails only where a test opens it, at 320 px. Check a new view name in Places at that width in the longest language, usually German.
- The walk and Les Parcs tests fly to the eye in `stages.json` and check what is visible there. After moving such an eye, run them and look at the framing again.
- A share link is ignored when the view is closer than 8 m or farther than 25 km from its target, or when the field of view is outside 5 to 150 degrees.

**What to measure**

- Compressed main script size.
- `check-languages`, `check-find`, `check-parcs` and `check-walks`, all part of `npm test`.
- Bytes and pixels of a new thumbnail.
- The view at 320 px in four languages, light and dark.

## What's new

`public/whats-new.json` is the list behind the What's new page, which opens from the viewer beside Data credits. It is written by hand, newest first. In both this list and `src/stages.json`, prepend one complete object per line with its trailing comma. Keep the last row in place so concurrent additions merge cleanly. Check dates after merging because Git keeps both sets of rows in merge order.

- One entry per place or visible improvement: the date it landed on `main` and a name in English, French, German and Italian. Several entries may share a date.
- A name only, 30 characters at most, so it stays on one line on a phone: "Chaumont funicular", not a sentence. The view does the explaining.
- List what a visitor can see: places, roads, trees, trains, boats, new views. Leave out performance, memory and internal work.
- `view` is the id of the view that shows it best. The whole line opens it, so every entry needs one.
- `"highlight":true`, last on the line, marks a new feature or a view worth announcing. A visitor who comes back is shown the highlights added since their last visit, four at most, and a count of the other improvements. The browser stores the length of the list as the version seen (`city-welcome`). Only a new highlight opens the note, so flag few entries: not a single house front.
- Official place names stay as they are. German uses Swiss spelling, as in the viewer.
- `tests/unit/whats-new.test.mjs`, part of `npm test`, checks the order, the four languages and the view ids. `check-languages` opens the page at 320 px.
- Report growth under [the integration rule](#when-a-limit-must-move). A fixed limit also catches unexpected growth in the list.

## Source data

Coordinates are processed in LV95 and heights in LN02. A scene position is x = E − 2,561,200, z = 1,204,500 − N and y = height − 429, in metres. Regional heights outside Switzerland and Liechtenstein keep their own reference and are not used for city foundations; `public/data/REGIONAL_CREDITS.txt` states this.

**Files to touch**

- The script that writes the file, in `scripts/` or `scripts/download/`, with a matching `scripts/validate-*.py`. Run Python from `.venv`, with the packages in `scripts/requirements.txt`.
- The prepared data file in `public/data/`. Keep raw inputs outside the project. For scripts that formerly used `data/raw/`, set `NEUCHATEL_CACHE` to an external directory with the same layout. See [source setup](sources.md). Existing files are never moved automatically.
- `src/data/packed.json`, when the file should be compressed for download. Load it through `cityJson` or `cityData` in `src/data/cityData.ts`, which fall back to the plain file. A direct `fetch` bypasses both.
- The limits: every built file needs one. An image needs bytes and pixels. An image in `public/data/` also gets a smaller phone copy at build time, which needs the same two. A file loaded at startup must also be in the startup list. Record them with `--update`.
- The credits, in every place they appear: `LICENSES.md`, `public/credits.html` in four languages, the viewer's credit line in `src/app/page.ts`, the exported image credit in `src/app/savePhoto.ts`, and the attribution text in `scripts/attribution.mjs`.

**What is published automatically**

`scripts/attribution.mjs` builds the downloadable map source from local files, not from Git.

- `.json` files directly in `public/data/` are included. A stray private file there is published.
- `.bin` and `.png` files are included only when named in that script. Add a new one there if it is part of the map source.
- `.jpg` and `.webp` files are not included.
- `.ts` files in `src/` and `src/places/` are included, except three named in that script. So are `.py` files in `scripts/` and `scripts/download/`, and three named `.mjs` scripts.

Build releases from a clean checkout, and inspect `dist/` and its downloads.

**Traps**

- The build checks that every packed file unpacks to exactly the original. An unexpected file in the generated folder stops it.
- After a change to the buildings or to the ground outside the centre, run `node scripts/ground-walls.mjs` until it reports 0 buildings. It brings hanging walls down to the ground and sets the posts of open roofs.
- `geography.json`, `terrain-core.json` and `vegetation.json` keep one road, up to 51 centre heights or a few trees per line, so edits to different places merge in Git. Two edits to neighbouring lines can still conflict. Keep both in their original grid positions or id order. After changing one of these files with another tool, or resolving a conflict in it, run `python3 scripts/map_json.py`. Heights in `geography.json` must be single precision (`Math.fround`), or the build stops when it checks the packed copy.
- Code elsewhere recognises some features by way id or exact coordinates. After refreshing `geography.json` or `vegetation.json`, compare road seams, vineyards and fields.
- A data file with no limit fails `check-budgets`. A new startup download fails `check-performance`.
- Respect the separate terms of each source. Keep the required credit visible in the viewer and on exported images.

**What to measure**

- Bytes of the file and of its pack, and pixels of an image and of its phone copy.
- Startup files and bytes on both devices, when it loads at startup.
- Site total and map source size.
- `npm run benchmark:loading` when a startup download changes. It compares first and return visits on a simulated phone and desktop connection.
- The `validate-*` script of the file.

- The upper café terrace uses three spaced sets of selected M21 table/chair geometry, supporting curve meshes, original MERGE curb/gate pier and spearhead geometry. The remaining railing supports and open hinged gate are fitted interpretations. Lower-bed flowers are scattered only across copied soil top triangles, with fewer visible through summer and autumn.

- Hochberg now includes the source M12 sidewalk and curbs. The local 25 cm hill patch replaces the previous fragment mask and follows the low adjacent terrace elevation beneath the copied slabs; a narrow gravel shoulder connects the lower staircase. Continuous fitted railings replace the detached spearhead/curve fragments.
