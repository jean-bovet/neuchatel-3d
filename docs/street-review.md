# Continuing the Neuchâtel street review

Read [issue #70](https://github.com/jean-bovet/neuchatel-3d/issues/70) for the current priority and latest measurements. Open the [street checklist](notes/street-checklist.md) to find the next unfinished section. If either document is missing, check the issue for the worktree or branch that contains the ongoing review. Check `git status --short --branch` before editing and preserve work already in progress.

Follow the [project instructions](../AGENTS.md), [contribution guide](adding-to-the-city.md#roads) and [development notes](development.md). For work shared across agents, follow the [orchestration guide](orchestration.md).

## Keep startup fast

The [first overnight comparison](https://github.com/jean-bovet/neuchatel-3d/issues/70#issuecomment-7975532042) found a startup slowdown even though the rendering budgets passed. It is resolved. All of it was in the streets stage. Each small cut added to `roadCuts` was checked first by every ground-height lookup in the city, and the shoulder checks repeated lookups that the road and kerbs make again.

- `CameraGround` now indexes its grids by 64 m square, so a new cut costs nothing away from its own area. Add cuts through `ground.add` as before.
- In `network.ts`, use `level` and `flank` for the centre and edges of a road section. They look each height up once. Settle `rim` before anything else reads the edges, or update both edges with it.
- In `network.ts`, `station` runs at every point of every street. Look a street's own rules up once for the way, as `eased` does, never by searching a list at each point. Give every point all its fields when it is created: adding one later makes every read of the points slower.
- In `createRoads`, `finer` asks only the sheets that a leg touches. Keep checks that hold for a whole leg out of its steps.
- Use `smoothNormals` or `floatNormals` from `vertexStorage.ts` for large indexed surfaces.

The original baseline is `0a6652a`. Budgets do not catch slower startup, so compare it after adding cuts, profiles or per-vertex work. Load each build in turn at least six times on a quiet machine, reversing the order every round, and compare the `city-streets-time` measure as well as the first frame. That stage shows a change of 10 ms that the first frame hides. Compare medians and ranges separately for desktop and emulated phone. Record startup bytes and settled rendering counts as well. Keep the budgets unchanged.

When a change should not alter the picture, fix the `Math.random` seed before comparing screenshots. Ambient occlusion uses it for noise on desktop.

## Follow one street

1. Match the directory entry to the locality, then trace the mapped ways from one end to the other. Watch for duplicate names, unmapped sections and streets that leave the model. Record the exact stretch inspected.
2. Capture the existing road from both directions at junctions, steep slopes and crossings. Save camera positions, targets, viewport and time of day outside the repository so you can repeat the views.
3. Use the [road coverage report](../scripts/road-coverage.mjs) to identify the surfaces that draw the street. A gap in one surface may be covered by another. A vertical ray can hit an upper deck before the lower lane. Check each level and its approaches separately.
4. Follow the [source notes](sources.md) for measured heights and documented approximations. Use [the grade fitting script](../scripts/fit-road-grades.py) when updating surveyed profiles. Keep the original survey files outside the repository. Verify adjoining streets, kerbs and footways after every change.
5. Repeat the same desktop and phone views in daylight and dusk. For La Boine, check both the carriageway under the railway and the separate pedestrian passage. For Tivoli, check both Battieux and Guillaume-Farel against the top of the abutment.

## Verify changes

Use [combined verification](adding-to-the-city.md#combined-verification) on the final worktree. It includes the road coverage report. Keep the following street-specific checks.

For a detailed surface check, append an output CSV path outside the checkout and the relevant OpenStreetMap way IDs. For example, these are the two Tivoli approaches.

```sh
node scripts/road-coverage.mjs /tmp/neuchatel-tivoli.csv 157637741 32795606
```

Run the additional checks that apply to the affected area. The previous review used `node tests/browser/check-crossings.mjs` for painted crossings, `node scripts/check-serrieres.mjs` for valley and bridge clearance and `node tests/browser/check-lemail.mjs` for phone detail transitions.

## Leave a handoff

- Update the checklist after visual and performance review. Leave partial entries unchecked and name the remaining section or defect. Keep streets, places and areas separate when counting progress.
- Update issue #70 with the local checkpoint, checks run, measured before-and-after table from the contribution guide, limitations and next priority. Distinguish emulation from real-device testing. Keep private evidence out of the issue.
- Follow the repository's identity and staged-diff checks. Make focused local commits with `Refs #70`. Report the branch and any uncommitted work. Leave the issue open while review or integration is pending. Obtain explicit permission before pushing or publishing.
