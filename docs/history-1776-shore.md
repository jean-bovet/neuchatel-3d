# The lake in 1776

The early shore is an estimate. Two published details of David Colin's 1776
plan survive in the evidence used here. Neither gives a continuous lake edge.
Only the relative positions of features were read from the reproductions.
There is no full-plan registration or claim of survey accuracy. The owner's
photo index was checked for coverage. Modern photographs cannot date these banks.

## Reading the fragments

- [Claire Piguet, INSA, Neuchâtel (2000), p. 174, fig. 46](https://www.montmollin.ch/pub/histoire/INSA-Neuchatel.pdf#page=42)
  reproduces the AVN detail with a short planted strip between the DuPeyrou
  property and the lake. The text dates extensions towards the port to 1787,
  eastwards to 1787 and 1802, widening to about 1820 and arrival at Crêt to 1830.
- [Philippe de Reynier, Chronique familiale des Reynier, p. 34](https://www.montmollin.ch/pub/genealogie/Reynier.pdf#page=32)
  shows Place des Halles, the Seyon and a crossing. The lake is outside this
  crop. Keep the square inland and use the [Seyon alignment](history-seyon.md)
  as a constraint. The distance downstream to open water remains uncertain.

## Anchors and estimates

Use local metres east and south from LV95 E 2561200 N 1204500. The lake plane
stays at 429 m LN02. For the port, subtract (120, −15) and take dot products
with (cos 32.4°, −sin 32.4°) and (sin 32.4°, cos 32.4°) to get alongshore
and lakeward distances u and v. See [the existing map comparison](time-shore.md)
for survey limits and the later reclamations. Allow tens of metres of error,
potentially more at the tips of projections and the Seyon mouth.

| Area | How to reproduce the estimate |
| --- | --- |
| DuPeyrou | Project the south end of Avenue DuPeyrou (423, −334) and Ruelle DuPeyrou at Faubourg du Lac (487, −284) to u ≈ 427 and 454. Place the short bulge at u 405–455 with v 12–9. Interpolate between the stations and dates in [the shoreline table](../src/history/shore/coast.ts). The rows describe the bank supporting the walk. They do not locate individual trees. |
| Bassin | Rue du Bassin follows u ≈ 0. The midpoint of the surveyed Collège Latin bounds (204.5, 37.8) gives u ≈ 43 and v ≈ 90. Leave the west side dry. Centre a roughly 70 m inlet on the school, with an angled head around v 49–63, open to the old outer shore. Width and head are illustrative. |
| Halles to Pury | On the [Ostervald detail](time-shore.md#two-map-readings), read the shore near image pixels (100,375), (145,406) and the channel near (180,410). Convert by x = 2 × column − 288 and z = 2 × row − 756. This gives (−88,−6), (2,56) and (72,64). Soften the western bend to keep the Promenade-Noire frontage inland and align the indentation with Pont-Neuf at x 56. The later map already shows works east of the channel. Use a recessed bank there until the quay appears. |

## Which year to show

The [City's port report 25-013, p. 2](https://www.neuchatelville.ch/fileadmin/sites/ne_ville/fichiers/votre_commune/CG_NEO/CG_NEO_rapports_objets/25-013_Rapport_du_CC_au_CG_concernant_le_nouveau_reglement_des_ports.pdf#page=2)
locates the early harbour at Rue du Bassin. [INSA's chronology](https://www.montmollin.ch/pub/histoire/INSA-Neuchatel.pdf#page=9)
dates western infill for Place d'Armes to 1775. The [historical society](https://imagesdupatrimoine.ch/notices/le-port-de-neuchatel-asseche/)
dates the Bassin to 1706 and its closure to 1827. Animate the remaining
inlet from head to lake between the 1826 and 1827 views.
The [Bassin print around 1820](time-shore.md#prints-and-photographs)
shows boats at the foot of the quay and water extending between developed
banks. This supports a navigable inlet before closure. The frozen port in
NE-224 is a different view and cannot date the last water under the future
school. Keep the estimated head and width pending a plan showing both basins.

[INSA, p. 177, fig. 52 and text](https://www.montmollin.ch/pub/histoire/INSA-Neuchatel.pdf#page=45)
shows the beach around 1818 and dates the eastern bathing mole to 1824–25.
Bring up the later eastern outline and transverse spur over that interval.
This likely overstates the early footprint. The timing of the secondary
jetty and the shape of the wooden structure are unresolved. Retain the
previous western projection provisionally. No new masonry is inferred there.

In 1830 the ground west of the Bassin still differs from today. Use the
[quay chronology](https://www.montmollin.ch/pub/histoire/INSA-Neuchatel.pdf#page=46)
for Ostervald (1838–40) and the [work programme](https://www.montmollin.ch/pub/histoire/INSA-Neuchatel.pdf#page=43)
for the former mouth (1848–53) and west of Pury (1864–67). Advance each zone
in proportion to southward distance from the estimated bank over 135 m.
These broad stages simplify interruptions, earlier deposits and later extensions.
Outside the study area the old model remains in place.

The dry-land sampler uses 1700 for pre-existing ground and 2100 for permanent
water. Between them it returns the estimated first dry year, including fractions.
The [shore tests](../tests/unit/time-shore.test.mjs) check both mesh densities,
the sequence of fills and reversibility on a direct jump from the present.

Sources consulted 30 December 2026. No historical scans are distributed with
this reconstruction. Existing anchors use © OpenStreetMap contributors,
© swisstopo and Ostervald © 2026 SITN – http://www.ne.ch/sitn.
See [data rights](../LICENSES.md).
