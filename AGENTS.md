# Contributing to Neuchâtel 3D

Every agent, including each child session, must follow [the shared workflow](docs/contributing.md#the-path-of-a-change). Read README.md and LICENSES.md before changing anything. Treat every branch, commit, build artifact and review attachment as public.

## Workflow

- Track changes in GitHub issues. Find or create the relevant issue before implementation, link milestone commits to it, and update its checklist as work progresses. Keep it open while review or integration is pending. Record verification and remaining work without attaching private materials.

- When a change alters what the viewer shows, post matched before and after views to Jean's review board with `review-board post` rather than showing them only in the conversation, then act on the verdicts it sends back. See [Showing Jean](docs/contributing.md#the-path-of-a-change); `review-board --help` lists the options. Skip this where the command is not installed.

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

- Follow the [checks for your change](docs/contributing.md#checks-by-change) and the relevant technical section. For work in a real place, check the owner's private photo index before relying on aerial imagery alone. Keep photos and metadata private.
- For the front of a building, follow [the building method](docs/buildings.md). Record its state in `docs/notes/buildings.json`, run `npm run buildings`, and commit both files with the work.

- For authorized parallel work, use [nested child workspaces](docs/orchestration.md) and one integration owner. Before landing code or data, run [combined verification](docs/contributing.md#combined-verification) on the exact candidate. Keep evidence local and report gaps. Prefer a checked pull request when authorized to push and land.
