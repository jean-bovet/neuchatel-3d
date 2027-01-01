# How the historical scene treats missing dates

The first sections describe the 1830 baseline. See [the 1776 reconstruction](history-1776-buildings.md) for changes to the market, Tour de Diesse and town hall, [the later site review](#standing-buildings-in-three-districts) for the counts by district, and [the dated photographs](#dated-photographs-1894-and-1919) for the current totals.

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

[Jean-Jacques Berthoud, 1769, MahN H 1151](https://collections.mahn.ch/fr/notice/h-1151-plan-de-la-ville-et-faubourg-de-neuchatel-pris-a-vol-d-oiseau-dans-la-hauteur-du-cote-de-serrieres-75969903-6ffd-4c0c-80bb-dcc599d40a77) shows the castle hill above the Pommier quarter, the tree-lined lakeside approach to the Halles, the Seyon opening at the shore and a garden axis across the eastern suburb. Compare the [Colin details](history-1776-buildings.md) and [early streets](history-1776-streets.md). The relative order supports the existing market and approach. The DuPeyrou depiction predates the model's 1771 completion. It cannot resolve the construction phase. The oblique view compresses depth, hides rear plots and gives no reliable parcel correspondence. No coordinates or traces come from it. [The 1769 scene](history-1769.md) takes the presence of gates and towers and their roof forms from it, and its dates from the published commentary.

The museum preview, INSA, university and city accounts were consulted for facts only. No reproduction rights assumed and no images or extracts included. The public-domain guide plate retains the [scan credit](time-blocks.md#neuchâtel-in-baedeker-1905). Survey, entrances and aerial © swisstopo under the [existing terms](../LICENSES.md#historical-views), with 1946 viewed through the federal service only. The owner's modern photo index was checked for coverage. Site visits could verify the Promenade relief and the Saint-Jacques entrances. Building files are needed to separate later wings.

## Dated photographs, 1894 and 1919

Review of 1 January 2027 against revision `04b4adcc`, west of x = 700 m only. A dated photograph can show that a building stands (an upper bound for construction) or that its site is still empty (a lower bound). It never gives a construction year, so it moves a roof to period or site evidence at most. A building on the same site is not proof that it is today's building: each entry below says which it is.

### Photographs

No image, extract or metadata is in the repository. Each row gives the holder's identifier, the date of the view and the licence as worded on that file's own page, read on 1 January 2027. The digital records were published later: the ETH record dates run from October 2012 to May 2013, and the Wikimedia Commons pages carry their own upload dates.

| File | View | Shows | Licence on the file's page |
| --- | --- | --- | --- |
| [ETH-Bibliothek Zürich, Bildarchiv, LBS_MH01-000148](http://doi.org/10.3932/ethz-a-000340895), Walter Mittelholzer, “Neuenburg aus 800 m” ([Commons](https://commons.wikimedia.org/wiki/File:ETH-BIB-Neuenburg_aus_800_m-Inlandfl%C3%BCge-LBS_MH01-000148.tif)) | 1919 | Oblique from above the north-western slope, looking south-east. Old town, Terreaux, Beaux-Arts, the slope below the railway and the Parcs school. Single houses are distinct except in the dense old town | “ETH-Bibliothek Zürich, Bildarchiv/Stiftung Luftbild Schweiz / Fotograf: Mittelholzer, Walter / LBS_MH01-000148 / Public Domain Mark” |
| [LBS_MH01-000787](http://doi.org/10.3932/ethz-a-000341530), “Neuchâtel aus 700 m” ([Commons](https://commons.wikimedia.org/wiki/File:ETH-BIB-Neuch%C3%A2tel_aus_700_m-Inlandfl%C3%BCge-LBS_MH01-000787.tif)) | 1919 | Same direction, further east. Station, Sablons, Faubourg, Beaux-Arts and the port. The Maladière fill is at the left edge | Same wording, with “LBS_MH01-000787” |
| [LBS_MH01-000786](http://doi.org/10.3932/ethz-a-000341529), “Neuchâtel, Hafen v. W. aus 800 m” ([Commons](https://commons.wikimedia.org/wiki/File:ETH-BIB-Neuch%C3%A2tel,_Hafen_v._W._aus_800_m-Inlandfl%C3%BCge-LBS_MH01-000786.tif)) | 1919 | Same direction, further west. Port, old town, castle hill, Parcs and the Evole shore as far as the brewery | Same wording, with “LBS_MH01-000786” |
| [LBS_MH01-000784](http://doi.org/10.3932/ethz-a-000341527) and [LBS_MH01-000785](http://doi.org/10.3932/ethz-a-000341528), “Neuchâtel aus 800 m” and “aus 1000 m” | 1919 | Higher views from the north-east over the whole town and the wooded slope. Houses are about 25 pixels wide: used for orientation only | Same wording, with each identifier |
| [LBS_MH01-004089](http://doi.org/10.3932/ethz-a-000295981), “Neuenburg = Neuchâtel v. S. W. aus 1000 m”, and [LBS_MH01-005255](http://doi.org/10.3932/ethz-a-000297140), “Peseux, Serrières bei Neuenburg v. S. O. aus 1000 m” | 1924 and 1926 | Distant view from over the lake, and the fields of Peseux and Vauseyon. Opened and set aside: no building could be matched | Same wording, with each identifier |
| Archives de l'État de Neuchâtel, fonds Photographies, 45PHO-5.7E, “Panorama photographique de la ville de Neuchâtel, 3ème vue”, photographer given as Attinger ([Commons](https://commons.wikimedia.org/wiki/File:Panorama_photographique_de_la_ville_de_Neuch%C3%A2tel-3%C3%A8me_vue.jpg)) | About 1894 (“vers 1894”) | From the Evole mole at lake level, looking north to the shore. A gabled building with the painted sign “Brasserie Muller”, a turreted house and a long tiled range behind a fresh embankment | “Creative Commons Attribution-Share Alike 2.0 France” (CC BY-SA 2.0 FR) |
| Same fonds, 45PHO-5.7D, F, G and I, the 2nd, 4th, 5th and 7th views ([2](https://commons.wikimedia.org/wiki/File:Panorama_photographique_de_la_ville_de_Neuch%C3%A2tel-2%C3%A8me_vue.jpg), [4](https://commons.wikimedia.org/wiki/File:Panorama_photographique_de_la_ville_de_Neuch%C3%A2tel-4%C3%A8me_vue.jpg), [5](https://commons.wikimedia.org/wiki/File:Panorama_photographique_de_la_ville_de_Neuch%C3%A2tel-5%C3%A8me_vue.jpg), [7](https://commons.wikimedia.org/wiki/File:Panorama_photographique_de_la_ville_de_Neuch%C3%A2tel-7%C3%A8me_vue.jpg)) | About 1894 | A boathouse and villas on the Evole slope, then the quay front below the castle. Only the front row is visible from lake level, and those roofs already have register periods. No change made | Same licence |

Not used. The Swiss National Library's EAD-WEHR-16815-B (general view, about 1906) and EAD-WEHR-32142-B (post office and port, 1924) are marked public domain on Wikimedia Commons, while the library's own catalogue entries ([1591108](https://www.helveticarchives.ch/detail.aspx?ID=1591108), [1591158](https://www.helveticarchives.ch/detail.aspx?ID=1591158)) state “Permission required: Reproduktionsbewilligung”. The two statements conflict, so neither file was opened or used. The first and sixth panorama views (45PHO-5.7C and H) and the low series of 29 July 1925 (LBS_MH03-0677 to -0687, east of x = 700 m) were not opened.

### Method

Work on the 3840-pixel-wide copies served by Wikimedia Commons. For each of the three close aerials, fit a simple camera (position, direction, roll and focal length, seven unknowns) to the centres of surveyed landmarks at four fifths of their height: Post Office, Collège Latin, Bellevue, museum, Promenade, Terreaux sud, Collégiale, Parcs school and Église rouge, six to eight per view. Residuals are 17, 16 and 9 pixels RMS for 000148, 000787 and 000786, about 5 m on the ground near the controls and more towards the edges. These fits are estimates for finding a roof in a photograph. They measure nothing.

Project every undated roof with an illustrative timing into each view, with its neighbours' outlines and its own surveyed ridges and hips. Of the 228 such roofs west of x = 700 m, 84 fall inside the three views. Accept a roof as standing only where a building of the same outline and roof form sits at the projected place and the neighbours line up around it. Small annexes, canopies, stairs and anything under trees or in the dense old town stay as they were. The western suburbs, Serrières and the upper slope are outside the sharp views.

### Changes

Pixel positions are the projected roof centres, (column, row) from the upper left of the 3840-pixel copy.

| Survey ID | Centre x, z | Photograph and what is seen | Before → after |
| --- | --- | --- | --- |
| 700EBF3C | −510.5, 115.1 | 45PHO-5.7E, about 1894: the brewery with its painted sign stands on this shore plot. 000786 (3639, 1349): a long range on the north side and a gabled group at the east end, as in the survey roof. The site is the brewery's. Which of today's volumes are those of 1894 is unknown, and the chimney and later halls are included | Illustrative 1928–33 → site, 1889–94. The five-year rise is an estimate ending at the approximate date of the view |
| 60927937 | −419.4, −345.6 | 000148 (3245, 2347) and 000786 (2439, 2199): the curved and straight edge of the Parcs school yard, lined with young trees, follows the survey outline. Today's structure on that line may be later than the wall seen | Illustrative 1927–32 → site, 1914–19. The start is the school's documented year (an inference: the wall bounds its yard), the end is the aerial |
| ADDAAE15 | 199.0, −399.9 | 000148 (1229, 1477) and 000787 (2769, 1564): a hip-roofed villa alone in its garden, square with one extension like the survey roof. Probably today's building | Illustrative 1934–39 → standing by 1919, shown 1893–98 |
| AD575981 | 338.6, −651.0 | 000148 (263, 1818) and 000787 (1836, 1818): a house with a gabled main part and a lower wing beside the road, as in the survey. Probably today's building. The weakest of the five: the roof is not resolved | Illustrative 1934–39 → standing by 1919, shown 1893–98 |
| 56E466BA | 58.1, −244.2 | 000148 (1918, 1398) and 000786 (1376, 1215): a large hip-roofed block at the street corner under the projected roof. Probably today's building | Illustrative → standing by 1919. Still shown from 1849 with the old centre |

The last three use [the period table](../src/history/blocks/periods.ts) as first-period entries: “standing in 1919” is the same bound as the register's “before 1919”. Their place inside 1850–1918 is the usual illustrative spread. The first two are [site transitions](../src/history/blocks/timing.ts).

### Seen and left alone

- A different building on the site in 1919, so today's volume is later: 0CE93FE0 (a hip-roofed villa where the survey has a flat block), 13B7030F and 3A56FE3B (pitched town blocks where the survey has flat roofs), E016EAD1 (a building with a pale tower or gable). The first two already start after 1919. The other two stand in for their predecessors from 1849 and stay illustrative.
- Site empty in 1919 (garden, yard, field, quay or track side): 16108E6B, 45005C89, 72BBA295, 7DC6C805, A383AF4D, 0ECC4494, 8D365C53, 2B4999F9, C65BC118, F84D1884 and 71E0DA9F. All already start in 1919 or later. A lower bound alone leaves them illustrative.
- Possible but not accepted: 7D438450 and 460B4119 (one blurred view each), F03B7533, 3B405BC9 and 03D75452 (dense old town, roofs not separable).

### Counts

One record per survey volume, posts omitted, shore as modelled.

| | Illustrative | Period or site | Documented |
| --- | ---: | ---: | ---: |
| The 427 without a register date | 289 → 284 | 134 → 139 | 4 |
| Of those, west of x = 700 m (340) | 228 → 223 | 110 → 115 | 2 |
| Whole survey (3863) | 310 → 305 | 2760 → 2765 | 793 |

Full height moves by one roof in 1894 (850 → 851), three in 1905 (1159 → 1162) and four in 1919 (1383 → 1387). No register value changes, and the modern view is unchanged.

### Surveyed blocks on lost works at the Maladière

Follow-up of 1 January 2027. The x < 700 m limit is lifted for these five roofs only. The [lost-building note](history-lost.md) places the gasworks, the brickworks and the former school from the two federal orthophotos and the low views of 29 July 1925. Five surveyed roofs stood on those footprints too early. Each now waits for the last modelled year of what stood there. That year is a lower bound. The five-year rise after it is an estimate, and none of these is a construction year.

Checked again here on three of those views and on the 1946 mosaic. ETH-Bibliothek Zürich, Bildarchiv, Walter Mittelholzer, 29 July 1925: [LBS_MH03-0682](https://doi.org/10.3932/ethz-a-000490738), “Neuenburg, Fabrik” (gasworks from the south), [LBS_MH03-0684](https://doi.org/10.3932/ethz-a-000490739), “Neuenburg, Fabrik” (brickworks and harbour from the north-east) and [LBS_MH03-0685](https://doi.org/10.3932/ethz-a-000490741), “Neuenburg, École de Mécanique et d’horlogerie” (school from the south-south-east). Each file page reads “ETH-Bibliothek Zürich, Bildarchiv/Stiftung Luftbild Schweiz / Fotograf: Mittelholzer, Walter / LBS_MH03-… / Public Domain Mark” with its own identifier, and the records date from March 2013. [SWISSIMAGE HIST 1946](history-aerial.md) © swisstopo, two tiles of the federal service (matrix 25, columns 556 and 557, row 565, 1 m pixels), viewed only. LBS_MH03-0679 and -0681 were not opened.

| Survey ID | Centre x, z | What the photographs show there | Before → after |
| --- | --- | --- | --- |
| 3DB4A421 | 1309.1, −719.1 | 0682: the eastern gas holder and the southern range at its west edge, a wooded park over the rest. The 1946 tiles show the same: trees, paths and one small house, no block of 126 × 78 m | Illustrative 1924–29 → site, 1967–72, after the end of gas production in October 1967 |
| DE872D76 | 1200.3, −636.7 | 0682 and 0684: the western holder. The 1946 tiles: the holder as a dark disc of about 25 m, with low ranges south of it and no block of 84 × 54 m | Illustrative 1938–43 → site, 1967–72 |
| 2BFA7989 | 1430.8, −734.2 | 0684: the long drying sheds and an open yard north of the kiln. The 1946 tiles: the parallel roofs still there | Illustrative 1922–27 → site, 1947–52, after the view of 9 May 1946 |
| 098EA1CA | 1416.0, −685.9 | 0684: the round kiln with its chimney. The 1946 tiles: a round roof at the same place | Register period 1946–60 kept. Start moved from 1946.3 to 1947, shown 1947–53 |
| 03C5CF25 | 1382.9, −828.5 | 0685: the four-storey school with its lantern on this plot, its yard to the south. Not legible on the 1946 tiles at 1 m, so this rests on the 1925 view and on the orthophoto reading in the lost-building note | Illustrative 1918–23 → period, 2010–15, between the dismantling of the school in 2010 and the 2023 survey |

The works' last years are modelling cutoffs, not demolition dates: gas production ended in 1967 while INSA dates the final demolition to 1995, and no date was found for the brickworks after May 1946. A dated plan or press report would move these starts. The three starts with no upper bound but the 2023 survey (3DB4A421, DE872D76, 2BFA7989) are site evidence because the predecessor is identified on the footprint. The earlier entry 3330D657, dated the same way, is still marked illustrative: decide one rule for both.

With these, among the 427 roofs without a register date, illustrative timings fall from 284 to 280 and period or site evidence rises from 139 to 143. Across the whole survey they go from 305 to 301 and from 2765 to 2769, with 793 documented. Full height changes from 1467 to 1466 roofs in 1925, 2215 to 2211 in 1946 and 3103 to 3100 in 1970. With these rules the lost-building test no longer needs to skip the five roofs.

### What would settle the rest

The full-resolution plates (about 6,100 to 6,600 pixels wide, against 3,840 here) would separate the roofs in the old town. The 1946 federal aerial could give an upper bound to the sites empty in 1919, which would turn each into a 1919–1946 period. Its frame in the viewer covers four of the eleven (16108E6B, 45005C89, 72BBA295, A383AF4D), and 27 illustrative roofs west of x = 700 m that now start between 1918 and 1946. Building files would confirm the three probable identifications and split the brewery group. The rights of the two Swiss National Library views need the library's answer before use.
