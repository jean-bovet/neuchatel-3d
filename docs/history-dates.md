# How the historical scene treats missing dates

The figures below describe the 1830 baseline. See [the 1776 reconstruction](history-1776-buildings.md) for subsequent changes to the market, Tour de Diesse and town hall.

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
