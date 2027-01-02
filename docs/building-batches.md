# Building fronts in a long run

One agent, the coordinator, works down [the building list](buildings.md) batch after batch until the credit set aside is used. It spends Claude and Codex side by side, and carries on with one when the other runs out. Start here, then read [Fronts from a sheet](front-sheets.md). The general rules for parallel work are in [Coordinating parallel work](orchestration.md).

**Status: limits approved by the owner on 2 January 2027.** Nothing here has run unattended yet. The numbers come from a trial of four houses ([#347](https://github.com/jean-bovet/neuchatel-3d/issues/347)) and two watched batches ([#356](https://github.com/jean-bovet/neuchatel-3d/issues/356), [#358](https://github.com/jean-bovet/neuchatel-3d/issues/358)). The hourly starts exist and are switched off.

## What the owner decided

| Decision | Answer |
| --- | --- |
| Stop Claude at | 80 % of the week, so 20 % stays for the owner's other work |
| Stop Codex at | 90 % of the week |
| Last day of the run | none: it goes on until the stops above, and again after each reset |
| Review | every batch goes on the review board as one card with screenshots, before and after for each house |
| Landing | always the owner's word, which may cover several approved batches. The run does not wait for it |
| Batches waiting for review | 12 at most, enough for a night of 12 hours, then only reading and sheets go on. See the safeguards below |

**Safeguards for a night without review.** The owner reviews the first batch before the long run starts. A separate Claude Opus compares each house with its photograph, and a doubtful one is set aside. The full tests run every four batches. The run stops building when the same mistake comes back in two batches.

Only included credit is used. Never turn on paid use, buy credit or change account. Those are the owner's to decide, and so is any change to this table.

## The credit meter

```sh
node scripts/agent-credits.mjs                          # both, with the day each starts again
node scripts/agent-credits.mjs --may codex --stop 90    # exit 0: go on, 1: stop
```

Ask before every batch and before every long step. A number that cannot be read means stop, not go. Write both numbers in the log before and after each batch: after three batches the run knows what a house costs, and no longer starts a batch it cannot finish.

**Which one to spend.** For each, work out `(stop − used) ÷ days until it starts again`. Give the next batch's building to the one with more per day. Credit left when a week ends is lost, so the week that ends first usually goes first.

## Who does what

| Step | Both available | Codex used up | Claude used up |
| --- | --- | --- | --- |
| Coordinate | Claude | Claude | Codex |
| Look for evidence | Claude Sonnet | Claude Sonnet | Codex, public photographs only |
| Write the sheets | Claude Sonnet | Claude Sonnet | Codex, public photographs only |
| Build from the sheets | The one with more credit per day | Claude Sonnet | Codex |
| Read the code | The one that did not build | A fresh Claude Opus | A fresh Codex session |
| Compare with the photograph | Claude Opus | Claude Opus | Codex where the photograph is public. Otherwise hold it for Claude |

- **The owner's private photographs go to Claude only.** Codex gets the numbers of a sheet and the credits of public photographs. Never a private photograph, its path or a description of people in it.
- **Keep sheets in stock.** While Claude has credit, keep 12 checked sheets ahead. They are what lets Codex go on alone.
- No other provider. `peer-review` can fall back to one, so call `codex exec --sandbox read-only` directly.
- A batch read only by the agent family that built it says so on its review card.

## Files of the run

They live outside the repository, in the owner's local folder for this work.

- `state.json`: the batch and its step, the branch, the houses with their state, the batches waiting for review, the stop limits, the last day, and who coordinates with the time of the last sign of life.
- `log.md`: one line per step with the time, both meters, and every correction with its cause.
- `<date>-<n>/`: the briefs, sheets, pictures and reports of one batch.

Write `state.json` after every step. A new coordinator, of either family, must be able to go on from these files and the branch alone.

## One batch

Six houses, in this order. In the trial, four houses took about 25 minutes before the full tests.

1. **Check.** Meters, state file, free disk space, a clean worktree from the latest `main`. See what other sessions are landing.
2. **Choose six** with the rules below. Open one issue for the batch and mark the houses `progress`.
3. **Write the sheets.** One reader for the whole batch, usually ahead of time. Solve the camera of each photograph, lay the sheet over it, and correct until windows and bands line up. Measure the lowest ground along each front. List what the photograph hides.
4. **Look for what already stands there**: an older hand-drawn front on the same wall, or the generic windows of `src/ground/district.ts`.
5. **Build**, three houses for each worker, each in its own worktree. Workers edit, run the linter, the type check and the sheet test. They do not build the site, commit or open a browser.
6. **Combine** on the run's branch and run `npm run build`, `npm run check` and the unit tests.
7. **Take pictures** before and after, from the photograph's own position and from the view, at the hour when the sun is on the front. Desktop and phone.
8. **Compare** every house with its photograph, side by side. Look first at what stands out from the wall, the roof line and the colours: in the first batch the sheet test passed while dormers floated up to a metre above the roof on three of five fronts, and a glazed bay hung two metres out. Go through [the list before calling it finished](front-sheets.md#before-calling-it-finished). Have the code read at the same time. Send all the corrections in one list. A mistake seen on two houses becomes a check in the sheet test, not only a correction. The comparison is never skipped: in the second batch it found a neat front that belonged to the house next door.
9. **Two rounds at most.** A house that is still wrong leaves the batch with a note, and the others go on.
10. **Post one review card** with before and after for each house and what is estimated.
11. **Run `npm test`** on the combined branch every four batches, and before landing. Ask the other sessions first: two runs at once spoil the timings. The card says when they have not run yet.
12. **Write it down**: list, map, source notes, issue, log and meters. Start the next batch in a fresh session, which costs far less than one that carries everything along.

When verdicts come in, corrections go before new houses.

## What runs at the same time

The steps above are the order for one batch. Batches overlap, so that nobody waits:

| At once | How many | Why not more |
| --- | --- | --- |
| Looking for evidence and writing sheets for the batches to come | 2 readers, one street each | Each needs its own copy of the guide and the survey |
| Building, each worker in its own worktree | 2 workers, one Codex and one Claude when both have credit | Shared files (`stages.json`, `locale.ts`, the lists) conflict beyond that |
| Reading the code of the batch just built | 1 | |
| Building the site and taking pictures | 1 | It loads the graphics chip |
| The full browser tests | 1 on the whole computer, all sessions counted | They measure time |

While one batch is being tested, the next is being built and the one after is being measured. Independent checks (linter, types, data, licences) run side by side. Use the coordinator's own subagents for reading and for Claude workers, and `codex exec` for Codex ones.

## Choosing houses

A house needs **evidence**: one sharp photograph that shows most of the front, whose address is confirmed from the camera position and the survey. Anything less goes to `waiting`. Look in the owner's private photographs (Claude only) and on Wikimedia Commons. Other free sources may be added once their licence has been read and noted in the source note. Never use Google Street View or another service whose terms forbid it. Do not invent a front to keep the run busy.

Take first, in this order:

1. Houses with a sheet already in stock.
2. Streets where most houses are done, to finish them.
3. The centre, seen from a street or square people walk through.
4. Plain fronts before unusual ones. An arcade, tower or curved wall goes on a separate list for Claude Opus.

On 2 January 2027 there were 3,039 addressed buildings not done. About 290 of them have a public photograph on Wikimedia Commons taken within 25 m, from a search that stops at 500 results. About 1,210 in the centre have a private photograph that points their way, 560 of them from close by. Neither count says that the front is visible. Of 566 public photographs near unfinished houses, sorted by eye, 30 show a whole front and 100 a part. Expect some dozens of houses from today's photographs, and more only after a photo walk. Panoramax has four pictures of the town (2 January 2027). Mapillary is not checked yet: it needs an account. The list of streets to photograph is a useful result too: refresh it whenever a street is finished.

## Limits of the model

| Limit | Room on 2 January 2027 | What the run does |
| --- | --- | --- |
| Landmark triangles drawn at every distance | 7,000, about 14 houses | Stops building at the limit. See below |
| Geometry on a phone, lake view | 1.6 MB of 224 MB | Measure with each batch |
| Script for the details up close, fetched once | 47 KB compressed, about 1 KB more for each house | Split it by district when it passes 100 KB |
| Places in the menu | 451 already | A plain house gets a `target` in its file, not a view of its own |

A lighter distant version of these fronts for computers landed on 2 January 2027. It leaves room for about 100 more houses. The coordinator never raises a render limit by itself. File sizes are recorded once, at landing.

## When to stop, and when to wait

| What happened | What to do |
| --- | --- |
| One meter reaches its stop | Finish the step in hand, then follow the table of roles |
| Both reach their stop | Commit, write the state, end. The next start comes after the first reset |
| Twelve batches wait for review | Stop building. Go on with evidence and sheets |
| No house with enough evidence | Refresh the list of streets to photograph, tell the owner, end and pause the hourly starts. New photographs start it again |
| A limit of the model is reached | Report it, go on with sheets only |
| The same check fails twice for the same reason | Stop the batch, report the message |
| The same mistake comes back in two batches | Stop building until a check catches it |
| Another session holds the tests | Read, write sheets and edit meanwhile |
| A question only the owner can answer | Write it on the card, go on with other houses |

## Starting again by itself

An agent session ends when its credit does, so the run needs something outside it. Two hourly Orca automations do it, each with a precheck that costs next to nothing:

- **Claude coordinator.** Runs when no coordinator has given a sign of life for 30 minutes, the last day has not passed and Claude may go on.
- **Codex coordinator.** The same, but only when Claude may not go on and Codex may.

Each start reads the state file, does one batch and ends. Nothing is lost when one stops halfway: the next one continues at the step written down.

## Every day

One short report: houses finished, skipped and why, both meters, batches waiting for review, and what the owner must decide. At most ten lines.

## Never

- Land, tag, publish or change a limit without the owner's word. Pushing the run's own branch needs no permission. An approved picture is not permission to land.
- Put a private photograph, its path or its metadata in the repository, an issue or another service.
- Use data whose permission is pending, such as the cantonal cadastre.
- Stop or change another session's work.
- Call a house done when only one of its street fronts is modelled. It is `partly`.

## Before the first unattended run

- [x] Credit meter for both, tested
- [x] Prechecks and the state file, with a lock so that two coordinators never run together
- [ ] The picture and camera tools of the trial made general
- [x] A lighter distant version of the fronts
- [x] A front without a menu view loads on approach
- [x] One batch watched from start to end with both agents ([#356](https://github.com/jean-bovet/neuchatel-3d/issues/356))
- [x] One handover tried in each direction: Claude to Codex and back
