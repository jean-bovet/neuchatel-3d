# Continuing the Neuchâtel street review

Read [issue #70](https://github.com/jean-bovet/neuchatel-3d/issues/70) for the current priority and latest measurements. Open the [street checklist](street-checklist.md) to find the next unfinished section. If either document is missing, check the issue for the worktree or branch that contains the ongoing review. Check `git status --short --branch` before editing and preserve work already in progress.

Follow the [project instructions](../AGENTS.md), [contribution guide](contributing.md#roads) and [development notes](development.md). For work shared across agents, follow the [orchestration guide](orchestration.md).

## Start with performance

The [first overnight comparison](https://github.com/jean-bovet/neuchatel-3d/issues/70#issuecomment-7975532042) found a startup slowdown even though the rendering budgets passed. Until the issue records a resolution, investigate startup before expanding the geometry changes.

The original baseline was `0a6652a`. Compare separate production builds on the same machine with the same Node version and browser. Run `node scripts/check-performance.mjs` in each checkout after building. Avoid competing browser workloads. The initial comparison used six runs per build, reversing the starting order halfway through. Compare median first-frame times and ranges separately for desktop and emulated phone. Record startup bytes and settled rendering counts as well. Keep the budgets unchanged.

## Follow one street

1. Match the directory entry to the locality, then trace the mapped ways from one end to the other. Watch for duplicate names, unmapped sections and streets that leave the model. Record the exact stretch inspected.
2. Capture the existing road from both directions at junctions, steep slopes and crossings. Save camera positions, targets, viewport and time of day outside the repository so you can repeat the views.
3. Use the [road coverage report](../scripts/road-coverage.mjs) to identify the surfaces that draw the street. A gap in one surface may be covered by another. A vertical ray can hit an upper deck before the lower lane. Check each level and its approaches separately.
4. Follow the [source notes](sources.md) for measured heights and documented approximations. Use [the grade fitting script](../scripts/fit-road-grades.py) when updating surveyed profiles. Keep the original survey files outside the repository. Verify adjoining streets, kerbs and footways after every change.
5. Repeat the same desktop and phone views in daylight and dusk. For La Boine, check both the carriageway under the railway and the separate pedestrian passage. For Tivoli, check both Battieux and Guillaume-Farel against the top of the abutment.

## Verify changes

Follow the [build instructions](../README.md). Run these commands from the worktree root for the combined changes.

```sh
npm ci
npm run build
npm test
node scripts/road-coverage.mjs
```

For a detailed surface check, append an output CSV path outside the checkout and the relevant OpenStreetMap way IDs. For example, these are the two Tivoli approaches.

```sh
node scripts/road-coverage.mjs /tmp/neuchatel-tivoli.csv 157637741 32795606
```

Run the additional checks that apply to the affected area. The previous review used `node scripts/check-crossings.mjs` for painted crossings, `node scripts/check-serrieres.mjs` for valley and bridge clearance and `node scripts/check-lemail.mjs` for phone detail transitions.

## Leave a handoff

- Update the checklist after visual and performance review. Leave partial entries unchecked and name the remaining section or defect. Keep streets, places and areas separate when counting progress.
- Update issue #70 with the local checkpoint, checks run, measured before-and-after table from the contribution guide, limitations and next priority. Distinguish emulation from real-device testing. Keep private evidence out of the issue.
- Follow the repository's identity and staged-diff checks. Make focused local commits with `Refs #70`. Report the branch and any uncommitted work. Leave the issue open while review or integration is pending. Obtain explicit permission before pushing or publishing.
