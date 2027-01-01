# The lake in 1776

From the Tour des Poudres to the strand below the faubourg, the 1776 shore
follows David Colin's town plan. East of that sheet it remains an estimate
from two published details. The owner's photo index was checked for coverage.
Modern photographs cannot date these banks.

## Colin's town plan

[Jacques Bujard, « La création des places à Neuchâtel », fig. 1](https://books.ub.uni-heidelberg.de/propylaeum/catalog/view/1281/2203/106912)
prints the centre of the plan from the copy reduced to 1:2000 by the Bureau
des travaux publics in 1922 (Archives de la Ville de Neuchâtel). The original
is at 1:400. The figure stops east of Rue du Faubourg and west of the castle.
Positions were read from this reproduction on 1 January 2027. The original
and the complete copy have not been seen.

**Registration.** A similarity transform, fitted by least squares, places the
figure in local metres east and south of LV95 E 2561200 N 1204500. The sheet
is turned 24.3° clockwise from north. Nine corners of buildings that survive
in the federal survey fix it: two of the Temple du Bas, the hospital block,
the west end of the Saint-Maurice row, the block south of Saint-Honoré, the
shops between Moulins and Grand-Rue, the turret of the Maison des Halles, the
south corner of the west row of Place des Halles and the Pommier row. Their
residuals have a root mean square of 1.5 m and a maximum of 2.3 m. Four
corners kept aside (Vieux Grenier, the block south of Treille, the east end of
Épancheurs, the east row of Grand-Rue) fall within 0.3–2.7 m. An affine fit
gives the same result. On the castle hill the château, the Collégiale and the
Donjon tower lie 4–9 m from the survey, so nothing on the hill is taken from
this fit. The plan's own drawing, the 1922 copy and the print add errors that
these figures do not separate.

**What the plan shows.** [The shore](../src/history/shore/coast.ts) is one
line of 52 points, rounded to the metre.

| Place | Reading |
| --- | --- |
| Western bay | A straight shore from the Tour des Poudres (−210, −35) to the Seyon, under the planted walk of the Promenade-Noire. The lake reaches up to 90 m further north than today's quay. West of x = −216 the sheet ends and the model returns to today's bank along a straight cut. |
| Seyon outlet | Below the wooden bridge (56, 54) the river runs about 110 m between a west wall and the Place-d'Armes, 18–23 m apart. A narrow mole continues the west wall to (54, 183). |
| Place-d'Armes | The planted square east of the outlet, on ground that [INSA's chronology](https://www.montmollin.ch/pub/histoire/INSA-Neuchatel.pdf#page=9) dates to the filling of the western Bassin in 1775. Its lake wall runs (71, 164), (126, 145), (148, 111), (158, 100). |
| La Salle | A low peninsula leaving the square eastwards, with four jetties. [INSA, fig. 7 and p. 177](https://www.montmollin.ch/pub/histoire/INSA-Neuchatel.pdf#page=45) calls it a peninsula and a mole. Its plain outline on the plan is read as a natural bank. |
| Bassin | A basin about 110 m long and 30 m wide between the strand and La Salle, closed at the west and open to the east. The Collège Latin (204.5, 37.8) stands on it. |
| Strand | The bank below Épancheurs bends north towards the faubourg. At the edge of the figure it is joined to the later quay at u = 149, 13 m from the drawn line. |

The jetties and the mole are drawn 3 m wide in timber. Widths, heights and
material are inferred. Ground levels follow today's relief, so the banks
stand higher above the water than they did.

**After 1776.** Dates remain estimates tied to documented works. The Bassin
closes from its head during 1826, and the water south of La Salle by 1827.
The open water east of La Salle fills from 1825 to the existing 1830 bank,
with the port works that INSA starts in 1825. INSA's 1826 figure shows La
Salle reduced to a spur with water north of it. The model cannot return land
to the lake, so the peninsula stays and joins the fill. The outlet closes in
1848–53, the ground south of the square in 1838–40 and the western bay in
1864–67, each in proportion to distance from Colin's bank over 135 m.

## The two details east of the sheet

- [Claire Piguet, INSA, Neuchâtel (2000), p. 174, fig. 46](https://www.montmollin.ch/pub/histoire/INSA-Neuchatel.pdf#page=42)
  reproduces the AVN detail with a short planted strip between the DuPeyrou
  property and the lake. The text dates extensions towards the port to 1787,
  eastwards to 1787 and 1802, widening to about 1820 and arrival at Crêt to 1830.
- [Philippe de Reynier, Chronique familiale des Reynier, p. 34](https://www.montmollin.ch/pub/genealogie/Reynier.pdf#page=32)
  shows Place des Halles, the Seyon and a crossing. The lake is outside this
  crop. Keep the square inland and use the [Seyon alignment](history-seyon.md)
  as a constraint. The town plan above now gives the outlet downstream.

## Anchors and estimates

Use local metres east and south from LV95 E 2561200 N 1204500. The lake plane
stays at 429 m LN02. For the port, subtract (120, −15) and take dot products
with (cos 32.4°, −sin 32.4°) and (sin 32.4°, cos 32.4°) to get alongshore
and lakeward distances u and v. See [the existing map comparison](time-shore.md)
for survey limits and the later reclamations. East of Colin's sheet allow
tens of metres of error, potentially more at the tips of projections.

| Area | How to reproduce the estimate |
| --- | --- |
| DuPeyrou | Project the south end of Avenue DuPeyrou (423, −334) and Ruelle DuPeyrou at Faubourg du Lac (487, −284) to u ≈ 427 and 454. Place the short bulge at u 405–455 with v 12–9. Interpolate between the stations and dates in [the shoreline table](../src/history/shore/coast.ts). The rows describe the bank supporting the walk. They do not locate individual trees. |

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
school. The head and width now follow Colin's plan.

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

Sources consulted 30 December 2026 and 1 January 2027. No historical scans are
distributed with this reconstruction. The shore points are positions read from
Colin's plan as reproduced by J. Bujard. Existing anchors use © OpenStreetMap contributors,
© swisstopo and Ostervald © 2026 SITN – http://www.ne.ch/sitn.
See [data rights](../LICENSES.md).
