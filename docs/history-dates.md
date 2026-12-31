# How the historical scene treats missing dates

The first sections describe the 1830 baseline. See [the 1776 reconstruction](history-1776-buildings.md) for changes to the market, Tour de Diesse and town hall, and [the later site review](#standing-buildings-in-three-districts) for current counts.

These rules refine [surviving buildings through time](time-blocks.md). They affect the estimated 3D scene only. The age map and time-blocks.json still report 427 unknowns. The present survey supplies every surviving volume, including later additions. A completed volume in the scene does not establish survival of that roof.

## Multiple register points

Source — [Office fédéral de la statistique, Registre fédéral des bâtiments et des logements](https://www.housing-stat.ch/fr/data/supply/public.html), municipality 6458, 29 December 2026. Survey © swisstopo. See [rights](../LICENSES.md) and [age map reproduction](history-ages.md) for the public archive, hashes, coordinates, exclusions and projection. The local photo index was checked. Contemporary pictures cannot date these roofs.

To reproduce [the period table](../src/history/blocks/periods.ts), run the age map procedure through candidate selection on the original millimetre-grid roof unions. For each unknown roof with at least two candidates, require every point to lie strictly inside this roof alone. Apply the script's period function to every candidate, rejecting the group if any returns zero. Take the minimum and maximum inclusive codes. Keep equal endpoints and ranges starting at 2 or later. Group by that pair and record the first eight survey ID characters after ID_ in manifest order. Check the keys for uniqueness. No nearest-point substitution.

Of 177 multiple or boundary cases, 98 agree on one period. Another 23 have different periods but a common lower limit of 1919 or later. Of those 121 groups, 59 have only postwar candidates. The 28 mixed groups beginning in the open-ended first period offer little constraint, and another 28 fail the candidate checks. No new register evidence is inferred for the 96 empty, 142 undated or 12 rejected cases.

Use the existing phase within the full range from the first period's lower boundary to the last period's upper boundary, including gaps. This illustrates a single combined volume. Different units can have different histories. Period 1 retains the old centre and 1905 plan rules. Identified landmarks take precedence, including the Post Office in 1896. Ground availability still gates every start. Unsupported cases retain the previous illustrative timing, which can still put modern buildings into 1946.

## The first frame and the navigation yard

The [Moritz watercolour around 1830](https://imagesdupatrimoine.ch/notices/le-seyon-au-coeur-de-la-ville/) shows built-up streets along the open Seyon. Use the [early street interpretation](time-streets.md) and the [centre estimate](time-blocks.md) as context. Within that centre, include pre-1919 period roofs whose survey bounds centres fall between −250 and 185 m east and −230 and −45 m south of LV95 E 2561200 N 1204500. This approximate inner area spans the castle hill and central streets, excluding the lakefront fringe and eastern extension. Include Tour des Prisons (02354E57) and the rampart records 477FA45B, FE97E6CD and 92D1257E. The 1828–29 transition puts them at full height before 1830. It has no chronological meaning. The watercolour establishes neighbourhood occupancy only. Modern street gaps, tower profiles and missing demolished houses remain.

[Claire Piguet, INSA Neuchâtel, pp. 46 and 120](https://www.montmollin.ch/pub/histoire/INSA-Neuchatel.pdf#page=46) dates the new navigation yard to 1923. The [shore interpretation](time-shore.md) identifies the shed on the projection west of the outer wall in 1946. Survey 35A37B06 centres at (1399.5, −548.8) m, period 1919–45. Use its volume for the yard by 1923, rising over the preceding year. The date of the present shed and the form of any predecessor remain uncertain.

## Checks

The optional fourth argument of `timelines` receives one confidence level per span. Supports inherit their parent's value. Level 2 indicates an explicit year or documented construction, 1 a period, mapped block or identified site, and 0 an illustrative fallback. A shore delay past the intended completion reduces the level to 0. These levels describe timing evidence only.

Full height at the indicated frame, using the shore at revision 0836ae0e and excluding 20 supplementary supports. Compare the third span component with the year, skipping support records when consuming the register array.

| Year | All roofs before → after | Of the 427 before → after |
| --- | ---: | ---: |
| 1830 | 9 → 131 | 0 → 12 |
| 1850 | 226 → 222 | 37 → 33 |
| 1905 | 1142 → 1156 | 49 → 63 |
| 1946 | 2279 → 2216 | 418 → 355 |
| 2023 | 3861 → 3861 | 425 → 425 |

In 1905, 22 unknowns enter and eight leave. Across the 427, 118 completion times change. Four have level 2 evidence, 130 level 1 and 293 level 0. The two permanently suppressed volumes are unchanged. Run `node --experimental-strip-types --test tests/unit/history-dates.test.mjs tests/unit/time-blocks*.test.mjs` with Node 22.

## Standing buildings in three districts

Review of 30 December 2026 against revision `2f450fb1`. Count one record per survey volume, omitting posts, with the same shoreline on both sides. Use the midpoint of the horizontal survey bounds in local metres. Include the low edge and exclude the high edge. The port excludes the part already counted in the old town. These are review windows, not district boundaries.

| Area and x, z limits | Roofs | Register unknown | Illustrative | Period or site | Documented |
| --- | ---: | ---: | ---: | ---: | ---: |
| Old town −250…250, −300…0 | 290 | 40 | 16 → 14 | 245 → 247 | 29 |
| Port −50…650, −300…200 | 131 | 17 | 24 → 20 | 76 → 80 | 31 |
| Maladière 650…1450, −800…−200 | 221 | 50 | 46 → 43 | 128 → 130 | 47 → 48 |
| Whole survey | 3863 | 427 | 319 → 310 | 2753 → 2761 | 791 → 792 |

Register unknowns overlap the three evidence columns. Among the 427, illustrative timings fall from 293 to 289, site or period evidence rises from 130 to 134 and four documented cases remain. Five more roofs with register periods regain period evidence because the new bounds clear the shore. No register values change.

| Full height | 1776 | 1850 | 1905 | 1946 | 2023 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Old town | 114 → 115 | 187 → 186 | 219 → 221 | 244 | 290 |
| Port | 0 | 24 → 23 | 81 | 104 | 130 |
| Maladière | 0 | 0 | 69 → 70 | 133 | 221 |
| Whole survey | 116 → 117 | 223 → 221 | 1156 → 1159 | 2216 → 2215 | 3861 |

### Identifications and limits

The [Place Pury pavilion](history-lost.md#tram-pavilions-at-place-pury) has a documented construction year of 1912. The register period for A668447E remains 2016–23. The evidence colour describes the original pavilion’s date. It does not date later fittings or certify the reconstructed shape.

Compare the official entrances with the projected survey roofs, then check the street side, neighbours and massing. The [1905 plate and fit](time-blocks.md#neuchâtel-in-baedeker-1905) and the [interactive 1946 aerial](history-aerial.md) show occupancy. Pixel references below use the original 2048 × 1364 plate and the registered 1524 × 1016 aerial respectively. At this scale adjacent houses merge. The [scene transitions](../src/history/blocks/timing.ts) interpolate across the stated bounds for playback. Permits, insurance records and dated photographs do not establish completion years. Use gold for these sites, including modern additions to older groups.

- [INSA, Terreaux 7 and 9](https://www.montmollin.ch/pub/histoire/INSA-Neuchatel.pdf#page=132). The upper granary (5553B41E, 1719–20) survives in altered form. The 1850 fire and factory conversions make its height particularly uncertain. No. 7 (88F6E65A) follows the central granary demolition, with permission in 1855 and insurance in 1856. Its later upper floor appears early.
- [Rue de l’Hôpital 2](https://www.montmollin.ch/pub/histoire/INSA-Neuchatel.pdf#page=106) and [Faubourg 13](https://www.montmollin.ch/pub/histoire/INSA-Neuchatel.pdf#page=105) have permits in 1898 and 1904. Use those lower bounds and the occupied 1905 street fronts for BC66B244 and F528C715. Earlier buildings are missing. Across from the Hôtel de Ville, the orange block near (851,743) and (893,726) continues along the Faubourg. Use 2CFCB142 and DF068DD9 as site proxies by 1905, with an illustrative five-year rise. The aerial still shows a built frontage.
- [Beaux-Arts 1–19](https://www.montmollin.ch/pub/histoire/INSA-Neuchatel.pdf#page=81). On the north side the two courtyard blocks in the guide and aerial support the permit cohorts. Use 1889 for no. 11, 1892 for 1 and 3, 1893 for 9 and 1894 for 5–7 and 15–19 as earliest starts. Keep the recorded year at 13. The open courts are particularly clear in 1946.
- The long narrow volume 093E6F91 between school and museum is consistent with [Jelmini, entry 248, Promenade Sud](https://www.neuchatelville.ch/fileadmin/sites/ne_ville/fichiers/Sortir_et_decouvrir/Livre_millenaire_jelmini_-_Complet.pdf#page=118). The aerial near (635,448) lacks that continuous bar. Model the late 1950s as 1957–59. The 1959 relief is supporting evidence. The [museum wings](https://www.montmollin.ch/pub/histoire/INSA-Neuchatel.pdf#page=124) belong to a different volume.
- A survey record with the bare identifier `ID_` contains 113 roof triangles and 61 wall triangles. Of the roof centroids, 83 fall within the bounds of Promenade Sud and 30 within those of 28218C26 and E9E4A5C1 further west. Its bounds centre falls outside the windows. The 1946 comparison revealed a floating roof over the absent school. During rendering each detail triangle inherits its own supporting building’s pivot, timing and evidence by horizontal centroid. This preserves the two western roofs in 1946. The table counts the combined record once, at its conservative fallback date of 1960.
- [Université de Neuchâtel](https://www.unine.ch/luniversite/portrait/histoire) dates occupation of its new Premier-Mars 26 building to 1886. Use that documented year for A1974A12, the Académie on the plate, retaining later alterations.
- [Providence, Faubourg 81–83](https://www.montmollin.ch/pub/histoire/INSA-Neuchatel.pdf#page=105). Use 1859–71 for the first hospital group. The label and buildings near (1698,281) and roofs near (947,68) support a site proxy only. The large joined survey roof 196428F6 includes later work.
- [Maladière 2–10](https://www.montmollin.ch/pub/histoire/INSA-Neuchatel.pdf#page=111). The 1929–30 Saint-Jacques redevelopment and the group visible near (1056,87) outweigh a phase near 1984 in the mixed 1919–2023 range. Start 9C41C291 at the [Desor retirement](history-lost.md) in 1930 and finish one playback year later. At (1094,64) distinguish the smaller predecessors from the combined 3330D657 footprint containing today's entrances 8 and 10. The lodge and clinic came down in 1969 and 1971. Delay this combined mass until 1971 and retain a five-year illustrative rise in lavender. Confirm individual phases and numbering against cadastral plans before splitting the group.

### Looking back from Serrières

[Jean-Jacques Berthoud, 1769, MahN H 1151](https://collections.mahn.ch/fr/notice/h-1151-plan-de-la-ville-et-faubourg-de-neuchatel-pris-a-vol-d-oiseau-dans-la-hauteur-du-cote-de-serrieres-75969903-6ffd-4c0c-80bb-dcc599d40a77) shows the castle hill above the Pommier quarter, the tree-lined lakeside approach to the Halles, the Seyon opening at the shore and a garden axis across the eastern suburb. Compare the [Colin details](history-1776-buildings.md) and [early streets](history-1776-streets.md). The relative order supports the existing market and approach. The DuPeyrou depiction predates the model's 1771 completion. It cannot resolve the construction phase. The oblique view compresses depth, hides rear plots and gives no reliable parcel correspondence. No new coordinates, house dates or traces come from it.

The museum preview, INSA, university and city accounts were consulted for facts only. No reproduction rights assumed and no images or extracts included. The public-domain guide plate retains the [scan credit](time-blocks.md#neuchâtel-in-baedeker-1905). Survey, entrances and aerial © swisstopo under the [existing terms](../LICENSES.md#historical-views), with 1946 viewed through the federal service only. The owner's modern photo index was checked for coverage. Site visits could verify the Promenade relief and the Saint-Jacques entrances. Building files are needed to separate later wings.
