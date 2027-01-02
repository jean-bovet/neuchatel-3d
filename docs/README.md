# Documentation

**[Progress](progress.md)**: where the project stands today, from open work to streets checked. A script writes it.

## Guides

Keep these up to date. They describe how things work now.

- [Adding to the city](contributing.md): what you can add, which files to touch and what to measure
- [Development notes](development.md): running, building, testing, formatting and recording a video
- [Reviewing the streets](street-review.md): how to check a street against the survey
- [Fronts from a sheet](front-sheets.md): how to describe a plain front as a list instead of drawing it
- [Building fronts in a long run](building-batches.md): how one coordinating agent works down the building list with Claude and Codex until the credit set aside is used (draft)
- [Buildings](buildings.md): which buildings have their real front, and how to choose and record the next one
- [Coordinating parallel work](orchestration.md): running several agent sessions at once
- [What is measured](sources.md): the measurements and sources behind the city

## Notes on places

[`places/`](places) holds one note for each place that needs more than a few lines in *What is measured*: its sources, what was measured and what was estimated. Update the note when the place changes.

## Working notes

[`notes/`](notes) holds logs of experiments and work in progress. Except for the street checklist and the building list, they record what was true on their date and are not updated, so commands and file names in them may be out of date.

- [Street checklist](notes/street-checklist.md): the state of every street, updated with each street review
- [Combined phone experiments](notes/phone-integration.md), [phone detail workers](notes/phone-detail.md) and [phone skies](notes/phone-skies.md): optional builds, off by default
- [Harbour detail on pause](notes/harbour-settling.md): an optional build, off by default
- [Repeat journeys](notes/landmark-journey.md): the navigation benchmark and its baseline
- [Landmark performance report](notes/landmark-report.md): what a batch of landmarks costs, and what could make them cheaper
- [First view and sky memory](notes/startup-60.md) and [terrain startup](notes/terrain-startup.md): startup measurements
