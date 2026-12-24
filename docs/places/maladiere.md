# La Maladière

Open the [stadium](http://127.0.0.1:5173/#stade), [south gate](http://127.0.0.1:5173/#xamax), [shopping entrance](http://127.0.0.1:5173/#maladierecentre) or [sports halls](http://127.0.0.1:5173/#maladieresport). From inside, [the grandstands](http://127.0.0.1:5173/#tribunes) and [the goal](http://127.0.0.1:5173/#filets) show the relationship between the roof and the pitch.

## Geometry and sources

The local pitch frame starts at LV95 E 2 562 388.1 N 1 205 020.4. Its long axis runs approximately 0.9165 m east and 0.4 m north per metre. The outer walls of swissBUILDINGS3D shell A6268BFB span about 188 × 115 m. Along the touchline the roof rises from about 452.4 m LN02 at the west end through 453.0 m to 459.0 m at the high fold, then falls to 456.6 m at the east end. The trim interpolates these levels. The opening is about 120 × 80 m. The existing renderer recesses the inner walls to accommodate the stands. The 105 × 68 m field at 443.5 m LN02 and seating layout are illustrative.

SWISSIMAGE 2024 (EPSG:2056, © swisstopo free geodata) checked the east esplanade paving width and the shopping/socle alignment on the south façade. A LV95 crop is kept outside the repository with the other reference downloads.

The [City project report](https://www.neuchatelville.ch/fileadmin/sites/ne_ville/fichiers/votre_commune/cg_rapports_objets/imported/2003/36_Maladiere.pdf#page=10) describes the red stadium behind a reflective skin. [Betelec’s project sheet](https://betelec.ch/wp-content/uploads/references/reference-complexe-la-maladiere-neuchatel.pdf) shows the centre name and describes the shopping floors and six gymnasiums. [Montana Systèmes](https://www.montana-ag.ch/fr/references/Stade-de-la-Maladiere_2357) documents roughly 2 200 m² of perforated HOLORIB® cladding in RAL 3020 on the bowl. GD Architectes ([project page](https://gd-archi.ch/realisation/stade-de-la-maladiere/)) and the 2007 press coverage in *Le Temps* describe the inox-and-glass socle and perforated metal upper shell. The [city stadium reference](../sources.md#modern-landmarks) informs the bowl. Implementation files:

| Module | Measured | Inferred |
| --- | --- | --- |
| `maladiereRoof.ts` | Roof folds at local x = −30 and 40 from shell A6268B; rim heights from shell vertices | Cantilever rib spacing, lamp strips |
| `maladiereCladding.ts` | Socle height 6.35 m from project sections | Perforated red metal on the `solid` batch (not `pane` glazing), rib slots; east glued-glass lattice |
| `maladiereEntrances.ts` | Threshold grades from the 20 m terrain grid | Canopies, lettering, shop vitrines |
| `maladiereSurroundings.ts` | OSM footways 948721160, 995331939; south edge of way 32539309 | Quai Robert-Comtesse esplanade paving, bollards, planting |

The north approach follows OpenStreetMap footway 948721160 and its spur 995331939 at local x ≈ 92 m. The south pavement borders service way 32539309. Paving samples the triangles of the local 20 m terrain grid. Corner connections, thresholds and street furniture are inferred. These paths do not establish accessible routes or current entrance locations.

## Reference photograph

For colour and esplanade scale, [Stade de la Maladière Esplanade](https://commons.wikimedia.org/wiki/File:Stade_de_la_Maladi%C3%A8re_Esplanade.jpg) by 1904.CC (28 April 2022, CC BY 4.0) at 46° 59′ 43.48″ N, 6° 56′ 44.95″ E, heading 343°. The photograph served as a visual reference and remains outside the release. See [data rights](../../LICENSES.md).
