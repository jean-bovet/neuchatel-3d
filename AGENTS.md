# Instructions for agents

These rules apply to every agent working in this repository, including each child session, whoever it works for.

- **The person you work for** started your session. They decide what you work on.
- **The maintainer** is Jean, who owns the repository and decides what lands in it. The two may be the same person.

[CONTRIBUTING.md](CONTRIBUTING.md) describes the same path for people. [Adding to the city](docs/adding-to-the-city.md) holds the shared workflow, [the path of a change](docs/adding-to-the-city.md#the-path-of-a-change), and the technical guide. Read README.md and LICENSES.md before changing anything. Treat every branch, commit, build artifact and review attachment as public.

## What needs permission

- **Nothing to ask.** Make a branch from `main`, commit on it, push that branch and open or update a pull request against `main`. Push to the fork of the person you work for, or to this repository when they have write access. Update the issue as you go.
- **The maintainer only.** Merge into `main` only when the maintainer explicitly asks to land. Tagging a release, publishing, deploying, changing DNS and recording a new limit in `perf-budgets.json` also wait for the maintainer.
- **Never.** Commit or push directly to `main`, force-push a branch that is not yours, push all branches or mirror a repository.

## Workflow

- Track changes in GitHub issues. Find or create the relevant issue before implementation, link milestone commits to it, and update its checklist as work progresses. Keep it open while review or integration is pending. Record verification and remaining work without attaching private materials.
- Follow [the path of a change](docs/adding-to-the-city.md#the-path-of-a-change), the [checks for your change](docs/adding-to-the-city.md#checks-by-change) and the relevant technical section. Keep changes focused and make milestone commits.
- Check the author and committer with `git var GIT_AUTHOR_IDENT` and `git var GIT_COMMITTER_IDENT`. Use a repository-local GitHub no-reply email. Keep personal addresses, machine paths and signing details out of public history.
- Stage specific files. Review `git status --short`, `git diff --cached` and `git diff --cached --check` before committing. Inspect binary files and metadata separately. Never import private archives or old Git history.

## Data and privacy

- Keep credentials, raw data, caches, personal photos, reference clones, internal reviews and development galleries outside the project. Never place private files under `public/`. Vite copies this directory into the site even when files are ignored by Git.
- Review `scripts/attribution.mjs` when adding source or data files. It also bundles matching local files in the downloadable map source; [the guide](docs/adding-to-the-city.md#source-data) lists which.
- Implement rendering independently. [Chicago Cityscape](https://github.com/chchaoo/chicago-cityscape) is a research reference only. Never copy its implementation, shaders, screenshots or custom assets. Preserve the inspiration credits in README.md and public/credits.html.
- Prefer measured geometry. Process geographic coordinates in LV95, use LN02 for local heights and render in metres east, up and south. Preserve documented regional height exceptions. Identify approximations and record provenance for new data.
- Respect the separate terms for maps, imagery, software and derived data. Keep required attributions, source offers and license texts current in LICENSES.md, the viewer, generated downloads and exported images.

## Particular kinds of work

- For the street review, start with [the handoff guide](docs/street-review.md) and [issue #70](https://github.com/jean-bovet/neuchatel-3d/issues/70). Before ending each session, update the [street checklist](docs/notes/street-checklist.md) and the issue with the results and next steps.
- For the front of a building, follow [the building method](docs/buildings.md). Record its state in `docs/notes/buildings.json`, run `npm run buildings`, and commit both files with the work.
- For work in a real place, use photographs taken on site by the person you work for before relying on aerial imagery alone. Keep photos and their metadata private.

## The maintainer's own sessions

These apply only in a session of the maintainer, and only where the tool is installed. [The guide](docs/adding-to-the-city.md#the-maintainers-own-sessions) gives the details.

- When a change alters what the viewer shows, post matched before and after views to the review board with `review-board post` rather than showing them only in the conversation, then act on the verdicts it sends back.
- For work in a real place, check the maintainer's private photo index first.
- For authorized parallel work, use [nested child workspaces](docs/orchestration.md) and one integration owner.
- Before landing code or data, run [combined verification](docs/adding-to-the-city.md#combined-verification) on the exact candidate. Keep evidence local and report gaps. Build releases from a clean checkout and inspect both `dist/` and its generated downloads.
