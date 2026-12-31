# Dating evidence for streets and railways

In History, choose a past year and expand the controls. The three building colours also describe the evidence for when each route first appears. The colour applies to a corridor. Its precise path, width, surface and disappearance can all be estimates. Land formation and transitions can delay or narrow the visible strip.

## Reading the key

- **Documented start · turquoise.** Two footbridges have individual evidence. The City describes [Utopie](https://www.neuchatelville.ch/sortir-et-decouvrir/le-lac-de-neuchatel/la-passerelle-de-lutopie/) as a temporary installation for the 1991 festivities. This dates the crossing, including its original form. Its access path and steps are estimates. The City records the [Millénaire inauguration](https://www.neuchatelville.ch/fileadmin/sites/ne_ville/fichiers/presse/communiques_presse/imported/2013/CommPresse_Passerelle.pdf) on 3 July 2013. Only the selected deck ways (40703845 and 233136626 respectively) receive this colour.
- **Period or map · amber.** The [market detail](history-1776-streets.md) supports the Halles axis and the Flandres–Treille crossing. Later examples include the Ostervald quay walk, corridors on the Siegfried sheets, the 1905 Coulon connection and the former stadium walk visible in 1946. A map gives evidence of existence by that survey. The street may be older. Construction on Jean-Jacques-Lallemand dates the start of work along the street, leaving individual segments uncertain.
- **Estimated or undated · violet.** Examples include the old grid projected beyond the market detail, the civic junction, port spur, station and garden access, the 1895 district estimate, port traces projected back to 1900 from 1946, Avenue des Alpes dated by name, stadium approaches dated by association and routes without a historical observation. The gradual appearance of undated ways after 1946 is illustrative.

## Railway and temporary links

The [first station account](https://imagesdupatrimoine.ch/notices/construction-de-la-premiere-gare-de-neuchatel/) dates the station to 1859 and describes two lines serving the city by July 1860. The [transport chronology and registration checks](time-streets.md) explain the Bern line and later station fan. The dated approaches and selected strands are amber. An opening establishes service along a corridor. It cannot establish when a particular present-day track or switch was laid. Extra undated tracks remain violet.

For the [promenade](history-1776-streets.md), the initial walk and reported extensions are amber. The intermediate 1812 and 1820 stages are illustrative. Temporary links across present-day gaps are violet except for the two long eastern stretches from the Ostervald comparison, Coulon and the former stadium passage. Those four represent observed connections with approximate bends.

## Maintenance and reuse

The [classification](../src/history/streets/evidence.ts) defaults to amber for newly dated ways, violet for undated ones. Review inferred dates separately. Require a source specific to the feature before adding a documented start. The [network](../src/history/streets/network.ts) assigns temporary links separately because their anchor identifies a neighbouring way. A single byte per vertex selects the colour in the same mesh. The toggle leaves the dates, clipping, lighting and shadow tests in place.

Sources checked for chronology on 30 December 2026. Only facts and existing interpretations are used. No additional scans, photos or geographic data are distributed. Existing [credits and terms](../LICENSES.md) apply, including © OpenStreetMap contributors (ODbL) for way references, © swisstopo for historical federal maps and imagery and © 2026 SITN – http://www.ne.ch/sitn for Ostervald.
