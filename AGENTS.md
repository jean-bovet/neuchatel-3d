# Contributing to Neuchâtel 3D

Read README.md and LICENSES.md before making changes. Treat every branch, commit, build artifact and review attachment as public.

## Workflow

- Track changes in GitHub issues. Find or create the relevant issue before implementation, link milestone commits to it, and update its checklist as work progresses. Keep it open while review or integration is pending. Record verification and remaining work without attaching private materials.

- Start work from a branch of `main`. Keep changes focused and make local milestone commits. Never commit directly to `main`. Merge into `main` only when Jean explicitly asks to land.
- Obtain Jean's explicit permission before pushing, tagging a release, publishing, deploying or changing DNS. Never push all branches or mirror a repository.
- Check the author and committer with `git var GIT_AUTHOR_IDENT` and `git var GIT_COMMITTER_IDENT`. Use a repository-local GitHub no-reply email. Keep personal addresses, machine paths and signing details out of public history.
- Stage specific files. Review `git status --short`, `git diff --cached` and `git diff --cached --check` before committing. Inspect binary files and metadata separately. Never import private archives or old Git history.

## Data and privacy

- Keep credentials, raw data, caches, personal photos, reference clones, internal reviews and development galleries outside the project. Never place private files under `public/`. Vite copies this directory into the site even when files are ignored by Git.
- Review `scripts/attribution.mjs` when adding source or data files. It also bundles matching local files in the downloadable map source. Build releases from a clean checkout and inspect both `dist/` and its generated downloads.
- Implement rendering independently. [Chicago Cityscape](https://github.com/chchaoo/chicago-cityscape) is a research reference only. Never copy its implementation, shaders, screenshots or custom assets. Preserve the inspiration credits in README.md and public/credits.html.
- Prefer measured geometry. Process geographic coordinates in LV95, use LN02 for local heights and render in metres east, up and south. Preserve documented regional height exceptions. Identify approximations and record provenance for new data.
- Respect the separate terms for maps, imagery, software and derived data. Keep required attributions, source offers and license texts current in LICENSES.md, the viewer, generated downloads and exported images.

## Adding to the city

- For the street review, start with [the handoff guide](docs/street-review.md) and [issue #70](https://github.com/jean-bovet/neuchatel-3d/issues/70). Before ending each session, update the [street checklist](docs/notes/street-checklist.md) and the issue with the results and next steps.

- Read [docs/contributing.md](docs/contributing.md) before adding or changing a landmark, road, ground surface, tree, shore feature, view or data file. Follow the section for that kind: its files, helpers, traps and measurements.
- Measure before and after on the same machine, and post the table from that guide in the issue. Trust counts over timings, and never conclude "no impact" from a fast computer alone.
- Add each visible improvement to `public/whats-new.json`, the dated list behind the What's new page: a short name in four languages and its view. The guide's What's new section has the rules.
- Compare matched before and after views on desktop and phone. Check seams, crossings and performance budgets. Count shared buffers once and include texture mipmaps when estimating memory.

## Verification

- Use project-local dependencies. Run `npm ci`, `npm run build` and `npm test` as described in README.md. Review failures before committing.
- Inspect rendered changes in light and dark modes and at narrow widths. Keep labels legible and unclipped. Check the viewer, credits, asset requests and fallback data loading.
- Report what was actually tested, any limitations and outstanding checks. Keep test output local.
