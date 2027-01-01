# Streets, river and promenades from 1776

Two published **details** of David Colin’s 1776 plan (Archives de la Ville de
Neuchâtel) guide this reconstruction of the streets. The shore now follows
[the printed centre of the plan](history-1776-shore.md#colins-town-plan). The streets have not been revised from it.
The details establish relationships between features. Neither provides a
survey registration here. Dates indicate what the viewer shows each year.

## Market and crossings

The [Halles detail in Philippe de Reynier’s family history, PDF p. 32](https://www.montmollin.ch/pub/genealogie/Reynier.pdf#page=32)
shows an elongated market opening onto a street crossing the Seyon. Match
the long axis to today's Place des Halles (OpenStreetMap way 1349177644)
from the Trésor end to the promenade, and the transverse street to Flandres
and Treille. Use the centre path only. The mapped plaza perimeter, turning
lanes and modern paving would overstate what we can place.

Follow the [five crossing anchors and longitudinal levels](history-seyon.md).
[Le passé capricieux du Seyon, section on bridges and account of the Bassin](https://www.montmollin.ch/pub/Seyon.pdf#page=6)
describes the four older bridges and reports that a bend through the Bassin
shown in 1769 was absent on Colin's plan. Keep the lower reach straight.
The [SHAN account of Moritz’s view](https://imagesdupatrimoine.ch/notices/le-seyon-au-coeur-de-la-ville/)
dates the rebuilding of Pont-Neuf to 1799 and describes earlier lime trees.
Assume a predecessor at the same site in 1776. Its date, position and
shape remain uncertain. Six broad crowns suggest the two banks near the
mouth. An estimated outlet connects the bridge to the lake. The model omits
the upstream falls, shops over the water and changes to individual decks.
Keep the 1843 diversion and the 1850 proxy for Rue du Seyon.

## Streets beyond the excerpts

Project the [older street selection and Ostervald comparison](time-streets.md)
back to 1776, including the castle route and two eastern faubourgs. These
are estimates, particularly at the ends of town. Use today's names for
lookup only. Add the Balance connection, Épancheurs and the short Bassin
connection to Treille. Complete the approaches at Petites-Boucheries and
Pont-Neuf using adjacent street vertices rounded to metres. The lower
approach hands over to the mapped Pury paths in 1850. Claire Piguet’s
[INSA chronology](https://www.montmollin.ch/pub/histoire/INSA-Neuchatel.pdf)
places the removal of the Hôpital gate in 1783 and construction of the
new Hôtel de Ville in 1784–90. Estimate a single route between the
faubourgs before 1790 and introduce the civic junction then. Keep the
short port spur (1007350546) at 1830 for lack of earlier evidence.

The [selection](../src/history/streets/early.ts) gives 53 mapped ways in 1776
(4,262 m) and 59 in 1830 (4,448 m), before land clipping. In 1769 there are 52
(4,196 m): the Ruelle Bellevaux is present and the Pommier ramp of 1776 is not
([1769 scene](history-1769.md)). Sum Euclidean
distances between consecutive vertices in local LV95 metres, east and south
from E 2,561,200 N 1,204,500. The [connecting lines](../src/history/streets/links.ts)
add 222 and 138 m respectively. The separate promenade is excluded.
Widths retain the early 62% convention. Positions may be off by tens of
metres. Terrain follows the existing model. No new heights were measured.

## From the DuPeyrou allée to the Crêt

[Piguet, INSA Neuchâtel, 2000, p. 174, fig. 46](https://www.montmollin.ch/pub/histoire/INSA-Neuchatel.pdf#page=42)
shows a short planted strip on the lake side of the estate. Piguet reports
permission during works in 1765–70, extensions toward the port and east in
1787, further work east in 1802 and growth toward the Crêt by 1830.

Use the [local quay frame](time-shore.md) in metres. Project the hotel
axis from the terrace (400, −361) past the garden steps (416, −333) toward
Faubourg du Lac. Place the initial walk near the road bend (u ≈ 436),
offset toward the lake. Use the later shoreline and promenade as broad
guides. The two rows, lengths, lateral offsets, staging within 1802–30
and crown sizes are illustrative.

| First view | Alongshore u (m) added | Trees added |
| --- | --- | --- |
| 1769 (planted from 1765) | 390–490 | 20 |
| 1787 | 250–390 and 490–540 | 38 |
| 1802 | 540–610 | 14 |
| 1812 | 610–690 | 16 |
| 1820 | 690–750 | 12 |
| 1830 | 750–820 | 14 |

The [walk](../src/history/streets/network.ts) and [trees](../src/history/streets/trees.ts)
share the same line. Space trunks every 10 m, 5 m either side. Wait for
dry land. Show established crowns without modelling individual ages.
Retire the formal rows and the river planting during 1860–65 and the path
by 1865, when Piguet’s fig. 47 shows the Jardin anglais redesign. This
handover to the later tree layer is approximate, especially by the river.

Consulted 30 December 2026 for historical facts. Rights remain with the
respective authors and institutions. No scans or plan tracings included.
Mapped coordinates and way IDs © OpenStreetMap contributors, ODbL 1.0.
Existing terrain and later map credits remain in [LICENSES.md](../LICENSES.md).
