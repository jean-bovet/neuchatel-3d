# Buildings

The survey has 3,863 buildings. Giving each its real front is done street by street, and one list records how far it has come.

## The list and the map

- [`docs/notes/buildings.json`](notes/buildings.json) is kept by hand. It has one line for each building that is not simply "to do".
- `npm run buildings` joins it to the survey and to the official addresses, and writes `public/data/building-status.json`.
- `buildings.html` shows the result as a map: one colour per state. Select a roof for its address, state and issue, or choose a street. `buildings.html#Rue du Seyon` opens on that street. In the viewer, More → Building progress opens it over the city. Search engines are asked to leave it out.
- `npm run progress` counts the buildings by state and by street, and lists the fronts to photograph.

A line looks like this:

```json
{"id": "2EE1EFB1", "address": "Rue du Seyon 22", "state": "done", "issue": 299}
```

`id` is the first eight characters of the survey's identifier, after `ID_`. `address` must match the official addresses found for that building, and a test checks it. A building without an official address carries a plain name instead. `issue` is optional.

| State | Meaning |
| --- | --- |
| `done` | The fronts seen from the street are modelled from evidence about this building, Jean has reviewed them and they have landed. |
| `progress` | An issue is open and someone is working on it. |
| `partly` | Some real detail is there: one front of several, upper floors only, or the shopfronts and windows of a whole-street pass. |
| `waiting` | The next step is a photograph, including for buildings that already have some street-pass detail. |
| not listed | To do: a surveyed volume with generated windows. |

The list is public. It holds addresses, states and issue numbers only. Keep notes about private photographs outside the repository.

**Addresses.** An official address point belongs to the roof it falls in, or to the nearest roof within 3 m, since many points stand on the doorstep. Of 3,435 addresses, 13 find no building. 741 buildings have no address: sheds, garages, and houses outside 2000 Neuchâtel, which the address file does not cover. They are grey on the map and left out of the totals.

**Where the first list came from.** On 1 January 2027 it was seeded from the landed issues, the waiting list of #295, and a measurement of how much of each outline carries modelled detail on at least five levels. The line between `done` and `partly` was then drawn by hand. Correct an entry when you look closely at the building.

## The method

1. **Choose a street** on the map, starting in the centre and where the most fronts are ready to model. Finish its buildings before opening another street.
2. **Look for evidence** for every building of the street that is not done. Mark those without a usable photograph `waiting`.
3. **Open an issue** for one building or a small group, titled **Landmark · [address]**, as a sub-issue of the coordinating issue. Mark it `progress`. There is no issue for a building nobody is working on: the list already records it.
4. **Model it** as described under [Landmarks](contributing.md#landmarks), with a source note in `docs/places/`.
5. **Close it out.** Mark it `done` or `partly`, run `npm run buildings`, and commit both files with the work.

[#295](https://github.com/jean-bovet/neuchatel-3d/issues/295) coordinates the centre. Open another coordinating issue for a district when work starts there. GitHub allows 100 sub-issues for each.
