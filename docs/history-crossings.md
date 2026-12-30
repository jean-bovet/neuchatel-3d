# Streets and tracks through the historical city

For #221, compare the slider at `d88a3d07` with the [crossing adjustments](../src/history/streets/crossings.ts) connected to the street network. The [independent port study](history-waterfront.md) keeps its own drawing. All changes here concern the slider before Today.

## Repeating the audit

Use Node 22 after `npm ci`. Run at the repository root. Keep local results outside the checkout.

```sh
out=$(mktemp -d)
node scripts/history-audit.mjs > "$out/desktop.json"
node scripts/history-audit.mjs --phone > "$out/phone.json"
node --experimental-strip-types --test tests/unit/history-audit.test.mjs
```

Add `--check` to either audit **after wiring the corrections** to fail on renewed intersections along the adjusted port traces and eastern link or with lost buildings on the five affected access ways. It checks that each route still has samples. Run both modes after edits to roads, blocks or banks. Inspect the rest of the output too. An empty intersection list alone would not demonstrate continuity.

The [runner](../scripts/history-audit.mjs) loads packaged source data in memory through Vite, tags generated index ranges and runs the viewer’s own shore, street and building constructors. No server port or external imagery is needed. Keep the range markers in sync with the network loops and the [width and height formulas](../scripts/history-audit-geometry.mjs) in sync with their shaders.

- Cut each indexed ribbon triangle at the axis and at ±50% of its nominal half-width. Test midpoints at intervals of at most 1 m along each cut. Use interpolated heights, distances, local widths, emergence dates, observed openings, temporary removals and port blending. Evaluate 1776 through 2022.5 every half year, then 2022.99 and the 2023 cut to the separate modern renderer. The latter has zero historical width. This does not audit modern streets.
- Intersect those samples with projected triangles of the extended lake and animated land, the Seyon and its decks, landings, survey roofs, port wings, venue slabs and lost roofs. Recompute barycentric land height after the actual shore update. Water under land above the 0.05 m lake plane is excluded. The river disappears at 1843. For buildings apply the actual pivot, growth, retirement and reversed port spans. Treat museum annexes at full horizontal extent throughout and omit the lantern cap change. No sampled route hit that survey roof here.
- Each JSON row keys a way, target, class and probe line. IDs use OSM numbers, link anchor and first year, original quay start or promenade origin, survey UUID, or historical batch, pivot and dates. A compound structure can share a key. A different terrain or timing fit can change a synthetic key. `ranges` are inclusive sampled dates. `peak` sums metres at the worst sampled date, combining both sides for side rows. It can include separate pieces. The example point at that date gives local x, z, chainage, road height, total visible width and vertical difference in metres (roof minus road or road minus water). `maxWidth` is the largest width seen. Rounded widths can be zero for tiny transitions.
- `roof` means at least 2 m overhead, `low` less than 2 m, `above` road above roof, `buried` road more than 10 cm under terrain. Separate classes flag open canopies, the 1924 platform, bridges and landings. These are review candidates. Eaves, arcades, indoor paths, working sheds and entrances all project onto roads. A route can enter multiple classes over time or under stacked surfaces. The unnamed detail batch can duplicate its owner's overlap. No wall, pier clearance, camera visibility or continuous collision proof is implied. Short slivers, outer verges and events between samples may escape.

## Coverage and results

Count distinct sampled route IDs and total projected axis length before annual width filtering. Use the [three date windows](history-dates.md) with town taking precedence over port, plus the [station rectangle](time-streets.md) independently. Lengths are rounded metres. Desktop results follow.

| Window | Routes before → after | Tracks | Metres before → after |
| --- | ---: | ---: | ---: |
| Whole terrain | 4702 → 4702 | 241 | 449807 → 449671 |
| Old town | 213 → 213 | 0 | 9050 → 9062 |
| Port | 267 → 266 | 0 | 12700 → 12540 |
| Maladière | 325 → 325 | 17 | 20951 → 20964 |
| Station | 378 → 378 | 81 | 22333 → 22333 |

The renderer skips 125 tunnel road records and five tunnel tracks. The phone mesh covers 4700 routes including 241 tracks over 449603 m after adjustment. Different strip subdivision changes the shore cuts. The revised meshes give 1648648 desktop and 1617987 phone probes.

