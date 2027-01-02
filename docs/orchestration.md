# Coordinating parallel work on Neuchâtel 3D

Use [the shared workflow](adding-to-the-city.md#the-path-of-a-change) for every task. This playbook adds coordination when parallel work is authorized. Use nested Orca child workspaces even for read-only reviews so workers stay out of the parent's tabs. One coordinator owns scope, integration, verification and the review package.

## Before launch

1. Read AGENTS.md, README.md, LICENSES.md and [development notes](development.md). Check the issue, the clean `main` commit and the approved scope. Record unfinished work in the issue. Keep private notes and captures outside the repository.
2. Check the coordinator's weekly usage and the user's stop threshold. Reserve capacity for integration. Check each worker provider's sign-in, included allowance and billing controls separately. A login alone proves no spending limit. Use only approved included usage. Never enable paid overages or switch accounts to bypass a limit. If a meter is unavailable, seek confirmation or hold that provider's work.
3. Split work by file or named function. Give shared imports, interfaces, budgets, issue edits and final tests one owner each. Use an isolated local integration worktree from `main`. Give each worker a fresh child worktree from the same commit.
4. Choose comparable tasks when evaluating providers. Record the provider, model when known, baseline, start time, scope, dispatch and expected checks privately. Avoid sending chat history or unrelated files.

## Worker brief

Copy this into a separate temporary Markdown file for each worker.

> Work locally on issue #N from main at SHA. Read the project instructions. Own FILES and FUNCTIONS only. Deliver OUTCOME and preserve INTERFACES. Stop and report if usage limits, conflicting edits or permissions prevent safe work. No additional agents, paid usage, remote writes, budget changes or publication. Make local milestone commits with Refs #N after the required identity and diff checks.
>
> Compare the same cameras on the baseline and your build. Use actual photographs for visual work and measured geometry where available. Document source links, dates, image rights and estimates. Keep reference files outside the repository. Preserve Live activity off by default and idle rendering. Run the build, focused tests and size checks. Report failed checks even when they fail on the baseline.
>
> Return commit IDs, checks, limitations, timing and an external report directory. Include camera settings, a replayable capture command, desktop and phone day and dusk views, draw calls, triangles, geometry bytes and texture counts. For speed work record repeated identical routes, cold and warm runs, device and browser, stalls and retained memory.

## Launch and monitor

Use the installed Orca orchestration guide and check the current CLI help. From the parent workspace, set the variables below for each approved task. Keep the temporary directory private.

```sh
run_dir=$(mktemp -d)
base=$(git rev-parse main)
orca orchestration worker-start --help
# Set name, provider to the approved agent, and spec to the prepared brief path.
orca orchestration worker-start --environment local --worktree new-child \
  --base-branch "$base" --name "$name" --agent "$provider" \
  --spec-file "$spec" --json >"$run_dir/$name.json" 2>"$run_dir/$name.err"
```

For parallel starts, use the installed parallel-start example with separate receipts and exit statuses. Confirm `main` still points at the recorded base. Read every receipt and follow any recovery instructions. For an ambiguous launch, check `orca orchestration worker-list --environment local` before retrying so the job runs only once.

Let Orca deliver questions and completion events. End the turn when waiting for workers. Avoid polling or copying entire transcripts. Reply to questions by message ID. Send corrections to the original dispatch with a specific failing view or test and an acceptance criterion. Record rework separately from setup, provider outages and quota interruptions. Recheck usage at milestones and before long steps. Stop new work early enough to honor the cap.

## Integrate and report

- Verify commits against the baseline and assigned scope. Inspect diffs for privacy, licensing and unexpected files. Merge locally one result at a time. Resolve overlapping changes explicitly and verify shared registration, loading and fallback behavior.
- Workers run checks with `FEATURE_BRANCH=1` and hand back every “to record at integration” line and its reason. Only the integration owner [records justified growth](adding-to-the-city.md#when-a-limit-must-move) once on the combined normal build. Leave `FEATURE_BRANCH` unset for integration.
- Follow [combined verification](adding-to-the-city.md#combined-verification) with the Pages Node version. Tests and scripts start their servers on free ports, so parallel runs need no port numbers. Keep output directories distinct. Investigate regressions before changing limits.
- Replay worker cameras on the integrated build. Inspect contact sheets, narrow screens, light and dark views, idle frame counts and Live toggles. Label emulation, estimates and gaps. Link public sources only.
- Compare each result on correctness, visual fidelity, evidence, test coverage, performance cost and coordinator corrections. Record elapsed time and known usage separately. Different workloads cannot establish a universal winner. Report blocked or untested work explicitly.
- Update the issue and show the owner before and after views. Wait for release approval. After publication verify the live files and behavior. Release completed sessions through Orca only after retaining their evidence and checking landed work and clean status. Keep unrelated sessions intact.