The street adjustments remove 30 axis rows in the roof class on both devices, from 284 to 254 on desktop and 277 to 247 on phone. With the platform trial below, all classes together fall from 492 to 445 axis rows on desktop and 492 to 444 on phone. Including side probes gives 1353 → 1259 and 1356 → 1263 respectively, with no new row IDs. These counts include exceptions and repeated classifications. The cases below give peak desktop axis metres before the changes. All fall to zero. Ranges describe sampled conflicts, including fades.

| Route / roof | Years | Metres | Interpretation |
| --- | --- | ---: | --- |
| archive 0,98 / 1FE475E1 | 1899.5–1974.5 | 73.91 | Collège Latin |
| archive 205,6 / 6AF6CE4B | 1899.5–1974.5 | 34.34 | Hôtel des Postes |
| archive 207,13 / 093E6F91 | 1958–1974.5 | 95.81 | Promenade Sud, also in the detail batch |
| link 26198069 / Desor house | 1849.5–1884.5 | 17.45 | Turn uphill earlier |
| same / Manège | 1858.5–1884.5 | 34.91 | Keep the bend beyond the hall |
| 51571978 / school | 1946.5–2009.5 | 30.70 | Modern service spur |
| 1082406434 / school | 1946.5–2009.5 | 16.46 | Modern footway |
| 1245038653 / gas holder | 1946.5–1966.5 | 15.14 | Service road through the 1918 tank |

### Evidence and limits

Compare the [1905 town plan](../public/history/blocks/neuchatel-1905.webp) at the post office, Quai du Port and Latin school with the [1946 interpretation](history-waterfront.md). In the local quay frame the school spans approximately u 6–80, v 77–103. Bring the road to v 59–61 on its town side. Move the eastern axis from v 91 to 102 between the surveyed rows. The post office ends near u 209 and the small reconstructed wing starts at 212. Fit a 3 m passage there. These are inferred gaps between the model roofs. Some weak street stubs and overlapping alternatives remain. The mottled surface on Promenade Sud in 1960 persists even with no road overlap.

Compare the [Ostervald detail](time-shore.md#two-map-readings) near column 600, row 115 and [1885](../public/history/streets/1885.webp) near 1050,350. The bend skirts the hooked group uphill. Retain the existing endpoints and the intermediate estimate near (1040, −564), turning earlier around the [Desor estate](history-lost.md#maison-desor-and-manège) and clearing survey roof 6CA7C1E5 farther east. The 1885 atlas is a later check. Exact bends remain uncertain by tens of metres.

Use the [existing lost structure chronology](history-lost.md) for clearance. Modern alignments 51571978 and 1082406434 start widening locally after school removal in 2010. Ways 1245038653, 995325065 and the nearby section of 948721162 wait until 1967, the end of gas production used for model retirement. This does not establish demolition or road construction dates. The four-year emergence ramp and the usual undated blend both apply. Unaffected sections can end short of the site while it is occupied.

The source and reuse notes in [LICENSES](../LICENSES.md) apply, including © swisstopo, © OpenStreetMap contributors (ODbL), Ostervald © 2026 SITN – http://www.ne.ch/sitn and the Wagner & Debes plan via Emory University. No new imagery or scans are distributed.

### Exceptions and remaining checks

- The Passerelle de l’Utopie (40703845) spans 29.42 m from 1990.5. Eight Seyon axis rows meet built decks before 1843. A side sample of 31131506 lies below river level. No other exposed river axis crossing appeared. Separate landings had no flagged axis. Inspect near-shore samples before changing any mask.
- Non-bridge lake axis flags are small. Desktop path 1125471814 reaches 0.70 m near the west terrain edge. Phone 1125604097 reaches 0.95 m near (−487,197), both from 1946.5. Phone 1150676313 reaches 0.57 m only at 1964.5 near (1190,−362). Retain for closer bank inspection.
- Paths 579951161, 579951159 and 579951157 run beneath open survey canopies 45434185, 2DC1AAEB and D1130148 at the station. The [estimated platform](history-venues.md) is different. Its 4 m extension covers 53.98 m and 10.73 m of tracks 32113640 and 1219093736 during 1923.5–1935.5. In the station frame the nearest axis is around −15.3 m. A trial extension from −11.5 to −13.3 m (1.8 m wide) clears the 1.85 m track half-width and removes both rows. This is a fit to the model only.
- Review 233137841 / 9AA4140B (Espace de l’Europe, 140.10 m from 2008.5), 35567691 / 7B756C8C (rail, 49.99 m from 1946.5) and 31976948 / inferred Halles row (4.69 m through 1842.5) before inferring errors. No general roof mask or automatic redating.
